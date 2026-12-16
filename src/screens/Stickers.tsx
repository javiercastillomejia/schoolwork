import { Icon } from '../components/Icon';
import { Mascot } from '../components/Mascot';
import { dayNumber } from '../core/srs';
import type { Store } from '../storage/store';
import { stickersOf } from '../subjects/daily';
import { allStatuses } from '../subjects/status';

/**
 * El álbum de pegatinas: cuatro por unidad, una cada 25 % aprendido. Las que
 * faltan se ven como silueta, con lo que hay que hacer para conseguirlas.
 */
export function Stickers({ store, onBack }: { store: Store; onBack: () => void }) {
  const stickers = stickersOf(allStatuses(store, dayNumber()));
  const got = stickers.filter((s) => s.unlocked).length;
  const units = [...new Set(stickers.map((s) => s.id.split('@')[0]!))];

  return (
    <main className="screen stickers">
      <header className="topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Volver">
          <Icon name="back" strokeWidth={2.4} />
        </button>
        <div className="topbar-title">
          <h1 className="title">Mis pegatinas</h1>
          <p className="muted">
            {got} de {stickers.length} · una cada 25 % aprendido
          </p>
        </div>
        <span className="topbar-spacer" />
      </header>

      {units.map((key) => {
        const mine = stickers.filter((s) => s.id.startsWith(`${key}@`));
        const first = mine[0]!;
        return (
          <section key={key} className={`card album-unit subject-${first.subject.theme}`}>
            <h2 className="album-title">
              <span aria-hidden="true">{first.subject.icon}</span> <span lang={first.unitLang}>{first.unitTitle}</span>
            </h2>
            <ul className="album">
              {mine.map((s) => (
                <li key={s.id} className={`sticker ${s.unlocked ? '' : 'is-locked'}`}>
                  <Mascot mascot={s.subject.mascot} mood={s.mood} size={64} />
                  <span className="sticker-at">{s.unlocked ? '¡Conseguida!' : `Al ${s.at} %`}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
