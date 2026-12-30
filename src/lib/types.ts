export interface Entry {
  id: string;
  /** AAAA-MM-DD, no fuso local. */
  date: string;
  /** HH:MM */
  start: string;
  /** HH:MM. Se for menor que o início, o lançamento virou a meia-noite. */
  end: string;
}

export interface Timer {
  /** Epoch em milissegundos. */
  startedAt: number;
}

/** Opcionais; saem no cabeçalho dos arquivos exportados. */
export interface Settings {
  name: string;
  role: string;
}

export interface State {
  entries: Entry[];
  timer: Timer | null;
  settings: Settings;
}
