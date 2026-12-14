/**
 * Prepara PocketBase para Schoolwork (se puede repetir sin miedo):
 *   - colección `invites`: un código por invitación (solo la ve el administrador);
 *   - en `users`, el campo `invite` y la regla de alta: solo se crea una cuenta
 *     con un código que exista, y cada código vale una vez;
 *   - se entra con nombre de usuario (los niños no tienen correo); el correo es opcional;
 *   - sesiones de 7 días: pasada una semana hay que volver a poner la contraseña;
 *   - sin entrar con Google y similares (solo correo y contraseña);
 *   - colección `progress`: el progreso de cada usuario (un registro con todo en
 *     JSON), para seguir en cualquier dispositivo; cada uno solo ve el suyo.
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
const has = (name) => users.fields.some((f) => f.name === name);
// La app envía name, username, password e invite: el correo no puede ser obligatorio.
const fields = users.fields.map((f) => (f.name === 'email' ? { ...f, required: false } : f));
if (!has('name')) fields.push({ name: 'name', type: 'text', max: 24 });
if (!has('username')) fields.push({ name: 'username', type: 'text', required: true, min: 3, max: 30, pattern: '^[a-z0-9._-]+$' });
if (!has('invite')) fields.push({ name: 'invite', type: 'text', max: 40, pattern: '^[a-z0-9]*$' });
const indexes = [...users.indexes];
const addIndex = (name, sql) => indexes.some((i) => i.includes(name)) || indexes.push(sql);
addIndex('idx_users_username', 'CREATE UNIQUE INDEX idx_users_username ON users (username)');
addIndex('idx_users_invite', "CREATE UNIQUE INDEX idx_users_invite ON users (invite) WHERE invite != ''");

await pb.collections.update('users', {
  fields,
  indexes,
  listRule: 'id = @request.auth.id',
  viewRule: 'id = @request.auth.id',
  createRule: '@request.body.invite != "" && @collection.invites.code ?= @request.body.invite',
  updateRule: 'id = @request.auth.id && @request.body.invite:isset = false',
  deleteRule: null,
  passwordAuth: { ...users.passwordAuth, enabled: true, identityFields: ['username', 'email'] },
  oauth2: { ...users.oauth2, enabled: false },
  otp: { ...users.otp, enabled: false },
  authToken: { ...users.authToken, duration: 7 * 24 * 60 * 60 },
});
console.log('✓ Usuarios: alta solo con invitación, con nombre de usuario (correo opcional), sesiones de 7 días.');
// 3. Progreso: un registro por usuario con todo su progreso en JSON.
const progress = {
  name: 'progress',
  type: 'base',
  listRule: 'user = @request.auth.id',
  viewRule: 'user = @request.auth.id',
  createRule: '@request.auth.collectionName = "users" && user = @request.auth.id',
  updateRule: 'user = @request.auth.id && @request.body.user:isset = false',
  deleteRule: null,
  fields: [
    { name: 'user', type: 'relation', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
    { name: 'data', type: 'json', maxSize: 5 * 1024 * 1024 },
    { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
    { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
  ],
  indexes: ['CREATE UNIQUE INDEX idx_progress_user ON progress (user)'],
};
const existingProgress = await pb.collections.getOne('progress').catch(() => null);
if (existingProgress) console.log('· La colección progress ya existe.');
else {
  await pb.collections.create(progress);
  console.log('✓ Colección progress creada: el progreso se guarda en la cuenta.');
}
console.log('\nListo. Para invitar a alguien: node scripts/pocketbase-invite.mjs "Para quién es"');
