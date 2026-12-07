/**
 * Las barras del carillón de Eva: 25 notas, de SOL grave a SOL agudo.
 *
 * - Abajo, las 15 barras de colores (las notas naturales), de la más larga
 *   (izquierda, grave) a la más corta (derecha, aguda).
 * - Arriba, las 10 barras azules (los sostenidos).
 *
 * Los nombres siguen la ficha de clase: ↓ = nota grave, ↑ = nota aguda y las
 * notas sin flecha (DO, RE, MI, FA, SOL) están entre ambas.
 *
 * Suena como un carillón escolar de 25 notas (SOL5 a SOL7).
 */

export interface Bar {
  /** Nombre como en la ficha: 'LA↓', 'DO', 'FA#'… */
  name: string;
  /** Letra (notación inglesa) con la misma flecha: 'A↓', 'C', 'F#'… */
  letter: string;
  /** Nombre para leerlo en voz alta / lectores de pantalla. */
  spoken: string;
  midi: number;
  natural: boolean;
  /**
   * Posición horizontal, en barras naturales: la natural i ocupa de i a i + 1;
   * un sostenido se centra en la línea entre dos naturales.
   */
  x: number;
  /** Color de la barra (como en el carillón). */
  color: string;
  /** Color suave (como las casillas de la ficha). */
  tint: string;
  /** Texto oscuro sobre la barra (barras claras). */
  darkText: boolean;
}

const STEPS = [
  { solfege: 'SOL', letter: 'G', semis: 0, color: '#2fb3ef', tint: '#d3ecec', darkText: true },
  { solfege: 'LA', letter: 'A', semis: 2, color: '#4466e8', tint: '#dadff5', darkText: false },
  { solfege: 'SI', letter: 'B', semis: 4, color: '#9150cf', tint: '#e6dcf2', darkText: false },
  { solfege: 'DO', letter: 'C', semis: 5, color: '#e8394a', tint: '#f6d4d6', darkText: false },
  { solfege: 'RE', letter: 'D', semis: 7, color: '#ff8a1f', tint: '#fbe0cc', darkText: true },
  { solfege: 'MI', letter: 'E', semis: 9, color: '#ffd21f', tint: '#f8ecc0', darkText: true },
  { solfege: 'FA', letter: 'F', semis: 10, color: '#3fb34f', tint: '#d9efd2', darkText: false },
] as const;

/** SOL5 (la barra más grave). */
const LOWEST_MIDI = 79;
export const NATURAL_COUNT = 15;

const SHARP_COLOR = '#2a3d9e';
const SHARP_TINT = '#d5dbf2';

/** Grave las 3 primeras (SOL, LA, SI), aguda desde el LA de arriba. */
function arrowOf(index: number): '↓' | '' | '↑' {
  if (index < 3) return '↓';
  if (index < 8) return '';
  return '↑';
}

const REGISTER: Record<string, string> = { '↓': ' grave', '': '', '↑': ' aguda' };

function buildBars(): Bar[] {
  const naturals: Bar[] = [];
  const sharps: Bar[] = [];
  for (let i = 0; i < NATURAL_COUNT; i++) {
    const step = STEPS[i % 7]!;
    const midi = LOWEST_MIDI + Math.floor(i / 7) * 12 + step.semis;
    const arrow = arrowOf(i);
    naturals.push({
      name: step.solfege + arrow,
      letter: step.letter + arrow,
      spoken: step.solfege.toLowerCase() + REGISTER[arrow],
      midi,
      natural: true,
      x: i,
      color: step.color,
      tint: step.tint,
      darkText: step.darkText,
    });
    // Hay sostenido si la siguiente natural está a dos semitonos (no entre SI-DO ni MI-FA).
    const nextStep = STEPS[(i + 1) % 7]!;
    const gap = (nextStep.semis - step.semis + 12) % 12;
    if (i < NATURAL_COUNT - 1 && gap === 2) {
      sharps.push({
        name: `${step.solfege}#${arrow}`,
        letter: `${step.letter}#${arrow}`,
        spoken: `${step.solfege.toLowerCase()} sostenido${REGISTER[arrow]}`,
        midi: midi + 1,
        natural: false,
        x: i + 1,
        color: SHARP_COLOR,
        tint: SHARP_TINT,
        darkText: false,
      });
    }
  }
  return [...naturals, ...sharps].sort((a, b) => a.midi - b.midi);
}

export const BARS: Bar[] = buildBars();
export const NATURALS = BARS.filter((bar) => bar.natural);
export const SHARPS = BARS.filter((bar) => !bar.natural);

const BY_NAME = new Map(BARS.map((bar) => [bar.name, bar]));

export function barByName(name: string): Bar {
  const bar = BY_NAME.get(name);
  if (!bar) throw new Error(`No hay ninguna barra «${name}» en el carillón`);
  return bar;
}

export function frequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/**
 * Largo de la barra (1 = la más larga), como en el carillón: las barras se
 * acortan de izquierda a derecha.
 */
export function barLength(x: number): number {
  return 1 - (0.34 * x) / NATURAL_COUNT;
}
