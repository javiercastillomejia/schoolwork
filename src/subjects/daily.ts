import { profileForAge } from '../core/profile';
import type { Cards } from '../core/srs';
import type { Store } from '../storage/store';
import { isCustom, type Subject } from './types';
import { SUBJECTS } from './index';
import type { UnitStatus } from './status';

/**
 * La meta de hoy, la racha de la semana, cuánto lleva cada asignatura y las
 * pegatinas. Todo se calcula con lo que ya se guarda: no añade nada al progreso.
 */

/** Preguntas distintas que hay que contestar hoy para cumplir la meta. */
export function dailyGoal(age: number | null): number {
  return profileForAge(age).newPerDay <= 5 ? 15 : 20;
}

/** Tarjetas que han salido hoy. */
export function cardsSeenOn(cards: Cards, today: number): number {
  return Object.values(cards).filter((c) => c?.lastSeen === today).length;
}

/** Preguntas distintas que han salido hoy, en todas las asignaturas. */
export function seenToday(store: Store, today: number): number {
  const own = Object.values(store.units).reduce((n, u) => n + (u ? cardsSeenOn(u.cards, today) : 0), 0);
  const custom = SUBJECTS.flatMap((s) => s.units.filter(isCustom)).reduce((n, u) => n + u.summary(store.settings.age).seenToday, 0);
  return own + custom;
}

export type DayState = 'done' | 'today' | 'missed' | 'future';

export interface WeekDay {
  day: number;
  /** L, M, X, J, V, S, D. */
  label: string;
  name: string;
  state: DayState;
}

const LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** Día de la semana (0 = lunes) de un dayNumber: el día 0 fue jueves, 1 de enero de 1970. */
export function weekdayOf(day: number): number {
  return (((day + 3) % 7) + 7) % 7;
}

/** Los siete días de esta semana, de lunes a domingo. */
export function weekOf(studyDays: number[], today: number): WeekDay[] {
  const studied = new Set(studyDays);
  const monday = today - weekdayOf(today);
  return LABELS.map((label, i) => {
    const day = monday + i;
    const state: DayState = studied.has(day) ? 'done' : day === today ? 'today' : day < today ? 'missed' : 'future';
    return { day, label, name: NAMES[i]!, state };
  });
}

/** Cuánto se ha aprendido de una asignatura: la media de sus unidades. */
export function subjectPercent(subject: Subject, statuses: UnitStatus[]): number {
  const mine = statuses.filter((s) => s.subject === subject);
  if (mine.length === 0) return 0;
  return Math.round(mine.reduce((n, s) => n + s.percent, 0) / mine.length);
}

export type Mood = 'normal' | 'happy' | 'oops' | 'party';

export interface Sticker {
  id: string;
  subject: Subject;
  unitTitle: string;
  unitLang: string;
  /** Porcentaje de la unidad que la desbloquea. */
  at: number;
  mood: Mood;
  unlocked: boolean;
}

/** Cuatro pegatinas por unidad, una cada 25 % aprendido, con la mascota cada vez más contenta. */
export const STICKER_STEPS: { at: number; mood: Mood }[] = [
  { at: 25, mood: 'normal' },
  { at: 50, mood: 'oops' },
  { at: 75, mood: 'happy' },
  { at: 100, mood: 'party' },
];

export function stickersOf(statuses: UnitStatus[]): Sticker[] {
  return statuses.flatMap((s) =>
    STICKER_STEPS.map(({ at, mood }) => ({
      id: `${s.key}@${at}`,
      subject: s.subject,
      unitTitle: s.unit.title,
      unitLang: s.unit.lang,
      at,
      mood,
      unlocked: s.percent >= at,
    })),
  );
}
