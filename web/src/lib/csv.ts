import { STATUS_KEYS, type NameLang, type ShinyItem } from '@shiny/shared';

const FLAG_COLUMNS = ['costume', 'mega', 'primal', 'shadow', 'dynamax', 'gigantamax', 'alternate', 'gender', 'baby'] as const;

export function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  // quote when needed; neutralise spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** CSV of the current view (one row per shiny, in display order). */
export function toCsv(items: ShinyItem[], statuses: Record<string, number>, lang: NameLang): string {
  const header = ['pid', 'dex', 'name', 'suffix', 'debut', 'gen', 'type1', 'type2', 'region', ...FLAG_COLUMNS, 'status', 'status_label'];
  const lines = [header.join(',')];
  for (const it of items) {
    const status = statuses[it.pid] ?? 0;
    lines.push(
      [
        it.pid,
        it.dex,
        it.names[lang] || it.names.en,
        it.suffix?.replace(/\n/g, ' '),
        it.debut,
        it.gen,
        it.type1,
        it.type2,
        it.region,
        ...FLAG_COLUMNS.map((f) => (it.flags[f] ? 1 : 0)),
        status,
        STATUS_KEYS[status],
      ]
        .map(csvCell)
        .join(','),
    );
  }
  return lines.join('\r\n') + '\r\n';
}

export function downloadText(filename: string, text: string, type = 'text/csv;charset=utf-8') {
  // BOM so Excel opens UTF-8 (Japanese/Korean names) correctly
  const blob = new Blob(['﻿', text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
