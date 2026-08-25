"""Estrutura base do scraper VECfleet (plataforma Mercado Livre).

Usa Selenium para logar na plataforma, raspar o status de cada veículo e
atualizar a tabela `veiculos` no Supabase. Os seletores (By.CSS_SELECTOR /
By.ID / XPATH) abaixo são placeholders - ajuste-os conforme o HTML real da
plataforma VECfleet.

Uso:
    python vecfleet_scraper.py
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait
from webdriver_manager.chrome import ChromeDriverManager

from config import get_env, get_supabase_client

logger = logging.getLogger("vecfleet_scraper")

LOGIN_URL_ENV = "VECFLEET_URL"
WAIT_TIMEOUT = 20


@dataclass
class VeiculoStatus:
    placa: str
    status_atual: str
    svc: str | None = None


def build_driver() -> webdriver.Chrome:
    options = Options()
    headless = get_env("SELENIUM_HEADLESS", required=False, default="true").lower() == "true"
    if headless:
        options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--window-size=1400,1000")

    # Em contêiner (Railway/Docker) o Chromium e o chromedriver já vêm
    # instalados pelo sistema (ver workers/Dockerfile) - usamos os caminhos
    # fixos via env var. Em desenvolvimento local (sem essas envs), caímos
    # para o webdriver-manager, que baixa o driver certo automaticamente.
    chrome_bin = get_env("CHROME_BIN", required=False)
    chromedriver_path = get_env("CHROMEDRIVER_PATH", required=False)

    if chrome_bin and chromedriver_path:
        options.binary_location = chrome_bin
        service = Service(chromedriver_path)
    else:
        service = Service(ChromeDriverManager().install())

    return webdriver.Chrome(service=service, options=options)


def login(driver: webdriver.Chrome) -> None:
    base_url = get_env(LOGIN_URL_ENV)
    driver.get(base_url)

    wait = WebDriverWait(driver, WAIT_TIMEOUT)

    # TODO: ajustar os seletores abaixo para o formulário real de login do VECfleet
    username_input = wait.until(EC.presence_of_element_located((By.ID, "username")))
    password_input = driver.find_element(By.ID, "password")
    submit_button = driver.find_element(By.CSS_SELECTOR, "button[type='submit']")

    username_input.send_keys(get_env("VECFLEET_USERNAME"))
    password_input.send_keys(get_env("VECFLEET_PASSWORD"))
    submit_button.click()

    # Aguarda algum elemento que só existe após login bem-sucedido
    wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='fleet-dashboard']")))
    logger.info("Login no VECfleet realizado com sucesso")


def scrape_fleet_status(driver: webdriver.Chrome) -> list[VeiculoStatus]:
    """Navega até a tela de status da frota e extrai placa + status de cada linha.

    TODO: substituir pelos seletores reais da tabela/lista de veículos do VECfleet.
    """
    wait = WebDriverWait(driver, WAIT_TIMEOUT)
    rows = wait.until(EC.presence_of_all_elements_located((By.CSS_SELECTOR, "table.fleet-table tbody tr")))

    resultados: list[VeiculoStatus] = []
    for row in rows:
        try:
            placa = row.find_element(By.CSS_SELECTOR, "[data-col='placa']").text.strip().upper()
            status = row.find_element(By.CSS_SELECTOR, "[data-col='status']").text.strip()
            svc_cells = row.find_elements(By.CSS_SELECTOR, "[data-col='svc']")
            svc = svc_cells[0].text.strip() if svc_cells else None

            if placa:
                resultados.append(VeiculoStatus(placa=placa, status_atual=status, svc=svc))
        except Exception:
            logger.exception("Falha ao ler linha da tabela VECfleet")

    return resultados


def apply_updates(resultados: list[VeiculoStatus]) -> None:
    supabase = get_supabase_client()
    updated, failed = 0, 0

    for item in resultados:
        fields = {"status_atual": item.status_atual}
        if item.svc:
            fields["svc"] = item.svc

        try:
            supabase.table("veiculos").update(fields).eq("placa", item.placa).eq(
                "operacao", "Mercado Livre"
            ).execute()
            updated += 1
        except Exception:
            logger.exception("Falha ao atualizar placa %s", item.placa)
            failed += 1

    logger.info("VECfleet scraper concluído: %s atualizados, %s falhas", updated, failed)


def main() -> None:
    driver = build_driver()
    try:
        login(driver)
        time.sleep(2)  # aguarda eventuais redirects/carregamentos pós-login
        resultados = scrape_fleet_status(driver)
        logger.info("Coletados %s registros de status no VECfleet", len(resultados))
        apply_updates(resultados)
    finally:
        driver.quit()


if __name__ == "__main__":
    main()
