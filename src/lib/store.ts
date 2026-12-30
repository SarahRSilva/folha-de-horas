import { useSyncExternalStore } from 'react';
import type { Entry, Settings, State } from './types';
import { clockFromDate, toISODate } from './time';

const KEY = 'folha-de-horas:v1';

const empty: State = {
  entries: [],
  timer: null,
  settings: { name: '', role: '' },
};

function normalize(raw: unknown): State {
  const data = (raw ?? {}) as Partial<State>;
  return {
    entries: Array.isArray(data.entries)
      ? data.entries.map(({ id, date, start, end }) => ({ id, date, start, end }))
      : [],
    timer: data.timer ? { startedAt: data.timer.startedAt } : null,
    settings: { name: data.settings?.name ?? '', role: data.settings?.role ?? '' },
  };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? normalize(JSON.parse(raw)) : empty;
  } catch {
    return empty;
  }
}

let state: State = load();
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Armazenamento cheio ou bloqueado: o estado segue em memória nesta sessão.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Mantém duas abas abertas em sincronia.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = load();
    listeners.forEach((l) => l());
  }
});

export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}

const id = () => crypto.randomUUID();

export const actions = {
  saveEntry(entry: Omit<Entry, 'id'> & { id?: string }) {
    const full: Entry = { ...entry, id: entry.id ?? id() };
    const exists = state.entries.some((e) => e.id === full.id);
    set({
      ...state,
      entries: exists ? state.entries.map((e) => (e.id === full.id ? full : e)) : [...state.entries, full],
    });
  },
  removeEntry(entryId: string) {
    set({ ...state, entries: state.entries.filter((e) => e.id !== entryId) });
  },
  saveSettings(settings: Settings) {
    set({ ...state, settings });
  },
  startTimer() {
    set({ ...state, timer: { startedAt: Date.now() } });
  },
  cancelTimer() {
    set({ ...state, timer: null });
  },
  /** Encerra o cronômetro e grava o lançamento. Devolve false se durou menos de 1 minuto. */
  stopTimer(): boolean {
    const timer = state.timer;
    if (!timer) return false;
    const started = new Date(timer.startedAt);
    const start = clockFromDate(started);
    const end = clockFromDate(new Date());
    const tooShort = Date.now() - timer.startedAt < 60_000 || start === end;
    if (tooShort) {
      set({ ...state, timer: null });
      return false;
    }
    set({
      ...state,
      timer: null,
      entries: [...state.entries, { id: id(), date: toISODate(started), start, end }],
    });
    return true;
  },
  exportBackup(): string {
    return JSON.stringify({ app: 'folha-de-horas', version: 1, exportedAt: new Date().toISOString(), data: state }, null, 2);
  },
  /** Substitui todos os dados pelo conteúdo do backup. Lança erro se o arquivo não servir. */
  importBackup(json: string): State {
    const parsed = JSON.parse(json);
    if (parsed?.app !== 'folha-de-horas' || !parsed.data) {
      throw new Error('Arquivo não reconhecido');
    }
    set(normalize(parsed.data));
    return state;
  },
};
