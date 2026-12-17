import { describe, expect, it } from 'vitest';
import { seededRng } from '../../../../lib/random';
import { cellsOf, decompose, dots, expectedOf, hintFor, makeProblem, solve } from './problem';

describe('ABN', () => {
  it('descompone por su valor', () => {
    expect(decompose(3463)).toEqual([3000, 400, 60, 3]);
    expect(decompose(23)).toEqual([20, 3]);
    expect(decompose(7)).toEqual([7]);
  });

  it('resuelve como en el cuaderno de Eva (3463 × 23)', () => {
    const sol = solve({ a: 3463, b: 23 });
    expect(sol.factors).toEqual([20, 3]);
    expect(sol.rows.map((r) => r.products)).toEqual([
      [60000, 9000],
      [8000, 1200],
      [1200, 180],
      [60, 9],
    ]);
    expect(sol.rows.map((r) => r.sum)).toEqual([69000, 9200, 1380, 69]);
    expect(sol.rows.map((r) => r.total)).toEqual([null, 78200, 79580, 79649]);
    expect(sol.result).toBe(79649);
  });

  it('con una cifra, la columna de la derecha va acumulando (3677 × 5)', () => {
    const sol = solve({ a: 3677, b: 5 });
    expect(sol.rows.map((r) => r.products[0])).toEqual([15000, 3000, 350, 35]);
    expect(sol.rows.map((r) => r.total)).toEqual([null, 18000, 18350, 18385]);
  });

  it('las casillas: 4 filas × 3 menos 1 con una cifra; cabecera + 4 × 5 menos 1 con dos', () => {
    expect(cellsOf(solve({ a: 3677, b: 5 }))).toHaveLength(11);
    expect(cellsOf(solve({ a: 3463, b: 23 }))).toHaveLength(21);
  });

  it('genera cuatro cifras sin ceros por una o dos cifras', () => {
    const rng = seededRng(7);
    for (let i = 0; i < 300; i++) {
      const p = makeProblem(i % 2 ? 'one' : 'two', rng);
      expect(String(p.a)).toMatch(/^[1-9]{4}$/);
      if (i % 2) expect(p.b >= 2 && p.b <= 9).toBe(true);
      else expect(String(p.b)).toMatch(/^[1-9]{2}$/);
      const sol = solve(p);
      expect(sol.rows.at(-1)!.total).toBe(p.a * p.b);
      for (const c of cellsOf(sol)) {
        expect(typeof expectedOf(sol, c)).toBe('number');
        expect(hintFor(p, sol, c).length).toBeGreaterThan(10);
      }
    }
  });
});

describe('dots', () => {
  it('pone siempre el punto de los miles', () => {
    expect(dots(1200)).toBe('1.200');
    expect(dots(9000)).toBe('9.000');
    expect(dots(210864)).toBe('210.864');
    expect(dots(999)).toBe('999');
    expect(dots(16)).toBe('16');
  });
});
