import * as abn from '../subjects/matematicas/abn/app/progress';
import * as carillon from '../subjects/musica/carillon/app/progress';
import * as tablas from '../subjects/matematicas/tablas/app/progress';
import * as verbs from '../subjects/english/irregular-verbs/app/storage/progress';
import * as main from './store';

/**
 * Lo que se sincroniza con la cuenta: cada clave de progreso de localStorage,
 * con cómo leerla (limpiándola) y cómo fusionar la de dos dispositivos.
 */
interface Synced {
  key: string;
  parse: (raw: string | null) => unknown;
  merge: (local: never, remote: never) => unknown;
}

const entry = <T>(key: string, parse: (raw: string | null) => T, merge: (local: T, remote: T) => T): Synced => ({
  key,
  parse,
  merge: merge as Synced['merge'],
});

export const SYNCED: Synced[] = [
  entry(main.STORAGE_KEY, main.parseStore, main.mergeStores),
  entry(verbs.STORAGE_KEY, verbs.parseProgress, verbs.mergeProgress),
  entry(carillon.STORAGE_KEY, carillon.parseProgress, carillon.mergeProgress),
  entry(tablas.STORAGE_KEY, tablas.parseProgress, tablas.mergeProgress),
  entry(abn.STORAGE_KEY, abn.parseProgress, abn.mergeProgress),
];

/** Lo que se guarda en la cuenta (el campo `data` de la colección `progress`). */
export interface CloudData {
  version: 1;
  /** El progreso de cada clave, tal cual se guarda en el dispositivo. */
  keys: Record<string, unknown>;
  /** Último borrado a propósito de cada clave (hora en ms). */
  resets: Record<string, number>;
}

export function emptyCloud(): CloudData {
  return { version: 1, keys: {}, resets: {} };
}

export function cleanCloud(value: unknown): CloudData {
  const data = (value ?? {}) as Partial<CloudData>;
  const resets: Record<string, number> = {};
  for (const [key, at] of Object.entries(data.resets ?? {})) if (typeof at === 'number') resets[key] = at;
  const keys = data.keys && typeof data.keys === 'object' ? data.keys : {};
  return { version: 1, keys, resets };
}

export interface MergeResult {
  /** Lo que hay que escribir en el dispositivo (solo las claves que cambian). */
  local: Record<string, string>;
  cloud: CloudData;
  resets: Record<string, number>;
}

/**
 * Junta el progreso del dispositivo con el de la cuenta, clave a clave:
 *   - si solo uno de los dos lo tiene, vale ese;
 *   - si uno se ha borrado a propósito después de lo que conoce el otro, gana el borrado;
 *   - si no, se fusionan (lo hecho en cualquiera de los dos se queda).
 */
export function mergeAll(local: Record<string, string | null>, localResets: Record<string, number>, cloud: CloudData): MergeResult {
  const result: MergeResult = { local: {}, cloud: { version: 1, keys: { ...cloud.keys }, resets: { ...cloud.resets } }, resets: { ...localResets } };
  for (const { key, parse, merge } of SYNCED) {
    const raw = local[key] ?? null;
    const remote = cloud.keys[key];
    const mine = raw === null ? undefined : parse(raw);
    const theirs = remote === undefined ? undefined : parse(JSON.stringify(remote));
    const localReset = localResets[key] ?? 0;
    const cloudReset = cloud.resets[key] ?? 0;
    let value: unknown;
    if (theirs === undefined) value = mine;
    else if (mine === undefined || cloudReset > localReset) value = theirs;
    else if (localReset > cloudReset) value = mine;
    else value = (merge as (a: unknown, b: unknown) => unknown)(mine, theirs);
    const at = Math.max(localReset, cloudReset);
    if (at > 0) {
      result.resets[key] = at;
      result.cloud.resets[key] = at;
    }
    if (value === undefined) continue;
    result.cloud.keys[key] = value;
    const text = JSON.stringify(value);
    if (mine === undefined || text !== JSON.stringify(mine)) result.local[key] = text;
  }
  return result;
}
