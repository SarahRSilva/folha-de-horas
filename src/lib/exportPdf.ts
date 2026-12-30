import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Report } from './report';
import { reportFileName } from './report';
import type { Settings } from './types';
import { formatClock, formatDateShort, formatDuration, toISODate, weekdayShort } from './time';

/** Montserrat em base64 (TTF). O jsPDF não traz a fonte do design system. */
export interface PdfFonts {
  regular: string;
  bold: string;
}

type RGB = [number, number, number];
const PRIMARY: RGB = [0, 50, 73];
const PRIMARY_DARK: RGB = [0, 126, 167];
const TINT: RGB = [128, 206, 215];
const TINT_LIGHT: RGB = [204, 219, 220];
const BORDER: RGB = [227, 227, 227];
const MUTED: RGB = [117, 117, 117];
const WHITE: RGB = [255, 255, 255];

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 40;

export function buildPdf(report: Report, settings: Settings, fonts: PdfFonts): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  doc.addFileToVFS('Montserrat-Medium.ttf', fonts.regular);
  doc.addFont('Montserrat-Medium.ttf', 'Montserrat', 'normal');
  doc.addFileToVFS('Montserrat-Bold.ttf', fonts.bold);
  doc.addFont('Montserrat-Bold.ttf', 'Montserrat', 'bold');

  const { period } = report;
  const overline = (text: string, x: number, y: number, color: RGB) => {
    doc.setFont('Montserrat', 'bold').setFontSize(7).setTextColor(...color);
    doc.text(text.toUpperCase(), x, y, { charSpace: 0.9 });
    doc.setCharSpace(0); // o espaçamento vaza para as medidas da tabela se ficar ligado
  };

  // Capa: faixa em primary com filete em surface-tint.
  doc.setFillColor(...PRIMARY).rect(0, 0, PAGE_W, 116, 'F');
  doc.setDrawColor(...TINT).setLineWidth(1.5).line(MARGIN, 30, PAGE_W - MARGIN, 30);
  overline('Relatório de horas', MARGIN, 52, TINT);
  doc.setFont('Montserrat', 'bold').setFontSize(24).setTextColor(...WHITE);
  doc.text(period.kind === 'custom' ? 'Período personalizado' : period.label, MARGIN, 80);
  doc.setFont('Montserrat', 'normal').setFontSize(10).setTextColor(...TINT_LIGHT);
  doc.text(`${formatDateShort(period.from)} a ${formatDateShort(period.to)}`, MARGIN, 98);

  // Identificação (só se o nome estiver preenchido em Ajustes)
  let y = 140;
  if (settings.name) {
    overline('Profissional', MARGIN, y, PRIMARY_DARK);
    doc.setFont('Montserrat', 'bold').setFontSize(10).setTextColor(...PRIMARY);
    doc.text(settings.name, MARGIN, y + 16);
    if (settings.role) {
      doc.setFont('Montserrat', 'normal').setFontSize(9).setTextColor(...MUTED);
      doc.text(settings.role, MARGIN, y + 29);
    }
    y += settings.role ? 46 : 34;
  }

  // Indicadores
  const average = report.daysWorked ? Math.round(report.totalMinutes / report.daysWorked) : 0;
  const indicators: [string, string][] = [
    [formatDuration(report.totalMinutes), 'Total de horas'],
    [String(report.daysWorked), report.daysWorked === 1 ? 'Dia trabalhado' : 'Dias trabalhados'],
    [formatDuration(average), 'Média por dia trabalhado'],
  ];
  const panelW = PAGE_W - 2 * MARGIN;
  doc.setFillColor(...PRIMARY).roundedRect(MARGIN, y, panelW, 72, 6, 6, 'F');
  const cellW = (panelW - 32) / indicators.length;
  indicators.forEach(([value, label], i) => {
    const x = MARGIN + 16 + i * cellW + (i > 0 ? 12 : 0);
    if (i > 0) doc.setDrawColor(...MUTED).setLineWidth(0.5).line(x - 12, y + 14, x - 12, y + 58);
    doc.setFont('Montserrat', 'bold').setFontSize(22).setTextColor(...WHITE);
    doc.text(value, x, y + 36);
    doc.setFont('Montserrat', 'normal').setFontSize(8.5).setTextColor(...TINT_LIGHT);
    doc.text(label, x, y + 54);
  });
  y += 72 + 20;

  const base = {
    margin: { left: MARGIN, right: MARGIN, top: 48, bottom: 56 },
    theme: 'plain' as const,
    rowPageBreak: 'avoid' as const,
    showFoot: 'lastPage' as const,
    styles: {
      font: 'Montserrat',
      fontSize: 9,
      textColor: PRIMARY,
      cellPadding: { top: 7, bottom: 7, left: 0, right: 10 },
      lineColor: BORDER,
      lineWidth: { bottom: 0.75 },
      overflow: 'linebreak' as const,
      valign: 'top' as const,
    },
    headStyles: {
      fontStyle: 'bold' as const,
      fontSize: 7,
      textColor: PRIMARY_DARK,
      lineColor: PRIMARY,
      lineWidth: { top: 2.25, bottom: 0.75 },
      cellPadding: { top: 10, bottom: 8, left: 0, right: 10 },
    },
    footStyles: {
      fontStyle: 'bold' as const,
      fontSize: 10,
      lineColor: PRIMARY,
      lineWidth: { top: 1.5 },
      cellPadding: { top: 10, bottom: 8, left: 0, right: 10 },
    },
  };
  const finalY = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

  // Resumo por mês, quando o período cobre mais de um.
  if (report.months.length > 1) {
    autoTable(doc, {
      ...base,
      startY: y,
      head: [['MÊS', 'DIAS TRABALHADOS', 'HORAS']],
      body: report.months.map((m) => [m.label, String(m.daysWorked), formatDuration(m.minutes)]),
      foot: [['Total', String(report.daysWorked), formatDuration(report.totalMinutes)]],
      columnStyles: { 1: { cellWidth: 130 }, 2: { cellWidth: 80, fontStyle: 'bold' } },
    });
    y = finalY() + 28;
  }

  // Lançamentos: lista com filete, sem caixas.
  autoTable(doc, {
    ...base,
    startY: y,
    head: [['DATA', 'DIA', 'INÍCIO', 'FIM', 'DURAÇÃO']],
    body: report.rows.map((r) => [
      formatDateShort(r.entry.date),
      weekdayShort(r.entry.date),
      formatClock(r.entry.start),
      formatClock(r.entry.end),
      formatDuration(r.minutes),
    ]),
    foot: [['Total', '', '', '', formatDuration(report.totalMinutes)]],
    columnStyles: {
      1: { textColor: MUTED },
      4: { cellWidth: 80, fontStyle: 'bold' },
    },
  });

  // Rodapé em todas as páginas
  const pages = doc.getNumberOfPages();
  const generated = `Gerado em ${formatDateShort(toISODate(new Date()))}`;
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...BORDER).setLineWidth(0.75).line(MARGIN, PAGE_H - 40, PAGE_W - MARGIN, PAGE_H - 40);
    doc.setFont('Montserrat', 'normal').setFontSize(7.5).setTextColor(...MUTED);
    doc.text(`${generated} · Relatório de horas · ${period.label}`, MARGIN, PAGE_H - 26);
    doc.text(`Página ${p} de ${pages}`, PAGE_W - MARGIN, PAGE_H - 26, { align: 'right' });
  }

  return doc;
}

async function fetchBase64(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Não foi possível carregar a fonte (${res.status})`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export async function downloadPdf(report: Report, settings: Settings): Promise<void> {
  const base = import.meta.env.BASE_URL;
  const [regular, bold] = await Promise.all([
    fetchBase64(`${base}fonts/Montserrat-Medium.ttf`),
    fetchBase64(`${base}fonts/Montserrat-Bold.ttf`),
  ]);
  buildPdf(report, settings, { regular, bold }).save(reportFileName(report, 'pdf'));
}
