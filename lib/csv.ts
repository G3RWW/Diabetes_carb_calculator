// F18: dienoraščio eksportas CSV formatu.
// Skyriklis „;“ ir dešimtainis kablelis – taip failą teisingai atidaro Excel su lietuviškais nustatymais.
import { formatNumber } from "./carbs";

export type CsvRow = {
  date: string;
  meal: string;
  product: string;
  amountG: number;
  carbsG: number;
};

export const CSV_HEADER = ["Data", "Valgymas", "Produktas", "Kiekis g", "Angliavandeniai g"];

function escapeCell(value: string): string {
  // Neutralizuojamos formulės (CSV injekcija) ir kabutės.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function buildCsv(rows: CsvRow[]): string {
  const lines = [CSV_HEADER.join(";")];
  for (const r of rows) {
    lines.push(
      [r.date, r.meal, r.product, formatNumber(r.amountG), formatNumber(r.carbsG)]
        .map(escapeCell)
        .join(";"),
    );
  }
  // BOM, kad Excel atpažintų UTF-8 ir lietuviškas raides.
  return "﻿" + lines.join("\r\n") + "\r\n";
}
