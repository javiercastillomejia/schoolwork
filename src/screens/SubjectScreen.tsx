import { Icon } from '../components/Icon';
import { Mascot } from '../components/Mascot';
import { UnitCard } from '../components/UnitCard';
import { dayNumber } from '../core/srs';
import type { Store } from '../storage/store';
import { unitStatus } from '../subjects/status';
import type { Subject } from '../subjects/types';

interface Props {
  store: Store;
  subject: Subject;
  onOpen: (unitId: string) => void;
  onBack: () => void;
  onSettings: () => void;
}

/** Una asignatura: su mascota y la lista de sus unidades. */
export function SubjectScreen({ store, subject, onOpen, onBack, onSettings }: Props) {
  const today = dayNumber();
  const lang = subject.units[0]?.lang;

  return (
    <main className={`screen subject-screen subject-${subject.theme}`}>
      <header className="topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Inicio">
          <Icon name="home" size={22} strokeWidth={2.4} />
        </button>
        <div className="unit-heading">
          <span className="unit-kicker">{subject.nameEs}</span>
          <h1 className="title unit-name" lang={lang}>
            {subject.icon} {subject.name}
          </h1>
        </div>
        <button type="button" className="icon-btn" onClick={onSettings} aria-label="Ajustes">
          <Icon name="settings" strokeWidth={2.2} />
        </button>
      </header>

      <div className="subject-head">
        <span className="subject-mascot">
          <Mascot mascot={subject.mascot} size={64} />
        </span>
        <p className="muted">
          Con {subject.mascot.name}, {subject.mascot.species}. ¿Qué unidad toca?
        </p>
      </div>

      <ul className="unit-list">
        {subject.units.map((unit) => (
          <li key={unit.id}>
            <UnitCard status={unitStatus(store, subject, unit, today)} onOpen={() => onOpen(unit.id)} />
          </li>
        ))}
      </ul>
    </main>
  );
}
