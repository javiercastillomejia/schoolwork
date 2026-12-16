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
  /** Lo que queda del reto de hoy; null si la unidad aún no se ha empezado. */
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
  const started = opened || Object.keys(progress.cards).length > 0;
  return {
    subject,
    unit,
    key,
    percent: summary.percent,
    // Como en las unidades con app propia: sin empezar no hay reto, solo «¡Empieza!».
    pending: started ? plan.reviewCount + plan.newCount : null,
    word: ['pregunta', 'preguntas'],
    detail: `${summary.topicsDone} de ${unit.topics.length} temas`,
    started,
  };
}

/** Todas las unidades de todas las asignaturas, en el orden del inicio. */
export function allStatuses(store: Store, today: number): UnitStatus[] {
  return SUBJECTS.flatMap((subject) => subject.units.map((unit) => unitStatus(store, subject, unit, today)));
}

