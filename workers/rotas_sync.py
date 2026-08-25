"""Sincroniza "data_ultimo_bip" a partir da view SQL de rotas já existente na empresa.

Conecta diretamente no banco Postgres atual (via psycopg2), lê a view
configurada em ROTAS_DB_VIEW (espera colunas `placa` e `data_ultimo_bip`) e
grava o resultado no Supabase.

Uso:
    python rotas_sync.py
"""

from __future__ import annotations

import logging

import psycopg2
import psycopg2.extras

from config import get_env, get_supabase_client

logger = logging.getLogger("rotas_sync")


def fetch_ultimo_bip() -> list[dict]:
    conn = psycopg2.connect(
        host=get_env("ROTAS_DB_HOST"),
        port=get_env("ROTAS_DB_PORT", required=False, default="5432"),
        dbname=get_env("ROTAS_DB_NAME"),
        user=get_env("ROTAS_DB_USER"),
        password=get_env("ROTAS_DB_PASSWORD"),
    )
    view_name = get_env("ROTAS_DB_VIEW")

    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            # view_name vem de variável de ambiente controlada pela equipe (não input de usuário)
            cur.execute(f"SELECT placa, data_ultimo_bip FROM {view_name}")
            rows = cur.fetchall()
    finally:
        conn.close()

    return [dict(r) for r in rows]


def apply_updates(rows: list[dict]) -> None:
    supabase = get_supabase_client()
    updated, failed = 0, 0

    for row in rows:
        placa = (row.get("placa") or "").strip().upper()
        data_ultimo_bip = row.get("data_ultimo_bip")
        if not placa or not data_ultimo_bip:
            continue

        try:
            supabase.table("veiculos").update({"data_ultimo_bip": str(data_ultimo_bip)}).eq(
                "placa", placa
            ).execute()
            updated += 1
        except Exception:
            logger.exception("Falha ao atualizar placa %s", placa)
            failed += 1

    logger.info("Rotas sync concluído: %s atualizados, %s falhas", updated, failed)


def main() -> None:
    rows = fetch_ultimo_bip()
    logger.info("Encontrados %s registros na view de rotas", len(rows))
    apply_updates(rows)


if __name__ == "__main__":
    main()
