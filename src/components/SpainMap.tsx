import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { MapPlaceKind, MapScene } from '../core/task';
import { community, PROVINCES, provincesOf, placeName, SEAS } from '../maps/places';
import {
  CANARY_BOX,
  CANARY_FRAME,
  CITY_POINTS,
  COAST,
  COMMUNITY_BORDERS,
  COUNTRY_POINTS,
  NEIGHBOURS,
  PROVINCE_BORDERS,
  SEA_POINTS,
  SHAPES,
  VIEW,
} from '../maps/spain-geo';
import { Kangaroo } from '../mascots/Kangaroo';

/**
 * El mapa de España de Social Science, con Tula, la canguro, que salta de un
 * lado a otro hasta el sitio que se pregunta (o el que se toca).
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Place {
  kind: MapPlaceKind;
  id: string;
}

const FULL: Box = { x: 0, y: 0, w: VIEW.w, h: VIEW.h };

function boxOf(ids: string[]): Box {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const id of ids) {
    const shape = SHAPES[id];
    if (!shape) continue;
    const [x, y, w, h] = shape.box;
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x + w);
    y1 = Math.max(y1, y + h);
  }
  return Number.isFinite(x0) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : FULL;
}

/** Lo que se ve del mapa: las provincias pedidas con un margen (o España entera). */
export function viewBoxFor(ids: string[] | undefined): Box {
  if (!ids || ids.length === 0) return FULL;
  const b = boxOf(ids);
  const pad = Math.max(28, 0.12 * Math.max(b.w, b.h));
  let { x, y, w, h } = { x: b.x - pad, y: b.y - pad, w: b.w + 2 * pad, h: b.h + 2 * pad };
  // Ni demasiado cerca (se perdería dónde está) ni demasiado alargado.
  if (w < 300) {
    x -= (300 - w) / 2;
    w = 300;
  }
  if (h < 240) {
    y -= (240 - h) / 2;
    h = 240;
  }
  if (w / h > 1.45) {
    const nh = w / 1.45;
    y -= (nh - h) / 2;
    h = nh;
  }
  if (w / h < 0.9) {
    const nw = h * 0.9;
    x -= (nw - w) / 2;
    w = nw;
  }
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
}

/** Punto de un sitio del mapa (donde se señala) y su recuadro. */
export function placePoint(place: Place): { x: number; y: number } {
  switch (place.kind) {
    case 'province': {
      const s = SHAPES[place.id];
      return s ? { x: s.x, y: s.y } : { x: VIEW.w / 2, y: VIEW.h / 2 };
    }
    case 'community': {
      // La provincia más cercana al centro de la comunidad (la Comunidad Valenciana es estrecha y torcida).
      const ids = provincesOf(place.id).map((p) => p.id);
      const b = boxOf(ids);
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      let best = { x: cx, y: cy };
      let dist = Infinity;
      for (const id of ids) {
        const s = SHAPES[id];
        if (!s) continue;
        const d = Math.hypot(s.x - cx, s.y - cy);
        if (d < dist) {
          dist = d;
          best = { x: s.x, y: s.y };
        }
      }
      return best;
    }
    case 'city':
      return CITY_POINTS[place.id] ?? { x: VIEW.w / 2, y: VIEW.h / 2 };
    case 'sea':
      return SEA_POINTS[place.id] ?? { x: VIEW.w / 2, y: VIEW.h / 2 };
    case 'country':
      return COUNTRY_POINTS[place.id] ?? { x: VIEW.w / 2, y: VIEW.h / 2 };
  }
}

/** Provincias que se pintan al marcar un sitio. */
function provincesFor(place: Place | undefined): string[] {
  if (!place) return [];
  if (place.kind === 'province') return [place.id];
  if (place.kind === 'community') return provincesOf(place.id).map((p) => p.id);
  return [];
}

export type ProvinceState = 'picked' | 'good' | 'bad';

export interface MapLabel {
  key: string;
  text: string;
  x: number;
  y: number;
}

