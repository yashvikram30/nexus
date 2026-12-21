import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import { BACKEND_URL } from "../config";

const CELLS = 16;
const SIZE = 20;
const SHOW_AFTER_MS = 1500; // fast servers never see the overlay
const RETRY_MS = 3000;

type Pt = { x: number; y: number };
const DIRS: Record<string, Pt> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const KEYS: Record<string, keyof typeof DIRS> = {
  ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right",
};

const randomFood = (snake: Pt[]): Pt => {
  let p: Pt;
  do p = { x: Math.floor(Math.random() * CELLS), y: Math.floor(Math.random() * CELLS) };
  while (snake.some((s) => s.x === p.x && s.y === p.y));
  return p;
};

// Snake, drawn on a canvas. Resets itself on game over.
function Snake() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dir = useRef<Pt>(DIRS.right);
  const queued = useRef<Pt | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [over, setOver] = useState(false);
  const [round, setRound] = useState(0);

  function turn(name: keyof typeof DIRS) {
    const next = DIRS[name];
    const cur = queued.current ?? dir.current;
    if (next.x + cur.x !== 0 || next.y + cur.y !== 0) queued.current = next; // no 180° turns
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const name = KEYS[e.key];
      if (!name) return;
      e.preventDefault();
      turn(name);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let snake: Pt[] = [{ x: 4, y: 8 }, { x: 3, y: 8 }, { x: 2, y: 8 }];
    let food = randomFood(snake);
    let points = 0;
    dir.current = DIRS.right;
    queued.current = null;
    setScore(0);
    setOver(false);

    const draw = () => {
      const ctx = canvas.current?.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#F8F9F3";
      ctx.fillRect(0, 0, CELLS * SIZE, CELLS * SIZE);
      ctx.fillStyle = "#F5C84B";
      ctx.beginPath();
      ctx.arc(food.x * SIZE + SIZE / 2, food.y * SIZE + SIZE / 2, SIZE / 2 - 3, 0, Math.PI * 2);
      ctx.fill();
      snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? "#25241C" : "#5B2A52";
        ctx.fillRect(s.x * SIZE + 1, s.y * SIZE + 1, SIZE - 2, SIZE - 2);
      });
    };

    const tick = () => {
      if (queued.current) dir.current = queued.current;
      queued.current = null;
      const head = { x: snake[0].x + dir.current.x, y: snake[0].y + dir.current.y };
      const hit =
        head.x < 0 || head.y < 0 || head.x >= CELLS || head.y >= CELLS ||
        snake.slice(0, -1).some((s) => s.x === head.x && s.y === head.y);
      if (hit) {
        clearInterval(timer);
        setBest((b) => Math.max(b, points));
        setOver(true);
        return;
      }
      snake = [head, ...snake];
      if (head.x === food.x && head.y === food.y) {
        points += 1;
        setScore(points);
        food = randomFood(snake);
      } else snake.pop();
      draw();
    };

    draw();
    const timer = setInterval(tick, 130);
    return () => clearInterval(timer);
  }, [round]);

  // Swipe support for phones
  const touch = useRef<Pt | null>(null);
  const pad = "h-11 w-11 rounded-md border border-bark/30 bg-chalk text-lg font-semibold active:bg-moss/40";

  return (
    <div className="flex flex-col items-center">
      <div className="mb-2 flex w-full justify-between text-sm font-semibold" style={{ maxWidth: CELLS * SIZE }}>
        <span>Score {score}</span>
        <span className="text-bark/60">Best {best}</span>
      </div>
      <div className="relative">
        <canvas
          ref={canvas}
          width={CELLS * SIZE}
          height={CELLS * SIZE}
          className="rounded-md border-2 border-bark touch-none"
          onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
          onTouchEnd={(e) => {
            if (!touch.current) return;
            const dx = e.changedTouches[0].clientX - touch.current.x;
            const dy = e.changedTouches[0].clientY - touch.current.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
            turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
          }}
        />
        {over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-md bg-bark/80 text-chalk">
            <p className="font-display text-2xl">Game over</p>
            <button
              type="button"
              autoFocus
              onClick={() => setRound((r) => r + 1)}
              className="mt-3 rounded-md bg-sodium px-4 py-2 font-semibold text-bark outline-none focus-visible:ring-2 focus-visible:ring-chalk"
            >
              Play again
            </button>
          </div>
        )}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1 sm:hidden" aria-label="Controls">
        <span />
        <button type="button" className={pad} onClick={() => turn("up")} aria-label="Up">↑</button>
        <span />
        <button type="button" className={pad} onClick={() => turn("left")} aria-label="Left">←</button>
        <button type="button" className={pad} onClick={() => turn("down")} aria-label="Down">↓</button>
        <button type="button" className={pad} onClick={() => turn("right")} aria-label="Right">→</button>
      </div>
      <p className="mt-3 hidden text-sm text-bark/70 sm:block">Arrow keys or WASD to move</p>
    </div>
  );
}

// Warms up the backend on load (including the landing page). Hosts like Render sleep when idle,
// so if it hasn't answered quickly once the user moves into the app, cover the page with a game until it does.
export default function WakeUp() {
  const { pathname } = useLocation();
  const isLanding = pathname === "/";
  const [slow, setSlow] = useState(false);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let stopped = false;
    const showTimer = setTimeout(() => !stopped && setSlow(true), SHOW_AFTER_MS);
    let retry: ReturnType<typeof setTimeout>;

    const ping = async () => {
      try {
        await axios.get(`${BACKEND_URL}/health`, { timeout: 10000 });
        if (!stopped) {
          clearTimeout(showTimer);
          setReady(true);
          window.dispatchEvent(new Event("nexus:backend-ready"));
        }
      } catch {
        if (!stopped) retry = setTimeout(ping, RETRY_MS);
      }
    };
    ping();

    return () => {
      stopped = true;
      clearTimeout(showTimer);
      clearTimeout(retry);
    };
  }, []);

  useEffect(() => {
    if (!isLanding && slow && !ready && !dismissed) setShown(true);
    if (isLanding && ready) setDismissed(true);
  }, [isLanding, slow, ready, dismissed]);

  // Never show on the landing page. Once shown in the app, let the player finish even after the server wakes up.
  if (isLanding || dismissed || !shown) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Waking up the server"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-lichen p-4 font-body text-bark"
    >
      <div className="w-full max-w-md py-6 text-center">
        <h1 className="font-display text-3xl">{ready ? "Server is awake" : "Waking up the server…"}</h1>
        <p className="mx-auto mt-2 max-w-sm leading-7 text-bark/80">
          {ready
            ? "All set. Finish your round, then jump in."
            : "It sleeps when idle and can take up to a minute to start. Play a round while you wait."}
        </p>
        <div className="mt-5">
          <Snake />
        </div>
        <div className="mt-5 h-12">
          {ready ? (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="rounded-md bg-plum px-6 py-3 font-semibold text-chalk outline-none hover:bg-bark focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-lichen"
            >
              Continue to Nexus
            </button>
          ) : (
            <p className="text-sm text-bark/60 motion-safe:animate-pulse">Still connecting…</p>
          )}
        </div>
      </div>
    </div>
  );
}
