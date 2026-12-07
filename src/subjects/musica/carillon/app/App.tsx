import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Canary } from '../../../../mascots/Canary';
import type { MascotMood } from '../../../../mascots/types';
import { dayNumber } from '../../../../core/srs';
import type { CustomUnitProps } from '../../../types';
import { audioContext, strike } from './audio';
import { BARS, barLength, NATURAL_COUNT, type Bar } from './notes';
import { linesToday, loadProgress, recordLine, saveProgress, type Help, type Names, type Progress } from './progress';
import { JINGLE_BELLS, linesOf, type SongLine } from './songs';
import './carillon.css';

/**
 * El carillón: un xilófono de 25 barras con los colores del de Eva, a
 * pantalla completa y en horizontal. Se puede tocar libre o practicar
 * Jingle Bells fila a fila (con luces, solo con las notas o de memoria).
 */

const SONG = JINGLE_BELLS;
const LINES = linesOf(SONG);

const HELP_LABEL: Record<Help, string> = { lights: 'Con luces', sheet: 'Sin luces', memory: 'De memoria' };
const HELP_NEXT: Record<Help, Help> = { lights: 'sheet', sheet: 'memory', memory: 'lights' };
const NAMES_LABEL: Record<Names, string> = { both: 'DO · C', solfege: 'DO RE MI', letters: 'C D E', none: 'Sin nombres' };
const NAMES_NEXT: Record<Names, Names> = { both: 'solfege', solfege: 'letters', letters: 'none', none: 'both' };

type Feedback = { kind: 'idle' } | { kind: 'wrong'; played: Bar } | { kind: 'done'; perfect: boolean };

type FullscreenDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type FullscreenEl = HTMLElement & { webkitRequestFullscreen?: () => void };
type LockableOrientation = ScreenOrientation & { lock?: (o: string) => Promise<void> };
type WakeLockNav = Navigator & { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } };

