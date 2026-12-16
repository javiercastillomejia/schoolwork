import { useEffect, useState } from 'react';
import { pick } from '../lib/random';
import type { MascotInfo } from '../mascots/types';
import { Mascot } from './Mascot';

const MOVES = [
  'Levanta los brazos muy alto, como si quisieras tocar el techo.',
  'Da diez saltitos sin moverte del sitio.',
  'Gira los hombros hacia atrás cinco veces.',
  'Ponte de puntillas y cuenta hasta diez.',
  'Mira por la ventana algo que esté lejos y cuenta hasta veinte.',
];

const SECONDS = 30;

/** La mascota propone una pausa de 30 segundos para moverse un poco. */
export function BreakCard({ mascot, name, onDone }: { mascot: MascotInfo; name: string; onDone: () => void }) {
  const [move] = useState(() => pick(MOVES));
  const [left, setLeft] = useState(SECONDS);

  useEffect(() => {
    if (left <= 0) return;
    const id = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [left]);

  return (
    <section className="break-card" role="status" aria-live="polite">
      <Mascot mascot={mascot} mood="happy" size={150} />
      <h1 className="break-title">¡Hora de estirarse, {name}!</h1>
      <p>Llevas un buen rato estudiando. {move}</p>
      <button type="button" className="btn btn-ok btn-block btn-big" onClick={onDone} autoFocus>
        {left > 0 ? `¡Listo! (${left})` : '¡Listo, a seguir!'}
      </button>
    </section>
  );
}
