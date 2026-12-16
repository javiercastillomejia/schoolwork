import { describe, expect, it } from 'vitest';
import { dayNumber } from '../core/srs';
import { cardsSeenOn, dailyGoal, weekdayOf, weekOf } from './daily';

describe('weekdayOf', () => {
  it('cuenta desde el lunes', () => {
    // 16-12-2026 es miércoles; 14-12-2026, lunes; 20-12-2026, domingo.
    expect(weekdayOf(dayNumber(new Date(2026, 11, 16, 12)))).toBe(2);
    expect(weekdayOf(dayNumber(new Date(2026, 11, 14, 12)))).toBe(0);
    expect(weekdayOf(dayNumber(new Date(2026, 11, 20, 12)))).toBe(6);
  });
});

describe('weekOf', () => {
  it('marca los días estudiados, hoy, los perdidos y los que faltan', () => {
    const today = dayNumber(new Date(2026, 11, 16, 12)); // miércoles
    const week = weekOf([today - 2], today);
    expect(week.map((d) => d.label).join('')).toBe('LMXJVSD');
    expect(week.map((d) => d.state)).toEqual(['done', 'missed', 'today', 'future', 'future', 'future', 'future']);
  });

  it('hoy estudiado cuenta como hecho', () => {
    const today = dayNumber(new Date(2026, 11, 14, 12));
    expect(weekOf([today], today)[0]!.state).toBe('done');
  });
});

describe('meta de hoy', () => {
  it('cuenta solo las tarjetas vistas hoy', () => {
    const card = (lastSeen: number | null) => ({ box: 1, due: 0, seen: 1, correct: 1, wrong: 0, lastSeen });
    expect(cardsSeenOn({ a: card(10), b: card(9), c: card(10), d: undefined }, 10)).toBe(2);
  });

  it('es más corta para los pequeños', () => {
    expect(dailyGoal(7)).toBeLessThan(dailyGoal(9));
  });
});
