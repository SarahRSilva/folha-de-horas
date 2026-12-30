import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Button, Chip, Icon, SectionHeader, TextField } from '../components/ui';
import { actions, useStore } from '../lib/store';
import { todayISO } from '../lib/time';

export function Ajustes() {
  const { settings, entries } = useStore();
  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState<{ name: string; json: string } | null>(null);
  const [backupMessage, setBackupMessage] = useState('');
  const [backupError, setBackupError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    actions.saveSettings({ name: form.name.trim(), role: form.role.trim() });
    setSaved(true);
  }

  function downloadBackup() {
    const blob = new Blob([actions.exportBackup()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `folha-de-horas-backup-${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupError('');
    setBackupMessage('Cópia de segurança baixada.');
  }

  async function chooseFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupMessage('');
    setBackupError('');
    setPending({ name: file.name, json: await file.text() });
  }

  function restore() {
    if (!pending) return;
    try {
      setForm(actions.importBackup(pending.json).settings);
      setSaved(false);
      setBackupMessage('Dados restaurados.');
    } catch {
      setBackupError('Este arquivo não é uma cópia de segurança da Folha de Horas. Escolha o arquivo .json baixado aqui.');
    }
    setPending(null);
  }

  return (
    <div className="stack-lg">
      <header className="page-header">
        <h1 className="display-xl">Ajustes</h1>
        <p className="body-lg">Seu nome nos relatórios e a cópia de segurança das horas.</p>
      </header>

      <section>
        <SectionHeader title="Identificação" kicker="Opcional. Sai no cabeçalho do PDF e do XLSX" />
        <form className="form" onSubmit={submit} style={{ maxWidth: 548 }}>
          <TextField
            label="Nome"
            autoComplete="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <TextField
            label="Função"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          />
          <div className="actions">
            <Button type="submit">Salvar</Button>
            <span role="status" aria-live="polite">
              {saved && (
                <Chip tone="verde">
                  <Icon name="check" size={12} /> Dados salvos
                </Chip>
              )}
            </span>
          </div>
        </form>
      </section>

      <section>
        <SectionHeader
          title="Cópia de segurança"
          kicker={entries.length === 1 ? '1 lançamento' : `${entries.length} lançamentos`}
        />
        <div className="form">
          <p style={{ maxWidth: 660 }}>
            As horas ficam guardadas neste navegador. Limpar os dados de navegação apaga tudo, então baixe uma
            cópia de tempos em tempos. O mesmo arquivo serve para levar seus dados a outro computador.
          </p>
          <div className="export__buttons">
            <Button variant="outline" iconBefore="download" onClick={downloadBackup}>
              Baixar cópia de segurança
            </Button>
            <Button variant="outline" iconBefore="upload" onClick={() => fileRef.current?.click()}>
              Restaurar de um arquivo
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={chooseFile} />
          </div>
          {pending && (
            <div className="alert">
              <span>
                Restaurar <strong>{pending.name}</strong> substitui todos os dados atuais deste navegador.
              </span>
              <button type="button" className="link" onClick={restore}>
                Substituir e restaurar
              </button>
              <button type="button" className="link" onClick={() => setPending(null)}>
                Cancelar
              </button>
            </div>
          )}
          <div role="status" aria-live="polite">
            {backupMessage && (
              <Chip tone="verde">
                <Icon name="check" size={12} /> {backupMessage}
              </Chip>
            )}
            {backupError && (
              <p className="field__error">
                <Icon name="alert" size={16} />
                {backupError}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
