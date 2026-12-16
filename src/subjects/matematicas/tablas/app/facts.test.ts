import { describe, expect, it } from 'vitest';
import { newCard } from '../../../../core/srs';
import { seededRng } from '../../../../lib/random';
import { answerCard, FACTS, hintFor, factById, levelOf, NEW_PER_DAY, todayPlan, troubleFacts } from './facts';
import { emptyProgress, mergeProgress, parseProgress } from './progress';

const fact = (id: string) => factById(id)!;

describe('tablas', () => {
  it('tiene las 100 operaciones del 1 al 10', () => {
    expect(FACTS).toHaveLength(100);
    expect(fact('7x8').product).toBe(56);
  });

  it('el truco usa los números de la operación', () => {
    expect(hintFor(fact('7x8')).steps).toBe('Por 8 es doblar tres veces: 7 → 14 → 28 → 56.');
    expect(hintFor(fact('6x7')).steps).toBe('Por 6 es por 5 y uno más: 35 + 7 = 42.');
    expect(hintFor(fact('9x4')).steps).toBe('Por 9 es por 10 y quitar uno: 40 − 4 = 36.');
    expect(hintFor(fact('9x4')).fingers).toContain(': 36.');
    expect(hintFor(fact('7x7')).swap).toBeNull();
    expect(hintFor(fact('8x7')).rhyme).toContain('56');
    // Todos los trucos dan el resultado bueno.
    for (const f of FACTS) expect(hintFor(f).steps.endsWith(`${f.product}.`)).toBe(true);
  });

  it('acertar una nueva la manda a la caja 3; fallar, a la 1', () => {
    const ok = answerCard(newCard(), true, 100);
    expect(ok.box).toBe(3);
    expect(ok.due).toBe(103);
    const ko = answerCard(ok, false, 104);
    expect(ko.box).toBe(1);
    expect(levelOf(ko)).toBe('oops');
    // Acertar antes de tiempo no sube de caja.
    expect(answerCard(ok, true, 101).box).toBe(3);
    expect(answerCard(ok, true, 103).box).toBe(4);
  });

  it('el reto de hoy: primero las falladas, luego repasos y como mucho 15 nuevas', () => {
    const today = 200;
    const cards = { '7x8': { ...answerCard(newCard(), false, today - 1) }, '2x3': answerCard(newCard(), true, today - 5) };
    const plan = todayPlan(cards, today, seededRng(1));
    expect(plan[0]!.id).toBe('7x8');
    expect(plan.map((f) => f.id)).toContain('2x3');
    expect(plan).toHaveLength(2 + NEW_PER_DAY);
    expect(troubleFacts(cards).map((f) => f.id)).toEqual(['7x8']);
  });

  it('fusiona dos dispositivos sin perder nada', () => {
    const a = { ...emptyProgress(), facts: { '7x8': { ...newCard(), box: 1, seen: 3, lastSeen: 9 } }, studyDays: [9], best: 4 };
    const b = { ...emptyProgress(), facts: { '7x8': { ...newCard(), box: 3, seen: 4, lastSeen: 10 }, '6x7': { ...newCard(), box: 2, seen: 1, lastSeen: 8 } }, studyDays: [8, 10], best: 7 };
    const m = mergeProgress(a, b);
    expect(m.facts['7x8']!.box).toBe(3);
    expect(m.facts['6x7']).toBeDefined();
    expect(m.studyDays).toEqual([8, 9, 10]);
    expect(m.best).toBe(7);
    expect(parseProgress(JSON.stringify(m))).toEqual(m);
    expect(parseProgress('roto')).toEqual(emptyProgress());
  });
});
