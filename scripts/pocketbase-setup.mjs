/**
 * Prepara PocketBase para Schoolwork (se puede repetir sin miedo):
 *   - colección `invites`: un código por invitación (solo la ve el administrador);
 *   - en `users`, el campo `invite` y la regla de alta: solo se crea una cuenta
 *     con un código que exista, y cada código vale una vez;
 *   - sesiones de 30 días (se renuevan solas cada vez que se abre la app);
 *   - sin entrar con Google y similares (solo correo y contraseña).
 *
 * Uso (PocketBase 0.23 o más nuevo):
 *   PB_URL=https://tu-pocketbase PB_ADMIN_EMAIL=... PB_ADMIN_PASSWORD=... node scripts/pocketbase-setup.mjs
 */
import PocketBase from 'pocketbase';

const { PB_URL, PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD } = process.env;
if (!PB_URL || !PB_ADMIN_EMAIL || !PB_ADMIN_PASSWORD) {
  console.error('Faltan PB_URL, PB_ADMIN_EMAIL o PB_ADMIN_PASSWORD.');
  process.exit(1);
}

const pb = new PocketBase(PB_URL);
pb.autoCancellation(false);
await pb.collection('_superusers').authWithPassword(PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD);

const CODE = '^[a-z0-9]+$';

// 1. Invitaciones. Sin reglas de API: solo el administrador las ve, crea y borra.
const invites = {
  name: 'invites',
  type: 'base',
  listRule: null,
  viewRule: null,
  createRule: null,
  updateRule: null,
  deleteRule: null,
  fields: [
    { name: 'code', type: 'text', required: true, min: 10, max: 40, pattern: CODE, autogeneratePattern: '[a-z0-9]{12}' },
    { name: 'note', type: 'text', max: 200 },
    { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
  ],
  indexes: ['CREATE UNIQUE INDEX idx_invites_code ON invites (code)'],
};
const existing = await pb.collections.getOne('invites').catch(() => null);
if (existing) console.log('· La colección invites ya existe.');
else {
  await pb.collections.create(invites);
  console.log('✓ Colección invites creada.');
}

// 2. Usuarios: alta solo con invitación.
const users = await pb.collections.getOne('users');
const fields = users.fields.some((f) => f.name === 'invite')
  ? users.fields
  : [...users.fields, { name: 'invite', type: 'text', max: 40, pattern: '^[a-z0-9]*$' }];
const index = "CREATE UNIQUE INDEX idx_users_invite ON users (invite) WHERE invite != ''";
const indexes = users.indexes.some((i) => i.includes('idx_users_invite')) ? users.indexes : [...users.indexes, index];

await pb.collections.update('users', {
  fields,
  indexes,
  listRule: 'id = @request.auth.id',
  viewRule: 'id = @request.auth.id',
  createRule: '@request.body.invite != "" && @collection.invites.code ?= @request.body.invite',
  updateRule: 'id = @request.auth.id && @request.body.invite:isset = false',
  deleteRule: null,
  passwordAuth: { ...users.passwordAuth, enabled: true, identityFields: ['email'] },
  oauth2: { ...users.oauth2, enabled: false },
  otp: { ...users.otp, enabled: false },
  authToken: { ...users.authToken, duration: 30 * 24 * 60 * 60 },
});
console.log('✓ Usuarios: alta solo con invitación, sesiones de 30 días.');
console.log('\nListo. Para invitar a alguien: node scripts/pocketbase-invite.mjs "Para quién es"');
