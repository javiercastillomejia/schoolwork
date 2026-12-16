import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cardOf, dayNumber, type CardState } from '../../../../core/srs';
import { shuffle } from '../../../../lib/random';
import { canSpeak, speak } from '../../../../lib/speech';
import { Seal } from '../../../../mascots/Seal';
import type { MascotMood } from '../../../../mascots/types';
import type { CustomUnitProps } from '../../../types';
import {
  answerCard,
  askFor,
  expected,
  FACTS,
  factsOf,
  hintFor,
  isKnown,
  levelOf,
  morePlan,
  RETRY_GAP,
  SESSION_MAX,
  TABLE_TRICKS,
  TABLES,
  todayPlan,
  troubleFacts,
  type Ask,
  type Fact,
  type Level,
} from './facts';
import { loadProgress, saveProgress, type Mode, type Progress } from './progress';
import './tablas.css';

/**
 * Las tablas de multiplicar con tarjetas que se giran. Delante sale la
 * operación; al girarla, el resultado con su truco, la otra forma
 * (conmutativa) y el dibujo de puntos. Lola, la foca, gana un pez por cada
 * acierto a la primera.
 */

type Kind = 'today' | 'more' | 'table' | 'trouble';

interface Item {
  fact: Fact;
  ask: Ask;
  /** Ya se falló en esta vuelta: sale otra vez para afianzarla. */
  retry: boolean;
}

interface Run {
  kind: Kind;
  title: string;
  queue: Item[];
  index: number;
  /** Tarjetas distintas de la vuelta. */
  total: number;
  fish: number;
  streak: number;
  /** Operaciones falladas en esta vuelta (para el resumen). */
  missed: string[];
}

type Screen = { name: 'home' } | { name: 'table'; table: number } | { name: 'tricks' } | { name: 'run' } | { name: 'done' };

/** Lo que ha pasado al girar la tarjeta. */
type Reveal = null | { correct: boolean; given: number | null };

const LEVEL_LABEL: Record<Level, string> = {
  new: 'Sin ver',
  oops: 'Se resiste',
  learning: 'Aprendiendo',
  good: 'Me la sé',
  master: '¡Dominada!',
};

const MAX_DIGITS = 3;

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function makeItems(facts: Fact[], progress: Progress, allowMissing: boolean): Item[] {
  return facts.map((fact) => ({ fact, ask: allowMissing ? askFor(progress.facts[fact.id]) : 'product', retry: false }));
}

function Dots({ fact }: { fact: Fact }) {
  return (
    <div className="tb-dots" style={{ gridTemplateColumns: `repeat(${fact.b}, 13px)` }} aria-label={`${fact.a} filas de ${fact.b}`}>
      {Array.from({ length: fact.product }, (_, i) => (
        <span key={i} className={Math.floor(i / fact.b) % 2 === 0 ? 'tb-dot' : 'tb-dot is-alt'} />
      ))}
    </div>
  );
}

function Question({ fact, ask, typed }: { fact: Fact; ask: Ask; typed: string | null }) {
  const slot = <span className={typed ? 'tb-slot is-filled' : 'tb-slot'}>{typed || '?'}</span>;
  return ask === 'missing' ? (
    <div className="tb-q">
      {fact.a} × {slot} = {fact.product}
    </div>
  ) : (
    <div className="tb-q">
      {fact.a} × {fact.b} = {slot}
    </div>
  );
}

function Keypad({ onDigit, onDelete, onOk, okDisabled }: { onDigit: (d: string) => void; onDelete: () => void; onOk: () => void; okDisabled: boolean }) {
  return (
    <div className="tb-keypad">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
        <button key={d} type="button" onClick={() => onDigit(d)}>
          {d}
        </button>
      ))}
      <button type="button" className="is-soft" onClick={onDelete} aria-label="Borrar">
        ⌫
      </button>
      <button type="button" onClick={() => onDigit('0')}>
        0
      </button>
      <button type="button" className="is-ok" onClick={onOk} disabled={okDisabled}>
        OK
      </button>
    </div>
  );
}

/** Mini tarjeta de la tabla: se gira al tocarla. */
function MiniCard({ fact, card, flipped, onFlip }: { fact: Fact; card: CardState | undefined; flipped: boolean; onFlip: () => void }) {
  return (
    <button type="button" className={`tb-mini lv-${levelOf(card)}${flipped ? ' is-flipped' : ''}`} onClick={onFlip} aria-label={`${fact.a} por ${fact.b}`}>
      <span className="tb-mini-inner">
        <span className="tb-face tb-front">
          {fact.a} × {fact.b}
        </span>
        <span className="tb-face tb-back">{fact.product}</span>
      </span>
    </button>
  );
}

