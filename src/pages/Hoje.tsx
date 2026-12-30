import { useRef, useState } from 'react';
import { EntryForm } from '../components/EntryForm';
import { TimerPanel } from '../components/TimerPanel';
import { Button, Chip, Icon, SectionHeader } from '../components/ui';
import { useNow } from '../lib/hooks';
import { actions, useStore } from '../lib/store';
import {
  addDays,
  durationMinutes,
  formatClock,
  formatDateLong,
  formatDuration,
  monthLabel,
  todayISO,
  weekdayLong,
  weekStart,
} from '../lib/time';
import type { Entry } from '../lib/types';

export function Hoje() {
  const { entries, timer } = useStore();
  const now = useNow(timer != null);
  const today = todayISO();
  const [date, setDate] = useState(today);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [formKey, setFormKey] = useState(0);
  const formRef = useRef<HTMLDivElement>(null);

  const isToday = date === today;
  const month = date.slice(0, 7);
  const weekFrom = weekStart(date);
  const weekTo = addDays(weekFrom, 6);
  const dayEntries = entries.filter((e) => e.date === date).sort((a, b) => a.start.localeCompare(b.start));
  const sum = (list: Entry[]) => list.reduce((total, e) => total + durationMinutes(e.start, e.end), 0);

  // O cronômetro em andamento já conta nos totais do período em que hoje cai.
  const running = timer ? Math.floor((now - timer.startedAt) / 60_000) : 0;
  const dayMinutes = sum(dayEntries) + (isToday ? running : 0);
  const weekMinutes =
    sum(entries.filter((e) => e.date >= weekFrom && e.date <= weekTo)) +
    (today >= weekFrom && today <= weekTo ? running : 0);
  const monthMinutes =
    sum(entries.filter((e) => e.date.startsWith(month))) + (today.startsWith(month) ? running : 0);

  function resetForm() {
    setEditing(null);
    setFormKey((k) => k + 1);
  }

  function edit(entry: Entry) {
    setEditing(entry);
    setFormKey((k) => k + 1);
    setMessage('');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="stack-lg">
      <header className="page-header">
        <h1 className="display-xl">{isToday ? 'Hoje' : weekdayLong(date)}</h1>
        <p className="body-lg">
          {isToday ? `${weekdayLong(date)}, ${formatDateLong(date)}` : formatDateLong(date)}
        </p>
        <div className="page-header__nav">
          <Button variant="outline" iconBefore="arrow-left" onClick={() => setDate(addDays(date, -1))}>
            Dia anterior
          </Button>
          <Button variant="outline" icon="arrow-right" onClick={() => setDate(addDays(date, 1))}>
            Próximo dia
          </Button>
          {!isToday && (
            <button type="button" className="link" onClick={() => setDate(today)}>
              Voltar para hoje
            </button>
          )}
        </div>
      </header>

      <div className="grid-2">
        <TimerPanel
          onStopped={(saved) => {
            setDate(todayISO());
            setMessage(saved ? 'Lançamento salvo pelo cronômetro.' : 'Menos de um minuto: nada foi lançado.');
          }}
        />
        <div className="panel-dark indicators">
          <div className="indicator">
            <p className="indicador">{formatDuration(dayMinutes)}</p>
            <p className="indicator__label">{isToday ? 'Hoje' : 'Neste dia'}</p>
            <p className="indicator__note">
              {isToday && timer ? 'Contando o cronômetro em andamento' : formatDateLong(date)}
            </p>
          </div>
          <div className="indicator">
            <p className="indicador">{formatDuration(weekMinutes)}</p>
            <p className="indicator__label">Na semana</p>
            <p className="indicator__note">
              {formatDateLong(weekFrom).replace(/ de \d{4}$/, '')} a {formatDateLong(weekTo).replace(/ de \d{4}$/, '')}
            </p>
          </div>
          <div className="indicator">
            <p className="indicador">{formatDuration(monthMinutes)}</p>
            <p className="indicator__label">No mês</p>
            <p className="indicator__note">{monthLabel(month)}</p>
          </div>
        </div>
      </div>

      <section>
        <SectionHeader
          title="Lançamentos do dia"
          kicker={formatDateLong(date)}
          action={
            <a className="link link--arrow" href="#/relatorios">
              Ver relatórios <Icon name="arrow-right" size={18} />
            </a>
          }
        />
        <div role="status" aria-live="polite" style={{ marginBottom: message ? 'var(--smt-space-2)' : 0 }}>
          {message && (
            <Chip tone="verde">
              <Icon name="check" size={12} /> {message}
            </Chip>
          )}
        </div>
        {dayEntries.length === 0 ? (
          <p className="empty">Nenhuma hora lançada neste dia. Use o cronômetro ou o formulário abaixo.</p>
        ) : (
          <ul className="list">
            {dayEntries.map((entry) => (
              <li key={entry.id} className="row">
                <p className="heading-sm">
                  {formatClock(entry.start)} às {formatClock(entry.end)}
                </p>
                <div className="entry__side">
                  <span className="entry__duration">{formatDuration(durationMinutes(entry.start, entry.end))}</span>
                  <span className="entry__actions">
                    {confirming === entry.id ? (
                      <>
                        <button
                          type="button"
                          className="link"
                          onClick={() => {
                            actions.removeEntry(entry.id);
                            setConfirming(null);
                            if (editing?.id === entry.id) resetForm();
                            setMessage('Lançamento excluído.');
                          }}
                        >
                          Confirmar exclusão
                        </button>
                        <button type="button" className="link" onClick={() => setConfirming(null)}>
                          Manter
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="link" onClick={() => edit(entry)}>
                          Editar
                        </button>
                        <button type="button" className="link" onClick={() => setConfirming(entry.id)}>
                          Excluir
                        </button>
                      </>
                    )}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section ref={formRef} style={{ scrollMarginTop: 'var(--smt-space-3)' }}>
        <SectionHeader
          title={editing ? 'Editar lançamento' : 'Lançar horas à mão'}
          kicker={editing ? undefined : 'Para um período que você não cronometrou'}
        />
        <EntryForm
          key={`${formKey}-${date}`}
          date={date}
          editing={editing}
          onCancel={resetForm}
          onSaved={(saved) => {
            setMessage(editing ? 'Alterações salvas.' : 'Lançamento salvo.');
            setDate(saved.date);
            resetForm();
          }}
        />
      </section>
    </div>
  );
}
