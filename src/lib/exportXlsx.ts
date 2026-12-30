import ExcelJS from 'exceljs';
import type { Report } from './report';
import { reportFileName } from './report';
import type { Settings } from './types';
import { formatDateShort, toMinutes, weekdayShort } from './time';

const PRIMARY = 'FF003249';
const PRIMARY_DARK = 'FF007EA7';
const TINT_LIGHT = 'FFCCDBDC';
const BORDER = 'FFE3E3E3';
const MUTED = 'FF757575';
const WHITE = 'FFFFFFFF';
const FONT = 'Montserrat';

type Align = 'left' | 'center';

/** O Excel guarda datas em UTC; monta a data sem deslocar o dia. */
function excelDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

const hours = (minutes: number) => Math.round((minutes / 60) * 100) / 100;

function headerRow(ws: ExcelJS.Worksheet, row: number, headers: string[], align: Align[]) {
  headers.forEach((h, i) => {
    const cell = ws.getCell(row, i + 1);
    cell.value = h;
    cell.font = { name: FONT, size: 9, bold: true, color: { argb: PRIMARY_DARK } };
    cell.border = { top: { style: 'medium', color: { argb: PRIMARY } }, bottom: { style: 'thin', color: { argb: PRIMARY } } };
    cell.alignment = { vertical: 'middle', horizontal: align[i] };
  });
  ws.getRow(row).height = 24;
}

function bodyCell(cell: ExcelJS.Cell, value: ExcelJS.CellValue, align: Align, opts: { muted?: boolean; bold?: boolean } = {}) {
  cell.value = value;
  cell.font = { name: FONT, size: 10, bold: opts.bold, color: { argb: opts.muted ? MUTED : PRIMARY } };
  cell.border = { bottom: { style: 'hair', color: { argb: BORDER } } };
  cell.alignment = { vertical: 'top', horizontal: align };
}

function totalRow(ws: ExcelJS.Worksheet, row: number, columns: number, align: Align[]) {
  for (let c = 1; c <= columns; c++) {
    const cell = ws.getCell(row, c);
    cell.font = { name: FONT, size: 11, bold: true, color: { argb: PRIMARY } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TINT_LIGHT } };
    cell.border = { top: { style: 'medium', color: { argb: PRIMARY } } };
    cell.alignment = { vertical: 'middle', horizontal: align[c - 1] };
  }
  ws.getRow(row).height = 24;
}

