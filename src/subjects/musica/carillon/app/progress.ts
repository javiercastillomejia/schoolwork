import { progressSaved } from '../../../../storage/changes';
import { unionDays, unionList } from '../../../../storage/merge';

/** Progreso del carillón, guardado aparte (como los verbos). */

export type Mode = 'free' | 'song';
/** Con luces: brilla la barra que toca. Sin luces: solo las notas de la ficha. De memoria: solo la letra. */
export type Help = 'lights' | 'sheet' | 'memory';
/** Qué se escribe en las barras y en las casillas. */
export type Names = 'both' | 'solfege' | 'letters' | 'none';

export interface LineRecord {
  /** Veces que se ha tocado la fila entera. */
  played: number;
  /** Veces que se ha tocado sin fallos. */
  perfect: number;
}

export interface Progress {
  version: 1;
  lines: Record<string, LineRecord | undefined>;
  /** Filas tocadas hoy (para el reto del día: tocar la canción entera). */
  today: { day: number; lines: string[] };
  /** Días (dayNumber) en los que se ha practicado. */
  studyDays: number[];
  prefs: { mode: Mode; help: Help; names: Names; line: number };
}

export const STORAGE_KEY = 'carillon:v1';

export function emptyProgress(): Progress {
  return {
    version: 1,
    lines: {},
    today: { day: 0, lines: [] },
    studyDays: [],
    prefs: { mode: 'song', help: 'lights', names: 'both', line: 0 },
  };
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
    return {
      version: 1,
      lines: saved.lines ?? {},
      today: saved.today ?? empty.today,
      studyDays: Array.isArray(saved.studyDays) ? saved.studyDays : [],
      prefs: { ...empty.prefs, ...saved.prefs },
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

/** Filas tocadas hoy (vacío si lo guardado es de otro día). */
export function linesToday(progress: Progress, day: number): string[] {
  return progress.today.day === day ? progress.today.lines : [];
}

/** Apunta una fila tocada entera. */
export function recordLine(progress: Progress, key: string, perfect: boolean, day: number): Progress {
  const prev = progress.lines[key] ?? { played: 0, perfect: 0 };
  const today = linesToday(progress, day);
  return {
    ...progress,
    lines: { ...progress.lines, [key]: { played: prev.played + 1, perfect: prev.perfect + (perfect ? 1 : 0) } },
    today: { day, lines: today.includes(key) ? today : [...today, key] },
    studyDays: progress.studyDays.includes(day) ? progress.studyDays : [...progress.studyDays, day],
  };
}

/** Fusiona el progreso de dos dispositivos: lo tocado en cualquiera de los dos se queda. */
export function mergeProgress(local: Progress, remote: Progress): Progress {
  const lines: Record<string, LineRecord> = {};
  for (const key of unionList(Object.keys(local.lines), Object.keys(remote.lines))) {
    const a = local.lines[key];
    const b = remote.lines[key];
    lines[key] = a && b ? { played: Math.max(a.played, b.played), perfect: Math.max(a.perfect, b.perfect) } : (a ?? b)!;
  }
  const today =
    local.today.day === remote.today.day
      ? { day: local.today.day, lines: unionList(local.today.lines, remote.today.lines) }
      : local.today.day > remote.today.day
        ? local.today
        : remote.today;
  return {
    version: 1,
    lines,
    today,
    studyDays: unionDays(local.studyDays, remote.studyDays),
    // Preferencias de este dispositivo; si aún no ha tocado nada, las de la cuenta.
    prefs: local.studyDays.length === 0 ? remote.prefs : local.prefs,
  };
}
