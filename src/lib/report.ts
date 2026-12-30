import type { Entry } from './types';
import { durationMinutes, monthLabel, type Period } from './time';

export interface ReportRow {
  entry: Entry;
  minutes: number;
}

export interface ReportDay {
  date: string;
  rows: ReportRow[];
  minutes: number;
}

export interface ReportMonth {
  /** AAAA-MM */
  month: string;
  label: string;
  minutes: number;
  daysWorked: number;
}

export interface Report {
  period: Period;
  rows: ReportRow[];
  days: ReportDay[];
  /** Só os meses com lançamento. */
  months: ReportMonth[];
  totalMinutes: number;
  daysWorked: number;
}

export function buildReport(entries: Entry[], period: Period): Report {
  const rows: ReportRow[] = entries
    .filter((e) => e.date >= period.from && e.date <= period.to)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start))
    .map((entry) => ({ entry, minutes: durationMinutes(entry.start, entry.end) }));

  const days: ReportDay[] = [];
  for (const row of rows) {
    const last = days[days.length - 1];
    if (last && last.date === row.entry.date) {
      last.rows.push(row);
      last.minutes += row.minutes;
    } else {
      days.push({ date: row.entry.date, rows: [row], minutes: row.minutes });
    }
  }

  const months: ReportMonth[] = [];
  for (const day of days) {
    const month = day.date.slice(0, 7);
    const last = months[months.length - 1];
    if (last && last.month === month) {
      last.minutes += day.minutes;
      last.daysWorked += 1;
    } else {
      months.push({ month, label: monthLabel(month), minutes: day.minutes, daysWorked: 1 });
    }
  }

  return {
    period,
    rows,
    days,
    months,
    totalMinutes: rows.reduce((sum, r) => sum + r.minutes, 0),
    daysWorked: days.length,
  };
}

export function reportFileName(report: Report, ext: 'pdf' | 'xlsx'): string {
  return `horas-${report.period.slug}.${ext}`;
}
