// Utilidades de tempo do dia operacional (minutos desde 00:00).

export function minutesToClock(min: number): string {
  // Guarda: entrada não-finita (NaN/Infinity) virava "NaN:NaN" na tela.
  const safe = Number.isFinite(min) ? min : 0;
  const h = Math.floor(safe / 60) % 24;
  const m = Math.floor(safe % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function clockToMinutes(clock: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(clock.trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Fração do dia operacional decorrida (0..1), travada nos limites. */
export function dayProgress(timeMin: number, startMin: number, endMin: number): number {
  if (endMin <= startMin) return 0;
  if (!Number.isFinite(timeMin)) return 0;
  return Math.min(1, Math.max(0, (timeMin - startMin) / (endMin - startMin)));
}

/** Duração legível em pt-BR, ex.: "1 h 25 min". */
export function formatDuration(min: number): string {
  const rounded = Number.isFinite(min) ? Math.max(0, Math.round(min)) : 0;
  if (rounded < 60) return `${rounded} min`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
