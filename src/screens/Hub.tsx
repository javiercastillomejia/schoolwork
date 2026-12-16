import { DailyGoal } from '../components/DailyGoal';
import { Icon } from '../components/Icon';
import { Mascot } from '../components/Mascot';
import { ProgressRing } from '../components/ProgressRing';
import { StreakWeek } from '../components/StreakWeek';
import { dayNumber } from '../core/srs';
import { currentStreak } from '../core/stats';
import { plural } from '../lib/text';
import { recentUnits, type Store } from '../storage/store';
import { allStudyDays, SUBJECTS } from '../subjects';
import { dailyGoal, seenToday, stickersOf, subjectPercent, weekOf } from '../subjects/daily';
import { allStatuses, type UnitStatus } from '../subjects/status';

interface Props {
  store: Store;
  onOpen: (subjectId: string, unitId: string) => void;
  onSubject: (subjectId: string) => void;
  onSettings: () => void;
  onStickers: () => void;
}

/**
 * Inicio, de arriba abajo: la tarjeta de hoy (meta y racha de la semana), «Seguir
 * donde lo dejé» (la última unidad abierta), las asignaturas como tarjetas
 * grandes de colores con su anillo de progreso, y el álbum de pegatinas.
 */
export function Hub({ store, onOpen, onSubject, onSettings, onStickers }: Props) {
  const { settings } = store;
  const today = dayNumber();
  // La racha es común: cuenta también los días de las unidades con app propia (los verbos).
  const studyDays = allStudyDays(store);
  const streak = currentStreak(studyDays, today);
  const statuses = allStatuses(store, today);
  const recent = recentUnits(store);
  const last = recent.map((key) => statuses.find((s) => s.key === key)).find((s) => s !== undefined);
  const anyStarted = statuses.some((s) => s.started);
  const stickers = stickersOf(statuses);
  const gotStickers = stickers.filter((s) => s.unlocked);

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

      <div className="card today-card">
        <DailyGoal done={seenToday(store, today)} goal={dailyGoal(settings.age)} name={settings.name} embedded />
        <StreakWeek streak={streak} week={weekOf(studyDays, today)} embedded />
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
                {last.subject.name} · {last.unit.label}
              </span>
              <span className="continue-title" lang={last.unit.lang}>
                {last.unit.title}
              </span>
              <ContinueTag status={last} />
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
                  <ProgressRing percent={subjectPercent(subject, statuses)}>
                    <Mascot mascot={subject.mascot} size={58} />
                  </ProgressRing>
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

      <button type="button" className="card album-link" onClick={onStickers}>
        <span className="album-link-text">
          <span className="section-title">Mis pegatinas</span>
          <span className="muted">
            {gotStickers.length} de {stickers.length} · {gotStickers.length === 0 ? 'la primera, al 25 % de una unidad' : '¡sigue coleccionando!'}
          </span>
        </span>
        <span className="album-link-peek" aria-hidden="true">
          {(gotStickers.length > 0 ? gotStickers.slice(-3) : stickers.slice(0, 3)).map((s) => (
            <span key={s.id} className={`sticker-mini subject-${s.subject.theme} ${s.unlocked ? '' : 'is-locked'}`}>
              <Mascot mascot={s.subject.mascot} mood={s.mood} size={36} />
            </span>
          ))}
        </span>
        <Icon name="arrowRight" size={24} strokeWidth={3} />
      </button>
    </main>
  );
}

/**
 * Debajo de «Seguir donde lo dejé»: cuánto lleva aprendido y si le queda reto,
 * sin otro número de preguntas que se confunda con el de la meta de hoy.
 */
function ContinueTag({ status }: { status: UnitStatus }) {
  const { percent, pending } = status;
  const reto = pending === null ? '¡empieza!' : pending > 0 ? 'reto pendiente' : 'reto cumplido ✓';
  return (
    <span className={`unit-pending ${pending === 0 ? 'is-done' : ''}`}>
      {percent} % aprendido · {reto}
    </span>
  );
}
