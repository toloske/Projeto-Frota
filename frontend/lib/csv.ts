import Papa from 'papaparse';

export interface CasasBahiaRow {
  placa: string;
  status_atual?: string;
  svc?: string;
  data_ultimo_bip?: string;
}

export interface ParseResult {
  rows: CasasBahiaRow[];
  errors: string[];
}

/**
 * Faz o parse de um CSV exportado da Casas Bahia.
 * Espera ao menos uma coluna "placa"; demais colunas conhecidas
 * (status_atual, svc, data_ultimo_bip) são usadas no merge.
 */
export function parseCasasBahiaCsv(file: File): Promise<ParseResult> {
  return new Promise((resolve) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(),
      complete: (results) => {
        const errors: string[] = results.errors.map(
          (e) => `Linha ${e.row}: ${e.message}`
        );
        const rows: CasasBahiaRow[] = [];

        results.data.forEach((raw, idx) => {
          const placa = (raw.placa || raw.plate || '').trim().toUpperCase();
          if (!placa) {
            errors.push(`Linha ${idx + 2}: placa ausente, registro ignorado.`);
            return;
          }
          rows.push({
            placa,
            status_atual: raw.status_atual?.trim() || raw.status?.trim(),
            svc: raw.svc?.trim(),
            data_ultimo_bip: raw.data_ultimo_bip?.trim() || raw.ultimo_bip?.trim(),
          });
        });

        resolve({ rows, errors });
      },
    });
  });
}
