import { ClientResponseError } from 'pocketbase';
import { describe, expect, it } from 'vitest';
import { accountsEnabled, cleanIdentity, cleanInviteCode, cleanUsername, friendlyError, inviteFromHash, suggestUsername } from './account';

const fail = (status: number, data: Record<string, unknown> = {}) =>
  new ClientResponseError({ status, response: { code: status, message: 'x', data } });

describe('cuentas', () => {
  it('sin servidor configurado, la app va sin cuentas', () => {
    expect(accountsEnabled).toBe(false);
  });

  it('lee el código del enlace de invitación', () => {
    expect(inviteFromHash('#/alta/abc123def456')).toBe('abc123def456');
    expect(inviteFromHash('#alta/ABC-123')).toBe('abc123');
    expect(inviteFromHash('#/alta/')).toBeNull();
    expect(inviteFromHash('#/natural-science/unit-2')).toBeNull();
    expect(inviteFromHash('')).toBeNull();
  });

  it('limpia códigos y nombres de usuario escritos a mano', () => {
    expect(cleanInviteCode(' Ab12 cd-34 ')).toBe('ab12cd34');
    expect(cleanUsername('  Ana García ')).toBe('ana.garcia');
    expect(cleanUsername('Íñigo_2015!')).toBe('inigo_2015');
    expect(cleanIdentity(' Ana García')).toBe('ana.garcia');
    expect(suggestUsername('  Ana García López ')).toBe('ana.garcia');
    expect(suggestUsername('Íñigo')).toBe('inigo');
    expect(cleanIdentity('  Mama@Ejemplo.ES ')).toBe('mama@ejemplo.es');
  });

  it('explica los errores en español', () => {
    expect(friendlyError(fail(0), 'login')).toMatch(/conexión/);
    expect(friendlyError(fail(400), 'login')).toMatch(/usuario o la contraseña no son correctos/);
    expect(friendlyError(fail(400, { username: { code: 'validation_not_unique' } }), 'signup')).toMatch(/ya está cogido/);
    expect(friendlyError(fail(400, { username: { code: 'validation_length_out_of_range' } }), 'signup')).toMatch(/entre 3 y 30/);
    expect(friendlyError(fail(400, { invite: { code: 'validation_not_unique' } }), 'signup')).toMatch(/ya se ha usado/);
    expect(friendlyError(fail(400, { password: { code: 'validation_length_out_of_range' } }), 'signup')).toMatch(/8 caracteres/);
    expect(friendlyError(fail(403), 'signup')).toMatch(/invitación no es válido/);
    expect(friendlyError(fail(400), 'signup')).toMatch(/invitación no es válido/);
    expect(friendlyError(fail(400, { name: { code: 'validation_required' } }), 'signup')).toMatch(/nombre de la persona/);
    expect(friendlyError(fail(400, { avatar: { code: 'validation_required' } }), 'signup')).toMatch(/pide el campo «avatar»/);
    expect(friendlyError(new Error('x'), 'signup')).toMatch(/Algo ha fallado/);
  });
});
