/**
 * Avisos entre el guardado (localStorage) y la sincronización con la cuenta.
 *
 * Cada módulo de progreso llama a `progressSaved()` al guardar, y la
 * sincronización lo escucha para subir los cambios. Cuando se borra el progreso
 * a propósito («Empezar de cero»), `markReset()` lo apunta con la hora: así el
 * borrado gana a la fusión y no vuelve lo borrado desde otro dispositivo.
 */

const listeners = new Set<() => void>();

export function progressSaved(): void {
  listeners.forEach((listener) => listener());
}

export function onProgressSaved(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Datos de la sincronización guardados en el dispositivo. */
export interface SyncMeta {
  /** Cuenta a la que pertenece el progreso de este dispositivo ('' si aún de nadie). */
  user: string;
  /** Último borrado a propósito de cada clave de progreso (hora en ms). */
  resets: Record<string, number>;
}

export const SYNC_META_KEY = 'schoolwork:sync';

export function readSyncMeta(): SyncMeta {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SYNC_META_KEY) ?? 'null') as Partial<SyncMeta> | null;
    const resets: Record<string, number> = {};
    for (const [key, at] of Object.entries(parsed?.resets ?? {})) if (typeof at === 'number') resets[key] = at;
    return { user: typeof parsed?.user === 'string' ? parsed.user : '', resets };
  } catch {
    return { user: '', resets: {} };
  }
}

export function writeSyncMeta(meta: SyncMeta): void {
  try {
    window.localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
  } catch {
    // Sin localStorage no hay nada que sincronizar.
  }
}

/** Apunta que el progreso de esta clave se ha borrado a propósito. */
export function markReset(key: string, at = Date.now()): void {
  const meta = readSyncMeta();
  writeSyncMeta({ ...meta, resets: { ...meta.resets, [key]: Math.max(at, (meta.resets[key] ?? 0) + 1) } });
}
