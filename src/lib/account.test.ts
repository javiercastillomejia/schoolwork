import { ClientResponseError } from 'pocketbase';
import { describe, expect, it } from 'vitest';
import { accountsEnabled, cleanEmail, cleanInviteCode, friendlyError, inviteFromHash } from './account';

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

  it('limpia códigos y correos escritos a mano', () => {
    expect(cleanInviteCode(' Ab12 cd-34 ')).toBe('ab12cd34');
    expect(cleanEmail('  Mama@Ejemplo.ES ')).toBe('mama@ejemplo.es');
  });

  it('explica los errores en español', () => {
    expect(friendlyError(fail(0), 'login')).toMatch(/conexión/);
    expect(friendlyError(fail(400), 'login')).toMatch(/contraseña no son correctos/);
    expect(friendlyError(fail(400, { email: { code: 'validation_not_unique' } }), 'signup')).toMatch(/Ya hay una cuenta/);
    expect(friendlyError(fail(400, { invite: { code: 'validation_not_unique' } }), 'signup')).toMatch(/ya se ha usado/);
    expect(friendlyError(fail(400, { password: { code: 'validation_length_out_of_range' } }), 'signup')).toMatch(/8 caracteres/);
    expect(friendlyError(fail(403), 'signup')).toMatch(/invitación no es válido/);
    expect(friendlyError(new Error('x'), 'signup')).toMatch(/Algo ha fallado/);
  });
});
