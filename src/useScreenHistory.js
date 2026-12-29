import { useEffect, useRef, useState } from 'react';

// Screens are plain React state, but each step forward also goes into the
// browser history, so the phone's back gesture walks back through them
// instead of closing the app. `depth` counts how many steps sit above home.
const HOME = { view: 'home', tab: 'tend' };
const depth = () => window.history.state?.depth ?? 0;

// Leaving a screen writes its scroll position and everything held in
// useRemembered (search, sort, filters) onto its history entry, so coming back
// lands on the same spot in the same list.
const remembered = {};
const stamp = () => window.history.replaceState(
  { ...window.history.state, scroll: window.scrollY, memo: { ...remembered } }, '');

// useState that survives going forward and back again.
export function useRemembered(key, initial) {
  const [value, setValue] = useState(() => window.history.state?.memo?.[key] ?? initial);
  useEffect(() => {
    remembered[key] = value;
    return () => { delete remembered[key]; };
  }, [key, value]);
  return [value, setValue];
}

// Lists load from the database after the screen appears, so the page may be too
// short to scroll at first. Keep trying briefly, and give up once a finger or wheel moves.
const RESTORE_FOR_MS = 1500;
function restoreScroll(top) {
  const started = performance.now();
  let frame;
  const stop = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('touchstart', stop);
    window.removeEventListener('wheel', stop);
  };
  const attempt = () => {
    const room = document.documentElement.scrollHeight - window.innerHeight;
    const outOfTime = performance.now() - started > RESTORE_FOR_MS;
    if (room >= top || outOfTime) {
      window.scrollTo(0, Math.min(top, room));
      stop();
    } else {
      frame = requestAnimationFrame(attempt);
    }
  };
  window.addEventListener('touchstart', stop, { passive: true });
  window.addEventListener('wheel', stop, { passive: true });
  attempt();
  return stop;
}

export function useScreenHistory() {
  const [screen, setScreen] = useState(HOME);
  const pendingScroll = useRef(null);
  const shown = useRef('home');

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    window.history.replaceState({ screen: HOME, depth: 0 }, '');
    const onPop = (e) => {
      const { scroll, ...state } = e.state ?? {};
      if (scroll != null) {
        // used once, so closing a photo or sheet later doesn't jump back here
        pendingScroll.current = scroll;
        window.history.replaceState(state, '');
      }
      setScreen(state.screen ?? HOME);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const key = `${screen.view}-${screen.plantId ?? ''}`;
    const isNew = key !== shown.current;
    shown.current = key;
    const top = pendingScroll.current;
    pendingScroll.current = null;
    if (top != null) return restoreScroll(top);
    if (isNew) window.scrollTo(0, 0);
  }, [screen]);

  const go = (next) => {
    stamp();
    window.history.pushState({ screen: next, depth: depth() + 1 }, '');
    setScreen(next);
  };
  const replace = (next) => {
    window.history.replaceState({ screen: next, depth: depth() }, '');
    setScreen(next);
  };
  // the on-screen back arrows take the same path as the gesture
  const back = () => (depth() > 0 ? window.history.back() : replace(HOME));
  const home = () => (depth() > 0 ? window.history.go(-depth()) : replace(HOME));

  return { screen, go, replace, back, home };
}

// For overlays (the photo lightbox): opening one adds a history step, so back
// closes it. Close it with history.back() so the step goes away with it.
export function pushOverlay() {
  if (window.history.state?.overlay) return; // StrictMode mounts twice in dev
  window.history.pushState({ ...window.history.state, overlay: true, depth: depth() + 1 }, '');
}
