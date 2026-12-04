import type { EvolutionPlan } from '../../store/useEvolutionPlanStore';
import type { SimDay } from './simulateTiered';

function fileBaseName(plan: EvolutionPlan) {
  return `traza-tu-meta_${plan.start_date}_a_${plan.end_date}`;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function summaryRows(plan: EvolutionPlan, days: SimDay[]): [string, string | number][] {
  const last = days[days.length - 1];
  return [
    ['Capital inicial', plan.initial_capital],
    ['Porcentaje diario', `${plan.daily_pct}%`],
    ['Fecha de inicio', plan.start_date],
    ['Fecha final', plan.end_date],
    ['Total de días', days.length],
    ['Resultado final proyectado', last ? last.balance : plan.initial_capital],
  ];
}

export function exportCsv(plan: EvolutionPlan, days: SimDay[]) {
  const lines: string[] = [];
  summaryRows(plan, days).forEach(([label, val]) => lines.push(`${label},${val}`));
  lines.push('');
  lines.push(['Fecha', 'Día', 'Saldo', 'Ganancia del día', 'Tramo activo'].join(','));
  days.forEach((d) => lines.push([d.date, d.day, d.balance.toFixed(2), d.dailyGain.toFixed(2), d.tierBase.toFixed(2)].join(',')));

  const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${fileBaseName(plan)}.csv`);
}

export async function exportXlsx(plan: EvolutionPlan, days: SimDay[]) {
  // Import diferido: exceljs pesa bastante y solo hace falta cuando se
  // exporta, no en la carga inicial del módulo.
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Traza tu Meta');

  const summary = summaryRows(plan, days);
  summary.forEach(([label, val]) => {
    const row = ws.addRow([label, val]);
    row.getCell(1).font = { bold: true };
  });
  ws.addRow([]);

  const headerRow = ws.addRow(['Fecha', 'Día', 'Saldo', 'Ganancia del día', 'Tramo activo']);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FF12160F' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC9DA3A' } };
  });

  days.forEach((d) => {
    const row = ws.addRow([d.date, d.day, d.balance, d.dailyGain, d.tierBase]);
    row.getCell(3).numFmt = '$#,##0.00';
    row.getCell(4).numFmt = '$#,##0.00';
    row.getCell(5).numFmt = '$#,##0.00';
  });

  ws.columns.forEach((col) => { col.width = 18; });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  triggerDownload(blob, `${fileBaseName(plan)}.xlsx`);
}
