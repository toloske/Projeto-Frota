"""Sincroniza telemetria da Geotab (odômetro / última comunicação) com o Supabase.

Uso:
    python geotab_sync.py

Agendado via .github/workflows/fleet-sync.yml em horário comercial.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone

import mygeotab

from config import get_env, get_supabase_client

logger = logging.getLogger("geotab_sync")

BATCH_SIZE = 200


def get_geotab_client() -> mygeotab.API:
    client = mygeotab.API(
        username=get_env("GEOTAB_USERNAME"),
        password=get_env("GEOTAB_PASSWORD"),
        database=get_env("GEOTAB_DATABASE"),
        server=get_env("GEOTAB_SERVER", required=False, default="my.geotab.com"),
    )
    client.authenticate()
    return client


def fetch_devices(client: mygeotab.API) -> list[dict]:
    """Busca todos os veículos (Device) cadastrados na Geotab."""
    return client.get("Device")


def fetch_status_data(client: mygeotab.API) -> list[dict]:
    """Busca o status mais recente (odômetro, última comunicação) de cada veículo."""
    return client.get("DeviceStatusInfo")


def build_updates(devices: list[dict], status_infos: list[dict]) -> dict[str, dict]:
    """Monta um dicionário {placa: campos_para_atualizar} a partir dos dados da Geotab.

    Ajuste o mapeamento de `device["licensePlate"]` / `device["name"]` conforme o
    padrão usado no cadastro da sua frota na Geotab.
    """
    status_by_device_id = {s["device"]["id"]: s for s in status_infos}
    updates: dict[str, dict] = {}

    for device in devices:
        placa = (device.get("licensePlate") or device.get("name") or "").strip().upper()
        if not placa:
            continue

        status = status_by_device_id.get(device["id"])
        if not status:
            continue

        last_comm = status.get("dateTime")
        if not last_comm:
            continue

        updates[placa] = {
            "data_ultimo_bip": last_comm,
        }

    return updates


def apply_updates(updates: dict[str, dict]) -> None:
    supabase = get_supabase_client()
    updated, failed = 0, 0

    for placa, fields in updates.items():
        try:
            supabase.table("veiculos").update(fields).eq("placa", placa).execute()
            updated += 1
        except Exception:
            logger.exception("Falha ao atualizar placa %s", placa)
            failed += 1

    logger.info("Geotab sync concluído: %s atualizados, %s falhas", updated, failed)


def main() -> None:
    logger.info("Iniciando sincronização Geotab (%s)", datetime.now(timezone.utc).isoformat())
    client = get_geotab_client()

    devices = fetch_devices(client)
    status_infos = fetch_status_data(client)
    logger.info("Encontrados %s veículos e %s registros de status na Geotab", len(devices), len(status_infos))

    updates = build_updates(devices, status_infos)
    apply_updates(updates)


if __name__ == "__main__":
    main()
