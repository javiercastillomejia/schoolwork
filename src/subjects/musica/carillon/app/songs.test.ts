import { describe, expect, it } from 'vitest';
import { BARS, NATURALS, SHARPS, frequency } from './notes';
import { JINGLE_BELLS, linesOf } from './songs';

/** Las notas de la ficha de Eva, fila a fila, copiadas tal cual. */
const SHEET = {
  Estrofa: [
    'LA↓ MI RE DO LA↓',
    'LA↓ MI RE DO LA↓',
    'LA↓ MI RE DO SOL',
    'LA↑ SOL FA RE MI',
    'LA↓ MI RE DO LA↓',
    'LA↓ MI RE DO SI↓',
    'LA↓ FA MI RE SOL SOL SOL SOL',
    'LA↑ SOL FA RE DO',
  ],
  Estribillo: [
    'MI MI MI MI MI MI',
    'MI SOL DO RE MI',
    'FA FA FA FA FA MI MI',
    'MI MI RE RE MI RE SOL',
    'MI MI MI MI MI MI',
    'MI SOL DO RE FA',
    'FA FA FA FA FA FA MI',
    'MI MI SOL SOL FA RE DO',
  ],
};

describe('carillón', () => {
  it('tiene 25 barras: 15 de colores y 10 sostenidos, de SOL grave a SOL agudo', () => {
    expect(BARS).toHaveLength(25);
    expect(NATURALS).toHaveLength(15);
    expect(SHARPS).toHaveLength(10);
    expect(NATURALS.map((b) => b.name)).toEqual([
      'SOL↓', 'LA↓', 'SI↓', 'DO', 'RE', 'MI', 'FA', 'SOL', 'LA↑', 'SI↑', 'DO↑', 'RE↑', 'MI↑', 'FA↑', 'SOL↑',
    ]);
    // Cromático: cada barra, un semitono más que la anterior.
    BARS.forEach((bar, i) => i > 0 && expect(bar.midi).toBe(BARS[i - 1]!.midi + 1));
    expect(new Set(BARS.map((b) => b.name)).size).toBe(25);
  });

  it('el LA↓ suena a 880 Hz (LA5) y cada barra está afinada', () => {
    expect(frequency(NATURALS[1]!.midi)).toBeCloseTo(880, 5);
    expect(frequency(NATURALS[0]!.midi)).toBeCloseTo(783.99, 1);
  });

  it('los colores son los del carillón: DO rojo, RE naranja, MI amarillo…', () => {
    const colorOf = (name: string) => NATURALS.find((b) => b.name === name)!.color;
    expect(colorOf('DO')).toBe(colorOf('DO↑'));
    expect(colorOf('SOL↓')).toBe(colorOf('SOL'));
    expect(new Set(SHARPS.map((b) => b.color)).size).toBe(1);
  });
});

describe('Jingle Bells', () => {
  it('coincide con la ficha, fila a fila', () => {
    for (const section of JINGLE_BELLS.sections) {
      const sheet = SHEET[section.title as keyof typeof SHEET];
      expect(sheet, section.title).toBeDefined();
      expect(section.lines.map((l) => l.notes.map((n) => n.bar.name).join(' '))).toEqual(sheet);
    }
  });

  it('cada casilla tiene su sílaba y una duración', () => {
    const lines = linesOf(JINGLE_BELLS);
    expect(lines).toHaveLength(16);
    for (const line of lines) {
      for (const note of line.notes) {
        expect(note.text.trim().length).toBeGreaterThan(0);
        expect(note.beats).toBeGreaterThan(0);
      }
    }
    expect(new Set(lines.map((l) => l.key)).size).toBe(16);
  });

  it('las dos sílabas de una casilla van con un solo golpe', () => {
    const first = linesOf(JINGLE_BELLS)[1]!;
    expect(first.notes[0]!.text).toBe('In a');
    expect(first.notes[3]!.text).toBe('o-pen');
  });
});
