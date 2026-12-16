import { cardOf, dayNumber, isDue, type CardState, type Cards } from '../../../../core/srs';
import { shuffle, type Rng } from '../../../../lib/random';

/**
 * Las 100 operaciones de las tablas del 1 al 10, los trucos para sacar las
 * que se olvidan y cómo se eligen las tarjetas de cada práctica.
 *
 * Cada operación es una tarjeta: `7x8` es «7 × 8» de la tabla del 7.
 */

export const TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export interface Fact {
  id: string;
  /** La tabla (7 × 8 es de la tabla del 7). */
  a: number;
  b: number;
  product: number;
}

export function factId(a: number, b: number): string {
  return `${a}x${b}`;
}

export const FACTS: Fact[] = TABLES.flatMap((a) => TABLES.map((b) => ({ id: factId(a, b), a, b, product: a * b })));

const BY_ID = new Map(FACTS.map((f) => [f.id, f]));

export function factById(id: string): Fact | undefined {
  return BY_ID.get(id);
}

export function factsOf(table: number): Fact[] {
  return FACTS.filter((f) => f.a === table);
}

/** Por 1, 2, 5 y 10 casi siempre salen solas. */
export function isEasy(fact: Fact): boolean {
  return [1, 2, 5, 10].includes(fact.a) || [1, 2, 5, 10].includes(fact.b);
}

/** Tarjetas nuevas al día en el reto (el resto, en «¡Quiero más!»). */
export const NEW_PER_DAY = 15;
/** Tarjetas como mucho en una vuelta del reto. */
export const SESSION_MAX = 20;
/** Al fallar, la tarjeta vuelve a salir unas cuantas después. */
export const RETRY_GAP = 3;

/* ---------- Estado de cada tarjeta ---------- */

/** Cómo va cada operación, para colorear el mapa. */
export type Level = 'new' | 'oops' | 'learning' | 'good' | 'master';

export function levelOf(card: CardState | undefined): Level {
  if (!card || card.box === 0) return 'new';
  if (card.box === 1) return card.wrong > 0 ? 'oops' : 'learning';
  if (card.box === 2) return 'learning';
  if (card.box >= 5) return 'master';
  return 'good';
}

/** Ya se la sabe (caja 3 o más). */
export function isKnown(card: CardState | undefined): boolean {
  return (card?.box ?? 0) >= 3;
}

/**
 * Apunta una respuesta. Como las tablas ya se han estudiado mucho, una que se
 * acierta la primera vez que sale pasa directa a la caja 3 (vuelve en 3 días)
 * en vez de repetirse mañana. Fallar la devuelve siempre a la caja 1.
 */
export function answerCard(card: CardState, correct: boolean, today: number): CardState {
  const base: CardState = { ...card, seen: card.seen + 1, lastSeen: today, introduced: card.introduced ?? today };
  if (!correct) return { ...base, box: 1, due: today, wrong: card.wrong + 1 };
  const INTERVAL: Record<number, number> = { 2: 1, 3: 3, 4: 7, 5: 21 };
  if (card.box === 0) return { ...base, box: 3, due: today + 3, correct: card.correct + 1 };
  // Repasar antes de tiempo afianza menos: se cuenta el acierto pero no sube de caja.
  if (card.due > today) return { ...base, correct: card.correct + 1 };
  const box = Math.min(card.box + 1, 5);
  const interval = card.box >= 5 ? 30 : (INTERVAL[box] ?? 1);
  return { ...base, box, due: today + interval, correct: card.correct + 1 };
}

/** Las que cuestan: se han fallado y aún no se saben bien, las peores primero. */
export function troubleFacts(cards: Cards): Fact[] {
  return FACTS.filter((f) => {
    const c = cards[f.id];
    return c && c.wrong > 0 && c.box <= 3;
  }).sort((x, y) => {
    const cx = cardOf(cards, x.id);
    const cy = cardOf(cards, y.id);
    return cx.box - cy.box || cy.wrong / cy.seen - cx.wrong / cx.seen || cy.wrong - cx.wrong;
  });
}

/** Nuevas que ya han salido hoy por primera vez. */
export function introducedToday(cards: Cards, today = dayNumber()): number {
  return FACTS.filter((f) => cards[f.id]?.introduced === today).length;
}

/** Lo que queda del reto de hoy: los repasos que tocan y las nuevas del día. */
export function todayPlan(cards: Cards, today = dayNumber(), rng: Rng = Math.random): Fact[] {
  const due = FACTS.filter((f) => isDue(cardOf(cards, f.id), today)).sort((x, y) => {
    const cx = cardOf(cards, x.id);
    const cy = cardOf(cards, y.id);
    return cx.box - cy.box || cx.due - cy.due;
  });
  const unseen = FACTS.filter((f) => cardOf(cards, f.id).box === 0);
  const room = Math.max(0, NEW_PER_DAY - introducedToday(cards, today));
  // Primero las difíciles (las fáciles salen solas y aburren).
  const fresh = [...shuffle(unseen.filter((f) => !isEasy(f)), rng), ...shuffle(unseen.filter(isEasy), rng)].slice(0, room);
  // Las que fallan, primero; luego se mezclan repasos y nuevas.
  const oops = due.filter((f) => cardOf(cards, f.id).box === 1);
  const rest = shuffle([...due.filter((f) => cardOf(cards, f.id).box > 1), ...fresh], rng);
  return [...oops, ...rest];
}

