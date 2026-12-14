import { describe, expect, it } from 'vitest';
import * as carillon from '../subjects/musica/carillon/app/progress';
import * as verbs from '../subjects/english/irregular-verbs/app/storage/progress';
import { emptyStore, mergeStores, STORAGE_KEY, type Store } from './store';
import { emptyCloud, mergeAll } from './synced';

const card = (lastSeen: number, seen: number) => ({ box: 2, due: lastSeen + 2, seen, correct: seen, wrong: 0, lastSeen });

function store(partial: Partial<Store>): Store {
  return { ...emptyStore(), settings: { name: 'Ana', age: 10, autoSpeak: false }, ...partial };
}

describe('fusionar el progreso de dos dispositivos', () => {
  it('no pierde nada: une días, tarjetas (la más reciente), notas, fichas, exámenes y premios', () => {
    const tablet = store({
      studyDays: [1, 3],
      units: {
        'math/u1': { cards: { a: card(3, 4), b: card(1, 1) }, best: { t1: 60 }, exams: [{ grade: 6, percent: 60, day: 1 }], read: ['t1'], rewards: 5 },
      },
    });
    const laptop = store({
      studyDays: [2, 3],
      units: {
        'math/u1': { cards: { a: card(2, 9), c: card(2, 1) }, best: { t1: 80, t2: 50 }, exams: [{ grade: 6, percent: 60, day: 1 }, { grade: 9, percent: 90, day: 2 }], read: ['t2'], rewards: 3 },
        'english/u2': { cards: {}, best: {}, exams: [], read: ['x'], rewards: 0 },
      },
    });
    const merged = mergeStores(tablet, laptop);
    expect(merged.studyDays).toEqual([1, 2, 3]);
    const unit = merged.units['math/u1']!;
    expect(unit.cards['a']).toEqual(card(3, 4));
    expect(Object.keys(unit.cards).sort()).toEqual(['a', 'b', 'c']);
    expect(unit.best).toEqual({ t1: 80, t2: 50 });
    expect(unit.exams.map((e) => e.grade)).toEqual([6, 9]);
    expect(unit.read).toEqual(['t1', 't2']);
    expect(unit.rewards).toBe(5);
    expect(merged.units['english/u2']?.read).toEqual(['x']);
  });

  it('un dispositivo recién estrenado se queda con los ajustes de la cuenta', () => {
    const fresh = { ...emptyStore(), settings: { name: 'Ana', age: null, autoSpeak: false } };
    const cloud = store({ studyDays: [5], settings: { name: 'Ana', age: 11, autoSpeak: true } });
    expect(mergeStores(fresh, cloud).settings).toEqual({ name: 'Ana', age: 11, autoSpeak: true });
  });

  it('verbos: semana más adelantada, estrellas máximas y exámenes sin duplicar', () => {
    const a = { ...verbs.emptyProgress(), studyDays: [1], stars: 4, exams: [{ key: 'w1', grade: 7, day: 1 }] };
    a.settings = { ...a.settings, currentWeek: 3, onboarded: true };
    const b = { ...verbs.emptyProgress(), studyDays: [2], stars: 6, exams: [{ key: 'w1', grade: 7, day: 1 }, { key: 'w2', grade: 8, day: 2 }] };
    b.settings = { ...b.settings, currentWeek: 5, onboarded: true };
    const merged = verbs.mergeProgress(a, b);
    expect(merged.settings.currentWeek).toBe(5);
    expect(merged.stars).toBe(6);
    expect(merged.exams).toHaveLength(2);
    expect(merged.studyDays).toEqual([1, 2]);
  });

  it('carillón: filas con más veces tocadas y las del mismo día juntas', () => {
    const a = { ...carillon.emptyProgress(), lines: { l1: { played: 3, perfect: 1 } }, today: { day: 9, lines: ['l1'] }, studyDays: [9] };
    const b = { ...carillon.emptyProgress(), lines: { l1: { played: 2, perfect: 2 }, l2: { played: 1, perfect: 0 } }, today: { day: 9, lines: ['l2'] }, studyDays: [8, 9] };
    const merged = carillon.mergeProgress(a, b);
    expect(merged.lines).toEqual({ l1: { played: 3, perfect: 2 }, l2: { played: 1, perfect: 0 } });
    expect(merged.today).toEqual({ day: 9, lines: ['l1', 'l2'] });
  });
});

describe('sincronizar con la cuenta', () => {
  const progress = store({ studyDays: [1, 2], units: { 'math/u1': { cards: { a: card(2, 3) }, best: {}, exams: [], read: [], rewards: 2 } } });

  it('la primera vez, el progreso que ya había en el dispositivo se sube a la cuenta', () => {
    const result = mergeAll({ [STORAGE_KEY]: JSON.stringify(progress) }, {}, emptyCloud());
    expect(result.cloud.keys[STORAGE_KEY]).toEqual(progress);
    expect(result.local).toEqual({});
  });

  it('en un dispositivo nuevo se descarga el progreso de la cuenta', () => {
    const cloud = { ...emptyCloud(), keys: { [STORAGE_KEY]: progress } };
    const result = mergeAll({}, {}, cloud);
    expect(JSON.parse(result.local[STORAGE_KEY]!)).toEqual(progress);
  });

  it('si no hay nada nuevo, no cambia nada', () => {
    const cloud = { ...emptyCloud(), keys: { [STORAGE_KEY]: progress } };
    const result = mergeAll({ [STORAGE_KEY]: JSON.stringify(progress) }, {}, cloud);
    expect(result.local).toEqual({});
    expect(result.cloud).toEqual(cloud);
  });

  it('un borrado a propósito gana a la fusión, en los dos sentidos', () => {
    const empty = store({});
    const cloud = { ...emptyCloud(), keys: { [STORAGE_KEY]: progress } };
    // Este dispositivo ha borrado: la cuenta queda vacía.
    const mine = mergeAll({ [STORAGE_KEY]: JSON.stringify(empty) }, { [STORAGE_KEY]: 100 }, cloud);
    expect(mine.cloud.keys[STORAGE_KEY]).toEqual(empty);
    expect(mine.cloud.resets[STORAGE_KEY]).toBe(100);
    // Otro dispositivo, con el progreso viejo, recibe el borrado en vez de devolverlo.
    const other = mergeAll({ [STORAGE_KEY]: JSON.stringify(progress) }, {}, mine.cloud);
    expect(JSON.parse(other.local[STORAGE_KEY]!)).toEqual(empty);
    expect(other.resets[STORAGE_KEY]).toBe(100);
  });

  it('guarda también las claves que esta versión no conoce', () => {
    const cloud = { ...emptyCloud(), keys: { 'futuro:v1': { x: 1 } } };
    expect(mergeAll({}, {}, cloud).cloud.keys['futuro:v1']).toEqual({ x: 1 });
  });
});
