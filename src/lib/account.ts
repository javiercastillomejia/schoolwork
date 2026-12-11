import PocketBase, { ClientResponseError } from 'pocketbase';

/**
 * Cuentas en PocketBase: solo entra quien tiene una invitación.
 *
 * La dirección del servidor llega al compilar en VITE_POCKETBASE_URL (en
 * GitHub, la variable del repositorio POCKETBASE_URL). Si no está, la app
 * funciona como siempre, sin cuentas (así va también `npm run dev`).
 *
 * PocketBase guarda la sesión en el navegador (localStorage), así que una vez
 * dentro se puede estudiar sin conexión. Cada vez que se abre la app con
 * conexión se renueva la sesión; si la cuenta se ha borrado en el panel,
 * se cierra.
 */

const URL = (import.meta.env.VITE_POCKETBASE_URL as string | undefined)?.trim() ?? '';

export const accountsEnabled = URL !== '';

const pb = accountsEnabled ? new PocketBase(URL) : null;
pb?.autoCancellation(false);

export interface Account {
  id: string;
  email: string;
}

const USERS = 'users';

export function currentAccount(): Account | null {
  const record = pb?.authStore.record;
  if (!record || record.collectionName !== USERS) return null;
  return { id: record.id, email: String(record['email'] ?? '') };
}

/** Avisa cuando se entra o se sale (también desde otra pestaña). */
export function onAccountChange(listener: (account: Account | null) => void): () => void {
  if (!pb) return () => {};
  return pb.authStore.onChange(() => listener(currentAccount()));
}

/** Los códigos de invitación son letras minúsculas y números. */
export function cleanInviteCode(code: string): string {
  return code.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Código de un enlace de invitación: `#/alta/<código>`. */
export function inviteFromHash(hash: string): string | null {
  const match = /^#\/?alta\/([^/?#]+)/.exec(hash);
  if (!match) return null;
  const code = cleanInviteCode(decodeURIComponent(match[1]!));
  return code === '' ? null : code;
}

export const MIN_PASSWORD = 8;

export function cleanEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Mensaje para la pantalla, en lugar del error en inglés del servidor. */
export function friendlyError(error: unknown, action: 'signup' | 'login'): string {
  if (!(error instanceof ClientResponseError)) return 'Algo ha fallado. Inténtalo otra vez.';
  if (error.status === 0) return 'No hay conexión con el servidor. Revisa internet e inténtalo otra vez.';
  if (error.status === 429) return 'Demasiados intentos. Espera un minuto y vuelve a probar.';
  if (action === 'login') {
    return error.status === 400 ? 'El correo o la contraseña no son correctos.' : 'No se ha podido entrar. Inténtalo otra vez.';
  }
  const fields = (error.response?.['data'] ?? {}) as Record<string, { code?: string } | undefined>;
  if (fields['email']?.code === 'validation_not_unique') return 'Ya hay una cuenta con ese correo. Entra con «Ya tengo cuenta».';
  if (fields['email']) return 'Revisa el correo: no parece válido.';
  if (fields['password']) return `La contraseña tiene que tener al menos ${MIN_PASSWORD} caracteres.`;
  if (fields['invite']?.code === 'validation_not_unique') return 'Esta invitación ya se ha usado. Pide otra.';
  // Con la regla de alta de PocketBase, un código que no existe responde 400 o 403 sin más detalle.
  if (error.status === 400 || error.status === 403) return 'El código de invitación no es válido o ya se ha usado.';
  return 'No se ha podido crear la cuenta. Inténtalo otra vez.';
}

function client(): PocketBase {
  if (!pb) throw new Error('Las cuentas no están activadas');
  return pb;
}

/** Crea la cuenta con una invitación (cada código vale una vez) y entra. */
export async function signUp(invite: string, email: string, password: string): Promise<Account | null> {
  const users = client().collection(USERS);
  await users.create({ email: cleanEmail(email), password, passwordConfirm: password, invite: cleanInviteCode(invite) });
  await users.authWithPassword(cleanEmail(email), password);
  return currentAccount();
}

export async function logIn(email: string, password: string): Promise<Account | null> {
  await client().collection(USERS).authWithPassword(cleanEmail(email), password);
  return currentAccount();
}

export function logOut(): void {
  pb?.authStore.clear();
}

/**
 * Renueva la sesión al abrir la app. Sin conexión no hace nada (se sigue
 * dentro); si el servidor dice que la cuenta ya no vale, se cierra la sesión.
 */
export async function refreshAccount(): Promise<'ok' | 'offline' | 'revoked'> {
  if (!pb || !currentAccount()) return 'ok';
  try {
    await pb.collection(USERS).authRefresh();
    return 'ok';
  } catch (error) {
    if (error instanceof ClientResponseError && [401, 403, 404].includes(error.status)) {
      pb.authStore.clear();
      return 'revoked';
    }
    return 'offline';
  }
}
