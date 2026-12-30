const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

/** Lê AAAA-MM-DD como data local (new Date('AAAA-MM-DD') leria como UTC). */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function clockFromDate(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function isClock(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function toMinutes(clock: string): number {
  const [h, m] = clock.split(':').map(Number);
  return h * 60 + m;
}

/** Duração em minutos. Fim menor que o início significa virada de dia. */
export function durationMinutes(start: string, end: string): number {
  if (!isClock(start) || !isClock(end)) return 0;
  return (toMinutes(end) - toMinutes(start) + 1440) % 1440;
}

/** 450 -> "7h30" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  return `${h}h${pad(minutes % 60)}`;
}

/** 450 -> "07:30" (as horas podem passar de 24 em totais). */
export function formatClockTotal(minutes: number): string {
  const h = Math.floor(minutes / 60);
  return `${pad(h)}:${pad(minutes % 60)}`;
}

/** "09:12" -> "09h12" */
export function formatClock(clock: string): string {
  return clock.replace(':', 'h');
}

export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  return `${pad(h)}:${pad(m)}:${pad(total % 60)}`;
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function formatDateLong(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    parseISODate(iso),
  );
}

export function formatDateShort(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function weekdayLong(iso: string): string {
  return capitalize(new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(parseISODate(iso)));
}

export function weekdayShort(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(parseISODate(iso)).replace('.', '');
}

export function monthShort(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(parseISODate(iso)).replace('.', '');
}

/** "2026-12" -> "Dezembro de 2026" */
export function monthLabel(month: string): string {
  return capitalize(
    new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(parseISODate(`${month}-01`)),
  );
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

/** Segunda-feira da semana de uma data. */
export function weekStart(iso: string): string {
  const d = parseISODate(iso);
  return addDays(iso, -((d.getDay() + 6) % 7));
}

export type PeriodKind = 'month' | 'quarter' | 'semester' | 'year' | 'custom';

export interface Period {
  kind: PeriodKind;
  /** Primeiro e último dia, inclusive (AAAA-MM-DD). */
  from: string;
  to: string;
  label: string;
  /** Usado no nome do arquivo exportado. */
  slug: string;
}

export const periodMonths = { month: 1, quarter: 3, semester: 6, year: 12 } as const;

/** Período de calendário (mês, trimestre, semestre ou ano) que contém o mês `anchor` (AAAA-MM). */
export function periodFor(kind: Exclude<PeriodKind, 'custom'>, anchor: string): Period {
  const [y, m] = anchor.split('-').map(Number);
  const n = periodMonths[kind];
  const first = Math.floor((m - 1) / n) * n + 1;
  const index = (first - 1) / n + 1;
  const from = `${y}-${pad(first)}-01`;
  const to = toISODate(new Date(y, first + n - 1, 0));
  switch (kind) {
    case 'month':
      return { kind, from, to, label: monthLabel(anchor), slug: `${y}-${pad(m)}` };
    case 'quarter':
      return { kind, from, to, label: `${index}º trimestre de ${y}`, slug: `${y}-t${index}` };
    case 'semester':
      return { kind, from, to, label: `${index}º semestre de ${y}`, slug: `${y}-s${index}` };
    case 'year':
      return { kind, from, to, label: `Ano de ${y}`, slug: `${y}` };
  }
}

export function customPeriod(from: string, to: string): Period {
  return {
    kind: 'custom',
    from,
    to,
    label: `${formatDateShort(from)} a ${formatDateShort(to)}`,
    slug: `${from}-a-${to}`,
  };
}

/** Dois intervalos do mesmo dia se cruzam? Trata virada de dia como fim depois das 24h. */
export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const a0 = toMinutes(aStart);
  const a1 = a0 + durationMinutes(aStart, aEnd);
  const b0 = toMinutes(bStart);
  const b1 = b0 + durationMinutes(bStart, bEnd);
  return a0 < b1 && b0 < a1;
}