interface Props {
  scene: MapScene;
  /** Pintar cada comunidad de un color de lápiz (como en la ficha) o liso. */
  paint?: 'plain' | 'crayon';
  /** Nombres escritos en el mapa. */
  labels?: MapLabel[];
  /** Cómo se ve cada provincia (elegida, bien o mal). */
  states?: Record<string, ProvinceState>;
  /** Adónde salta la canguro (si no, al sitio marcado). `null`: no sale. */
  hop?: Place | null;
  /** Lo que dice la canguro al llegar. */
  bubble?: string;
  /** Tocar una provincia. */
  onPick?: (id: string) => void;
  /** Cómo se anuncia cada provincia que se puede tocar (sin decir el nombre si es la pregunta). */
  pickLabel?: (id: string) => string;
  /** Solo se pueden tocar estas provincias (si no, todas). */
  pickable?: string[];
  label: string;
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function SpainMap({ scene, paint = 'plain', labels = [], states = {}, hop, bubble, onPick, pickLabel, pickable, label }: Props) {
  const vb = viewBoxFor(scene.view);
  const area = new Set(scene.area ?? []);
  const marked = new Set(provincesFor(scene.mark));
  const markPoint = scene.mark ? placePoint(scene.mark) : null;
  const target = hop === undefined ? scene.mark : hop ?? undefined;
  const size = Math.min(150, Math.max(40, vb.w * 0.13));
  const font = vb.w * 0.032;
  const canPick = (id: string) => Boolean(onPick) && (!pickable || pickable.includes(id));

  function key(id: string) {
    return (event: KeyboardEvent) => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        onPick?.(id);
      }
    };
  }

  return (
    <svg
      className={`spain-map ${onPick ? 'is-pickable' : ''}`}
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      role={onPick ? 'group' : 'img'}
      aria-label={label}
      style={{ aspectRatio: `${vb.w} / ${vb.h}` }}
    >
      <rect className="map-sea" x={-2000} y={-2000} width={VIEW.w + 4000} height={VIEW.h + 4000} />
      {Object.entries(NEIGHBOURS).map(([id, d]) => (
        <path key={id} d={d} className={`map-country ${scene.mark?.kind === 'country' && scene.mark.id === id ? 'is-mark' : ''}`} />
      ))}
      <rect className="map-sea" x={CANARY_BOX[0]} y={CANARY_BOX[1]} width={CANARY_BOX[2]} height={CANARY_BOX[3]} />

      {PROVINCES.map(({ id, community: c }) => {
        const shape = SHAPES[id];
        if (!shape) return null;
        const state = states[id];
        const classes = ['prov'];
        if (state) classes.push(`is-${state}`);
        else if (marked.has(id)) classes.push('is-mark');
        else if (paint === 'crayon' && (area.size === 0 || area.has(id))) classes.push(`crayon-${community(c).color}`);
        else if (area.has(id)) classes.push('is-area');
        const pick = canPick(id);
        if (pick) classes.push('is-tappable');
        return (
          <path
            key={id}
            d={shape.d}
            className={classes.join(' ')}
            {...(pick
              ? {
                  role: 'button',
                  tabIndex: 0,
                  'aria-label': pickLabel?.(id) ?? placeName('province', id),
                  'aria-pressed': state === 'picked',
                  onClick: () => onPick?.(id),
                  onKeyDown: key(id),
                }
              : {})}
          />
        );
      })}

      <path className="map-line map-province-line" d={PROVINCE_BORDERS} />
      <path className="map-line map-community-line" d={COMMUNITY_BORDERS} />
      <path className="map-line map-coast" d={COAST} />
      <path className="map-line map-frame" d={CANARY_FRAME} />

      {scene.seas &&
        Object.entries(SEAS).map(([id, name]) => {
          const p = SEA_POINTS[id];
          if (!p || (scene.mark?.kind === 'sea' && scene.mark.id === id)) return null;
          return (
            <text key={id} x={p.x} y={p.y} className="map-sea-label" fontSize={font * 0.95} textAnchor="middle">
              {name}
            </text>
          );
        })}

      {scene.cities?.map((id) => {
        const p = CITY_POINTS[id];
        if (!p) return null;
        const isMark = scene.mark?.kind === 'city' && scene.mark.id === id;
        return <circle key={id} cx={p.x} cy={p.y} r={isMark ? font * 0.32 : font * 0.24} className={`map-city ${isMark ? 'is-mark' : ''}`} />;
      })}

      {labels.map((l) => {
        // Con muchos nombres, letra más pequeña; y sin salirse por los lados.
        const fs = font * (labels.length > 12 ? 0.82 : 1.05);
        const half = (l.text.length * fs * 0.56) / 2 + 3;
        const x = Math.min(Math.max(l.x, vb.x + half), vb.x + vb.w - half);
        return (
          <text key={l.key} x={x} y={l.y} className="map-label" fontSize={fs} textAnchor="middle" dominantBaseline="central">
            {l.text}
          </text>
        );
      })}

      {markPoint && scene.mark && (
        <g className="map-mark" transform={`translate(${markPoint.x} ${markPoint.y})`}>
          <circle className="map-mark-ring" r={font * 0.7} />
          {scene.mark.kind === 'sea' || scene.mark.kind === 'country' ? (
            <>
              <circle className="map-mark-badge" r={font * 0.62} />
              <text className="map-mark-q" fontSize={font * 0.9} textAnchor="middle" dominantBaseline="central">
                ?
              </text>
            </>
          ) : (
            <circle className="map-mark-dot" r={font * 0.22} />
          )}
        </g>
      )}

      {target && <Hopper key="roo" place={target} size={size} vb={vb} bubble={bubble} font={font} />}
    </svg>
  );
}

