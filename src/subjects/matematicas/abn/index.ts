import { lazy } from 'react';
import { markReset } from '../../../storage/changes';
import type { CustomUnit } from '../../types';
import { DAILY_GOAL, doneToday, emptyProgress, lastTenPerfect, loadProgress, saveProgress, STORAGE_KEY } from './app/progress';

/**
 * Multiplicaciones por el método ABN, con la misma cuadrícula que los
 * exámenes del cole: cuatro cifras por una o por dos. Genera las que haga
 * falta, comprueba casilla a casilla y da pistas sin decir el resultado.
 * Es una app propia y guarda su progreso aparte.
 */
export const abn: CustomUnit = {
  kind: 'custom',
  id: 'abn',
  label: 'ABN',
  title: 'Multiplicaciones ABN',
  subtitle: 'Cuatro cifras por una o por dos, en la cuadrícula del examen',
  book: 'Método ABN',
  lang: 'es-ES',
  App: lazy(() => import('./app/App')),
  summary() {
    const progress = loadProgress();
    const today = doneToday(progress);
    const started = progress.done.length > 0;
    return {
      percent: lastTenPerfect(progress) * 10,
      pending: started ? Math.max(0, DAILY_GOAL - today) : null,
      pendingWord: ['multiplicación', 'multiplicaciones'],
      detail: `${lastTenPerfect(progress)} de las 10 últimas perfectas`,
      studyDays: progress.studyDays,
      seenToday: today,
    };
  },
  reset() {
    markReset(STORAGE_KEY);
    const progress = loadProgress();
    saveProgress({ ...emptyProgress(), prefs: progress.prefs });
  },
};
