# Imagem para rodar os workers (geotab_sync.py / vecfleet_scraper.py / rotas_sync.py)
# no Railway como serviços agendados (Cron Schedule). Inclui Chromium para o
# Selenium do vecfleet_scraper.py - os outros scripts nao usam, mas dividem a
# mesma imagem por simplicidade.

FROM python:3.12-slim

# Chromium + driver (Selenium) e libpq (psycopg2, usado pelo rotas_sync.py)
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    chromium-driver \
    libpq-dev \
    gcc \
    && rm -rf /var/lib/apt/lists/*

ENV CHROME_BIN=/usr/bin/chromium
ENV CHROMEDRIVER_PATH=/usr/bin/chromedriver
ENV PYTHONUNBUFFERED=1

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .

# Cada serviço no Railway sobrescreve este comando (Custom Start Command)
# com o script que deve rodar: geotab_sync.py, vecfleet_scraper.py ou rotas_sync.py
CMD ["python", "geotab_sync.py"]