/** Dónde se pone la canguro: al lado del sitio, mirándolo. */
function standFor(place: Place, size: number, vb: Box): { x: number; y: number; flip: boolean } {
  const p = placePoint(place);
  const gap = size * 0.5;
  const right = p.x + gap + size * 0.5 < vb.x + vb.w;
  return { x: right ? p.x + gap : p.x - gap, y: p.y + size * 0.42, flip: right };
}

/** La canguro: entra por un lado y salta (boing, boing) hasta su sitio. */
function Hopper({ place, size, vb, bubble, font }: { place: Place; size: number; vb: Box; bubble?: string; font: number }) {
  const ref = useRef<SVGGElement>(null);
  const at = useRef<{ x: number; y: number } | null>(null);
  const [flip, setFlip] = useState(false);
  const [landed, setLanded] = useState(false);
  const stand = standFor(place, size, vb);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const to = { x: stand.x, y: stand.y };
    // La primera vez entra por el lado contrario: cruza el mapa de lado a lado.
    const from = at.current ?? { x: to.x > vb.x + vb.w / 2 ? vb.x - size : vb.x + vb.w + size, y: to.y };
    at.current = to;
    const place0 = `translate(${to.x}px, ${to.y}px)`;
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    if (dist < 1 || reducedMotion() || typeof el.animate !== 'function') {
      el.style.transform = place0;
      setFlip(stand.flip);
      setLanded(true);
      return;
    }
    setLanded(false);
    setFlip(to.x < from.x);
    const hops = Math.max(1, Math.min(5, Math.round(dist / (size * 1.5))));
    const steps = 10;
    const frames: Keyframe[] = [];
    for (let h = 0; h < hops; h++) {
      for (let k = h === 0 ? 0 : 1; k <= steps; k++) {
        const t = (h + k / steps) / hops;
        const lift = size * 0.5 * Math.sin((Math.PI * k) / steps);
        const ground = k === 0 || k === steps;
        frames.push({
          transform: `translate(${from.x + (to.x - from.x) * t}px, ${from.y + (to.y - from.y) * t - lift}px) scale(${ground ? '1.08, 0.9' : '0.96, 1.05'})`,
          offset: (h * steps + k) / (hops * steps),
        });
      }
    }
    const anim = el.animate(frames, { duration: hops * 420, easing: 'linear' });
    el.style.transform = place0;
    anim.onfinish = () => {
      setFlip(stand.flip);
      setLanded(true);
    };
    return () => {
      // Si se corta a medio salto (o React lo monta dos veces en desarrollo), vuelve a salir desde donde estaba.
      if (anim.playState !== 'finished') at.current = from;
      anim.cancel();
    };
    // Solo cuando cambia el sitio (no en cada render).
  }, [stand.x, stand.y]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bocadillo encima de la cabeza, sin salirse del mapa.
  const text = landed ? bubble : undefined;
  const fs = font * 1.05;
  const bw = text ? text.length * fs * 0.56 + fs * 1.4 : 0;
  const bh = fs * 1.9;
  const bx = Math.min(Math.max(stand.x - bw / 2, vb.x + 4), vb.x + vb.w - bw - 4);
  const by = Math.max(stand.y - size * 1.02 - bh, vb.y + 4);

  return (
    <>
      <g ref={ref} className="roo" style={{ transform: `translate(${stand.x}px, ${stand.y}px)` }}>
        <ellipse className="roo-shadow" cx={0} cy={size * 0.02} rx={size * 0.32} ry={size * 0.05} />
        <g transform={`translate(${-size / 2} ${(-size * 15) / 16})`}>
          <Kangaroo size={size} flip={flip} mood={landed && bubble ? 'happy' : 'normal'} />
        </g>
      </g>
      {text && (
        <g className="roo-bubble" aria-live="polite">
          <rect x={bx} y={by} width={bw} height={bh} rx={bh / 2} />
          <text x={bx + bw / 2} y={by + bh / 2} fontSize={fs} textAnchor="middle" dominantBaseline="central">
            {text}
          </text>
        </g>
      )}
    </>
  );
}
