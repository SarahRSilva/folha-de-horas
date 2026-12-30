import { useState, type FormEvent } from 'react';
import { actions, useStore } from '../lib/store';
import { durationMinutes, formatClock, formatDuration, isClock, overlaps, toMinutes } from '../lib/time';
import type { Entry } from '../lib/types';
import { Button, TextField } from './ui';

interface Props {
  /** Dia sugerido para um lançamento novo. */
  date: string;
  editing: Entry | null;
  onSaved: (entry: { date: string }) => void;
  onCancel: () => void;
}

type Errors = Partial<Record<'date' | 'start' | 'end', string>>;

export function EntryForm({ date, editing, onSaved, onCancel }: Props) {
  const { entries } = useStore();
  const [form, setForm] = useState({
    date: editing?.date ?? date,
    start: editing?.start ?? '',
    end: editing?.end ?? '',
  });
  const [errors, setErrors] = useState<Errors>({});

  const update = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const ready = isClock(form.start) && isClock(form.end) && form.start !== form.end;
  const crossesMidnight = ready && toMinutes(form.end) < toMinutes(form.start);

  function validate(): Errors {
    const next: Errors = {};
    if (!form.date) next.date = 'Informe o dia do trabalho.';
    if (!isClock(form.start)) next.start = 'Informe a hora de início, como 09:00.';
    if (!isClock(form.end)) next.end = 'Informe a hora de fim, como 18:00.';
    else if (form.start === form.end) next.end = 'O fim precisa ser diferente do início.';

    if (!next.date && !next.start && !next.end) {
      const clash = entries.find(
        (e) => e.id !== editing?.id && e.date === form.date && overlaps(form.start, form.end, e.start, e.end),
      );
      if (clash) {
        next.end = `Este horário cruza com o lançamento das ${formatClock(clash.start)} às ${formatClock(clash.end)}. Ajuste o início ou o fim.`;
      }
    }
    return next;
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    actions.saveEntry({ ...form, id: editing?.id });
    onSaved({ date: form.date });
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <p className="legend">
        Campos com <span className="field__required">*</span> são obrigatórios.
      </p>
      <TextField
        label="Dia"
        type="date"
        required
        short
        value={form.date}
        onChange={(e) => update({ date: e.target.value })}
        error={errors.date}
      />
      <div className="field-row">
        <TextField
          label="Início"
          type="time"
          required
          value={form.start}
          onChange={(e) => update({ start: e.target.value })}
          error={errors.start}
        />
        <TextField
          label="Fim"
          type="time"
          required
          value={form.end}
          onChange={(e) => update({ end: e.target.value })}
          error={errors.end}
          help={
            ready
              ? `Duração: ${formatDuration(durationMinutes(form.start, form.end))}${crossesMidnight ? ', terminando no dia seguinte.' : '.'}`
              : undefined
          }
        />
      </div>
      <div className="actions">
        <Button type="submit">{editing ? 'Salvar alterações' : 'Salvar lançamento'}</Button>
        {editing && (
          <Button variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