function fullscreenElement(): Element | null {
  const doc = document as FullscreenDoc;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

const canFullscreen = (() => {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as FullscreenEl;
  return typeof el.requestFullscreen === 'function' || typeof el.webkitRequestFullscreen === 'function';
})();

function BarLabel({ bar, names, big }: { bar: Bar; names: Names; big?: boolean }) {
  if (names === 'none') return null;
  const main = names === 'letters' ? bar.letter : bar.name;
  return (
    <>
      <b className={big ? 'cl-big' : undefined}>{main}</b>
      {names === 'both' && <small>{bar.letter}</small>}
    </>
  );
}

export default function CarillonApp({ name, onExit }: CustomUnitProps) {
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [saveFailed, setSaveFailed] = useState(false);
  const { mode, help, names } = progress.prefs;
  const [lineIdx, setLineIdx] = useState(() => Math.min(Math.max(progress.prefs.line, 0), LINES.length - 1));
  const [noteIdx, setNoteIdx] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>({ kind: 'idle' });
  const [finished, setFinished] = useState<null | { perfect: number }>(null);
  /** Escuchando: null o la nota que suena (-1 antes de empezar). */
  const [demo, setDemo] = useState<null | { from: number; to: number; note: number; line: number }>(null);
  const [isFull, setIsFull] = useState(() => fullscreenElement() !== null);
  const [mood, setMood] = useState<MascotMood>('normal');

  const barEls = useRef(new Map<string, HTMLElement>());
  const timers = useRef<number[]>([]);
  const advanceTimer = useRef<number | null>(null);
  /** Para el deslizar: la barra bajo cada dedo. */
  const fingers = useRef(new Map<number, string>());
  /** Fallos de cada fila en esta vuelta a la canción (para el resumen final). */
  const perfectRun = useRef(new Set<string>());

  const line: SongLine = LINES[lineIdx]!;
  const today = dayNumber();

  useEffect(() => {
    setSaveFailed(!saveProgress(progress));
  }, [progress]);

  const setPrefs = useCallback((change: Partial<Progress['prefs']>) => {
    setProgress((p) => ({ ...p, prefs: { ...p.prefs, ...change } }));
  }, []);

  // La pantalla no se apaga mientras se practica.
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    let alive = true;
    const request = () => {
      const wl = (navigator as WakeLockNav).wakeLock;
      if (!wl || document.visibilityState !== 'visible') return;
      wl.request('screen')
        .then((l) => {
          if (alive) lock = l;
          else void l.release();
        })
        .catch(() => undefined);
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', request);
      void lock?.release().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    const onChange = () => setIsFull(fullscreenElement() !== null);
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current);
    advanceTimer.current = null;
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const flash = useCallback((bar: Bar, cls = 'is-hit') => {
    const el = barEls.current.get(bar.name);
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }, []);

  const goLine = useCallback(
    (index: number) => {
      clearTimers();
      setDemo(null);
      const next = (index + LINES.length) % LINES.length;
      setLineIdx(next);
      setNoteIdx(0);
      setMistakes(0);
      setFeedback({ kind: 'idle' });
      setMood('normal');
      setPrefs({ line: next });
    },
    [clearTimers, setPrefs],
  );

  /** Lo que pasa al tocar una barra (suena siempre; en la canción, además, se comprueba). */
  const hit = useCallback(
    (bar: Bar) => {
      strike(bar.midi);
      flash(bar);
      if (mode !== 'song' || demo || finished || feedback.kind === 'done') return;
      const expected = line.notes[noteIdx];
      if (!expected) return;
      if (expected.bar.name !== bar.name) {
        setMistakes((m) => m + 1);
        setFeedback({ kind: 'wrong', played: bar });
        setMood('oops');
        flash(bar, 'is-wrong');
        return;
      }
      const nextIdx = noteIdx + 1;
      setNoteIdx(nextIdx);
      if (nextIdx < line.notes.length) {
        if (feedback.kind === 'wrong') setFeedback({ kind: 'idle' });
        setMood('normal');
        return;
      }
      // Fila terminada.
      const perfect = mistakes === 0;
      if (perfect) perfectRun.current.add(line.key);
      else perfectRun.current.delete(line.key);
      setProgress((p) => recordLine(p, line.key, perfect, today));
      setFeedback({ kind: 'done', perfect });
      setMood(perfect ? 'party' : 'happy');
      advanceTimer.current = window.setTimeout(() => {
        advanceTimer.current = null;
        if (lineIdx === LINES.length - 1) {
          setFinished({ perfect: LINES.filter((l) => perfectRun.current.has(l.key)).length });
          perfectRun.current = new Set();
          setMood('party');
        } else {
          goLine(lineIdx + 1);
        }
      }, 1300);
    },
    [demo, feedback.kind, finished, flash, goLine, line, lineIdx, mistakes, mode, noteIdx, today],
  );

  const hitRef = useRef(hit);
  hitRef.current = hit;

  // ---- Tocar con los dedos (varios a la vez) y deslizar en modo libre ----
  const barAt = (x: number, y: number): Bar | undefined => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-bar]');
    return el ? BARS.find((b) => b.name === el.dataset.bar) : undefined;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    audioContext();
    const bar = barAt(e.clientX, e.clientY);
    if (!bar) return;
    e.preventDefault();
    fingers.current.set(e.pointerId, bar.name);
    hitRef.current(bar);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!fingers.current.has(e.pointerId) || mode !== 'free') return;
    const bar = barAt(e.clientX, e.clientY);
    if (!bar || fingers.current.get(e.pointerId) === bar.name) return;
    fingers.current.set(e.pointerId, bar.name);
    hitRef.current(bar);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    fingers.current.delete(e.pointerId);
  };

  // ---- Escuchar ----
  const listen = useCallback(
    (from: number, to: number) => {
      audioContext();
      clearTimers();
      setFeedback({ kind: 'idle' });
      setMood('happy');
      const beat = 60 / SONG.tempo;
      let t = 0.15;
      for (let li = from; li <= to; li++) {
        const l = LINES[li]!;
        const lineStart = t;
        timers.current.push(
          window.setTimeout(() => {
            setLineIdx(li);
            setNoteIdx(0);
            setDemo({ from, to, note: -1, line: li });
          }, Math.max(0, lineStart - 0.1) * 1000),
        );
        l.notes.forEach((n, ni) => {
          strike(n.bar.midi, t, 0.9);
          timers.current.push(
            window.setTimeout(() => {
              setDemo({ from, to, note: ni, line: li });
              flash(n.bar);
            }, t * 1000),
          );
          t += n.beats * beat;
        });
        t += li < to ? beat * 0.5 : 0;
      }
      timers.current.push(
        window.setTimeout(() => {
          setDemo(null);
          setMood('normal');
          setLineIdx(from);
          setNoteIdx(0);
          setMistakes(0);
          setPrefs({ line: from });
        }, (t + 0.4) * 1000),
      );
      setDemo({ from, to, note: -1, line: from });
    },
    [clearTimers, flash, setPrefs],
  );

  const stopListening = useCallback(() => {
    const from = demo?.from ?? lineIdx;
    clearTimers();
    setDemo(null);
    setMood('normal');
    setLineIdx(from);
    setNoteIdx(0);
    setMistakes(0);
  }, [clearTimers, demo, lineIdx]);

  // ---- Pantalla completa ----
  const toggleFullscreen = () => {
    audioContext();
    if (fullscreenElement()) {
      const doc = document as FullscreenDoc;
      if (doc.exitFullscreen) void doc.exitFullscreen().catch(() => undefined);
      else doc.webkitExitFullscreen?.();
      return;
    }
    const el = document.documentElement as FullscreenEl;
    const lockLandscape = () => {
      const orientation = screen.orientation as LockableOrientation | undefined;
      orientation?.lock?.('landscape').catch(() => undefined);
    };
    if (el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: 'hide' }).then(lockLandscape, () => undefined);
    } else {
      el.webkitRequestFullscreen?.();
    }
  };

  const exit = () => {
    clearTimers();
    if (fullscreenElement()) {
      const doc = document as FullscreenDoc;
      if (doc.exitFullscreen) void doc.exitFullscreen().catch(() => undefined);
      else doc.webkitExitFullscreen?.();
    }
    onExit();
  };

  // ---- Qué barra brilla ----
  const showingDemo = demo !== null;
  const expected = mode === 'song' && !finished && !showingDemo && feedback.kind !== 'done' ? line.notes[noteIdx] : undefined;
  const glowing = expected && (help === 'lights' || feedback.kind === 'wrong') ? expected.bar.name : null;
  const demoNote = demo && demo.note >= 0 && demo.line === lineIdx ? demo.note : -1;

  const todayLines = linesToday(progress, today);
  const status = useMemo(
    () =>
      LINES.map((l) => {
        const rec = progress.lines[l.key];
        return rec?.perfect ? 'perfect' : rec?.played ? 'played' : 'new';
      }),
    [progress.lines],
  );

  // ---- Lo que dice Trino ----
  let say: string;
  if (showingDemo) say = 'Escucha y canta conmigo…';
  else if (feedback.kind === 'wrong' && expected) say = `Has tocado ${feedback.played.name}. Busca ${expected.bar.name}.`;
  else if (feedback.kind === 'done') say = feedback.perfect ? '¡Perfecto, sin fallos!' : '¡Bien! Fila completa.';
  else if (noteIdx === 0)
    say = help === 'memory' ? `¿Te la sabes de memoria, ${name}?` : lineIdx === 0 ? `¡Vamos, ${name}! Empieza por ${line.notes[0]!.bar.name}.` : 'Toca la primera nota.';
  else say = help === 'memory' ? '¡Sigue!' : `Ahora ${expected?.bar.name ?? ''}`;

  const sectionLines = SONG.sections.map((s) => ({ title: s.title, start: LINES.indexOf(s.lines[0]!), count: s.lines.length }));
  const currentSection = sectionLines.find((s) => lineIdx >= s.start && lineIdx < s.start + s.count)!;

  return (
    <div className="carillon-app">
      <div className={`cl-stage cl-mode-${mode}`}>
        <header className="cl-top">
          <button type="button" className="cl-btn cl-back" onClick={exit} aria-label="Salir del carillón">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <span className="cl-title">Carillón</span>
          <div className="cl-seg" role="group" aria-label="Modo">
            <button type="button" aria-pressed={mode === 'free'} onClick={() => (clearTimers(), setDemo(null), setPrefs({ mode: 'free' }))}>
              Tocar libre
            </button>
            <button type="button" aria-pressed={mode === 'song'} onClick={() => setPrefs({ mode: 'song' })}>
              {SONG.title}
            </button>
          </div>
          <span className="cl-spacer" />
          <button type="button" className="cl-btn" onClick={() => setPrefs({ names: NAMES_NEXT[names] })} aria-label={`Nombres en las barras: ${NAMES_LABEL[names]}`}>
            {NAMES_LABEL[names]}
          </button>
          {canFullscreen && (
            <button type="button" className="cl-btn" onClick={toggleFullscreen} aria-label={isFull ? 'Salir de pantalla completa' : 'Pantalla completa'}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  d={isFull ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
        </header>

        {saveFailed && <p className="cl-warn">Este navegador no deja guardar el progreso (¿modo privado?).</p>}

        {mode === 'song' && (
          <section className="cl-song" aria-label={SONG.title}>
            <div className="cl-song-head">
              <button type="button" className="cl-btn cl-small" onClick={() => goLine(lineIdx - 1)} aria-label="Fila anterior">
                ◀
              </button>
              <div className="cl-line-title">
                <span className="cl-section">
                  {currentSection.title} · {line.number}/{currentSection.count}
                </span>
                <span className="cl-lyric" lang="en">
                  {line.lyric}
                </span>
              </div>
              <button type="button" className="cl-btn cl-small" onClick={() => goLine(lineIdx + 1)} aria-label="Fila siguiente">
                ▶
              </button>
              <div className="cl-dots">
                {sectionLines.map((s) => (
                  <span key={s.title} className="cl-dot-group">
                    {LINES.slice(s.start, s.start + s.count).map((l, i) => {
                      const idx = s.start + i;
                      return (
                        <button
                          key={l.key}
                          type="button"
                          className={`cl-dot is-${status[idx]}${idx === lineIdx ? ' is-current' : ''}${todayLines.includes(l.key) ? ' is-today' : ''}`}
                          onClick={() => goLine(idx)}
                          aria-label={`${s.title}, fila ${l.number}: ${l.lyric}`}
                        />
                      );
                    })}
                  </span>
                ))}
              </div>
              <span className="cl-spacer" />
              {showingDemo ? (
                <button type="button" className="cl-btn cl-listen is-on" onClick={stopListening}>
                  ■ Parar
                </button>
              ) : (
                <>
                  <button type="button" className="cl-btn cl-listen" onClick={() => listen(lineIdx, lineIdx)}>
                    🔊 Fila
                  </button>
                  <button type="button" className="cl-btn cl-listen" onClick={() => listen(currentSection.start, currentSection.start + currentSection.count - 1)}>
                    🔊 {currentSection.title}
                  </button>
                </>
              )}
              <button type="button" className="cl-btn" onClick={() => (setPrefs({ help: HELP_NEXT[help] }), setFeedback({ kind: 'idle' }))} aria-label={`Ayuda: ${HELP_LABEL[help]}`}>
                {help === 'lights' ? '💡' : help === 'sheet' ? '🎼' : '🧠'} {HELP_LABEL[help]}
              </button>
            </div>

            <div className="cl-song-body">
              <div className="cl-trino">
                <Canary mood={mood} size={48} />
                <p className="cl-bubble" aria-live="polite">
                  {say}
                </p>
              </div>
              <ol className={`cl-chips${feedback.kind === 'done' ? (feedback.perfect ? ' is-perfect' : ' is-done') : ''}`}>
                {line.notes.map((n, i) => {
                  const played = showingDemo ? i < demoNote : i < noteIdx;
                  const current = showingDemo ? i === demoNote : i === noteIdx && feedback.kind !== 'done';
                  const hidden = help === 'memory' && !played && !current && !showingDemo;
                  const hiddenNow = help === 'memory' && current && !showingDemo && feedback.kind !== 'wrong';
                  return (
                    <li key={i} className={`cl-cell${played ? ' is-played' : ''}${current ? ' is-current' : ''}`}>
                      <span className="cl-chip" style={hidden || hiddenNow ? undefined : { background: n.bar.tint }}>
                        {hidden || hiddenNow ? <b>?</b> : names === 'none' ? <b>♪</b> : <BarLabel bar={n.bar} names={names} />}
                      </span>
                      <span className="cl-syl" lang="en">
                        {n.text}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        )}

        {mode === 'free' && (
          <p className="cl-free-hint">
            ¡A tocar, {name}! Toca las barras o desliza el dedo por encima. Las azules de arriba son los sostenidos (#).
          </p>
        )}

        <div className="cl-case">
          <div className="cl-case-inner">
            <div
              className="cl-keys"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onContextMenu={(e) => e.preventDefault()}
            >
              <svg className="cl-rails" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                {[
                  { top: 0, height: 38 },
                  { top: 42, height: 58 },
                ].flatMap((row, r) =>
                  [0.17, 0.83].map((k) => {
                    const yAt = (x: number) => row.top + row.height * ((1 - barLength(x)) / 2 + k * barLength(x));
                    return (
                      <line
                        key={`${r}-${k}`}
                        x1="0"
                        x2="100"
                        y1={yAt(0.5)}
                        y2={yAt(NATURAL_COUNT - 0.5)}
                        vectorEffect="non-scaling-stroke"
                      />
                    );
                  }),
                )}
              </svg>
              {BARS.map((bar) => {
                const unit = 100 / NATURAL_COUNT;
                const len = barLength(bar.natural ? bar.x + 0.5 : bar.x);
                const width = bar.natural ? unit * 0.88 : unit * 0.78;
                const left = bar.natural ? bar.x * unit + (unit - width) / 2 : bar.x * unit - width / 2;
                const rowTop = bar.natural ? 42 : 0;
                const rowH = bar.natural ? 58 : 38;
                const height = rowH * len;
                const top = rowTop + (rowH - height) / 2;
                return (
                  <button
                    key={bar.name}
                    type="button"
                    tabIndex={-1}
                    data-bar={bar.name}
                    ref={(el) => {
                      if (el) barEls.current.set(bar.name, el);
                      else barEls.current.delete(bar.name);
                    }}
                    className={`cl-bar${bar.natural ? '' : ' is-sharp'}${bar.darkText ? ' is-light' : ''}${glowing === bar.name ? ' is-next' : ''}`}
                    style={{ left: `${left}%`, width: `${width}%`, top: `${top}%`, height: `${height}%`, background: bar.color }}
                    aria-label={bar.spoken}
                    onAnimationEnd={(e) => e.currentTarget.classList.remove('is-hit', 'is-wrong')}
                  >
                    <span className="cl-stud" />
                    <span className="cl-label">
                      <BarLabel bar={bar} names={names} big />
                    </span>
                    <span className="cl-stud" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {finished && (
          <div className="cl-finish" role="dialog" aria-label="Canción terminada">
            <div className="cl-finish-card">
              <Canary mood="party" size={110} />
              <h2>¡Has tocado {SONG.title} entera!</h2>
              <p>
                {finished.perfect === LINES.length
                  ? '¡Todas las filas sin un solo fallo! Eres una estrella del carillón.'
                  : `${finished.perfect} de ${LINES.length} filas sin fallos. ¡Cada vez te sale mejor!`}
              </p>
              <div className="cl-finish-actions">
                <button
                  type="button"
                  className="cl-btn cl-primary"
                  onClick={() => {
                    setFinished(null);
                    goLine(0);
                  }}
                >
                  Otra vez
                </button>
                {help !== 'memory' && (
                  <button
                    type="button"
                    className="cl-btn"
                    onClick={() => {
                      setFinished(null);
                      setPrefs({ help: HELP_NEXT[help] });
                      goLine(0);
                    }}
                  >
                    Probar «{HELP_LABEL[HELP_NEXT[help]]}»
                  </button>
                )}
                <button
                  type="button"
                  className="cl-btn"
                  onClick={() => {
                    setFinished(null);
                    goLine(0);
                    setPrefs({ mode: 'free' });
                  }}
                >
                  Tocar libre
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

