import { useState, type FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { MascotSays } from '../components/Mascot';
import { cleanInviteCode, friendlyError, logIn, MIN_PASSWORD, signUp, type Account } from '../lib/account';
import type { MascotInfo } from '../mascots/types';

interface Props {
  mascot: MascotInfo;
  /** Código que trae el enlace de invitación, si se ha entrado por él. */
  invite: string | null;
  /** Aviso al llegar (por ejemplo, si la cuenta se ha dado de baja). */
  notice?: string;
  onDone: (account: Account | null) => void;
}

type Mode = 'signup' | 'login';

/** Antes de nada: crear la cuenta con una invitación o entrar con la que ya hay. */
export function Access({ mascot, invite, notice, onDone }: Props) {
  const [mode, setMode] = useState<Mode>(invite ? 'signup' : 'login');
  const [code, setCode] = useState(invite ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signingUp = mode === 'signup';
  const ready =
    email.includes('@') && password.length >= (signingUp ? MIN_PASSWORD : 1) && (!signingUp || cleanInviteCode(code) !== '');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      onDone(signingUp ? await signUp(code, email, password) : await logIn(email, password));
    } catch (err) {
      setError(friendlyError(err, mode));
      setBusy(false);
    }
  }

  function switchTo(next: Mode) {
    setMode(next);
    setError(null);
  }

  return (
    <main className="screen welcome">
      <MascotSays mascot={mascot} size={112}>
        ¡Hola! Soy <strong className="mascot-name">{mascot.name}</strong>, {mascot.species}. Para estudiar conmigo hace falta
        una cuenta.
      </MascotSays>

      <header className="welcome-head">
        <h1 className="title">{signingUp ? 'Crear la cuenta' : 'Entrar'}</h1>
        <p className="muted">
          {signingUp
            ? 'Schoolwork es solo para invitados. Pon el código de tu invitación y elige un correo y una contraseña.'
            : 'Entra con el correo y la contraseña de tu cuenta.'}
        </p>
      </header>

      {notice && (
        <p className="banner" role="status">
          {notice}
        </p>
      )}

      <div className="access-tabs" role="tablist" aria-label="Cuenta">
        <button
          type="button"
          role="tab"
          aria-selected={!signingUp}
          className={`chip-option${signingUp ? '' : ' is-selected'}`}
          onClick={() => switchTo('login')}
        >
          Ya tengo cuenta
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={signingUp}
          className={`chip-option${signingUp ? ' is-selected' : ''}`}
          onClick={() => switchTo('signup')}
        >
          Tengo una invitación
        </button>
      </div>

      <form className="welcome-form" onSubmit={submit} noValidate>
        {signingUp && (
          <div className="field">
            <label className="field-label" htmlFor="invite">
              Código de invitación
            </label>
            <input
              id="invite"
              className="text-input"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={40}
            />
          </div>
        )}

        <div className="field">
          <label className="field-label" htmlFor="email">
            Correo
          </label>
          <input
            id="email"
            className="text-input"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete={signingUp ? 'email' : 'username'}
            autoCapitalize="none"
            spellCheck={false}
            inputMode="email"
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="password">
            Contraseña
          </label>
          <input
            id="password"
            className="text-input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={signingUp ? 'new-password' : 'current-password'}
          />
          {signingUp && <p className="muted small">Al menos {MIN_PASSWORD} caracteres.</p>}
        </div>

        {error && (
          <p className="access-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-primary btn-block btn-big btn-bottom" disabled={!ready || busy}>
          {busy ? 'Un momento…' : signingUp ? 'Crear la cuenta' : 'Entrar'} <Icon name="arrowRight" size={22} strokeWidth={3} />
        </button>
        <p className="fine-print">
          {signingUp
            ? 'Mejor con el correo de una persona adulta de la familia.'
            : '¿No te acuerdas de la contraseña? Pídesela a quien te invitó.'}
        </p>
      </form>
    </main>
  );
}
