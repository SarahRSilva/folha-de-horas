import { useMemo, useState } from 'react';
import { Button, Chip, Icon, SectionHeader, TextField } from '../components/ui';
import { buildReport, reportFileName } from '../lib/report';
import { useStore } from '../lib/store';
import {
  addMonths,
  customPeriod,
  formatClock,
  formatDateShort,
  formatDuration,
  monthShort,
  periodFor,
  periodMonths,
  todayISO,
  weekdayShort,
  type PeriodKind,
} from '../lib/time';

type Format = 'pdf' | 'xlsx';

const kinds: { kind: PeriodKind; label: string }[] = [
  { kind: 'month', label: 'Mês' },
  { kind: 'quarter', label: '3 meses' },
  { kind: 'semester', label: '6 meses' },
  { kind: 'year', label: 'Ano' },
  { kind: 'custom', label: 'Outro período' },
];

export function Relatorios() {
  const { entries, settings } = useStore();
  const today = todayISO();
  const currentMonth = today.slice(0, 7);
  const [kind, setKind] = useState<PeriodKind>('month');
  const [anchor, setAnchor] = useState(currentMonth);
  const [from, setFrom] = useState(`${currentMonth}-01`);
  const [to, setTo] = useState(today);
  const [busy, setBusy] = useState<Format | null>(null);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');

  const rangeError =
    kind !== 'custom'
      ? undefined
      : !from || !to
        ? 'Informe as duas datas do período.'
        : from > to
          ? 'A data final precisa ser igual ou posterior à inicial.'
          : undefined;

  const period = useMemo(
    () => (kind === 'custom' ? customPeriod(from || today, to || today) : periodFor(kind, anchor)),
    [kind, anchor, from, to, today],
  );
  const report = useMemo(() => buildReport(rangeError ? [] : entries, period), [entries, period, rangeError]);
  const average = report.daysWorked ? Math.round(report.totalMinutes / report.daysWorked) : 0;
  const empty = report.rows.length === 0;
  const byMonth = report.months.length > 1;
  const isCurrent = kind !== 'custom' && period.from <= today && today <= period.to;

  function choose(next: PeriodKind) {
    setKind(next);
    setDone('');
    setError('');
  }

  function shift(delta: number) {
    if (kind !== 'custom') setAnchor(addMonths(anchor, delta * periodMonths[kind]));
    setDone('');
  }

  async function download(format: Format) {
    setBusy(format);
    setDone('');
    setError('');
    try {
      if (format === 'pdf') {
        const { downloadPdf } = await import('../lib/exportPdf');
        await downloadPdf(report, settings);
      } else {
        const { downloadXlsx } = await import('../lib/exportXlsx');
        await downloadXlsx(report, settings);
      }
      setDone(`Arquivo gerado: ${reportFileName(report, format)}`);
    } catch {
      setError('Não foi possível gerar o arquivo. Recarregue a página e tente de novo.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack-lg">
      <header className="page-header">
        <h1 className="display-xl">{kind === 'custom' ? 'Outro período' : period.label}</h1>
        <p className="body-lg">
          {formatDateShort(period.from)} a {formatDateShort(period.to)}
        </p>
      </header>

      <div className="stack">
        <div className="tabs" role="group" aria-label="Tamanho do período">
          {kinds.map((k) => (
            <button
              key={k.kind}
              type="button"
              className="tab"
              aria-pressed={kind === k.kind}
              onClick={() => choose(k.kind)}
            >
              {k.label}
            </button>
          ))}
        </div>

        {kind === 'custom' ? (
          <div className="field-row">
            <TextField label="De" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <TextField
              label="Até"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              error={rangeError}
            />
          </div>
        ) : (
          <div className="page-header__nav" style={{ marginTop: 0 }}>
            <Button variant="outline" iconBefore="arrow-left" onClick={() => shift(-1)}>
              Anterior
            </Button>
            <Button variant="outline" icon="arrow-right" onClick={() => shift(1)}>
              Próximo
            </Button>
            {!isCurrent && (
              <button type="button" className="link" onClick={() => setAnchor(currentMonth)}>
                Voltar para o período atual
              </button>
            )}
          </div>
        )}
      </div>

      <div className="panel-dark indicators indicators--row">
        <div className="indicator">
          <p className="indicador">{formatDuration(report.totalMinutes)}</p>
          <p className="indicator__label">Total de horas</p>
          <p className="indicator__note">{period.label}</p>
        </div>
        <div className="indicator">
          <p className="indicador">{report.daysWorked}</p>
          <p className="indicator__label">{report.daysWorked === 1 ? 'Dia trabalhado' : 'Dias trabalhados'}</p>
          <p className="indicator__note">
            {report.rows.length === 1 ? '1 lançamento' : `${report.rows.length} lançamentos`}
          </p>
        </div>
        <div className="indicator">
          <p className="indicador">{formatDuration(average)}</p>
          <p className="indicator__label">Média por dia</p>
          <p className="indicator__note">Nos dias com lançamento</p>
        </div>
      </div>

      <section>
        <SectionHeader title="Exportar" kicker="As horas deste período em um arquivo" />
        <div className="export">
          <div className="export__buttons">
            <Button iconBefore="download" disabled={empty || busy != null} onClick={() => download('pdf')}>
              {busy === 'pdf' ? 'Gerando PDF' : 'Baixar PDF'}
            </Button>
            <Button
              variant="outline"
              iconBefore="download"
              disabled={empty || busy != null}
              onClick={() => download('xlsx')}
            >
              {busy === 'xlsx' ? 'Gerando XLSX' : 'Baixar XLSX'}
            </Button>
          </div>
          <div role="status" aria-live="polite">
            {empty && !rangeError && <p className="field__help">Não há lançamentos neste período.</p>}
            {done && (
              <Chip tone="verde">
                <Icon name="check" size={12} /> {done}
              </Chip>
            )}
            {error && (
              <p className="field__error">
                <Icon name="alert" size={16} />
                {error}
              </p>
            )}
          </div>
        </div>
      </section>

      {byMonth ? (
        <section>
          <SectionHeader title="Por mês" kicker={period.label} />
          <ul className="list">
            {report.months.map((m) => (
              <li key={m.month} className="row">
                <div>
                  <p className="heading-sm">{m.label}</p>
                  <p className="row__meta">
                    {m.daysWorked === 1 ? '1 dia trabalhado' : `${m.daysWorked} dias trabalhados`}
                  </p>
                </div>
                <div className="entry__side">
                  <span className="heading-lg">{formatDuration(m.minutes)}</span>
                  <button
                    type="button"
                    className="link"
                    style={{ fontSize: 13 }}
                    onClick={() => {
                      setAnchor(m.month);
                      choose('month');
                      window.scrollTo(0, 0);
                    }}
                  >
                    Ver os dias<span className="sr-only"> de {m.label}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section>
          <SectionHeader title="Por dia" kicker={period.label} />
          {empty ? (
            <p className="empty">Nenhuma hora lançada neste período.</p>
          ) : (
            <ul className="list">
              {report.days.map((day) => (
                <li key={day.date} className="agenda">
                  <div className="agenda__day">
                    <span className="numeral">{day.date.slice(8)}</span>
                    <span className="overline">
                      {monthShort(day.date)} · {weekdayShort(day.date)}
                    </span>
                  </div>
                  <ul className="agenda__items">
                    {day.rows.map((row) => (
                      <li key={row.entry.id} className="agenda__item">
                        <span className="entry__time">
                          {formatClock(row.entry.start)} às {formatClock(row.entry.end)}
                        </span>
                        <span className="muted">{formatDuration(row.minutes)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="entry__side">
                    <span className="heading-lg">{formatDuration(day.minutes)}</span>
                    <Chip tone="neutro">
                      {day.rows.length === 1 ? '1 lançamento' : `${day.rows.length} lançamentos`}
                    </Chip>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
