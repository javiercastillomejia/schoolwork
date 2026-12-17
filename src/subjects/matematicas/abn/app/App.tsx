import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Icon } from '../../../../components/Icon';
import { Seal } from '../../../../mascots/Seal';
import type { MascotMood } from '../../../../mascots/types';
import type { CustomUnitProps } from '../../../types';
import { cellId, cellsOf, expectedOf, hintFor, makeProblem, solve, type Cell, type Kind, type Problem, type Solution } from './problem';
import { addDone, bestStreak, DAILY_GOAL, doneToday, lastTenPerfect, loadProgress, saveProgress, type Progress } from './progress';
import '../../tablas/app/tablas.css';
import './abn.css';

/**
 * Multiplicaciones ABN en la cuadrícula del examen. Eva rellena cada casilla
 * con el teclado de la pantalla (o el del ordenador), pide pistas si se atasca
 * y al final comprueba: las casillas mal se ponen en naranja para que las
 * corrija. Lola, la foca, gana un pez por cada una perfecta a la primera.
 */

type Screen = { name: 'home' } | { name: 'how' } | { name: 'run' };

interface Run {
  problem: Problem;
  sol: Solution;
  cells: Cell[];
  values: Record<string, string>;
  selected: number;
  /** Tras comprobar: qué casillas estaban bien (se borra la marca al cambiarla). */
  marks: Record<string, boolean>;
  checks: number;
  hints: Set<string>;
  hint: string | null;
  /** Terminada: todo bien o se ha pedido la solución. */
  finished: null | 'ok' | 'shown';
}

const KIND_LABEL: Record<Kind, string> = { one: '× 1 cifra', two: '× 2 cifras', mix: 'Mezcla' };
const MAX_DIGITS = 6;
const fmt = new Intl.NumberFormat('es-ES');
const show = (raw: string | undefined) => (raw ? fmt.format(Number(raw)) : '');

function newRun(kind: Kind): Run {
  const problem = makeProblem(kind);
  const sol = solve(problem);
  return { problem, sol, cells: cellsOf(sol), values: {}, selected: 0, marks: {}, checks: 0, hints: new Set(), hint: null, finished: null };
}

interface GridProps {
  problem: Problem;
  sol: Solution;
  /** Lo escrito en cada casilla (por su id). */
  values: Record<string, string>;
  marks?: Record<string, boolean>;
  selectedId?: string | null;
  /** Corrección: lo que iba en las casillas que estaban mal. */
  corrections?: boolean;
  onSelect?: (id: string) => void;
}

/** La cuadrícula del examen: rosa con una cifra, azul con dos. */
export function Grid({ problem, sol, values, marks = {}, selectedId = null, corrections = false, onSelect }: GridProps) {
  const two = sol.factors.length > 1;
  const box = (cell: Cell) => {
    const id = cellId(cell);
    const mark = marks[id];
    const wrong = mark === false;
    const cls = `abn-cell${selectedId === id ? ' is-sel' : ''}${mark === true ? ' is-ok' : wrong ? ' is-oops' : ''}`;
    const content = (
      <>
        <span className="abn-val">{show(values[id])}</span>
        {corrections && wrong && <span className="abn-fix">{fmt.format(expectedOf(sol, cell))}</span>}
      </>
    );
    return onSelect ? (
      <button key={id} type="button" className={cls} onClick={() => onSelect(id)} aria-label={`Casilla ${id}`}>
        {content}
      </button>
    ) : (
      <div key={id} className={cls}>
        {content}
      </div>
    );
  };
  const blank = (key: string) => <div key={key} className="abn-cell is-blank" />;
  const op = `${problem.a} × ${problem.b}`;

  return (
    <div className={`abn-sheet ${two ? 'is-two' : 'is-one'}`}>
      {two && <p className="abn-op">{op}</p>}
      <div className="abn-grid">
        <div className="abn-corner" />
        {two ? (
          <>
            {sol.factors.map((_, col) => box({ kind: 'factor', col }))}
            <div className="abn-band is-span2" />
          </>
        ) : (
          <div className="abn-band is-span2">{op}</div>
        )}
        {sol.rows.map((row, r) => [
          box({ kind: 'part', row: r }),
          ...row.products.map((_, col) => box({ kind: 'product', row: r, col })),
          ...(two ? [box({ kind: 'sum', row: r })] : []),
          row.total === null ? blank(`b${r}`) : box({ kind: 'total', row: r }),
        ])}
      </div>
    </div>
  );
}

