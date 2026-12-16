import { plural } from '../lib/text';
import type { UnitStatus } from '../subjects/status';
import { Icon } from './Icon';

/** Tarjeta de una unidad: su reto de hoy y cuánto lleva aprendido. */
export function UnitCard({ status, onOpen }: { status: UnitStatus; onOpen: () => void }) {
  const { unit, percent, pending, detail, word } = status;
  return (
    <button type="button" className="unit-card" onClick={onOpen}>
      <span className="unit-card-top">
        <span className="unit-label" lang={unit.lang}>
          {unit.label}
        </span>
        <PendingTag pending={pending} word={word} />
      </span>
      <span className="unit-title" lang={unit.lang}>
        {unit.title}
      </span>
      <span className="unit-subtitle">{unit.subtitle}</span>
      <span className="meter" aria-hidden="true">
        <span style={{ width: `${Math.max(percent, 2)}%` }} />
      </span>
      <span className="unit-foot">
        <span>{percent} % aprendido</span>
        <span>{detail}</span>
        <Icon name="arrowRight" size={20} strokeWidth={3} />
      </span>
    </button>
  );
}

export function PendingTag({ pending, word }: { pending: number | null; word: [string, string] }) {
  if (pending === null) return <span className="unit-pending">¡Empieza!</span>;
  if (pending > 0) return <span className="unit-pending">Reto de hoy: {plural(pending, word[0], word[1])}</span>;
  return (
    <span className="unit-pending is-done">
      <Icon name="check" size={14} strokeWidth={3.5} /> Reto cumplido
    </span>
  );
}
