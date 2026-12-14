import { ClientResponseError, type RecordModel } from 'pocketbase';
import { onProgressSaved, readSyncMeta, writeSyncMeta } from '../storage/changes';
import { cleanCloud, emptyCloud, mergeAll, SYNCED } from '../storage/synced';
import { currentAccount, pocketbase } from './account';

/**
 * Sincroniza el progreso con la cuenta, para seguir en cualquier dispositivo.
 *
 * Todo se sigue guardando primero en el dispositivo (así se puede estudiar sin
 * conexión). Con conexión, el progreso se junta con el de la cuenta (un
 * registro por usuario en la colección `progress`, con todo el progreso en
 * JSON) y se sube: al abrir la app, unos segundos después de cada cambio, al
 * salir o dejarla en segundo plano y al volver la conexión. Si dos
 * dispositivos han estudiado a la vez, se fusiona: no se pierde nada.
 */

const COLLECTION = 'progress';
/** Espera tras un cambio antes de subirlo (para no subir cada respuesta). */
const DELAY = 3000;

export type SyncResult = 'ok' | 'off' | 'offline' | 'error';

/** Avisa cuando la sincronización ha cambiado el progreso guardado en el dispositivo. */
export const PULLED_EVENT = 'schoolwork:progress-pulled';

/**
 * Este dispositivo pasa a ser de esta cuenta. Si su progreso era de otra
 * cuenta, se borra (luego se descarga el de la cuenta nueva); si no era de
 * nadie (el progreso de antes de las cuentas), se queda y se sube a esta.
 * Devuelve true si ha borrado algo.
 */
export function claimDevice(userId: string): boolean {
  const meta = readSyncMeta();
  if (meta.user === userId) return false;
  const wipe = meta.user !== '';
  if (wipe) {
    for (const { key } of SYNCED) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // nada que borrar
      }
    }
  }
  writeSyncMeta({ user: userId, resets: wipe ? {} : meta.resets });
  return wipe;
}

let running: Promise<SyncResult> | null = null;
let again = false;
let timer: number | undefined;

/** Sincroniza ya (si ya hay una en marcha, se repite al terminar). */
export function syncNow(): Promise<SyncResult> {
  window.clearTimeout(timer);
  if (running) {
    again = true;
    return running;
  }
  running = syncOnce().finally(() => {
    running = null;
    if (again) {
      again = false;
      void syncNow();
    }
  });
  return running;
}

/** Sincroniza dentro de un rato (cada cambio lo vuelve a aplazar). */
export function requestSync(delay = DELAY): void {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void syncNow(), delay);
}

async function syncOnce(): Promise<SyncResult> {
  const pb = pocketbase();
  const account = currentAccount();
  if (!pb || !account || !pb.authStore.isValid) return 'off';
  claimDevice(account.id);
  const progress = pb.collection(COLLECTION);
  try {
    // 1. Lo que hay en la cuenta.
    const found = await progress.getList<RecordModel>(1, 1, { filter: pb.filter('user = {:user}', { user: account.id }) });
    const record = found.items[0];
    const cloud = record ? cleanCloud(record['data']) : emptyCloud();
    if (currentAccount()?.id !== account.id) return 'off';

    // 2. Se junta con lo del dispositivo y se guarda, sin esperas en medio
    //    para no pisar un cambio que se haga mientras tanto.
    const local: Record<string, string | null> = {};
    for (const { key } of SYNCED) local[key] = window.localStorage.getItem(key);
    const meta = readSyncMeta();
    const merged = mergeAll(local, meta.resets, cloud);
    for (const [key, text] of Object.entries(merged.local)) window.localStorage.setItem(key, text);
    writeSyncMeta({ ...meta, resets: merged.resets });
    if (Object.keys(merged.local).length > 0) window.dispatchEvent(new Event(PULLED_EVENT));

    // 3. Se sube si la cuenta no lo tenía ya.
    if (JSON.stringify(merged.cloud) !== JSON.stringify(cloud) || !record) {
      if (record) await progress.update(record.id, { data: merged.cloud });
      else await progress.create({ user: account.id, data: merged.cloud });
    }
    return 'ok';
  } catch (error) {
    if (error instanceof ClientResponseError && error.status === 0) return 'offline';
    console.warn('No se ha podido sincronizar el progreso', error);
    return 'error';
  }
}

/**
 * Pone en marcha la sincronización mientras haya sesión: ahora, tras cada
 * cambio, al salir o volver a la app y al recuperar la conexión.
 */
export function startSync(): () => void {
  const stopSaved = onProgressSaved(() => requestSync());
  const onVisibility = () => void syncNow();
  const onOnline = () => void syncNow();
  const onHide = () => void syncNow();
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('online', onOnline);
  window.addEventListener('pagehide', onHide);
  void syncNow();
  return () => {
    stopSaved();
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('online', onOnline);
    window.removeEventListener('pagehide', onHide);
  };
}
