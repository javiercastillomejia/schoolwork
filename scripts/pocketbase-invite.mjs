/**
 * Crea una invitación (vale para una cuenta) y escribe el enlace para mandarlo.
 *
 * Uso:
 *   PB_URL=... PB_ADMIN_EMAIL=... PB_ADMIN_PASSWORD=... node scripts/pocketbase-invite.mjs "Lucía (prima)"
 *
 * También se puede hacer desde el panel de PocketBase: en la colección
 * `invites`, «New record» (el código se genera solo) y el enlace es
 * APP_URL#/alta/<código>.
 */
import PocketBase from 'pocketbase';

const { PB_URL, PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD } = process.env;
const APP_URL = process.env.APP_URL ?? 'https://javiercastillomejia.github.io/schoolwork/';
if (!PB_URL || !PB_ADMIN_EMAIL || !PB_ADMIN_PASSWORD) {
  console.error('Faltan PB_URL, PB_ADMIN_EMAIL o PB_ADMIN_PASSWORD.');
  process.exit(1);
}

const pb = new PocketBase(PB_URL);
await pb.collection('_superusers').authWithPassword(PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD);
const invite = await pb.collection('invites').create({ note: process.argv.slice(2).join(' ') });

console.log(`Código: ${invite.code}`);
console.log(`Enlace: ${APP_URL}#/alta/${invite.code}`);
