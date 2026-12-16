import type { Cards } from '../../../../core/srs';
import { progressSaved } from '../../../../storage/changes';
import { mergeCards, unionDays } from '../../../../storage/merge';

/** Progreso de las tablas de multiplicar, guardado aparte (como el carillón). */

/** Escribir el resultado con el teclado, o girar la tarjeta y decir si se sabía. */
export type Mode = 'type' | 'flip';

export interface Progress {
  version: 1;
  /** Una tarjeta por operación (`7x8`), con su caja de Leitner. */
  facts: Cards;
  /** Días (dayNumber) en los que se ha practicado. */
  studyDays: number[];
  /** Mejor racha de aciertos seguidos (el récord a batir). */
  best: number;
  prefs: { mode: Mode };
}

export const STORAGE_KEY = 'tablas:v1';

export function emptyProgress(): Progress {
  return { version: 1, facts: {}, studyDays: [], best: 0, prefs: { mode: 'type' } };
}

export function loadProgress(): Progress {
  try {
    return parseProgress(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return emptyProgress();
  }
}

/** Lee lo guardado; si falta o está estropeado, empieza de cero sin fallar. */
export function parseProgress(raw: string | null): Progress {
  const empty = emptyProgress();
  try {
    if (!raw) return empty;
    const saved = JSON.parse(raw) as Partial<Progress>;
    if (saved.version !== 1) return empty;
    const mode = saved.prefs?.mode === 'flip' ? 'flip' : 'type';
    return {
      version: 1,
      facts: saved.facts && typeof saved.facts === 'object' ? saved.facts : {},
      studyDays: Array.isArray(saved.studyDays) ? saved.studyDays : [],
      best: typeof saved.best === 'number' ? saved.best : 0,
      prefs: { mode },
    };
  } catch {
    return empty;
  }
}

export function saveProgress(progress: Progress): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    progressSaved();
    return true;
  } catch {
    return false;
  }
}

/** Fusiona el progreso de dos dispositivos: de cada tarjeta, la repasada más tarde. */
export function mergeProgress(local: Progress, remote: Progress): Progress {
  return {
    version: 1,
    facts: mergeCards(local.facts, remote.facts),
    studyDays: unionDays(local.studyDays, remote.studyDays),
    best: Math.max(local.best, remote.best),
    // Preferencias de este dispositivo; si aún no ha practicado, las de la cuenta.
    prefs: local.studyDays.length === 0 ? remote.prefs : local.prefs,
  };
}
