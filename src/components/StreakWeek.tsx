import type { WeekDay } from '../subjects/daily';
import { plural } from '../lib/text';
import { Icon } from './Icon';

/** La racha como una semana: llama en los días estudiados y hoy marcado. */
export function StreakWeek({ streak, week }: { streak: number; week: WeekDay[] }) {
  return (
    <section className="card week" aria-labelledby="week-title">
      <h2 id="week-title" className="week-head">
        <Icon name="flame" size={26} color="var(--flame)" />
        <span className="week-count">{streak > 0 ? plural(streak, 'día seguido', 'días seguidos') : 'Empieza tu racha hoy'}</span>
      </h2>
      <ol className="week-days">
        {week.map((d) => (
          <li key={d.day} className={`day is-${d.state}`}>
            <span className="day-dot" aria-hidden="true">
              {d.state === 'done' && <Icon name="flame" size={18} color="currentColor" />}
            </span>
            <span aria-hidden="true">{d.label}</span>
            <span className="sr-only">
              {d.name}: {d.state === 'done' ? 'estudiado' : d.state === 'today' ? 'hoy, aún no' : d.state === 'missed' ? 'sin estudiar' : 'por llegar'}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