/** Para seguir cuando el reto ya está hecho: las menos sabidas, aunque no toquen. */
export function morePlan(cards: Cards, rng: Rng = Math.random): Fact[] {
  const order = shuffle(FACTS, rng).sort((x, y) => {
    const cx = cardOf(cards, x.id);
    const cy = cardOf(cards, y.id);
    // Las nuevas cuentan como de la caja 2; las fáciles van detrás.
    const bx = cx.box === 0 ? 2 : cx.box;
    const by = cy.box === 0 ? 2 : cy.box;
    return bx - by || Number(isEasy(x)) - Number(isEasy(y));
  });
  return order.slice(0, SESSION_MAX);
}

/* ---------- Tipo de pregunta ---------- */

/** «7 × 8 = ?» o «7 × ? = 56» (para las que ya se saben, así no se recita sin pensar). */
export type Ask = 'product' | 'missing';

export function askFor(card: CardState | undefined, rng: Rng = Math.random): Ask {
  return isKnown(card) && rng() < 0.4 ? 'missing' : 'product';
}

export function expected(fact: Fact, ask: Ask): number {
  return ask === 'missing' ? fact.b : fact.product;
}

/* ---------- Trucos ---------- */

/** Truco de cada tabla, para el resumen («Trucos»). */
export const TABLE_TRICKS: Record<number, string> = {
  1: 'Por 1, el número se queda igual.',
  2: 'Por 2 es el doble: el número más él mismo.',
  3: 'Por 3: el doble y una vez más.',
  4: 'Por 4: el doble del doble.',
  5: 'Por 5: la mitad de por 10. Siempre acaba en 0 o en 5.',
  6: 'Por 6: por 5 y una vez más.',
  7: 'Por 7: por 5 más por 2.',
  8: 'Por 8: doblar tres veces.',
  9: 'Por 9: por 10 y quitar una vez. Las dos cifras siempre suman 9.',
  10: 'Por 10, se añade un 0 al final.',
};

/** Orden en que se prefiere el truco (de más fácil a más difícil). */
const TRICK_ORDER = [1, 10, 2, 5, 9, 4, 3, 6, 8, 7];

/** Rimas para las rebeldes. */
const RHYMES: Record<string, string> = {
  '7x8': '5, 6, 7, 8: 56 = 7 × 8. ¡Los números van en orden!',
  '3x4': '1, 2, 3, 4: 12 = 3 × 4. ¡Los números van en orden!',
  '6x8': 'Seis por ocho, cuarenta y ocho: ¡rima!',
  '6x6': 'Seis por seis, treinta y seis: ¡rima!',
  '8x8': 'Ocho por ocho se fueron al teatro: ¡sesenta y cuatro!',
};

export interface Hint {
  /** El truco con los números de esta operación. */
  steps: string;
  /** La otra forma: «Es lo mismo que 8 × 7». */
  swap: string | null;
  rhyme: string | null;
  /** Los dedos, en la tabla del 9. */
  fingers: string | null;
}

function trickSteps(k: number, m: number): string {
  const p = k * m;
  switch (k) {
    case 1:
      return `Por 1 se queda igual: ${m} × 1 = ${m}.`;
    case 10:
      return `Por 10 se añade un 0: ${m} → ${p}.`;
    case 2:
      return `Por 2 es el doble: ${m} + ${m} = ${p}.`;
    case 5:
      return `Por 5 es la mitad de por 10: ${m} × 10 = ${m * 10}, y la mitad, ${p}.`;
    case 9:
      return `Por 9 es por 10 y quitar uno: ${m * 10} − ${m} = ${p}.`;
    case 4:
      return `Por 4 es el doble del doble: ${m} → ${m * 2} → ${p}.`;
    case 3:
      return `Por 3 es el doble y uno más: ${m} + ${m} = ${m * 2}, y + ${m} = ${p}.`;
    case 6:
      return `Por 6 es por 5 y uno más: ${m * 5} + ${m} = ${p}.`;
    case 8:
      return `Por 8 es doblar tres veces: ${m} → ${m * 2} → ${m * 4} → ${p}.`;
    default:
      return `Por 7 es por 5 más por 2: ${m * 5} + ${m * 2} = ${p}.`;
  }
}

export function hintFor(fact: Fact): Hint {
  const { a, b } = fact;
  const k = TRICK_ORDER.find((n) => n === a || n === b)!;
  const m = k === a ? b : a;
  const nine = k === 9 && m >= 1 && m <= 10;
  return {
    steps: trickSteps(k, m),
    swap: a !== b ? `Es lo mismo que ${b} × ${a}: si te sabes una, te sabes las dos.` : null,
    rhyme: RHYMES[factId(a, b)] ?? RHYMES[factId(b, a)] ?? null,
    fingers: nine
      ? `Con los dedos: abre las dos manos y baja el dedo ${m}. A su izquierda quedan ${m - 1} (las decenas) y a su derecha ${10 - m} (las unidades): ${p2(m - 1, 10 - m)}.`
      : null,
  };
}

function p2(tens: number, units: number): string {
  return String(tens * 10 + units);
}
