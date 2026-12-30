import { useNow } from '../lib/hooks';
import { actions, useStore } from '../lib/store';
import { clockFromDate, formatClock, formatElapsed } from '../lib/time';
import { Button, Status } from './ui';

export function TimerPanel({ onStopped }: { onStopped: (saved: boolean) => void }) {
  const { timer } = useStore();
  const now = useNow(timer != null);
  const running = timer != null;

  return (
    <div className="panel timer">
      <Status active={running}>
        {running
          ? `Em andamento desde ${formatClock(clockFromDate(new Date(timer.startedAt)))}`
          : 'Cronômetro parado'}
      </Status>
      <p className="timer__clock" role="timer" aria-label="Tempo decorrido">
        {formatElapsed(running ? now - timer.startedAt : 0)}
      </p>
      <div className="actions">
        {running ? (
          <>
            <Button iconBefore="stop" onClick={() => onStopped(actions.stopTimer())}>
              Parar e salvar
            </Button>
            <button type="button" className="link" onClick={() => actions.cancelTimer()}>
              Descartar
            </button>
          </>
        ) : (
          <Button iconBefore="play" onClick={() => actions.startTimer()}>
            Iniciar
          </Button>
        )}
      </div>
    </div>
  );
}
