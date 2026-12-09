"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { askToNotify, notifyState, readyToNotify, reminderDelayMs, showReminder, type NotifyState } from "@/lib/reminder";
import { minutesOf, t } from "@/lib/strings";
import type { LiveSnapshot } from "@/lib/types";
import { TurnRequest } from "./TurnRequest";

const NEAR_POSITION = 3;
const REPEAT_NOW_MS = 5000;

/**
 * The team this phone follows in one session, kept on the phone. A link from
 * the search (`?team=12`) sets it. A phone that blocks storage keeps it only
 * while the page is open.
 */
export function useFollowedTeam(sessionId: string) {
  const key = `follow:${sessionId}`;
  const [team, setTeam] = useState<number | null>(null);
  useEffect(() => {
    let found: string | null = new URLSearchParams(window.location.search).get("team");
    try {
      if (found) localStorage.setItem(key, found);
      else found = localStorage.getItem(key);
    } catch {
      /* storage is not available */
    }
    const number = Number(found);
    // Read once from the browser after the page is shown; the server cannot know it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Number.isInteger(number) && number > 0) setTeam(number);
  }, [key]);
  const set = useCallback(
    (number: number | null) => {
      setTeam(number);
      try {
        if (number === null) localStorage.removeItem(key);
        else localStorage.setItem(key, String(number));
      } catch {
        /* storage is not available */
      }
    },
    [key],
  );
  return { team, set };
}

/** The device's clock. Read through a function: the purity lint takes a direct read in an effect for one in render. */
const clock = () => Date.now();

type Sound = { beep: (times: number) => void; chime: () => void };
const SILENT: Sound = { beep: () => undefined, chime: () => undefined };
/** G5, B5, D6, G6: a rising major chord, the notes of a small bell. */
const CHIME_NOTES = [783.99, 987.77, 1174.66, 1567.98];

/** A beep and a bell chime made in the browser, so no sound file is needed. Must be created from a tap. */
function makeSound(): Sound | null {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  return {
    beep(times) {
      void ctx.resume();
      for (let i = 0; i < times; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 880;
        osc.connect(gain);
        gain.connect(ctx.destination);
        const start = ctx.currentTime + i * 0.35;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.6, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
        osc.start(start);
        osc.stop(start + 0.3);
      }
    },
    chime() {
      void ctx.resume();
      CHIME_NOTES.forEach((note, i) => {
        const start = ctx.currentTime + i * 0.16;
        // A bell is its note plus quieter overtones, struck at once and left to ring out.
        [
          [1, 0.3],
          [2, 0.08],
          [3, 0.03],
        ].forEach(([multiple, level]) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = note * multiple;
          osc.connect(gain);
          gain.connect(ctx.destination);
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(level, start + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
          osc.start(start);
          osc.stop(start + 1.5);
        });
      });
    },
  };
}

/**
 * The top of the Your turn card. Tells the student when the followed team is
 * close to its turn (once) and when it is being called (repeated until it
 * answers). Sound needs one tap first: browsers do not let a page make noise
 * on its own, so the sound switch starts off. Following a team by its number is
 * such a tap: it turns the sound on and asks to allow notifications.
 *
 * It also reminds once, some minutes before the team's expected turn (the TA
 * sets how many): a chime, a notice here, and a notification when allowed.
 */
