import { useEffect, useState } from "react";
import { BACKEND_URL } from "../config";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const WARM_TTL_MS = 5 * 60 * 1000;
let lastAwakeAt = 0;

// Stop gating the app after this long: the real requests will then show a proper error instead of an endless game.
const GIVE_UP_MS = 90 * 1000;

// Pinged under /api/v1: some browsers/content blockers silently drop requests to a bare /health.
// Any reply (even a 404 from an older backend) means the host is awake. "no-cors" makes the reply opaque, so a CORS misconfiguration
// can no longer make a healthy server look dead (it only rejects on a real network failure/timeout).
async function ping() {
  await fetch(`${BACKEND_URL}/api/v1/health`, { mode: "no-cors", cache: "no-store", signal: AbortSignal.timeout(20000) });
}

const isRecentlyAwake = () => Date.now() - lastAwakeAt < WARM_TTL_MS;

// Fire-and-forget: wakes the backend and its database. Safe to call from any page.
export function warmBackend() {
  ping()
    .then(() => {
      lastAwakeAt = Date.now();
    })
    .catch(() => {});
}

// Asks the backend to wake up and keeps asking until it answers.
// Free hosting sleeps when idle, so the first request after a quiet spell can take a minute:
// `wasWaking` turns true after 3 seconds and stays true so the page can finish with a "server is awake" moment.
export function useBackendReady(enabled = true) {
  const [ready, setReady] = useState(() => enabled && isRecentlyAwake());
  const [seconds, setSeconds] = useState(0);
  const [wasWaking, setWasWaking] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    if (isRecentlyAwake()) {
      setReady(true);
      return;
    }

    let stopped = false;
    const started = Date.now();
    let done = false;
    const ticker = setInterval(() => {
      const elapsed = Math.floor((Date.now() - started) / 1000);
      setSeconds(elapsed);
      if (!done && elapsed >= 3) setWasWaking(true);
    }, 1000);

    (async () => {
      while (!stopped) {
        try {
          await ping();
          lastAwakeAt = Date.now();
        } catch {
          // not up yet: wait and try again, but never trap the user forever
          if (Date.now() - started < GIVE_UP_MS) {
            await sleep(3000);
            continue;
          }
        }
        done = true;
        clearInterval(ticker);
        if (!stopped) setReady(true);
        return;
      }
    })();

    return () => {
      stopped = true;
      clearInterval(ticker);
    };
  }, [enabled]);

  return { ready, wasWaking, seconds };
}
