import { useEffect, useState } from "react";
import axios from "axios";
import { BACKEND_URL } from "../config";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const WARM_TTL_MS = 5 * 60 * 1000;
let lastAwakeAt = 0;

const isRecentlyAwake = () => Date.now() - lastAwakeAt < WARM_TTL_MS;

// Fire-and-forget: wakes the backend and its database. Safe to call from any page.
export function warmBackend() {
  axios
    .get(`${BACKEND_URL}/health`, { timeout: 20000 })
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
          await axios.get(`${BACKEND_URL}/health`, { timeout: 20000 });
          lastAwakeAt = Date.now();
          done = true;
          clearInterval(ticker);
          if (!stopped) setReady(true);
          return;
        } catch {
          // not up yet: wait and try again
        }
        await sleep(3000);
      }
    })();

    return () => {
      stopped = true;
      clearInterval(ticker);
    };
  }, [enabled]);

  return { ready, wasWaking, seconds };
}
