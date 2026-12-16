import { lazy } from 'react';
import { dayNumber } from '../../../core/srs';
import { markReset } from '../../../storage/changes';
import type { CustomUnit } from '../../types';
import { FACTS, isKnown, todayPlan } from './app/facts';
import { emptyProgress, loadProgress, saveProgress, STORAGE_KEY } from './app/progress';

/**
 * Las tablas de multiplicar del 1 al 10 con tarjetas que se giran: delante la
 * operación, detrás el resultado con su truco y su dibujo de puntos. Repite
 * más las que se fallan (cajas de Leitner) y colorea un mapa de 10 × 10.
 * Es una app propia y guarda su progreso aparte.
 */
export const tablas: CustomUnit = {
  kind: 'custom',
  id: 'tablas',
  label: 'Tablas',
  title: 'Las tablas de multiplicar',
  subtitle: 'Tarjetas que se giran, con trucos para las que se olvidan y un mapa de las 100 operaciones',
  book: 'Tablas del 1 al 10',
  lang: 'es-ES',
  App: lazy(() => import('./app/App')),
  summary() {
    const progress = loadProgress();
    const known = FACTS.filter((f) => isKnown(progress.facts[f.id])).length;
    const started = Object.keys(progress.facts).length > 0;
    return {
      percent: Math.round((known / FACTS.length) * 100),
      pending: started ? todayPlan(progress.facts, dayNumber()).length : null,
      pendingWord: ['tarjeta', 'tarjetas'],
      detail: `${known} de ${FACTS.length} sabidas`,
      studyDays: progress.studyDays,
      seenToday: Object.values(progress.facts).filter((c) => c?.lastSeen === dayNumber()).length,
    };
  },
  reset() {
    markReset(STORAGE_KEY);
    const progress = loadProgress();
    saveProgress({ ...emptyProgress(), prefs: progress.prefs });
  },
};
