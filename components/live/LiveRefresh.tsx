"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { liveSocket } from "@/lib/live-socket";

/** A full hall gets the same message at the same instant; the reads are spread over this long. */
const SPREAD_MS = 1500;

/**
 * Keeps a page the server rendered up to date: when the API says what the
 * page shows has changed, the page is rendered again in place. It draws
 * nothing.
 *
 * With `sessionId` it follows one discussion that has not started (its table
 * was confirmed again, it started, or it was cancelled, which then shows the
 * not-found page). Without it, it follows the lists: of one subject when
 * `subjectId` is given, of every subject otherwise.
 */
export function LiveRefresh({ sessionId, subjectId }: { sessionId?: string; subjectId?: string }) {
  const router = useRouter();
  useEffect(() => {
    const socket = liveSocket(sessionId ? { sessionId } : { feed: "lists" });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      timer ??= setTimeout(() => {
        timer = undefined;
        router.refresh();
      }, Math.random() * SPREAD_MS);
    };
    let seenConnect = false;
    socket.on("connect", () => {
      if (seenConnect) refresh(); // came back after a drop: a change may have been missed
      seenConnect = true;
    });
    socket.on("board", refresh);
    socket.on("problem", refresh);
    socket.on("changed", (message: { subjectId?: string }) => {
      if (!subjectId || message?.subjectId === subjectId) refresh();
    });
    return () => {
      clearTimeout(timer);
      socket.close();
    };
  }, [router, sessionId, subjectId]);
  return null;
}
