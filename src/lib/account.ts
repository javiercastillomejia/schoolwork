import PocketBase, { ClientResponseError } from 'pocketbase';

/**
 * Cuentas en PocketBase: solo entra quien tiene una invitación.
 *
 * La dirección del servidor llega al compilar en VITE_POCKETBASE_URL (en
 * GitHub, la variable del repositorio POCKETBASE_URL). Si no está, la app
 * funciona como siempre, sin cuentas (así va también `npm run dev`).
 *
 * PocketBase guarda la sesión en el navegador (localStorage), así que una vez
 * dentro se puede estudiar sin conexión. La sesión caduca a los días que diga
 * el token de PocketBase (7, con pocketbase-setup.mjs) y la app no la alarga:
 * pasado ese tiempo hay que volver a poner la contraseña, para no olvidarla.
 * Si la cuenta se borra en el panel, se cierra la próxima vez que haya conexión.
 */

const URL = (import.meta.env.VITE_POCKETBASE_URL as string | undefined)?.trim() ?? '';

export const accountsEnabled = URL !== '';

const pb = accountsEnabled ? new PocketBase(URL) : null;
pb?.autoCancellation(false);

export interface Account {
  id: string;
  /** Nombre de usuario con el que se entra (los niños no suelen tener correo). */
  username: string;
  /** Nombre de la persona («Ana»): es como la app y la mascota la llaman. */
  name: string;
}

const USERS = 'users';

/** Cuenta con la sesión en vigor; null si no hay o si ha caducado. */
export function currentAccount(): Account | null {
  const record = pb?.authStore.record;
  if (!pb || !record || record.collectionName !== USERS || !pb.authStore.isValid) return null;
  return {
    id: record.id,
    username: String(record['username'] || record['email'] || ''),
    name: String(record['name'] ?? '').trim(),
  };
}

/** Había sesión en este dispositivo, pero ha caducado. */
export function sessionExpired(): boolean {
  return !!pb?.authStore.record && !pb.authStore.isValid;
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
export const MIN_USERNAME = 3;
export const MAX_USERNAME = 30;
export const MAX_NAME = 24;

/**
 * Nombre de usuario: minúsculas sin tildes, números, punto, guion y guion bajo
 * («Ana García» → «ana.garcia»). Así no hay dudas al escribirlo en otro dispositivo.
 */
export function cleanUsername(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, MAX_USERNAME);
}

/**
 * Propuesta de usuario a partir del nombre: «Ana García López» → «ana.garcia».
 * Se puede cambiar; solo es para no tener que pensarlo.
 */
export function suggestUsername(name: string): string {
  return cleanUsername(name.trim().split(/\s+/).slice(0, 2).join(' '));
}

/** Para entrar vale el nombre de usuario o, si la cuenta lo tiene, el correo. */
export function cleanIdentity(identity: string): string {
  const trimmed = identity.trim();
  return trimmed.includes('@') ? trimmed.toLowerCase() : cleanUsername(trimmed);
}

/** Mensaje para la pantalla, en lugar del error en inglés del servidor. */
export function friendlyError(error: unknown, action: 'signup' | 'login'): string {
  if (!(error instanceof ClientResponseError)) return 'Algo ha fallado. Inténtalo otra vez.';
  if (error.status === 0) return 'No hay conexión con el servidor. Revisa internet e inténtalo otra vez.';
  if (error.status === 429) return 'Demasiados intentos. Espera un minuto y vuelve a probar.';
  if (action === 'login') {
    return error.status === 400 ? 'El usuario o la contraseña no son correctos.' : 'No se ha podido entrar. Inténtalo otra vez.';
  }
  const fields = (error.response?.['data'] ?? {}) as Record<string, { code?: string } | undefined>;
  if (fields['username']?.code === 'validation_not_unique') return 'Ese nombre de usuario ya está cogido. Prueba con otro.';
  if (fields['name']) return 'Escribe el nombre de la persona que va a estudiar.';
  if (fields['username']) return `El nombre de usuario tiene que tener entre ${MIN_USERNAME} y ${MAX_USERNAME} letras o números.`;
  if (fields['password']) return `La contraseña tiene que tener al menos ${MIN_PASSWORD} caracteres.`;
  if (fields['invite']?.code === 'validation_not_unique') return 'Esta invitación ya se ha usado. Pide otra.';
  // Otro campo obligatorio en PocketBase que la app no rellena: es de configuración, no del código.
  const other = Object.keys(fields)[0];
  if (other) return `No se ha podido crear la cuenta: PocketBase pide el campo «${other}». Avisa a quien te invitó.`;
  // Con la regla de alta de PocketBase, un código que no existe responde 400 o 403 sin más detalle.
  if (error.status === 400 || error.status === 403) return 'El código de invitación no es válido o ya se ha usado.';
  return 'No se ha podido crear la cuenta. Inténtalo otra vez.';
}

/** El cliente de PocketBase (null si las cuentas no están activadas). */
export function pocketbase(): PocketBase | null {
  return pb;
}

function client(): PocketBase {
  if (!pb) throw new Error('Las cuentas no están activadas');
  return pb;
}

/** Crea la cuenta con una invitación (cada código vale una vez) y entra. */
export interface SignUp {
  invite: string;
  name: string;
  username: string;
  password: string;
}

export async function signUp({ invite, name, username, password }: SignUp): Promise<Account | null> {
  const users = client().collection(USERS);
  const user = cleanUsername(username);
  await users.create({
    name: name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME),
    username: user,
    password,
    passwordConfirm: password,
    invite: cleanInviteCode(invite),
  });
  await users.authWithPassword(user, password);
  return currentAccount();
}

export async function logIn(identity: string, password: string): Promise<Account | null> {
  await client().collection(USERS).authWithPassword(cleanIdentity(identity), password);
  return currentAccount();
}

export function logOut(): void {
  pb?.authStore.clear();
}

/**
 * Comprueba al abrir la app que la cuenta sigue existiendo, sin alargar la
 * sesión (no usa authRefresh, que daría un token nuevo). Sin conexión no hace
 * nada; si el servidor dice que la cuenta ya no vale, se cierra la sesión.
 */
export async function checkAccount(): Promise<'ok' | 'offline' | 'revoked'> {
  const account = currentAccount();
  if (!pb || !account) return 'ok';
  try {
    await pb.collection(USERS).getOne(account.id);
    return 'ok';
  } catch (error) {
    if (error instanceof ClientResponseError && [401, 403, 404].includes(error.status)) {
      pb.authStore.clear();
      return 'revoked';
    }
    return 'offline';
  }
}
