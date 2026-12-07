import { barByName, type Bar } from './notes';

/**
 * Canciones para practicar. Jingle Bells es la de la ficha de Eva («Cantar y
 * tocar el carillón», ficha de Ainhoa De Lamo Ortega, 2022): la versión
 * simplificada de clase, con sus variantes de notas tal cual.
 *
 * Cada casilla es una nota (un golpe). Dos sílabas en una casilla («In a»)
 * se cantan con la misma nota y un solo golpe.
 *
 * La ficha no trae el ritmo («se ensaya de oído»): los `beats` (en negras)
 * solo sirven para que el botón Escuchar suene parecido a la canción.
 */

export interface SongNote {
  bar: Bar;
  /** Sílaba (o sílabas) que se canta con esta nota. */
  text: string;
  beats: number;
}

export interface SongLine {
  /** Clave para guardar el progreso; no debe cambiar. */
  key: string;
  section: string;
  /** Número de fila dentro de su apartado (como en la ficha). */
  number: number;
  lyric: string;
  notes: SongNote[];
}

export interface Song {
  id: string;
  title: string;
  /** Negras por minuto al escuchar. */
  tempo: number;
  sections: { title: string; lines: SongLine[] }[];
}

/** Una fila de la ficha: cada casilla es 'NOTA sílaba' (la sílaba puede llevar espacios). */
type Row = [lyric: string, cells: string[], beats: number[]];

function section(songId: string, id: string, title: string, rows: Row[]) {
  return {
    title,
    lines: rows.map(([lyric, cells, beats], i): SongLine => {
      if (cells.length !== beats.length) throw new Error(`«${lyric}»: ${cells.length} notas y ${beats.length} duraciones`);
      return {
        key: `${songId}:${id}-${i + 1}`,
        section: title,
        number: i + 1,
        lyric,
        notes: cells.map((cell, j) => {
          const space = cell.indexOf(' ');
          return { bar: barByName(cell.slice(0, space)), text: cell.slice(space + 1), beats: beats[j]! };
        }),
      };
    }),
  };
}

const JINGLE = ['MI Jin-', 'MI -gle', 'MI bells', 'MI jin-', 'MI -gle', 'MI bells'];

export const JINGLE_BELLS: Song = {
  id: 'jingle-bells',
  title: 'Jingle Bells',
  tempo: 108,
  sections: [
    section('jingle-bells', 'estrofa', 'Estrofa', [
      ['Dashing through the snow', ['LA↓ Dash-', 'MI -ing', 'RE through', 'DO the', 'LA↓ snow'], [1, 1, 1, 1, 3]],
      ['In a one-horse open sleigh', ['LA↓ In a', 'MI one', 'RE horse', 'DO o-pen', 'LA↓ sleigh'], [1, 1, 1, 1, 3]],
      ['O’er the fields we go', ['LA↓ O’er', 'MI the', 'RE fields', 'DO we', 'SOL go'], [1, 1, 1, 1, 3]],
      ['Laughing all the way', ['LA↑ Laugh-', 'SOL -ing', 'FA all', 'RE the', 'MI way'], [1, 1, 1, 1, 3]],
      ['Bells on bobtail ring', ['LA↓ Bells', 'MI on', 'RE bob-', 'DO -tail', 'LA↓ ring'], [1, 1, 1, 1, 3]],
      ['Making spirits bright', ['LA↓ Mak-', 'MI -ing', 'RE spi-', 'DO -rits', 'SI↓ bright'], [1, 1, 1, 1, 3]],
      [
        'What fun it is to ride and sing',
        ['LA↓ What', 'FA fun', 'MI it', 'RE is', 'SOL to', 'SOL ride', 'SOL and', 'SOL sing'],
        [1, 1, 1, 1, 1, 1, 1, 1],
      ],
      ['A sleighing song tonight', ['LA↑ A sleigh-', 'SOL -ing', 'FA song', 'RE to-', 'DO -night'], [1, 1, 1, 1, 4]],
    ]),
    section('jingle-bells', 'estribillo', 'Estribillo', [
      ['Jingle bells, jingle bells', JINGLE, [1, 1, 2, 1, 1, 2]],
      ['Jingle all the way', ['MI Jin-', 'SOL -gle', 'DO all', 'RE the', 'MI way'], [1, 1, 1.5, 0.5, 4]],
      ['Oh, what fun it is to ride', ['FA Oh', 'FA what', 'FA fun', 'FA it', 'FA is', 'MI to', 'MI ride'], [1, 1, 1.5, 0.5, 1, 1, 2]],
      ['In a one-horse open sleigh', ['MI In', 'MI a', 'RE one', 'RE horse', 'MI o-', 'RE -pen', 'SOL sleigh'], [0.5, 0.5, 1, 1, 1, 1, 2]],
      ['Jingle bells, jingle bells', JINGLE, [1, 1, 2, 1, 1, 2]],
      ['Jingle all the way', ['MI Jin-', 'SOL -gle', 'DO all', 'RE the', 'FA way'], [1, 1, 1.5, 0.5, 4]],
      ['Oh, what fun it is to ride', ['FA Oh', 'FA what', 'FA fun', 'FA it', 'FA is', 'FA to', 'MI ride'], [1, 1, 1.5, 0.5, 1, 1, 2]],
      ['In a one-horse open sleigh', ['MI In', 'MI a', 'SOL one', 'SOL horse', 'FA o-', 'RE -pen', 'DO sleigh'], [0.5, 0.5, 1, 1, 1, 1, 4]],
    ]),
  ],
};

export const SONGS: Song[] = [JINGLE_BELLS];

/** Todas las filas de la canción, seguidas. */
export function linesOf(song: Song): SongLine[] {
  return song.sections.flatMap((s) => s.lines);
}
