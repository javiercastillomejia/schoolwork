import { useState, type FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { MascotSays } from '../components/Mascot';
import {
  cleanInviteCode,
  cleanUsername,
  MAX_NAME,
  friendlyError,
  logIn,
  MAX_USERNAME,
  MIN_PASSWORD,
  MIN_USERNAME,
  signUp,
  suggestUsername,
  type Account,
} from '../lib/account';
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
  const [user, setUser] = useState('');
  const [name, setName] = useState('');
  // El usuario se propone a partir del nombre hasta que se escribe a mano.
  const [userTouched, setUserTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signingUp = mode === 'signup';
  const username = cleanUsername(user);
  const ready = signingUp
    ? cleanInviteCode(code) !== '' && name.trim() !== '' && username.length >= MIN_USERNAME && password.length >= MIN_PASSWORD
    : user.trim() !== '' && password !== '';

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      onDone(signingUp ? await signUp({ invite: code, name, username: user, password }) : await logIn(user, password));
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
            ? 'Schoolwork es solo para invitados. Pon el código de tu invitación y escribe tu nombre, elige un nombre de usuario y una contraseña.'
            : 'Entra con tu nombre de usuario y tu contraseña.'}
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

        {signingUp && (
          <div className="field">
            <label className="field-label" htmlFor="person-name">
              Nombre
            </label>
            <input
              id="person-name"
              className="text-input"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (!userTouched) setUser(suggestUsername(event.target.value));
              }}
              placeholder="Por ejemplo, Ana"
              autoComplete="name"
              autoCapitalize="words"
              maxLength={MAX_NAME}
            />
            <p className="muted small">Así te llamará la mascota.</p>
          </div>
        )}

        <div className="field">
          <label className="field-label" htmlFor="username">
            Nombre de usuario
          </label>
          <input
            id="username"
            className="text-input"
            value={user}
            onChange={(event) => {
              setUser(event.target.value);
              setUserTouched(true);
            }}
            placeholder={signingUp ? 'Por ejemplo, ana.garcia' : undefined}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={signingUp ? MAX_USERNAME : 80}
          />
          {signingUp && user.trim() !== '' && username !== user.trim() && (
            <p className="muted small">
              Se guardará como <strong>{username || '…'}</strong>
            </p>
          )}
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
            ? 'Apunta el usuario y la contraseña: hacen falta para entrar desde otro dispositivo.'
            : '¿No te acuerdas? Pide a quien te invitó que te ponga una contraseña nueva.'}
        </p>
      </form>
    </main>
  );
}
