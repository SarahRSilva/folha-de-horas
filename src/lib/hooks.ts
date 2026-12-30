import { useEffect, useState } from 'react';

export type Route = 'hoje' | 'relatorios' | 'ajustes';
const routes: Route[] = ['hoje', 'relatorios', 'ajustes'];

function readRoute(): Route {
  const name = window.location.hash.replace(/^#\/?/, '') as Route;
  return routes.includes(name) ? name : 'hoje';
}

/** Navegação por hash: funciona em qualquer hospedagem estática, sem configurar rotas. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(readRoute);
  useEffect(() => {
    const onChange = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

/** Relógio que só anda enquanto `active` for verdadeiro. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}
