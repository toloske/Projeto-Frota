"""Configuração compartilhada pelos workers: variáveis de ambiente e client Supabase.

Local: crie um arquivo `.env` nesta pasta (ou na raiz do repo) a partir do
`.env.example` da raiz. Em produção (GitHub Actions), as variáveis vêm dos
Secrets do repositório - veja .github/workflows/.
"""

from __future__ import annotations

import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from supabase import create_client, Client

# Carrega .env local (não falha se o arquivo não existir, ex: em CI)
load_dotenv(Path(__file__).resolve().parent / ".env")
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)


def get_env(name: str, required: bool = True, default: str | None = None) -> str:
    value = os.getenv(name, default)
    if required and not value:
        raise RuntimeError(f"Variável de ambiente obrigatória ausente: {name}")
    return value or ""


def get_supabase_client() -> Client:
    """Cliente Supabase autenticado com a service_role key.

    A service_role key ignora as políticas de RLS - por isso os workers
    conseguem atualizar a tabela `veiculos` livremente sem precisar de
    policies adicionais para "service accounts".
    """
    url = get_env("SUPABASE_URL")
    key = get_env("SUPABASE_SERVICE_ROLE_KEY")
    return create_client(url, key)
