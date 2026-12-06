// Controle de tempo: rebobina o dia, pausa, retoma e acelera a operação.
// Rebobinar reconstrói o estado do zero (determinístico) — nada de fantasma.
import { DAY_END_MIN, DAY_START_MIN } from '../lib/data';
import { minutesToClock } from '../lib/time';

export default function TimeScrubber({
  timeMin,
  playing,
  speed,
  onTimeChange,
  onPlayPause,
  onSpeedChange,
  onReset,
}: {
  timeMin: number;
  playing: boolean;
  speed: number;
  onTimeChange: (t: number) => void;
  onPlayPause: () => void;
  onSpeedChange: (s: number) => void;
  onReset: () => void;
}) {
  return (
    <div className="scrubber" role="group" aria-label="Controle de tempo da operação">
      <button type="button" onClick={onPlayPause} aria-label={playing ? 'Pausar simulação' : 'Reproduzir simulação'}>
        {playing ? '⏸ Pausar' : '▶ Reproduzir'}
      </button>
      <button type="button" onClick={onReset}>↺ Recomeçar o dia</button>
      <label>
        Horário
        <input
          type="range"
          min={DAY_START_MIN}
          max={DAY_END_MIN}
          step={5}
          value={timeMin}
          onChange={(e) => onTimeChange(Number(e.target.value))}
          aria-valuetext={minutesToClock(timeMin)}
        />
      </label>
      <output aria-live="polite">{minutesToClock(timeMin)}</output>
      <label>
        Velocidade
        <select value={speed} onChange={(e) => onSpeedChange(Number(e.target.value))} aria-label="Velocidade da simulação">
          <option value={1}>1× (1 min/s)</option>
          <option value={4}>4×</option>
          <option value={16}>16×</option>
        </select>
      </label>
    </div>
  );
}
