import { plural } from '../lib/text';

interface Props {
  done: number;
  goal: number;
  name: string;
  /** Dentro de otra tarjeta (la de «Hoy» del inicio), sin tarjeta propia. */
  embedded?: boolean;
}

const STEPS = 4;

/**
 * La meta de hoy: unas cuantas preguntas en cualquier asignatura, en cuatro
 * tramos. Un objetivo pequeño y concreto («te quedan 5») se entiende mejor
 * que una racha abstracta; al cumplirlo se abre el regalo.
 */
export function DailyGoal({ done, goal, name, embedded = false }: Props) {
  const reached = done >= goal;
  const perStep = goal / STEPS;
  const left = Math.max(0, goal - done);
  return (
    <section className={`${embedded ? '' : 'card '}goal`} aria-labelledby="goal-title">
      <div className="goal-body">
        <h2 id="goal-title" className="goal-title">
          Meta de hoy: {goal} preguntas
        </h2>
        <div
          className="goal-steps"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={goal}
          aria-valuenow={Math.min(done, goal)}
          aria-label="Meta de hoy"
        >
          {Array.from({ length: STEPS }, (_, i) => {
            const fill = Math.min(1, Math.max(0, (done - i * perStep) / perStep));
            return (
              <span key={i}>
                <span style={{ width: `${fill * 100}%` }} />
              </span>
            );
          })}
        </div>
        <p className="goal-note">
          {reached
            ? `¡Meta cumplida, ${name}!`
            : done === 0
              ? 'Contesta preguntas de cualquier asignatura.'
              : `¡Te ${left === 1 ? 'queda' : 'quedan'} ${plural(left, 'pregunta', 'preguntas')}, ${name}!`}
        </p>
      </div>
      <span className={`goal-chest ${reached ? 'is-open' : ''}`} aria-hidden="true">
        {reached ? '🎉' : '🎁'}
      </span>
    </section>
  );
}
