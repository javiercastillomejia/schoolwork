import type { Rng } from '../../../../lib/random';

/**
 * Multiplicaciones por el método ABN, como en los exámenes del cole: el
 * primer número se descompone en filas (3000, 400, 60, 3) y cada fila se
 * multiplica por el segundo. Si el segundo tiene dos cifras, se parte en
 * decenas y unidades (20 y 3), una columna para cada una, y una columna más
 * con la suma de la fila. La última columna va acumulando: empieza en la
 * segunda fila (fila 1 + fila 2) y en la última sale el resultado.
 */

/**
 * Escribe el número con el punto de los miles siempre, como en el cole:
 * 1.200, no 1200 (el formato de España no lo pone con cuatro cifras).
 */
export function dots(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export interface Problem {
  /** Número de cuatro cifras, sin ceros (así salen siempre las cuatro filas). */
  a: number;
  /** Número de una cifra (2–9) o de dos (11–99, sin acabar en 0). */
  b: number;
}

/** Lo que se escribe en cada fila de la cuadrícula. */
export interface Row {
  /** El trozo del primer número: 3000, 400, 60, 3. */
  part: number;
  /** Lo que da por cada trozo del segundo número: [×20, ×3] o [×7]. */
  products: number[];
  /** Suma de la fila (solo con dos cifras). */
  sum: number;
  /** Lo que se lleva sumado hasta esta fila; en la primera no se escribe. */
  total: number | null;
}

export interface Solution {
  /** Trozos del segundo número: [20, 3] o [7]. */
  factors: number[];
  rows: Row[];
  result: number;
}

/** Descompone por su valor: 3463 → [3000, 400, 60, 3] (se salta los ceros). */
export function decompose(n: number): number[] {
  const digits = String(n).split('');
  return digits.map((d, i) => Number(d) * 10 ** (digits.length - 1 - i)).filter((p) => p > 0);
}

export function solve({ a, b }: Problem): Solution {
  const factors = decompose(b);
  let running = 0;
  const rows = decompose(a).map((part, i) => {
    const products = factors.map((f) => part * f);
    const sum = products.reduce((s, p) => s + p, 0);
    running += sum;
    return { part, products, sum, total: i === 0 ? null : running };
  });
  return { factors, rows, result: a * b };
}

export type Kind = 'one' | 'two' | 'mix';

const digit = (rng: Rng) => 1 + Math.floor(rng() * 9);

export function makeProblem(kind: Kind, rng: Rng = Math.random): Problem {
  const a = Number(Array.from({ length: 4 }, () => digit(rng)).join(''));
  const two = kind === 'two' || (kind === 'mix' && rng() < 0.5);
  const b = two ? digit(rng) * 10 + digit(rng) : 2 + Math.floor(rng() * 8);
  return { a, b };
}

/* ---------- Las casillas que rellena ---------- */

/**
 * Cada casilla que se rellena, en el orden en que se va escribiendo:
 * primero la cabecera (20 y 3), luego cada fila de izquierda a derecha.
 */
export type Cell =
  | { kind: 'factor'; col: number }
  | { kind: 'part'; row: number }
  | { kind: 'product'; row: number; col: number }
  | { kind: 'sum'; row: number }
  | { kind: 'total'; row: number };

export function cellId(cell: Cell): string {
  switch (cell.kind) {
    case 'factor':
      return `f${cell.col}`;
    case 'part':
      return `p${cell.row}`;
    case 'product':
      return `x${cell.row}-${cell.col}`;
    case 'sum':
      return `s${cell.row}`;
    case 'total':
      return `t${cell.row}`;
  }
}

export function cellsOf(sol: Solution): Cell[] {
  const two = sol.factors.length > 1;
  const cells: Cell[] = two ? sol.factors.map((_, col) => ({ kind: 'factor', col }) as Cell) : [];
  sol.rows.forEach((row, r) => {
    cells.push({ kind: 'part', row: r });
    row.products.forEach((_, col) => cells.push({ kind: 'product', row: r, col }));
    if (two) cells.push({ kind: 'sum', row: r });
    if (row.total !== null) cells.push({ kind: 'total', row: r });
  });
  return cells;
}

export function expectedOf(sol: Solution, cell: Cell): number {
  switch (cell.kind) {
    case 'factor':
      return sol.factors[cell.col]!;
    case 'part':
      return sol.rows[cell.row]!.part;
    case 'product':
      return sol.rows[cell.row]!.products[cell.col]!;
    case 'sum':
      return sol.rows[cell.row]!.sum;
    case 'total':
      return sol.rows[cell.row]!.total!;
  }
}

const zeros = (n: number) => String(n).length - String(n).replace(/0+$/, '').length;
const lead = (n: number) => Number(String(n).replace(/0+$/, '') || '0');
const ceros = (n: number) => (n === 1 ? '1 cero' : `${n} ceros`);

/** Pista para una casilla: cómo se saca, sin dar el resultado. */
export function hintFor(problem: Problem, sol: Solution, cell: Cell): string {
  const two = sol.factors.length > 1;
  switch (cell.kind) {
    case 'factor':
      return cell.col === 0
        ? `Parte el ${problem.b} en decenas y unidades. ¿Cuántas decenas tiene? Escríbelas con su cero.`
        : `Y ahora las unidades del ${problem.b}.`;
    case 'part': {
      const pos = ['unidades de mil', 'centenas', 'decenas', 'unidades'][cell.row + 4 - sol.rows.length];
      return `Descompón el ${dots(problem.a)}: escribe sus ${pos} con todos sus ceros (como si las demás cifras fueran 0).`;
    }
    case 'product': {
      const part = sol.rows[cell.row]!.part;
      const f = sol.factors[cell.col]!;
      const z = zeros(part) + zeros(f);
      return z === 0
        ? `${dots(part)} × ${f}: es una de las tablas.`
        : `${dots(part)} × ${f}: haz ${lead(part)} × ${lead(f)} y luego pon ${ceros(z)} detrás (los de ${zeros(part) && zeros(f) ? 'los dos números' : zeros(part) ? dots(part) : `${f}`}).`;
    }
    case 'sum': {
      const [x, y] = sol.rows[cell.row]!.products;
      return `Suma lo de esta fila: ${dots(x!)} + ${dots(y!)}.`;
    }
    case 'total': {
      const prev = cell.row === 1 ? (two ? sol.rows[0]!.sum : sol.rows[0]!.products[0]!) : sol.rows[cell.row - 1]!.total!;
      const here = two ? sol.rows[cell.row]!.sum : sol.rows[cell.row]!.products[0]!;
      return cell.row === 1
        ? `Suma la primera fila y esta: ${dots(prev)} + ${dots(here)}.`
        : `Suma lo que llevabas (${dots(prev)}) y lo de esta fila (${dots(here)}).`;
    }
  }
}