export function TurnAlert({
  board,
  team,
  fixed,
  onFollow,
}: {
  board: LiveSnapshot;
  team: number | null;
  /** The team comes from the leader's sign-in and cannot be changed here. */
  fixed: boolean;
  onFollow: (team: number | null) => void;
}) {
  const [draft, setDraft] = useState("");
  const [sound, setSound] = useState<Sound | null>(null);
  const [awake, setAwake] = useState(false);
  const [permission, setPermission] = useState<NotifyState>("off");
  /** The student switched the notification off here; the browser's permission stays as it is. */
  const [muted, setMuted] = useState(false);
  /** Minutes that were left when the reminder was given; null before it. */
  const [reminded, setReminded] = useState<number | null>(null);
  const canVibrate = typeof navigator !== "undefined" && "vibrate" in navigator;

  const inLate = team === null ? undefined : board.queues.late.find((q) => q.number === team);
  const queued = inLate ?? (team === null ? undefined : board.queues.main.find((q) => q.number === team));
  const called = team !== null && board.inside?.number === team && board.inside.status === "ASKING";
  const isInside = team !== null && board.inside?.number === team;
  // Missed its slot. An older API sends no `turnRequest`, and then there is nothing to offer.
  const turnRequest = team === null ? undefined : board.teams.find((x) => x.number === team && x.status === "MISSED")?.turnRequest;
  const near = !!queued && queued.position <= NEAR_POSITION;
  const state: "now" | "near" | "idle" = called ? "now" : near ? "near" : "idle";

  const notify = useCallback(
    (times: number) => {
      sound?.beep(times);
      if (canVibrate) navigator.vibrate([250, 120, 250]);
    },
    [sound, canVibrate],
  );

  // Alert when the state is entered, not on every board that repeats it.
  const last = useRef<typeof state>("idle");
  useEffect(() => {
    const before = last.current;
    last.current = state;
    if (!sound || state === before) return;
    if (state === "near") notify(2);
    if (state === "now") notify(3);
  }, [state, sound, notify]);

  useEffect(() => {
    // Read once from the browser after the page is shown; the server cannot know it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPermission(notifyState());
    readyToNotify();
  }, []);

  // The reminder reads these when it is due, and must not start over when one of them changes.
  const atFire = useRef({ sound, notifies: false });
  useEffect(() => {
    atFire.current = { sound, notifies: permission === "on" && !muted };
  });

  const remindMinutes = board.session.remindMinutes ?? 15;
  const sessionId = board.session.id;
  // A late team has no expected time, and a called team is no longer in the queue. A team that is
  // near is still reminded: with long discussions the TA's minutes begin when it is second or third.
  const eta = inLate ? undefined : queued?.etaSeconds;
  useEffect(() => {
    const delay = team === null ? null : reminderDelayMs(eta, remindMinutes);
    if (delay === null || eta === undefined) return;
    // The expected time only changes when the queue moves, so the count runs from the first board
    // that carried this value and is not started again by a board that repeats it.
    const armedAt = clock();
    const key = `reminded:${sessionId}:${team}`;
    let done = false;
    const fire = () => {
      if (done) return;
      done = true;
      try {
        if (localStorage.getItem(key)) return;
        localStorage.setItem(key, "1");
      } catch {
        /* storage is not available: a reload may remind again */
      }
      // Counted as the queue counts it, so the notice and the team's row say the same number.
      const minutes = Math.max(1, minutesOf(Math.max(0, eta - (clock() - armedAt) / 1000)));
      setReminded(minutes);
      atFire.current.sound?.chime();
      if ("vibrate" in navigator) navigator.vibrate([200, 100, 200]);
      if (atFire.current.notifies) void showReminder(t.alert.remindTitle(team!), t.alert.remindNotice(minutes), key);
    };
    const timer = setTimeout(fire, delay);
    // A phone that slept wakes with its timer frozen, so on waking the clock decides.
    const onVisible = () => {
      if (document.visibilityState === "visible" && clock() >= armedAt + delay) fire();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [team, eta, remindMinutes, sessionId]);

  useEffect(() => {
    if (state !== "now" || !sound) return;
    const timer = setInterval(() => notify(3), REPEAT_NOW_MS);
    return () => clearInterval(timer);
  }, [state, sound, notify]);

  useEffect(() => {
    if (state === "idle") return;
    const title = document.title;
    document.title = state === "now" ? t.alert.titleNow : t.alert.titleNear;
    return () => {
      document.title = title;
    };
  }, [state]);

  // A locked phone stops the page; the browser also drops the lock when the tab is hidden, so take it again.
  useEffect(() => {
    if (!awake || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const take = () =>
      navigator.wakeLock.request("screen").then(
        (l) => {
          if (gone) void l.release();
          else lock = l;
        },
        () => undefined,
      );
    const onVisible = () => {
      if (document.visibilityState === "visible") void take();
    };
    void take();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, [awake]);

  if (team === null)
    return (
      <form
        className="dq-turn__head"
        onSubmit={(e) => {
          e.preventDefault();
          const number = Number(draft);
          if (!Number.isInteger(number) || number <= 0) return;
          // This tap is the one chance to start the sound and to ask for notifications without a second step.
          if (!sound) {
            const made = makeSound() ?? SILENT;
            made.chime();
            setSound(made);
          }
          if (remindMinutes > 0) void askToNotify().then(setPermission);
          onFollow(number);
        }}
      >
        <div className="dq-turn__top">
          <span className="dq-turn__label">{t.alert.yourTurn}</span>
        </div>
        <p className="dq-turn__ask">{t.alert.title}</p>
        <p className="dq-help">{t.alert.help}</p>
        <div className="dq-follow">
          <label className="dq-follow__field">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 11V7.3a4 4 0 0 1 8 0V11l1.3 1.6H2.7L4 11ZM6.6 14.4h2.8" />
            </svg>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              inputMode="numeric"
              placeholder={t.alert.teamLabel}
              aria-label={t.alert.teamLabel}
            />
          </label>
          <button type="submit" className="dq-btn dq-btn--primary">
            {t.alert.follow}
          </button>
        </div>
      </form>
    );

  return (
    <>
      <div className="dq-turn__head">
        <div className="dq-turn__top">
          <span className="dq-turn__label">{t.alert.yourTurn}</span>
          {fixed ? null : (
            <button
              type="button"
              className="dq-btn dq-btn--quiet"
              onClick={() => {
                // The notice belongs to the team that was followed, not to the next one.
                setReminded(null);
                onFollow(null);
              }}
            >
              {t.alert.stop}
            </button>
          )}
        </div>
        <p className="dq-turn__team">
          {t.session.team} {team}
        </p>
        {state === "now" ? (
          <p role="alert" className="dq-notice dq-notice--info dq-notice--strong">
            {t.alert.now}
          </p>
        ) : state === "near" && queued ? (
          <p role="status" className="dq-notice dq-notice--ok font-semibold">
            {inLate ? t.alert.nearLate(queued.position) : t.alert.near(queued.position)}
          </p>
        ) : turnRequest && board.session.status === "RUNNING" ? (
          <TurnRequest key={team} sessionId={sessionId} team={team} state={turnRequest} />
        ) : !queued && !isInside ? (
          <p className="dq-help">{t.alert.notHere}</p>
        ) : reminded !== null && queued ? (
          <p role="status" className="dq-notice dq-notice--ok font-semibold">
            {t.alert.remindNotice(reminded)}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={sound !== null}
        className="dq-toggle"
        onClick={() => {
          if (sound) return setSound(null);
          // Sound must start from a tap. With no sound support the banner and the tab title still change.
          const made = makeSound() ?? SILENT;
          made.beep(1);
          setSound(made);
        }}
      >
        <span>
          <span className="dq-turn__name">{t.alert.sound}</span>
          <span className="dq-help">
            {sound ? `${t.alert.silentHint}${canVibrate ? "" : ` ${t.alert.noVibration}`}` : t.alert.help}
          </span>
        </span>
        <span className="dq-switch" aria-hidden="true" />
      </button>
      {remindMinutes > 0 ? (
        <button
          type="button"
          role="switch"
          aria-checked={permission === "on" && !muted}
          className="dq-toggle"
          onClick={() => {
            if (permission === "on") return setMuted(!muted);
            setMuted(false);
            void askToNotify().then(setPermission);
          }}
        >
          <span>
            <span className="dq-turn__name">{t.alert.remind(remindMinutes)}</span>
            <span className="dq-help">{t.alert.remindHelp[permission === "on" && muted ? "off" : permission]}</span>
          </span>
          <span className="dq-switch" aria-hidden="true" />
        </button>
      ) : null}
      <button type="button" role="switch" aria-checked={awake} className="dq-toggle" onClick={() => setAwake(!awake)}>
        <span className="dq-turn__name">{t.alert.keepAwake}</span>
        <span className="dq-switch" aria-hidden="true" />
      </button>
    </>
  );
}
