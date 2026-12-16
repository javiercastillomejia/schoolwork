import { Icon } from './Icon';

interface Props {
  /** Pistas ya usadas. */
  used: number;
  total: number;
  /** Sin él, ya no quedan pistas. */
  onHint?: () => void;
}

/**
 * Pistas por escalones: cada una quita otra opción mala, así que se puede
 * pedir ayuda poco a poco antes de rendirse. Una bombilla por pista dentro
 * del mismo botón: encendida si aún se puede usar, apagada si ya se ha usado.
 */
export function HintLadder({ used, total, onHint }: Props) {
  const left = total - used;
  const bulbs = (
    <span className="hint-bulbs" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < left ? '' : 'is-used'}>
          <Icon name="bulb" size={16} strokeWidth={2.6} />
        </span>
      ))}
    </span>
  );
  return (
    <div className="hint-ladder">
      {onHint ? (
        <button
          type="button"
          className="hint-btn"
          onClick={onHint}
          aria-label={`Pedir una pista: quita una opción mala. ${left === 1 ? 'Queda 1 pista' : `Quedan ${left} pistas`}.`}
        >
          {bulbs}
          <span>{used === 0 ? 'Pista: quitar una mala' : 'Otra pista'}</span>
          <span className="hint-left">{left === 1 ? 'queda 1' : `quedan ${left}`}</span>
        </button>
      ) : (
        <p className="hint-done">
          {bulbs}
          ¡Ya solo quedan dos! Tú puedes.
        </p>
      )}
    </div>
  );
}
