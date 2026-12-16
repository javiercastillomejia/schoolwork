import { Icon } from '../components/Icon';
import { Mascot } from '../components/Mascot';
import { PendingTag } from '../components/UnitCard';
import { dayNumber } from '../core/srs';
import { currentStreak } from '../core/stats';
import { plural } from '../lib/text';
import { recentUnits, type Store } from '../storage/store';
import { allStudyDays, SUBJECTS } from '../subjects';
import { allStatuses, todayPicks } from '../subjects/status';

interface Props {
  store: Store;
  onOpen: (subjectId: string, unitId: string) => void;
  onSubject: (subjectId: string) => void;
  onSettings: () => void;
}

/**
 * Inicio, de arriba abajo: «Seguir donde lo dejé» (la última unidad abierta),
 * «Hoy toca» (lo que queda del reto de hoy) y las asignaturas como tarjetas
 * grandes de colores; sus unidades están dentro de cada una.
 */
export function Hub({ store, onOpen, onSubject, onSettings }: Props) {
  const { settings } = store;
  const today = dayNumber();
  // La racha es común: cuenta también los días de las unidades con app propia (los verbos).
  const streak = currentStreak(allStudyDays(store), today);
  const statuses = allStatuses(store, today);
  const recent = recentUnits(store);
  const last = recent.map((key) => statuses.find((s) => s.key === key)).find((s) => s !== undefined);
  const picks = todayPicks(
    statuses.filter((s) => s !== last),
    recent,
  );
  const anyStarted = statuses.some((s) => s.started);
  const allDone = anyStarted && picks.length === 0 && (last?.pending ?? 0) === 0;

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

      {picks.length > 0 && (
        <section aria-labelledby="hub-today">
          <h2 id="hub-today" className="hub-section">
            Hoy toca
          </h2>
          <ul className="today-list">
            {picks.map((s) => (
              <li key={s.key}>
                <button type="button" className={`today-row subject-${s.subject.theme}`} onClick={() => onOpen(s.subject.id, s.unit.id)}>
                  <span className="today-icon" aria-hidden="true">
                    {s.subject.icon}
                  </span>
                  <span className="today-text">
                    <span className="today-title" lang={s.unit.lang}>
                      {s.unit.title}
                    </span>
                    <span className="today-detail">
                      {s.subject.name} · {plural(s.pending ?? 0, s.word[0], s.word[1])}
                    </span>
                  </span>
                  <Icon name="arrowRight" size={20} strokeWidth={3} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {allDone && (
        <p className="today-done">
          <Icon name="check" size={18} strokeWidth={3.5} /> ¡Retos de hoy cumplidos! Si te apetece, elige otra cosa.
        </p>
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
