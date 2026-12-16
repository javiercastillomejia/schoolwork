import { lazy } from 'react';
import { dayNumber } from '../../../core/srs';
import type { CustomUnit } from '../../types';
import { markReset } from '../../../storage/changes';
import { emptyProgress, linesToday, loadProgress, saveProgress, STORAGE_KEY } from './app/progress';
import { JINGLE_BELLS, linesOf } from './app/songs';

const LINES = linesOf(JINGLE_BELLS);

/**
 * El carillón (xilófono) de 25 barras con los colores del de clase, para
 * tocar libre o practicar Jingle Bells fila a fila. Es una app propia, a
 * pantalla completa y en horizontal, y guarda su progreso aparte.
 */
export const carillon: CustomUnit = {
  kind: 'custom',
  id: 'carillon',
  label: 'Carillón',
  title: 'Xilófono · Jingle Bells',
  subtitle: 'Toca el carillón en la tablet o el móvil y practica Jingle Bells (estrofa y estribillo)',
  book: 'Ficha «Cantar y tocar el carillón: Jingle Bells»',
  lang: 'es-ES',
  App: lazy(() => import('./app/App')),
  summary() {
    const progress = loadProgress();
    const perfect = LINES.filter((l) => (progress.lines[l.key]?.perfect ?? 0) > 0).length;
    const started = LINES.some((l) => progress.lines[l.key]);
    const today = linesToday(progress, dayNumber());
    return {
      percent: Math.round((perfect / LINES.length) * 100),
      // Reto de hoy: tocar la canción entera (todas las filas).
      pending: started ? LINES.filter((l) => !today.includes(l.key)).length : null,
      pendingWord: ['fila', 'filas'],
      detail: `${perfect} de ${LINES.length} filas sin fallos`,
      studyDays: progress.studyDays,
      seenToday: today.length,
    };
  },
  reset() {
    markReset(STORAGE_KEY);
    const progress = loadProgress();
    saveProgress({ ...emptyProgress(), prefs: { ...progress.prefs, line: 0 } });
  },
};
