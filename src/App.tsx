import { Suspense, useCallback, useEffect, useState } from 'react';
import { accountsEnabled, checkAccount, currentAccount, inviteFromHash, onAccountChange, sessionExpired } from './lib/account';
import { stopSpeaking } from './lib/speech';
import { claimDevice, PULLED_EVENT, startSync, syncNow } from './lib/sync';
import { parentOf, parseHash, toHash, type Route } from './lib/router';
import { Access } from './screens/Access';
import { Cards } from './screens/Cards';
import { Exam } from './screens/Exam';
import { Hub } from './screens/Hub';
import { Session } from './screens/Session';
import { Settings } from './screens/Settings';
import { Stickers } from './screens/Stickers';
import { SubjectScreen } from './screens/SubjectScreen';
import { TopicScreen } from './screens/TopicScreen';
import type { UnitScreenProps } from './screens/types';
import { UnitHome } from './screens/UnitHome';
import { Welcome } from './screens/Welcome';
import { markReset } from './storage/changes';
import { cleanName, emptyStore, loadStore, markOpened, needsProfile, saveStore, STORAGE_KEY, unitKey, unitOf, updateUnit, type Store } from './storage/store';
import { allStudyDays, findSubject, findUnit, SUBJECTS } from './subjects';
import { isCustom } from './subjects/types';

interface HistoryState {
  /** Pantallas de la app que hay detrás de esta en el historial. */
  depth: number;
}

const depthNow = () => (window.history.state as HistoryState | null)?.depth ?? 0;

const EXPIRED = 'La sesión ha caducado: vuelve a escribir tu usuario y tu contraseña para seguir.';

