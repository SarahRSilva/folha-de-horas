import { useEffect } from 'react';
import { Icon, Status } from './components/ui';
import { useNow, useRoute, type Route } from './lib/hooks';
import { useStore } from './lib/store';
import { formatElapsed } from './lib/time';
import { Hoje } from './pages/Hoje';
import { Relatorios } from './pages/Relatorios';
import { Ajustes } from './pages/Ajustes';

const nav: { route: Route; label: string }[] = [
  { route: 'hoje', label: 'Hoje' },
  { route: 'relatorios', label: 'Relatórios' },
  { route: 'ajustes', label: 'Ajustes' },
];

export function App() {
  const route = useRoute();
  const { timer } = useStore();
  const now = useNow(timer != null);
  const elapsed = timer ? formatElapsed(now - timer.startedAt) : null;

  useEffect(() => {
    document.title = elapsed ? `${elapsed} · Folha de Horas` : 'Folha de Horas';
  }, [elapsed]);

  return (
    <>
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>
      <header className="app-header">
        <div className="container app-header__inner">
          <a className="brand" href="#/hoje">
            <span className="brand__mark">
              <Icon name="clock" size={28} />
            </span>
            <span>
              <span className="brand__kicker overline">Controle</span>
              <span className="brand__name">Folha de Horas</span>
            </span>
          </a>
          <nav className="nav" aria-label="Principal">
            {nav.map((item) => (
              <a key={item.route} href={`#/${item.route}`} aria-current={route === item.route ? 'page' : undefined}>
                {item.label}
              </a>
            ))}
          </nav>
          {elapsed && (
            <a className="header-timer" href="#/hoje">
              <Status active>
                <span className="sr-only">Cronômetro em andamento:</span>
              </Status>
              {elapsed}
            </a>
          )}
        </div>
      </header>

      <main id="conteudo">
        <div className="container">
          {route === 'hoje' && <Hoje />}
          {route === 'relatorios' && <Relatorios />}
          {route === 'ajustes' && <Ajustes />}
        </div>
      </main>

      <footer className="app-footer">
        <div className="container app-footer__inner">
          <p>Suas horas ficam salvas só neste navegador.</p>
          <a className="link" href="#/ajustes">
            Fazer cópia de segurança
          </a>
        </div>
      </footer>
    </>
  );
}
