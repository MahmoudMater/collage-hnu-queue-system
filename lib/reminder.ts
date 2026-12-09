/**
 * The reminder before a team's turn: when it is due, the permission to show a
 * notification, and showing one. It works while the page is open, also in a
 * background tab; a closed page or a locked phone gets nothing.
 */

/** Milliseconds until the reminder is due, 0 when it already is, null when there is none to give. */
export function reminderDelayMs(etaSeconds: number | undefined, remindMinutes: number): number | null {
  if (!(remindMinutes > 0) || etaSeconds === undefined) return null;
  return Math.max(0, (etaSeconds - remindMinutes * 60) * 1000);
}

/** `unsupported`: this browser cannot notify from a page, as Safari on an iPhone outside a home-screen app. */
export type NotifyState = "unsupported" | "off" | "on" | "blocked";

const fromPermission = (p: NotificationPermission): NotifyState => (p === "granted" ? "on" : p === "denied" ? "blocked" : "off");

export const notifyState = (): NotifyState => (typeof Notification === "undefined" ? "unsupported" : fromPermission(Notification.permission));

/** Asks the browser for permission. Call it from a tap, or the browser ignores it. */
export async function askToNotify(): Promise<NotifyState> {
  if (typeof Notification === "undefined") return "unsupported";
  const state = fromPermission(await Notification.requestPermission());
  readyToNotify();
  return state;
}

/** A phone only shows a notification through a worker; a desktop browser does not need one. */
export function readyToNotify(): void {
  if (notifyState() === "on") void navigator.serviceWorker?.register("/sw.js").catch(() => undefined);
}

/** Shows a system notification when the student allowed it. The sound of it is the device's own. */
export async function showReminder(title: string, body: string, tag: string): Promise<void> {
  if (notifyState() !== "on") return;
  const options = { body, tag, icon: "/apple-icon", data: { url: window.location.href } };
  try {
    // A worker that is registered but not yet active cannot show one, so wait for it.
    const worker = (await navigator.serviceWorker?.getRegistration()) ? await navigator.serviceWorker.ready : null;
    if (worker) await worker.showNotification(title, options);
    else new Notification(title, options);
  } catch {
    /* the banner on the page and the sound still tell the student */
  }
}
