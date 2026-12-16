/**
 * Pausa activa: tras un rato seguido estudiando, la mascota propone
 * levantarse y estirarse. El reloj empieza al abrir la app y vuelve a cero
 * tras cada pausa, o si la app ha estado cerrada o en segundo plano un rato.
 */

export const BREAK_AFTER_MS = 15 * 60_000;
/** Fuera de la app este tiempo ya cuenta como descanso. */
const AWAY_MS = 5 * 60_000;

let since = Date.now();
let hiddenAt: number | null = null;

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') hiddenAt = Date.now();
    else if (hiddenAt !== null) {
      if (Date.now() - hiddenAt >= AWAY_MS) since = Date.now();
      hiddenAt = null;
    }
  });
}

export function breakDue(now = Date.now()): boolean {
  return now - since >= BREAK_AFTER_MS;
}

export function tookBreak(now = Date.now()): void {
  since = now;
}
