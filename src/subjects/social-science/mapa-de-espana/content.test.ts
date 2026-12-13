import { describe, expect, it } from 'vitest';
import { examQuestions } from '../../../core/quiz';
import { checkTask, emptyResponse, solvedResponse, type Task } from '../../../core/task';
import { seededRng } from '../../../lib/random';
import { CITIES, COMMUNITIES, PROVINCES, provincesOf } from '../../../maps/places';
import { CITY_POINTS, COUNTRY_POINTS, NEIGHBOURS, SEA_POINTS, SHAPES } from '../../../maps/spain-geo';
import { mapaDeEspana } from '.';
import { CAPITALS } from './questions';
import { ZONES, zoneProvinces } from './zones';

const REAL = COMMUNITIES.filter((c) => !c.city);

function tasksOf(make: (choices: number) => Task[]) {
  return [3, 4].flatMap(make);
}

describe('Social Science · Mapa de España', () => {
  it('tiene las 50 provincias, las 17 comunidades y las 2 ciudades autónomas', () => {
    const provinces = PROVINCES.filter((p) => !COMMUNITIES.find((c) => c.id === p.community)?.city);
    expect(provinces).toHaveLength(50);
    expect(REAL).toHaveLength(17);
    expect(COMMUNITIES.filter((c) => c.city).map((c) => c.id)).toEqual(['ceuta', 'melilla']);
    for (const p of PROVINCES) expect(COMMUNITIES.some((c) => c.id === p.community), p.id).toBe(true);
    expect(new Set(PROVINCES.map((p) => p.id)).size).toBe(PROVINCES.length);
  });

  it('cuenta bien las provincias de cada comunidad', () => {
    const count = Object.fromEntries(REAL.map((c) => [c.id, provincesOf(c.id).length]));
    expect(count).toEqual({
      galicia: 4,
      asturias: 1,
      cantabria: 1,
      'pais-vasco': 3,
      navarra: 1,
      'la-rioja': 1,
      'castilla-leon': 9,
      aragon: 3,
      cataluna: 4,
      madrid: 1,
      'castilla-la-mancha': 5,
      extremadura: 2,
      valenciana: 3,
      murcia: 1,
      andalucia: 8,
      baleares: 1,
      canarias: 2,
    });
  });

  it('cada provincia está en una sola zona, y están todas', () => {
    const inZones = ZONES.flatMap(zoneProvinces);
    expect(new Set(inZones).size).toBe(inZones.length);
    const provinces = PROVINCES.filter((p) => !COMMUNITIES.find((c) => c.id === p.community)?.city).map((p) => p.id);
    expect([...inZones].sort()).toEqual([...provinces].sort());
  });

  it('el mapa tiene dibujo para cada provincia y punto para cada ciudad, mar y país', () => {
    for (const p of PROVINCES) {
      expect(SHAPES[p.id]?.d.length, p.id).toBeGreaterThan(20);
      expect(CITY_POINTS[p.capital], p.capital).toBeDefined();
    }
    for (const id of Object.keys(CITIES)) expect(CITY_POINTS[id], id).toBeDefined();
    for (const c of COMMUNITIES) for (const city of c.capitals) expect(CITIES[city], city).toBeDefined();
    for (const id of ['cantabrico', 'atlantico', 'mediterraneo']) expect(SEA_POINTS[id]).toBeDefined();
    for (const id of ['portugal', 'francia', 'marruecos']) {
      expect(NEIGHBOURS[id]?.length, id).toBeGreaterThan(20);
      expect(COUNTRY_POINTS[id]).toBeDefined();
    }
  });

  it('cada tema tiene su ficha (con mapa) y sus preguntas; los id no se repiten', () => {
    expect(mapaDeEspana.topics.map((t) => t.id)).toEqual(['mapa', ...ZONES.map((z) => z.id), 'comunidades', 'capitales']);
    for (const topic of mapaDeEspana.topics) {
      const blocks = mapaDeEspana.study[topic.id] ?? [];
      expect(blocks.some((b) => b.type === 'map'), topic.id).toBe(true);
      expect(mapaDeEspana.questions.filter((q) => q.topic === topic.id).length, topic.id).toBeGreaterThanOrEqual(10);
    }
    const ids = mapaDeEspana.questions.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('pregunta qué provincia es y pide tocarla, para las 50', () => {
    const ids = mapaDeEspana.questions.map((q) => q.id);
    for (const zone of ZONES) {
      for (const p of zoneProvinces(zone)) {
        expect(ids).toContain(`${zone.id}-cual-${p}`);
        expect(ids).toContain(`${zone.id}-toca-${p}`);
      }
    }
    for (const c of REAL) {
      expect(ids).toContain(`comunidades-cual-${c.id}`);
      expect(ids).toContain(`capitales-de-${c.id}`);
    }
    for (const { city } of CAPITALS) expect(ids).toContain(`capitales-ciudad-${city}`);
  });

  it('cada pregunta se puede resolver, la respuesta buena está entre las opciones y una vacía o mala no vale', () => {
    let seed = 1;
    for (const question of mapaDeEspana.questions) {
      if (question.kind !== 'task') throw new Error('Todas son ejercicios');
      const tasks = tasksOf((choices) => Array.from({ length: 5 }, () => question.make(seededRng(seed++), { choices })));
      for (const task of tasks) {
        expect(checkTask(task, solvedResponse(task)).correct, question.id).toBe(true);
        expect(checkTask(task, emptyResponse(task)).correct, question.id).toBe(false);
        if (task.body.type === 'choice') {
          expect(task.body.options).toContain(task.body.correct);
          expect(new Set(task.body.options).size, question.id).toBe(task.body.options.length);
          expect(task.body.options.length, question.id).toBeGreaterThanOrEqual(3);
        } else if (task.body.type === 'map') {
          // Tocar otra provincia de fuera no vale.
          const wrong = PROVINCES.find((p) => task.body.type === 'map' && !task.body.accept.includes(p.id))!;
          expect(checkTask(task, { type: 'map', value: wrong.id }).correct, question.id).toBe(false);
          for (const id of task.body.accept) expect(SHAPES[id], id).toBeDefined();
        } else {
          throw new Error(`Tipo inesperado en ${question.id}`);
        }
        // Lo marcado en el mapa existe.
        const mark = task.map?.mark;
        if (mark?.kind === 'province') expect(SHAPES[mark.id], question.id).toBeDefined();
        if (mark?.kind === 'city') expect(CITY_POINTS[mark.id], question.id).toBeDefined();
        if (mark?.kind === 'community') expect(provincesOf(mark.id).length, question.id).toBeGreaterThan(0);
      }
    }
  });

  it('al tocar una comunidad vale cualquiera de sus provincias', () => {
    const q = mapaDeEspana.questions.find((x) => x.id === 'comunidades-toca-aragon');
    if (q?.kind !== 'task') throw new Error('falta');
    const task = q.make(seededRng(1), { choices: 4 });
    for (const id of ['huesca', 'zaragoza', 'teruel']) expect(checkTask(task, { type: 'map', value: id }).correct).toBe(true);
    expect(checkTask(task, { type: 'map', value: 'lleida' }).correct).toBe(false);
  });

  it('en la capital de Canarias no sale una sola de sus dos capitales como opción mala', () => {
    const q = mapaDeEspana.questions.find((x) => x.id === 'capitales-de-canarias');
    if (q?.kind !== 'task') throw new Error('falta');
    for (let s = 0; s < 40; s++) {
      const task = q.make(seededRng(s), { choices: 4 });
      const body = task.body;
      if (body.type !== 'choice') throw new Error('elegir');
      const wrong = body.options.filter((o) => o !== body.correct);
      expect(wrong).not.toContain('Santa Cruz de Tenerife');
      expect(wrong).not.toContain('Las Palmas de Gran Canaria');
    }
  });

  it('el examen de comunidades y capitales solo pregunta esos dos temas', () => {
    const exam = mapaDeEspana.exams?.find((e) => e.id === 'comunidades-y-capitales');
    expect(exam).toBeDefined();
    const only = new Set(exam!.topics);
    const pool = {
      ...mapaDeEspana,
      topics: mapaDeEspana.topics.filter((t) => only.has(t.id)),
      questions: mapaDeEspana.questions.filter((q) => only.has(q.topic)),
    };
    for (let seed = 1; seed <= 20; seed++) {
      const questions = examQuestions(pool, seededRng(seed));
      expect(questions).toHaveLength(20);
      expect(new Set(questions.map((q) => q.id)).size).toBe(20);
      for (const q of questions) expect(only.has(q.topic)).toBe(true);
    }
  });
});