export default function App() {
  const [store, setStore] = useState<Store>(loadStore);
  const [saveFailed, setSaveFailed] = useState(false);
  const [{ route, visit }, setNav] = useState(() => ({ route: parseHash(window.location.hash), visit: 0 }));
  const [account, setAccount] = useState(currentAccount);
  // Recién entrado: se está descargando el progreso de la cuenta.
  const [restoring, setRestoring] = useState(false);
  const [accessNotice, setAccessNotice] = useState(() => (sessionExpired() ? EXPIRED : undefined));
  // Enlace de invitación (#/alta/<código>): se lee una vez al abrir.
  const [invite] = useState(() => inviteFromHash(window.location.hash));
  const locked = accountsEnabled && account === null;

  // Al abrir con conexión se comprueba la cuenta; si se ha dado de baja, se vuelve a la pantalla de entrar.
  useEffect(() => {
    const stop = onAccountChange(setAccount);
    void checkAccount().then((result) => {
      if (result === 'revoked') setAccessNotice('Esta cuenta ya no tiene acceso. Si crees que es un error, pregunta a quien te invitó.');
    });
    return stop;
  }, []);

  // La sesión caduca aunque la app esté abierta (o en segundo plano en el móvil): se mira al volver y cada minuto.
  useEffect(() => {
    if (!accountsEnabled || account === null) return;
    const check = () => {
      if (currentAccount() === null) {
        setAccessNotice(EXPIRED);
        setAccount(null);
      }
    };
    const timer = window.setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [account]);

  // Con sesión, el progreso se sincroniza con la cuenta (para seguir en otro dispositivo).
  useEffect(() => {
    if (!accountsEnabled || account === null) return;
    if (claimDevice(account.id)) setStore(loadStore());
    const reload = () => setStore(loadStore());
    window.addEventListener(PULLED_EVENT, reload);
    const stop = startSync();
    return () => {
      stop();
      window.removeEventListener(PULLED_EVENT, reload);
    };
  }, [account?.id]);

  useEffect(() => {
    setSaveFailed(!saveStore(store));
  }, [store]);

  // La última unidad abierta sale en el inicio como «Seguir donde lo dejé».
  const openedKey = 'unit' in route && findUnit(route.subject, route.unit) ? unitKey(route.subject, route.unit) : undefined;
  useEffect(() => {
    if (openedKey && !locked) setStore((s) => markOpened(s, openedKey));
  }, [openedKey, locked]);

  // El botón "atrás" del móvil (o del navegador) vuelve a la pantalla anterior de la app.
  useEffect(() => {
    if (window.history.state === null) window.history.replaceState({ depth: 0 } satisfies HistoryState, '');
    const onPop = () => {
      stopSpeaking();
      setNav((n) => ({ route: parseHash(window.location.hash), visit: n.visit + 1 }));
      window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = useCallback((next: Route, { replace = false }: { replace?: boolean } = {}) => {
    stopSpeaking();
    const state: HistoryState = { depth: replace ? depthNow() : depthNow() + 1 };
    if (replace) window.history.replaceState(state, '', toHash(next));
    else window.history.pushState(state, '', toHash(next));
    setNav((n) => ({ route: next, visit: n.visit + 1 }));
    window.scrollTo(0, 0);
  }, []);

  const back = useCallback(() => {
    if (depthNow() > 0) window.history.back();
    else go(parentOf(route), { replace: true });
  }, [go, route]);

  const update = useCallback((change: (s: Store) => Store) => setStore(change), []);

  const { settings } = store;
  const hub = (
    <Hub
      store={store}
      onOpen={(subject, unit) => go({ name: 'unit', subject, unit })}
      onSubject={(subject) => go({ name: 'subject', subject })}
      onSettings={() => go({ name: 'settings' })}
      onStickers={() => go({ name: 'stickers' })}
    />
  );
  let content;
  let fullScreen = false;

  if (locked) {
    content = (
      <Access
        mascot={SUBJECTS[0]!.mascot}
        invite={invite}
        notice={accessNotice}
        onDone={(next) => {
          setAccount(next);
          if (next) {
            // Si el dispositivo tenía el progreso de otra cuenta, se quita; luego se descarga el de esta.
            if (claimDevice(next.id)) setStore(loadStore());
            setRestoring(true);
            void syncNow().finally(() => setRestoring(false));
          }
          // El nombre de la cuenta es el nombre con el que la app (y la mascota) se dirige a la persona.
          const name = next ? cleanName(next.name) : '';
          if (name) setStore((s) => ({ ...s, settings: { ...s.settings, name } }));
          setAccessNotice(undefined);
          // Tras entrar, siempre al inicio (no a la pantalla donde se cerró la sesión, como Ajustes); también quita el código de invitación de la dirección.
          go({ name: 'hub' }, { replace: true });
          window.scrollTo(0, 0);
        }}
      />
    );
  } else if (restoring && needsProfile(settings)) {
    content = <p className="loading">Cargando tu progreso…</p>;
  } else if (needsProfile(settings)) {
    content = (
      <Welcome
        settings={settings}
        mascot={SUBJECTS[0]!.mascot}
        onDone={(changes) => {
          setStore((s) => ({ ...s, settings: { ...s.settings, ...changes } }));
          window.scrollTo(0, 0);
        }}
      />
    );
  } else if (route.name === 'hub') {
    content = hub;
  } else if (route.name === 'subject') {
    const subject = findSubject(route.subject);
    content = subject ? (
      <SubjectScreen
        store={store}
        subject={subject}
        onOpen={(unit) => go({ name: 'unit', subject: subject.id, unit })}
        onBack={back}
        onSettings={() => go({ name: 'settings' })}
      />
    ) : (
      hub
    );
  } else if (route.name === 'stickers') {
    content = <Stickers store={store} onBack={back} />;
  } else if (route.name === 'settings') {
    content = (
      <Settings
        store={store}
        onChange={(next) => setStore((s) => ({ ...s, settings: next }))}
        onResetUnit={(key) => {
          markReset(STORAGE_KEY);
          setStore((s) => ({ ...s, units: { ...s.units, [key]: undefined } }));
        }}
        onResetAll={() => {
          markReset(STORAGE_KEY);
          setStore((s) => ({ ...emptyStore(), settings: s.settings }));
        }}
        onBack={back}
      />
    );
  } else {
    const found = findUnit(route.subject, route.unit);
    if (found && isCustom(found.unit)) {
      // Unidad con app propia (los verbos): a pantalla completa, con su propio diseño.
      const { App: UnitApp } = found.unit;
      fullScreen = true;
      content = (
        <Suspense fallback={<p className="loading">Cargando…</p>}>
          <UnitApp name={settings.name} age={settings.age} onExit={back} />
        </Suspense>
      );
    } else if (!found || isCustom(found.unit)) {
      content = hub;
    } else {
      const unit = found.unit;
      const key = unitKey(found.subject.id, unit.id);
      const props: UnitScreenProps = {
        subject: found.subject,
        unit,
        progress: unitOf(store, key),
        settings,
        studyDays: allStudyDays(store),
        update,
        updateUnit: (change) => setStore((s) => updateUnit(s, key, change)),
        go,
        back,
        at: { subject: found.subject.id, unit: unit.id },
      };
      if (route.name === 'unit') content = <UnitHome {...props} />;
      else if (route.name === 'topic') content = <TopicScreen key={route.topic} {...props} topicId={route.topic} />;
      else if (route.name === 'session') content = <Session key={visit} {...props} request={route.request} />;
      else if (route.name === 'exam') content = <Exam key={visit} {...props} examId={route.exam} />;
      else content = <Cards key={visit} {...props} />;
    }
  }

  const theme =
    locked || needsProfile(settings) || route.name === 'hub' || route.name === 'settings' || route.name === 'stickers'
      ? 'home'
      : route.name === 'subject'
        ? (findSubject(route.subject)?.theme ?? 'home')
        : (findUnit(route.subject, route.unit)?.subject.theme ?? 'home');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  if (fullScreen) return content;

  return (
    <div className="app">
      {saveFailed && (
        <p className="banner" role="alert">
          Este navegador no deja guardar el progreso (¿modo privado?). Puedes estudiar, pero se perderá al cerrar.
        </p>
      )}
      {content}
    </div>
  );
}
