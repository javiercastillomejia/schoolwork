import { profileForAge } from '../core/profile';
import { planDaily } from '../core/session';
import { unitSummary } from '../core/stats';
import { unitKey, unitOf, type Store } from '../storage/store';
import { isCustom, type Subject, type Unit } from './types';
import { SUBJECTS } from './index';

/** Cómo va una unidad, para las tarjetas del inicio. */
export interface UnitStatus {
  subject: Subject;
  unit: Unit;
  key: string;
  percent: number;
  /** Lo que queda del reto de hoy; null si aún no ha empezado (unidades con app propia). */
  pending: number | null;
  /** Cómo se cuenta lo del reto: ['pregunta', 'preguntas']. */
  word: [string, string];
  detail: string;
  /** Ya se ha abierto o se ha estudiado algo. */
  started: boolean;
}

export function unitStatus(store: Store, subject: Subject, unit: Unit, today: number): UnitStatus {
  const key = unitKey(subject.id, unit.id);
  const opened = store.recent[key] !== undefined;
  if (isCustom(unit)) {
    const { percent, pending, detail, pendingWord } = unit.summary(store.settings.age);
    return { subject, unit, key, percent, pending, word: pendingWord, detail, started: opened || pending !== null };
  }
  const progress = unitOf(store, key);
  const summary = unitSummary(unit, progress.cards, progress.best);
  const plan = planDaily(unit, progress.cards, today, profileForAge(store.settings.age), progress.read);
  return {
    subject,
    unit,
    key,
    percent: summary.percent,
    pending: plan.reviewCount + plan.newCount,
    word: ['pregunta', 'preguntas'],
    detail: `${summary.topicsDone} de ${unit.topics.length} temas`,
    started: opened || Object.keys(progress.cards).length > 0,
  };
}

/** Todas las unidades de todas las asignaturas, en el orden del inicio. */
export function allStatuses(store: Store, today: number): UnitStatus[] {
  return SUBJECTS.flatMap((subject) => subject.units.map((unit) => unitStatus(store, subject, unit, today)));
}

/**
 * «Hoy toca»: las unidades empezadas a las que les queda reto de hoy, primero
 * las abiertas hace menos. Las que nunca se han abierto no salen: para eso
 * están las asignaturas.
 */
export function todayPicks(statuses: UnitStatus[], recent: string[], max = 3): UnitStatus[] {
  const rank = (s: UnitStatus) => {
    const i = recent.indexOf(s.key);
    return i === -1 ? recent.length : i;
  };
  return statuses
    .filter((s) => s.started && s.pending !== null && s.pending > 0)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, max);
}