export default function TablasApp({ name, onExit }: CustomUnitProps) {
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [saveFailed, setSaveFailed] = useState(false);
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [run, setRun] = useState<Run | null>(null);
  const [typed, setTyped] = useState('');
  const [flipped, setFlipped] = useState(false);
  const [reveal, setReveal] = useState<Reveal>(null);
  const [mood, setMood] = useState<MascotMood>('normal');
  const [miniFlipped, setMiniFlipped] = useState<Set<string>>(new Set());
  const advance = useRef<number | null>(null);

  const mode = progress.prefs.mode;
  const today = dayNumber();
  const first = name.trim().split(/\s+/)[0] || '';

  useEffect(() => {
    setSaveFailed(!saveProgress(progress));
  }, [progress]);

  useEffect(
    () => () => {
      if (advance.current !== null) window.clearTimeout(advance.current);
    },
    [],
  );

  const plan = useMemo(() => todayPlan(progress.facts, today), [progress.facts, today]);
  const trouble = useMemo(() => troubleFacts(progress.facts), [progress.facts]);
  const known = FACTS.filter((f) => isKnown(progress.facts[f.id])).length;
  const started = Object.keys(progress.facts).length > 0;

  const item = run && screen.name === 'run' ? run.queue[run.index] : undefined;

  const start = useCallback(
    (kind: Kind, facts: Fact[], title: string) => {
      if (facts.length === 0) return;
      const list = facts.slice(0, kind === 'table' ? facts.length : SESSION_MAX);
      setRun({ kind, title, queue: makeItems(list, progress, kind !== 'table'), index: 0, total: list.length, fish: 0, streak: 0, missed: [] });
      setTyped('');
      setFlipped(false);
      setReveal(null);
      setMood('normal');
      setScreen({ name: 'run' });
    },
    [progress],
  );

  /** Apunta la respuesta de la tarjeta actual y la gira. */
  const answer = useCallback(
    (correct: boolean, given: number | null) => {
      if (!run || !item || reveal) return;
      setFlipped(true);
      setReveal({ correct, given });
      setMood(correct ? 'happy' : 'oops');
      const { fact } = item;
      setProgress((p) => {
        const card = cardOf(p.facts, fact.id);
        // Al acertar la repetida de un fallo, sigue en la caja 1 pero ya no toca hasta mañana.
        const next = item.retry ? (correct ? { ...card, due: Math.max(card.due, today + 1) } : answerCard(card, false, today)) : answerCard(card, correct, today);
        const streak = item.retry ? run.streak : correct ? run.streak + 1 : 0;
        return {
          ...p,
          facts: { ...p.facts, [fact.id]: next },
          studyDays: p.studyDays.includes(today) ? p.studyDays : [...p.studyDays, today],
          best: Math.max(p.best, streak),
        };
      });
      setRun((r) => {
        if (!r) return r;
        const queue = [...r.queue];
        if (!correct) queue.splice(Math.min(r.index + 1 + RETRY_GAP, queue.length), 0, { fact, ask: 'product', retry: true });
        const firstTry = !item.retry;
        return {
          ...r,
          queue,
          fish: r.fish + (correct && firstTry ? 1 : 0),
          streak: firstTry ? (correct ? r.streak + 1 : 0) : r.streak,
          missed: !correct && !r.missed.includes(fact.id) ? [...r.missed, fact.id] : r.missed,
        };
      });
    },
    [run, item, reveal, today],
  );

  const next = useCallback(() => {
    if (advance.current !== null) window.clearTimeout(advance.current);
    advance.current = null;
    if (!run) return;
    setTyped('');
    setReveal(null);
    setFlipped(false);
    setMood('normal');
    if (run.index + 1 >= run.queue.length) {
      setMood('party');
      setScreen({ name: 'done' });
      return;
    }
    // Se espera a que la tarjeta vuelva a estar boca arriba antes de cambiarla.
    window.setTimeout(() => setRun((r) => (r ? { ...r, index: r.index + 1 } : r)), 180);
  }, [run]);

  // Al acertar escribiendo, pasa sola a la siguiente.
  useEffect(() => {
    if (reveal?.correct && mode === 'type') {
      advance.current = window.setTimeout(next, 1500);
      return () => {
        if (advance.current !== null) window.clearTimeout(advance.current);
      };
    }
    return undefined;
  }, [reveal, mode, next]);

  const submit = useCallback(() => {
    if (!item || reveal || typed === '') return;
    const given = Number(typed);
    answer(given === expected(item.fact, item.ask), given);
  }, [item, reveal, typed, answer]);

  const digit = useCallback(
    (d: string) => {
      if (reveal) return;
      setTyped((t) => (t.length >= MAX_DIGITS ? t : (t + d).replace(/^0+(?=\d)/, '')));
    },
    [reveal],
  );

  // Teclado del ordenador: números, borrar, Intro y espacio.
  useEffect(() => {
    if (screen.name !== 'run') return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (reveal) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          next();
        }
        return;
      }
      if (mode === 'type') {
        if (/^\d$/.test(e.key)) digit(e.key);
        else if (e.key === 'Backspace') setTyped((t) => t.slice(0, -1));
        else if (e.key === 'Enter') submit();
      } else if ((e.key === ' ' || e.key === 'Enter') && !flipped) {
        e.preventDefault();
        setFlipped(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen.name, reveal, mode, flipped, digit, submit, next]);

  const setMode = (m: Mode) => setProgress((p) => ({ ...p, prefs: { ...p.prefs, mode: m } }));

  const topBar = (title: string, onBack: () => void, extra?: ReactNode) => (
    <header className="tb-top">
      <button type="button" className="tb-btn" onClick={onBack} aria-label="Volver">
        ←
      </button>
      <h1 className="tb-title">{title}</h1>
      <span className="tb-spacer" />
      {extra}
    </header>
  );

  const modeSwitch = (
    <div className="tb-seg" role="group" aria-label="Cómo responder">
      <button type="button" className={mode === 'type' ? 'is-on' : undefined} onClick={() => setMode('type')}>
        ✍️ Escribir
      </button>
      <button type="button" className={mode === 'flip' ? 'is-on' : undefined} onClick={() => setMode('flip')}>
        🔄 Girar
      </button>
    </div>
  );

  let body: ReactNode;

  if (screen.name === 'run' && run && item) {
    const { fact, ask } = item;
    const hint = hintFor(fact);
    const done = run.queue.slice(0, run.index).filter((i) => !i.retry).length;
    body = (
      <>
        {topBar(run.title, () => setScreen({ name: 'home' }), <span className="tb-pill">🐟 {run.fish}</span>)}
        <div className="tb-progress" aria-label={`${done} de ${run.total}`}>
          <span style={{ width: `${(done / run.total) * 100}%` }} />
        </div>
        <main className="tb-run">
          <div className="tb-lola">
            <Seal mood={mood} size={72} />
            <p className="tb-bubble">
              {reveal
                ? reveal.correct
                  ? item.retry
                    ? '¡Ahora sí! 💪'
                    : run.streak >= 3
                      ? `¡${run.streak} seguidas! 🔥`
                      : '¡Muy bien! 🐟'
                  : '¡Casi! Mira el truco y te la vuelvo a preguntar.'
                : item.retry
                  ? 'Esta se resistía. ¡Otra vez!'
                  : mode === 'flip' && !flipped
                    ? 'Piensa el resultado y gira la tarjeta.'
                    : mode === 'flip'
                      ? '¿La sabías?'
                      : 'Escribe el resultado.'}
            </p>
          </div>

          <div
            className={`tb-card${flipped ? ' is-flipped' : ''}${reveal ? (reveal.correct ? ' is-ok' : ' is-oops') : ''}`}
            onClick={() => {
              if (mode === 'flip' && !flipped) setFlipped(true);
              else if (reveal) next();
            }}
          >
            <div className="tb-card-inner">
              <div className="tb-face tb-front">
                <span className="tb-tag">Tabla del {fact.a}</span>
                <Question fact={fact} ask={ask} typed={mode === 'type' ? typed : null} />
                {mode === 'flip' && <span className="tb-tap">Toca para girar 🔄</span>}
              </div>
              <div className="tb-face tb-back">
                <div className="tb-answer">
                  {fact.a} × {fact.b} = <b>{fact.product}</b>
                  {canSpeak && (
                    <button
                      type="button"
                      className="tb-speak"
                      aria-label="Escuchar"
                      onClick={(e) => {
                        e.stopPropagation();
                        speak(`${fact.a} por ${fact.b}, ${fact.product}`, 'es-ES');
                      }}
                    >
                      🔊
                    </button>
                  )}
                </div>
                {reveal && !reveal.correct && reveal.given !== null && <p className="tb-given">Has puesto {reveal.given}</p>}
                <Dots fact={fact} />
                <div className="tb-hint">
                  <p>💡 {hint.steps}</p>
                  {hint.swap && <p>🔁 {hint.swap}</p>}
                  {hint.rhyme && <p>🎵 {hint.rhyme}</p>}
                  {hint.fingers && reveal && !reveal.correct && <p>🖐️ {hint.fingers}</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="tb-actions">
            {reveal ? (
              <button type="button" className="tb-main" onClick={next}>
                Siguiente →
              </button>
            ) : mode === 'type' ? (
              <Keypad onDigit={digit} onDelete={() => setTyped((t) => t.slice(0, -1))} onOk={submit} okDisabled={typed === ''} />
            ) : flipped ? (
              <div className="tb-judge">
                <button type="button" className="tb-main is-oops" onClick={() => answer(false, null)}>
                  😕 No la sabía
                </button>
                <button type="button" className="tb-main is-ok" onClick={() => answer(true, null)}>
                  😃 ¡La sabía!
                </button>
              </div>
            ) : (
              <button type="button" className="tb-main" onClick={() => setFlipped(true)}>
                🔄 Girar la tarjeta
              </button>
            )}
          </div>
        </main>
      </>
    );
  } else if (screen.name === 'done' && run) {
    const perfect = run.missed.length === 0;
    const again = run.kind === 'today' && todayPlan(progress.facts, today).length > 0;
    body = (
      <>
        {topBar(run.title, () => setScreen({ name: 'home' }))}
        <main className="tb-done">
          <Seal mood="party" size={140} />
          <h2>{perfect ? `¡Perfecto${first ? `, ${first}` : ''}!` : `¡Terminado${first ? `, ${first}` : ''}!`}</h2>
          <p className="tb-big">
            {plural(run.fish, 'pez', 'peces')} 🐟 · {run.total - run.missed.length} de {run.total} a la primera
          </p>
          {progress.best > 0 && <p className="tb-muted">Tu récord: {plural(progress.best, 'acierto seguido', 'aciertos seguidos')} 🔥</p>}
          {run.missed.length > 0 && (
            <div className="tb-missed">
              <p>Estas se resisten (volverán a salir hasta que salgan solas):</p>
              <div className="tb-chips">
                {run.missed.map((id) => {
                  const f = FACTS.find((x) => x.id === id)!;
                  return (
                    <span key={id} className="tb-chip">
                      {f.a} × {f.b} = {f.product}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
          <div className="tb-done-actions">
            {again ? (
              <button type="button" className="tb-main" onClick={() => start('today', todayPlan(progress.facts, today), 'Reto de hoy')}>
                Seguir con el reto
              </button>
            ) : (
              <button type="button" className="tb-main" onClick={() => start('more', morePlan(progress.facts), '¡Quiero más!')}>
                ¡Quiero más!
              </button>
            )}
            <button type="button" className="tb-ghost" onClick={() => setScreen({ name: 'home' })}>
              Volver al mapa
            </button>
          </div>
        </main>
      </>
    );
  } else if (screen.name === 'table') {
    const t = screen.table;
    const facts = factsOf(t);
    const allFlipped = facts.every((f) => miniFlipped.has(f.id));
    body = (
      <>
        {topBar(`La tabla del ${t}`, () => setScreen({ name: 'home' }))}
        <main className="tb-page">
          <p className="tb-trick">💡 {TABLE_TRICKS[t]}</p>
          <p className="tb-muted">Dila en voz alta y toca cada tarjeta para comprobarla.</p>
          <div className="tb-minis">
            {facts.map((f) => (
              <MiniCard
                key={f.id}
                fact={f}
                card={progress.facts[f.id]}
                flipped={miniFlipped.has(f.id)}
                onFlip={() =>
                  setMiniFlipped((s) => {
                    const n = new Set(s);
                    if (n.has(f.id)) n.delete(f.id);
                    else n.add(f.id);
                    return n;
                  })
                }
              />
            ))}
          </div>
          <div className="tb-done-actions">
            <button type="button" className="tb-ghost" onClick={() => setMiniFlipped(allFlipped ? new Set() : new Set(facts.map((f) => f.id)))}>
              {allFlipped ? 'Tapar todas' : 'Girar todas'}
            </button>
            <button type="button" className="tb-main" onClick={() => start('table', shuffle(facts), `Tabla del ${t}`)}>
              Practicar salteadas
            </button>
          </div>
        </main>
      </>
    );
  } else if (screen.name === 'tricks') {
    body = (
      <>
        {topBar('Trucos', () => setScreen({ name: 'home' }))}
        <main className="tb-page">
          <div className="tb-tip">
            <h3>🔁 Al revés da lo mismo</h3>
            <p>7 × 8 es lo mismo que 8 × 7. Si te sabes una, ¡te sabes las dos! Por eso, de las 100 solo hay unas 15 difíciles de verdad.</p>
          </div>
          <div className="tb-tip">
            <h3>🧩 Si se te olvida, sácala de otra</h3>
            <ul>
              {TABLES.map((t) => (
                <li key={t}>
                  <b>×{t}</b> {TABLE_TRICKS[t]}
                </li>
              ))}
            </ul>
          </div>
          <div className="tb-tip">
            <h3>🖐️ La del 9 con los dedos</h3>
            <p>Abre las dos manos y baja el dedo del número (para 9 × 4, el cuarto). Los dedos de la izquierda son las decenas y los de la derecha, las unidades: 3 y 6, ¡36!</p>
          </div>
          <div className="tb-tip">
            <h3>🎵 Para las rebeldes</h3>
            <p>5, 6, 7, 8: 56 = 7 × 8. · 1, 2, 3, 4: 12 = 3 × 4. · Seis por ocho, cuarenta y ocho. · Ocho por ocho se fueron al teatro: ¡sesenta y cuatro!</p>
          </div>
          <div className="tb-tip">
            <h3>⏱️ Poco y cada día</h3>
            <p>Cinco minutos al día funcionan mejor que una hora el domingo. Las que fallas vuelven a salir más a menudo hasta que salen solas.</p>
          </div>
        </main>
      </>
    );
  } else {
    body = (
      <>
        {topBar('Las tablas', onExit, modeSwitch)}
        <main className="tb-page">
          <div className="tb-lola">
            <Seal mood="normal" size={84} />
            <p className="tb-bubble">
              {!started
                ? `¡Hola${first ? `, ${first}` : ''}! Gira las tarjetas y dame un pez por cada acierto a la primera 🐟. Las que falles te las preguntaré más.`
                : plan.length > 0
                  ? `Hoy tienes ${plural(plan.length, 'tarjeta', 'tarjetas')}. ¡Vamos!`
                  : '¡Reto de hoy hecho! Si quieres, seguimos un poco más.'}
            </p>
          </div>

          <div className="tb-cta">
            {plan.length > 0 ? (
              <button type="button" className="tb-main is-big" onClick={() => start('today', plan, 'Reto de hoy')}>
                ▶ Reto de hoy <small>{plural(Math.min(plan.length, SESSION_MAX), 'tarjeta', 'tarjetas')}</small>
              </button>
            ) : (
              <button type="button" className="tb-main is-big" onClick={() => start('more', morePlan(progress.facts), '¡Quiero más!')}>
                ✅ ¡Quiero más!
              </button>
            )}
            {trouble.length > 0 && (
              <button type="button" className="tb-main is-oops" onClick={() => start('trouble', trouble, 'Las rebeldes')}>
                🔥 Las rebeldes <small>{trouble.length}</small>
              </button>
            )}
            <button type="button" className="tb-ghost" onClick={() => setScreen({ name: 'tricks' })}>
              💡 Trucos
            </button>
          </div>

          <section className="tb-map-box">
            <div className="tb-map-head">
              <h2>Mi mapa</h2>
              <span className="tb-muted">
                {known} de 100 · Récord {progress.best} 🔥
              </span>
            </div>
            <div className="tb-map" role="grid">
              <span className="tb-corner">×</span>
              {TABLES.map((b) => (
                <span key={`h${b}`} className="tb-head">
                  {b}
                </span>
              ))}
              {TABLES.map((a) => (
                <div key={a} className="tb-row" role="row">
                  <button type="button" className="tb-head is-row" onClick={() => setScreen({ name: 'table', table: a })} aria-label={`Tabla del ${a}`}>
                    {a}
                  </button>
                  {TABLES.map((b) => {
                    const card = progress.facts[`${a}x${b}`];
                    const lv = levelOf(card);
                    return (
                      <button
                        type="button"
                        key={b}
                        className={`tb-cell lv-${lv}`}
                        title={`${a} × ${b} = ${a * b} · ${LEVEL_LABEL[lv]}`}
                        onClick={() => setScreen({ name: 'table', table: a })}
                      >
                        {a * b}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="tb-legend">
              {(['new', 'oops', 'learning', 'good', 'master'] as Level[]).map((lv) => (
                <span key={lv}>
                  <i className={`lv-${lv}`} /> {LEVEL_LABEL[lv]}
                </span>
              ))}
            </div>
            <p className="tb-muted">Toca un número de la izquierda para ver y practicar esa tabla.</p>
          </section>
          {saveFailed && <p className="tb-warn">No se ha podido guardar el progreso en este dispositivo.</p>}
        </main>
      </>
    );
  }

  return <div className="tablas-app">{body}</div>;
}
