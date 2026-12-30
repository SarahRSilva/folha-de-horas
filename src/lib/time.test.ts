import { describe, expect, it } from 'vitest';
import { buildReport, reportFileName } from './report';
import {
  addDays,
  addMonths,
  customPeriod,
  durationMinutes,
  formatClockTotal,
  formatDuration,
  monthLabel,
  overlaps,
  periodFor,
  weekStart,
} from './time';

describe('tempo', () => {
  it('calcula a duração dentro do dia e na virada de meia-noite', () => {
    expect(durationMinutes('09:00', '12:30')).toBe(210);
    expect(durationMinutes('22:00', '01:15')).toBe(195);
    expect(durationMinutes('09:00', '09:00')).toBe(0);
    expect(durationMinutes('9h', '10:00')).toBe(0);
  });

  it('formata durações e totais acima de 24 horas', () => {
    expect(formatDuration(450)).toBe('7h30');
    expect(formatDuration(5)).toBe('0h05');
    expect(formatClockTotal(9750)).toBe('162:30');
  });

  it('anda por dias e meses sem escorregar de fuso', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
    expect(monthLabel('2026-12')).toBe('Dezembro de 2026');
  });

  it('acha a segunda-feira da semana', () => {
    expect(weekStart('2026-12-30')).toBe('2026-12-28'); // quarta
    expect(weekStart('2026-12-28')).toBe('2026-12-28'); // segunda
    expect(weekStart('2027-01-03')).toBe('2026-12-28'); // domingo
  });

  it('detecta lançamentos que se cruzam', () => {
    expect(overlaps('09:00', '12:00', '11:00', '13:00')).toBe(true);
    expect(overlaps('09:00', '12:00', '12:00', '13:00')).toBe(false);
    expect(overlaps('22:00', '01:00', '23:00', '23:30')).toBe(true);
  });
});

describe('períodos', () => {
  it('monta mês, trimestre, semestre e ano de calendário', () => {
    expect(periodFor('month', '2026-02')).toMatchObject({ from: '2026-02-01', to: '2026-02-28', slug: '2026-02' });
    expect(periodFor('quarter', '2026-12')).toMatchObject({
      from: '2026-10-01',
      to: '2026-12-31',
      label: '4º trimestre de 2026',
      slug: '2026-t4',
    });
    expect(periodFor('quarter', '2026-05')).toMatchObject({ from: '2026-04-01', to: '2026-06-30', slug: '2026-t2' });
    expect(periodFor('semester', '2026-06')).toMatchObject({
      from: '2026-01-01',
      to: '2026-06-30',
      label: '1º semestre de 2026',
    });
    expect(periodFor('semester', '2026-07')).toMatchObject({ from: '2026-07-01', to: '2026-12-31', slug: '2026-s2' });
    expect(periodFor('year', '2026-08')).toMatchObject({ from: '2026-01-01', to: '2026-12-31', slug: '2026' });
  });
});

describe('relatório', () => {
  const entries = [
    { id: '2', date: '2026-12-02', start: '14:00', end: '18:00' },
    { id: '1', date: '2026-12-02', start: '09:00', end: '12:30' },
    { id: '3', date: '2026-12-03', start: '09:00', end: '10:00' },
    { id: '4', date: '2026-11-30', start: '09:00', end: '10:00' },
    { id: '5', date: '2026-06-10', start: '09:00', end: '11:00' },
  ];

  it('filtra o mês, ordena e soma', () => {
    const report = buildReport(entries, periodFor('month', '2026-12'));
    expect(report.rows.map((r) => r.entry.id)).toEqual(['1', '2', '3']);
    expect(report.totalMinutes).toBe(510);
    expect(report.daysWorked).toBe(2);
    expect(report.months).toHaveLength(1);
    expect(reportFileName(report, 'pdf')).toBe('horas-2026-12.pdf');
  });

  it('agrupa por mês em períodos maiores', () => {
    const quarter = buildReport(entries, periodFor('quarter', '2026-12'));
    expect(quarter.months.map((m) => [m.month, m.minutes, m.daysWorked])).toEqual([
      ['2026-11', 60, 1],
      ['2026-12', 510, 2],
    ]);
    const year = buildReport(entries, periodFor('year', '2026-01'));
    expect(year.totalMinutes).toBe(690);
    expect(year.months).toHaveLength(3);
    expect(reportFileName(year, 'xlsx')).toBe('horas-2026.xlsx');
  });

  it('aceita um intervalo qualquer, com as pontas incluídas', () => {
    const report = buildReport(entries, customPeriod('2026-11-30', '2026-12-02'));
    expect(report.rows.map((r) => r.entry.id)).toEqual(['4', '1', '2']);
    expect(reportFileName(report, 'pdf')).toBe('horas-2026-11-30-a-2026-12-02.pdf');
  });
});