export function buildXlsx(report: Report, settings: Settings): ExcelJS.Workbook {
  const { period } = report;
  const wb = new ExcelJS.Workbook();
  wb.creator = settings.name || 'Folha de Horas';
  wb.created = new Date();

  // ---------- Lançamentos ----------
  const ws = wb.addWorksheet('Lançamentos');
  const align: Align[] = ['left', 'left', 'center', 'center', 'center', 'center'];
  [14, 10, 12, 12, 12, 12].forEach((w, i) => (ws.getColumn(i + 1).width = w));

  ws.mergeCells(1, 1, 1, 6);
  const title = ws.getCell(1, 1);
  title.value = `Relatório de horas · ${period.label}`;
  title.font = { name: FONT, size: 16, bold: true, color: { argb: WHITE } };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PRIMARY } };
  title.alignment = { vertical: 'middle', indent: 1 };
  ws.getRow(1).height = 36;

  const meta: [string, string][] = [
    ['Profissional', [settings.name, settings.role].filter(Boolean).join(' · ')],
    ['Período', `${formatDateShort(period.from)} a ${formatDateShort(period.to)}`],
  ];
  let r = 3;
  for (const [label, value] of meta) {
    if (!value) continue;
    ws.getCell(r, 1).value = label;
    ws.getCell(r, 1).font = { name: FONT, size: 9, bold: true, color: { argb: PRIMARY_DARK } };
    ws.mergeCells(r, 3, r, 6);
    ws.getCell(r, 3).value = value;
    ws.getCell(r, 3).font = { name: FONT, size: 10, bold: true, color: { argb: PRIMARY } };
    r++;
  }

  const head = r + 1;
  headerRow(ws, head, ['Data', 'Dia', 'Início', 'Fim', 'Duração', 'Horas'], align);
  const first = head + 1;
  report.rows.forEach((row, i) => {
    const n = first + i;
    bodyCell(ws.getCell(n, 1), excelDate(row.entry.date), 'left');
    bodyCell(ws.getCell(n, 2), weekdayShort(row.entry.date), 'left', { muted: true });
    bodyCell(ws.getCell(n, 3), toMinutes(row.entry.start) / 1440, 'center');
    bodyCell(ws.getCell(n, 4), toMinutes(row.entry.end) / 1440, 'center');
    bodyCell(ws.getCell(n, 5), row.minutes / 1440, 'center', { bold: true });
    bodyCell(ws.getCell(n, 6), { formula: `ROUND(E${n}*24,2)`, result: hours(row.minutes) }, 'center');
    ws.getCell(n, 1).numFmt = 'dd/mm/yyyy';
    ws.getCell(n, 3).numFmt = 'hh:mm';
    ws.getCell(n, 4).numFmt = 'hh:mm';
    ws.getCell(n, 5).numFmt = '[h]:mm';
    ws.getCell(n, 6).numFmt = '0.00';
  });
  const last = first + report.rows.length - 1;
  const total = last + 1;
  const hasRows = report.rows.length > 0;
  ws.getCell(total, 1).value = 'Total';
  ws.getCell(total, 5).value = hasRows ? { formula: `SUM(E${first}:E${last})`, result: report.totalMinutes / 1440 } : 0;
  ws.getCell(total, 5).numFmt = '[h]:mm';
  ws.getCell(total, 6).value = hasRows ? { formula: `ROUND(E${total}*24,2)`, result: hours(report.totalMinutes) } : 0;
  ws.getCell(total, 6).numFmt = '0.00';
  totalRow(ws, total, 6, align);
  ws.views = [{ state: 'frozen', ySplit: head, showGridLines: false }];
  if (hasRows) ws.autoFilter = { from: { row: head, column: 1 }, to: { row: last, column: 6 } };
  ws.pageSetup = { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };

  // ---------- Resumo por dia ----------
  const byDay = wb.addWorksheet('Por dia');
  const dayAlign: Align[] = ['left', 'left', 'center', 'center'];
  [13, 8, 11, 10].forEach((w, i) => (byDay.getColumn(i + 1).width = w));
  headerRow(byDay, 1, ['Data', 'Dia', 'Duração', 'Horas'], dayAlign);
  report.days.forEach((day, i) => {
    const n = i + 2;
    bodyCell(byDay.getCell(n, 1), excelDate(day.date), 'left');
    bodyCell(byDay.getCell(n, 2), weekdayShort(day.date), 'left', { muted: true });
    bodyCell(byDay.getCell(n, 3), day.minutes / 1440, 'center', { bold: true });
    bodyCell(byDay.getCell(n, 4), { formula: `ROUND(C${n}*24,2)`, result: hours(day.minutes) }, 'center');
    byDay.getCell(n, 1).numFmt = 'dd/mm/yyyy';
    byDay.getCell(n, 3).numFmt = '[h]:mm';
    byDay.getCell(n, 4).numFmt = '0.00';
  });
  const dayTotal = report.days.length + 2;
  byDay.getCell(dayTotal, 1).value = 'Total';
  if (report.days.length) {
    byDay.getCell(dayTotal, 3).value = { formula: `SUM(C2:C${dayTotal - 1})`, result: report.totalMinutes / 1440 };
    byDay.getCell(dayTotal, 4).value = { formula: `ROUND(C${dayTotal}*24,2)`, result: hours(report.totalMinutes) };
  }
  byDay.getCell(dayTotal, 3).numFmt = '[h]:mm';
  byDay.getCell(dayTotal, 4).numFmt = '0.00';
  totalRow(byDay, dayTotal, 4, dayAlign);
  byDay.views = [{ state: 'frozen', ySplit: 1, showGridLines: false }];

  // ---------- Resumo por mês ----------
  const byMonth = wb.addWorksheet('Por mês');
  const monthAlign: Align[] = ['left', 'center', 'center', 'center'];
  [24, 18, 11, 10].forEach((w, i) => (byMonth.getColumn(i + 1).width = w));
  headerRow(byMonth, 1, ['Mês', 'Dias trabalhados', 'Duração', 'Horas'], monthAlign);
  report.months.forEach((m, i) => {
    const n = i + 2;
    bodyCell(byMonth.getCell(n, 1), m.label, 'left');
    bodyCell(byMonth.getCell(n, 2), m.daysWorked, 'center');
    bodyCell(byMonth.getCell(n, 3), m.minutes / 1440, 'center', { bold: true });
    bodyCell(byMonth.getCell(n, 4), { formula: `ROUND(C${n}*24,2)`, result: hours(m.minutes) }, 'center');
    byMonth.getCell(n, 3).numFmt = '[h]:mm';
    byMonth.getCell(n, 4).numFmt = '0.00';
  });
  const monthTotal = report.months.length + 2;
  byMonth.getCell(monthTotal, 1).value = 'Total';
  if (report.months.length) {
    byMonth.getCell(monthTotal, 2).value = { formula: `SUM(B2:B${monthTotal - 1})`, result: report.daysWorked };
    byMonth.getCell(monthTotal, 3).value = { formula: `SUM(C2:C${monthTotal - 1})`, result: report.totalMinutes / 1440 };
    byMonth.getCell(monthTotal, 4).value = { formula: `ROUND(C${monthTotal}*24,2)`, result: hours(report.totalMinutes) };
  }
  byMonth.getCell(monthTotal, 3).numFmt = '[h]:mm';
  byMonth.getCell(monthTotal, 4).numFmt = '0.00';
  totalRow(byMonth, monthTotal, 4, monthAlign);
  byMonth.views = [{ state: 'frozen', ySplit: 1, showGridLines: false }];

  return wb;
}

export async function downloadXlsx(report: Report, settings: Settings): Promise<void> {
  const buffer = await buildXlsx(report, settings).xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = reportFileName(report, 'xlsx');
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
