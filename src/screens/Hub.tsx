import { Icon } from '../components/Icon';
import { Mascot } from '../components/Mascot';
import { PendingTag } from '../components/UnitCard';
import { dayNumber } from '../core/srs';
import { currentStreak } from '../core/stats';
import { plural } from '../lib/text';
import { recentUnits, type Store } from '../storage/store';
import { allStudyDays, SUBJECTS } from '../subjects';
import { allStatuses } from '../subjects/status';

interface Props {
  store: Store;
  onOpen: (subjectId: string, unitId: string) => void;
  onSubject: (subjectId: string) => void;
  onSettings: () => void;
}

/**
 * Inicio, de arriba abajo: «Seguir donde lo dejé» (la última unidad abierta)
 * y las asignaturas como tarjetas grandes de colores; sus unidades están
 * dentro de cada una.
 */
export function Hub({ store, onOpen, onSubject, onSettings }: Props) {
  const { settings } = store;
  const today = dayNumber();
  // La racha es común: cuenta también los días de las unidades con app propia (los verbos).
  const streak = currentStreak(allStudyDays(store), today);
  const statuses = allStatuses(store, today);
  const recent = recentUnits(store);
  const last = recent.map((key) => statuses.find((s) => s.key === key)).find((s) => s !== undefined);
  const anyStarted = statuses.some((s) => s.started);

  return (
    <main className="screen hub">
      <header className="home-head">
        <span className="avatar" aria-hidden="true">
          {settings.name.charAt(0).toUpperCase()}
        </span>
        <h1 className="title">¡Hola, {settings.name}!</h1>
        <button type="button" className="icon-btn" onClick={onSettings} aria-label="Ajustes">
          <Icon name="settings" strokeWidth={2.2} />
        </button>
      </header>

      <div className="pills">
        <span className="pill pill-flame">
          <Icon name="flame" size={20} color="var(--flame)" />
          {streak > 0 ? plural(streak, 'día seguido', 'días seguidos') : 'Empieza tu racha'}
        </span>
      </div>

      {last && (
        <section aria-labelledby="hub-continue">
          <h2 id="hub-continue" className="hub-section">
            Seguir donde lo dejé
          </h2>
          <button
            type="button"
            className={`continue-card subject-${last.subject.theme}`}
            onClick={() => onOpen(last.subject.id, last.unit.id)}
          >
            <span className="continue-mascot" aria-hidden="true">
              <Mascot mascot={last.subject.mascot} size={60} />
            </span>
            <span className="continue-text">
              <span className="continue-kicker" lang={last.subject.units[0]?.lang}>
                {last.subject.icon} {last.subject.name} · {last.unit.label}
              </span>
              <span className="continue-title" lang={last.unit.lang}>
                {last.unit.title}
              </span>
              <PendingTag pending={last.pending} word={last.word} />
            </span>
            <span className="continue-go" aria-hidden="true">
              <Icon name="arrowRight" size={26} strokeWidth={3} />
            </span>
          </button>
        </section>
      )}

      <section aria-labelledby="hub-subjects">
        <h2 id="hub-subjects" className="hub-section">
          {anyStarted ? 'Asignaturas' : '¿Por dónde empezamos?'}
        </h2>
        <ul className="subject-grid">
          {SUBJECTS.map((subject) => {
            const mine = statuses.filter((s) => s.subject === subject);
            const due = mine.filter((s) => s.started && (s.pending ?? 0) > 0).length;
            const only = subject.units.length === 1 ? subject.units[0] : undefined;
            return (
              <li key={subject.id}>
                <button
                  type="button"
                  className={`subject-card subject-${subject.theme}`}
                  onClick={() => (only ? onOpen(subject.id, only.id) : onSubject(subject.id))}
                >
                  <span className="subject-card-icon" aria-hidden="true">
                    {subject.icon}
                  </span>
                  <span className="subject-card-mascot" aria-hidden="true">
                    <Mascot mascot={subject.mascot} size={64} />
                  </span>
                  <span className="subject-card-name" lang={subject.units[0]?.lang}>
                    {subject.name}
                  </span>
                  <span className="subject-card-detail" lang={only?.lang}>
                    {only ? only.title : plural(subject.units.length, 'unidad', 'unidades')}
                  </span>
                  {due > 0 && <span className="subject-card-due">{plural(due, 'reto', 'retos')} hoy</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="fine-print">Aquí irán apareciendo más asignaturas y unidades.</p>
    </main>
  );
}