function Keypad({ onDigit, onDelete, onNext }: { onDigit: (d: string) => void; onDelete: () => void; onNext: () => void }) {
  return (
    <div className="tb-keypad abn-keypad">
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
      <button type="button" className="is-soft" onClick={onNext} aria-label="Siguiente casilla">
        ➜
      </button>
    </div>
  );
}

export default function AbnApp({ name, onExit }: CustomUnitProps) {
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [saveFailed, setSaveFailed] = useState(false);
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [run, setRun] = useState<Run | null>(null);
  const [fish, setFish] = useState(0);

  const kind = progress.prefs.kind;
  const first = name.trim().split(/\s+/)[0] || '';
  const today = doneToday(progress);

  useEffect(() => {
    setSaveFailed(!saveProgress(progress));
  }, [progress]);

  const start = useCallback(() => {
    setRun(newRun(kind));
    setScreen({ name: 'run' });
  }, [kind]);

  const cell = run ? run.cells[run.selected] : undefined;
  const selectedId = cell ? cellId(cell) : null;
  const missing = run ? run.cells.filter((c) => !run.values[cellId(c)]).length : 0;

  const edit = useCallback(
    (f: (v: string) => string) =>
      setRun((r) => {
        if (!r || r.finished) return r;
        const id = cellId(r.cells[r.selected]!);
        const value = f(r.values[id] ?? '');
        const marks = { ...r.marks };
        delete marks[id];
        return { ...r, values: { ...r.values, [id]: value }, marks };
      }),
    [],
  );

  const digit = useCallback((d: string) => edit((v) => (v.length >= MAX_DIGITS ? v : (v + d).replace(/^0+(?=\d)/, ''))), [edit]);
  const del = useCallback(() => edit((v) => v.slice(0, -1)), [edit]);
  const move = useCallback(
    (step: number) =>
      setRun((r) => {
        if (!r || r.finished) return r;
        const n = r.cells.length;
        // Con las marcas puestas, salta a la siguiente casilla que hay que corregir.
        const fixing = Object.values(r.marks).includes(false);
        for (let k = 1; k <= n; k++) {
          const i = (r.selected + step * k + n * k) % n;
          if (!fixing || r.marks[cellId(r.cells[i]!)] === false) return { ...r, selected: i, hint: null };
        }
        return r;
      }),
    [],
  );
  const select = (id: string) =>
    setRun((r) => (r && !r.finished ? { ...r, selected: Math.max(0, r.cells.findIndex((c) => cellId(c) === id)), hint: null } : r));

  const askHint = () =>
    setRun((r) => {
      if (!r || r.finished) return r;
      const c = r.cells[r.selected]!;
      const hints = new Set(r.hints);
      hints.add(cellId(c));
      return { ...r, hint: hintFor(r.problem, r.sol, c), hints };
    });

  const finish = (r: Run, perfect: boolean) => {
    setProgress((p) => addDone(p, { at: Date.now(), a: r.problem.a, b: r.problem.b, perfect }));
    if (perfect) setFish((f) => f + 1);
  };

  const check = () => {
    if (!run || run.finished || missing > 0) return;
    const marks: Record<string, boolean> = {};
    for (const c of run.cells) marks[cellId(c)] = Number(run.values[cellId(c)]) === expectedOf(run.sol, c);
    const allOk = Object.values(marks).every(Boolean);
    const checks = run.checks + 1;
    const firstWrong = run.cells.findIndex((c) => !marks[cellId(c)]);
    const next: Run = { ...run, marks, checks, hint: null, finished: allOk ? 'ok' : null, selected: firstWrong >= 0 ? firstWrong : run.selected };
    setRun(next);
    if (allOk) finish(next, checks === 1 && run.hints.size === 0);
  };

  const showSolution = () => {
    if (!run || run.finished) return;
    const marks: Record<string, boolean> = {};
    for (const c of run.cells) marks[cellId(c)] = Number(run.values[cellId(c)]) === expectedOf(run.sol, c);
    setRun({ ...run, marks, finished: 'shown', hint: null });
    finish(run, false);
  };

  // Teclado del ordenador: números, borrar, Intro/Tab y flechas.
  useEffect(() => {
    if (screen.name !== 'run') return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^\d$/.test(e.key)) digit(e.key);
      else if (e.key === 'Backspace') del();
      else if (e.key === 'Enter' || e.key === 'Tab' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        move(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        move(-1);
      } else return;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen.name, digit, del, move]);

  const setKind = (k: Kind) => setProgress((p) => ({ ...p, prefs: { ...p.prefs, kind: k } }));

  const topBar = (title: string, onBack: () => void, extra?: ReactNode) => (
    <header className="tb-top">
      <button type="button" className="tb-btn" onClick={onBack} aria-label="Volver">
        <Icon name="back" strokeWidth={2.4} />
      </button>
      <h1 className="tb-title">{title}</h1>
      {extra ?? <span className="tb-spacer" />}
    </header>
  );

  const example = useMemo(() => ({ one: solve({ a: 3677, b: 5 }), two: solve({ a: 3463, b: 23 }) }), []);
  const filled = (sol: Solution) => Object.fromEntries(cellsOf(sol).map((c) => [cellId(c), String(expectedOf(sol, c))]));

  let body: ReactNode;

  if (screen.name === 'run' && run) {
    const wrong = Object.values(run.marks).filter((m) => !m).length;
    let mood: MascotMood = 'normal';
    let say: string;
    if (run.finished === 'ok') {
      mood = 'party';
      say =
        run.checks === 1 && run.hints.size === 0
          ? `¡Perfecta${first ? `, ${first}` : ''}! ${run.problem.a} × ${run.problem.b} = ${fmt.format(run.sol.result)} 🐟`
          : `¡Conseguido! ${run.problem.a} × ${run.problem.b} = ${fmt.format(run.sol.result)} 💪`;
    } else if (run.finished === 'shown') {
      mood = 'oops';
      say = `Mira en naranja lo que iba en cada casilla. El resultado es ${fmt.format(run.sol.result)}.`;
    } else if (run.hint) {
      say = `💡 ${run.hint}`;
    } else if (wrong > 0) {
      mood = 'oops';
      say = wrong === 1 ? 'Hay 1 casilla en naranja. ¡Revísala!' : `Hay ${wrong} casillas en naranja. ¡Revísalas!`;
    } else {
      say = run.checks === 0 && Object.keys(run.values).length === 0 ? 'Toca una casilla y escribe. Empieza por arriba.' : 'Cuando lo tengas todo, comprueba.';
    }

    body = (
      <>
        {topBar('Multiplicación ABN', () => setScreen({ name: 'home' }), <span className="tb-pill">🐟 {fish}</span>)}
        <main className="tb-run abn-run">
          <div className="tb-lola">
            <Seal mood={mood} size={64} />
            <p className="tb-bubble">{say}</p>
          </div>

          <Grid
            problem={run.problem}
            sol={run.sol}
            values={run.values}
            marks={run.marks}
            selectedId={run.finished ? null : selectedId}
            corrections={run.finished === 'shown'}
            onSelect={run.finished ? undefined : select}
          />

          {run.finished ? (
            <div className="tb-done-actions">
              <button type="button" className="tb-main is-big" onClick={start}>
                Otra multiplicación
              </button>
              <button type="button" className="tb-ghost" onClick={() => setScreen({ name: 'home' })}>
                Volver
              </button>
            </div>
          ) : (
            <div className="abn-controls">
              <Keypad onDigit={digit} onDelete={del} onNext={() => move(1)} />
              <div className="abn-side">
                <button type="button" className="tb-ghost" onClick={askHint}>
                  💡 Pista
                </button>
                <button type="button" className="tb-main is-ok" onClick={check} disabled={missing > 0}>
                  {missing > 0 ? `Faltan ${missing}` : '✔ Comprobar'}
                </button>
                {run.checks >= 2 && (
                  <button type="button" className="tb-ghost" onClick={showSolution}>
                    Ver la solución
                  </button>
                )}
              </div>
            </div>
          )}
        </main>
      </>
    );
  } else if (screen.name === 'how') {
    body = (
      <>
        {topBar('Cómo se hace', () => setScreen({ name: 'home' }))}
        <main className="tb-page">
          <div className="tb-tip">
            <h3>1️⃣ Descompón el número grande</h3>
            <p>Cada cifra con sus ceros, una en cada fila: 3463 son 3000, 400, 60 y 3.</p>
          </div>
          <div className="tb-tip">
            <h3>2️⃣ Multiplica cada fila</h3>
            <p>Haz la tabla y añade los ceros: 3000 × 5 es 3 × 5 = 15 y tres ceros, 15.000.</p>
          </div>
          <div className="tb-tip">
            <h3>3️⃣ Ve sumando a la derecha</h3>
            <p>En la segunda fila suma la primera y la segunda. Luego, lo que llevabas más la fila nueva. Lo de abajo del todo es el resultado.</p>
          </div>
          <Grid problem={{ a: 3677, b: 5 }} sol={example.one} values={filled(example.one)} />
          <div className="tb-tip">
            <h3>✌️ Si es por dos cifras</h3>
            <p>Parte el segundo número en decenas y unidades (23 = 20 y 3) y multiplica cada fila por los dos. En la cuarta columna suma la fila, y en la última ve acumulando como antes.</p>
          </div>
          <Grid problem={{ a: 3463, b: 23 }} sol={example.two} values={filled(example.two)} />
        </main>
      </>
    );
  } else {
    const recent = progress.done.slice(-5).reverse();
    body = (
      <>
        {topBar('Multiplicaciones ABN', onExit)}
        <main className="tb-page">
          <div className="tb-lola">
            <Seal mood="normal" size={84} />
            <p className="tb-bubble">
              {progress.done.length === 0
                ? `¡Hola${first ? `, ${first}` : ''}! Vamos a multiplicar como en el examen. Te doy un pez 🐟 por cada una perfecta a la primera.`
                : today < DAILY_GOAL
                  ? `Hoy llevas ${today} de ${DAILY_GOAL}. ¡Vamos!`
                  : '¡Hoja de hoy hecha! Si quieres, hacemos alguna más.'}
            </p>
          </div>

          <div className="tb-seg abn-kinds" role="group" aria-label="Por cuántas cifras">
            {(['one', 'two', 'mix'] as Kind[]).map((k) => (
              <button key={k} type="button" className={kind === k ? 'is-on' : undefined} onClick={() => setKind(k)}>
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>

          <div className="tb-cta">
            <button type="button" className="tb-main is-big" onClick={start}>
              {today < DAILY_GOAL ? 'Hoja de hoy' : '¡Otra más!'} <small>{Math.min(today, DAILY_GOAL)} de {DAILY_GOAL}</small>
            </button>
            <button type="button" className="tb-ghost" onClick={() => setScreen({ name: 'how' })}>
              📘 Cómo se hace
            </button>
          </div>

          {progress.done.length > 0 && (
            <section className="tb-map-box">
              <div className="tb-map-head">
                <h2>Mis multiplicaciones</h2>
                <span className="tb-muted">
                  {progress.done.length} hechas · Récord {bestStreak(progress)} 🔥
                </span>
              </div>
              <p className="tb-muted">{lastTenPerfect(progress)} de las 10 últimas, perfectas a la primera.</p>
              <ul className="abn-recent">
                {recent.map((d) => (
                  <li key={d.at}>
                    <span>
                      {d.a} × {d.b} = {fmt.format(d.a * d.b)}
                    </span>
                    <span>{d.perfect ? '🐟' : '💪'}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {saveFailed && <p className="tb-warn">No se ha podido guardar el progreso en este dispositivo.</p>}
        </main>
      </>
    );
  }

  return <div className="tablas-app abn-app">{body}</div>;
}
