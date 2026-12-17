import { dayNumber } from '../../../../core/srs';
import { progressSaved } from '../../../../storage/changes';
import { unionDays } from '../../../../storage/merge';
import type { Kind } from './problem';

/** Progreso de las multiplicaciones ABN, guardado aparte (como las tablas). */

export interface Done {
  /** Cuándo se terminó (ms): sirve también de identificador al fusionar. */
  at: number;
  a: number;
  b: number;
  /** Todo bien a la primera, sin pistas. */
  perfect: boolean;
}

export interface Progress {
  version: 1;
  /** Las multiplicaciones terminadas, de la más antigua a la más nueva. */
  done: Done[];
  /** Días (dayNumber) en los que se ha practicado. */
  studyDays: number[];
  prefs: { kind: Kind };
}

export const STORAGE_KEY = 'abn:v1';
/** Como una hoja del examen: tres multiplicaciones al día. */
export const DAILY_GOAL = 3;
const KEEP = 300;

export function emptyProgress(): Progress {
  return { version: 1, done: [], studyDays: [], prefs: { kind: 'mix' } };
}

export function loadProgress(): Progress {
  try {
    return parseProgress(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return emptyProgress();
  }
}

const isDone = (d: unknown): d is Done => {
  const x = d as Done;
  return !!x && typeof x.at === 'number' && typeof x.a === 'number' && typeof x.b === 'number' && typeof x.perfect === 'boolean';
};

/** Lee lo guardado; si falta o está estropeado, empieza de cero sin fallar. */
export function parseProgress(raw: string | null): Progress {
  const empty = emptyProgress();
  try {
    if (!raw) return empty;
    const saved = JSON.parse(raw) as Partial<Progress>;
    if (saved.version !== 1) return empty;
    const kind = saved.prefs?.kind;
    return {
      version: 1,
      done: Array.isArray(saved.done) ? saved.done.filter(isDone) : [],
      studyDays: Array.isArray(saved.studyDays) ? saved.studyDays.filter((d) => typeof d === 'number') : [],
      prefs: { kind: kind === 'one' || kind === 'two' ? kind : 'mix' },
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

export function addDone(p: Progress, d: Done): Progress {
  const today = dayNumber(new Date(d.at));
  return {
    ...p,
    done: [...p.done, d].slice(-KEEP),
    studyDays: p.studyDays.includes(today) ? p.studyDays : [...p.studyDays, today],
  };
}

/** Fusiona dos dispositivos: se quedan todas las terminadas de los dos. */
export function mergeProgress(local: Progress, remote: Progress): Progress {
  const byAt = new Map<number, Done>();
  for (const d of [...remote.done, ...local.done]) byAt.set(d.at, d);
  return {
    version: 1,
    done: [...byAt.values()].sort((x, y) => x.at - y.at).slice(-KEEP),
    studyDays: unionDays(local.studyDays, remote.studyDays),
    prefs: local.studyDays.length === 0 ? remote.prefs : local.prefs,
  };
}

export function doneToday(p: Progress, today = dayNumber()): number {
  return p.done.filter((d) => dayNumber(new Date(d.at)) === today).length;
}

/** Cuántas de las 10 últimas salieron perfectas: es su «% aprendido». */
export function lastTenPerfect(p: Progress): number {
  return p.done.slice(-10).filter((d) => d.perfect).length;
}

/** Mejor racha de perfectas seguidas. */
export function bestStreak(p: Progress): number {
  let best = 0;
  let run = 0;
  for (const d of p.done) {
    run = d.perfect ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
