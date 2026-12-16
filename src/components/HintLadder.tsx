import { Icon } from './Icon';

interface Props {
  /** Pistas ya usadas. */
  used: number;
  total: number;
  /** Sin él, ya no quedan pistas. */
  onHint?: () => void;
}

/**
 * Pistas por escalones: un peldaño por pista. Cada una quita otra opción
 * mala, así que se puede pedir ayuda poco a poco antes de rendirse.
 */
export function HintLadder({ used, total, onHint }: Props) {
  return (
    <div className="hint-ladder">
      <ol className="hint-steps" aria-label={`Pistas usadas: ${used} de ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <li key={i} className={i < used ? 'is-used' : ''} aria-hidden="true">
            {i + 1}
          </li>
        ))}
      </ol>
      {onHint ? (
        <button type="button" className="hint-btn" onClick={onHint}>
          <Icon name="bulb" size={20} strokeWidth={2.4} />
          {used === 0 ? 'Pista: quitar una opción' : 'Otra pista: quitar otra'}
        </button>
      ) : (
        <p className="hint-done">¡Ya solo quedan dos! Tú puedes.</p>
      )}
    </div>
  );
}
