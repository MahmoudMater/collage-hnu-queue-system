/** Shapes returned by the public discussion API (see the backend spec 0012). */

export type StatusWord = "NOT_STARTED" | "RUNNING" | "ENDED";

export interface SubjectSummary {
  id: string;
  name: string;
  /** 1 to 4; null until an admin sets it. */
  level: number | null;
  sessionCount: number;
}

export interface SubjectsResponse {
  subjects: SubjectSummary[];
}

export interface SessionCard {
  id: string;
  taName: string;
  label: string | null;
  /** Calendar date, YYYY-MM-DD. */
  date: string;
  status: StatusWord;
  teamCount: number;
  /** Running sessions only: minutes behind the schedule (negative: ahead, 0: on time); null when unknown. */
  delayMinutes: number | null;
  break: SessionBreak | null;
}

/** The TA is on a break. `until` may already be in the past: the break is running over. */
export interface SessionBreak {
  until: string;
  reason: "PRAYER" | "LUNCH" | "OTHER" | null;
}

export interface SessionCardsResponse {
  subject: { id: string; name: string; level: number | null };
  sessions: SessionCard[];
}

export interface PublicTeam {
  number: number;
  /** As written in the schedule, for example "8:20 AM". */
  time: string | null;
  lane: "MAIN" | "LATE";
  status: string;
  leaderName?: string;
  /** Only on a team that missed its slot, and only from an API that takes requests for a new turn. */
  turnRequest?: "NONE" | "PENDING" | "DECLINED";
}

export interface SessionSnapshot {
  session: {
    id: string;
    subject: { id: string; name: string };
    taName: string;
    label: string | null;
    date: string;
    status: StatusWord;
    /** Minutes after its slot in which a team may still ask for a new turn; null when always. */
    lateCutoffMinutes: number | null;
    /** Minutes before a team's expected turn at which its followers are reminded; 0 is off. An older API leaves it out. */
    remindMinutes?: number;
    break: SessionBreak | null;
  };
  seq: number;
  serverNow: string;
  teams: PublicTeam[];
}

export interface TeamSearchResult {
  total: number;
  results: {
    sessionId: string;
    taName: string;
    label: string | null;
    date: string;
    sessionStatus: StatusWord;
    number: number;
    time: string | null;
    status: string;
    leaderName?: string;
  }[];
}

export type QueueReason = "MOVED_IN" | "LATE" | null;

export interface QueueItem {
  number: number;
  time: string | null;
  /** 1 is next. */
  position: number;
  reason: QueueReason;
  leaderName?: string;
  /** Main queue only: seconds until the team is expected to start. */
  etaSeconds?: number;
  etaRangeSeconds?: [number, number];
}

export interface InsideEntry {
  number: number;
  status: "ASKING" | "COMING" | "INSIDE";
  /** Answer deadline while asking, arrival deadline while coming; null inside. */
  deadlineAt: string | null;
  leaderName?: string;
}

/** The live board: the snapshot plus who is inside and both queues. */
export interface LiveSnapshot extends SessionSnapshot {
  inside: InsideEntry | null;
  queues: { main: QueueItem[]; late: QueueItem[] };
  eta: { samples: number; medianSeconds: number | null };
  /** Minutes behind the schedule (negative: ahead, 0: on time); null when unknown. */
  delayMinutes: number | null;
  /** Teams sent to another TA; no leader name. */
  movedOut: { number: number; toTa: string | null }[];
}

/** What a broadcast carries: the full board and the sequence of the previous broadcast. */
export interface LiveBroadcast extends LiveSnapshot {
  fromSeq: number;
}
