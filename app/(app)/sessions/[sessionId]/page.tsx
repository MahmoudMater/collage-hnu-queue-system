import type { Metadata } from "next";
import { Suspense } from "react";
import { BackLink } from "@/components/BackLink";
import { ListSkeleton } from "@/components/ListSkeleton";
import { Arriving, Leaving, PageTransition } from "@/components/PageTransition";
import { StateMessage } from "@/components/StateMessage";
import { StatusBadge } from "@/components/StatusBadge";
import { LiveBoard } from "@/components/live/LiveBoard";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { apiGet, orNull } from "@/lib/api";
import { pageMeta } from "@/lib/seo";
import { dateParts, daysUntil, formatDate, formatTime, t, teamsWord } from "@/lib/strings";
import type { LiveSnapshot } from "@/lib/types";

type Props = { params: Promise<{ sessionId: string }>; searchParams: Promise<{ team?: string }> };

const snapshotOf = (sessionId: string) =>
  apiGet<LiveSnapshot>(`/api/v1/discussions/sessions/${encodeURIComponent(sessionId)}`);

/**
 * A discussion is shared in chats, not found in a search: it lasts a day and
 * lists students by name. So it gets a preview and stays out of the index.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sessionId } = await params;
  const session = (await snapshotOf(sessionId).catch(orNull))?.session;
  if (!session) return { robots: { index: false, follow: true } };
  return pageMeta({
    title: t.seo.session.title(session.subject.name, session.taName),
    description: t.seo.session.description([session.label, formatDate(session.date)].filter(Boolean).join(", ")),
    path: `/sessions/${encodeURIComponent(session.id)}`,
    index: false,
  });
}

export default function SessionPage({ params, searchParams }: Props) {
  return (
    <PageTransition>
      <main>
        <Suspense
          fallback={
            <Leaving>
              <ListSkeleton rows={5} />
            </Leaving>
          }
        >
          <Arriving>
            <SessionContent params={params} searchParams={searchParams} />
          </Arriving>
        </Suspense>
      </main>
    </PageTransition>
  );
}

async function SessionContent({ params, searchParams }: Props) {
  const { sessionId } = await params;
  // A link from the team search carries the team, so its slot can be marked before the queue starts.
  const myTeam = Number((await searchParams).team);
  const snapshot = await snapshotOf(sessionId);
  const { session, teams } = snapshot;
  const notStarted = session.status === "NOT_STARTED";
  const lateLimit = session.status !== "ENDED" ? session.lateCutoffMinutes : null;
  const date = dateParts(session.date);
  // How far away the day is, in words; a date that has passed is waiting for the TA.
  const days = daysUntil(session.date);
  const when =
    days === 0
      ? t.session.startsToday
      : days === 1
        ? t.session.startsTomorrow
        : days > 1
          ? t.session.startsIn(days)
          : t.session.notStartedYet;
  const mine = teams.find((team) => team.number === myTeam);
  return (
    <>
      <BackLink href={`/subjects/${session.subject.id}`} kind={t.session.back}>
        <span dir="auto">{session.subject.name}</span>
      </BackLink>
      <div className="dq-titlebar">
        <h1 className="title" dir="auto">
          {session.taName}
        </h1>
        <StatusBadge status={session.status} />
      </div>
      <p className="dq-intro">{[session.label, formatDate(session.date)].filter(Boolean).join(" · ")}</p>

      {notStarted || lateLimit !== null ? (
        <div className="dq-stack dq-stack--md mt-5">
          {notStarted ? (
            <div className="dq-live__hero">
              <section className="dq-wait" aria-label={when}>
                <div className="dq-wait__main">
                  <span className="dq-wait__date" aria-label={formatDate(session.date)}>
                    <span>{date.weekday}</span>
                    <b>{date.day}</b>
                    <span>{date.month}</span>
                  </span>
                  <div>
                    <p className="dq-wait__when">{when}</p>
                    <p className="dq-wait__title">
                      {teams.length > 0 ? t.session.firstTeamAt(formatTime(teams[0].time)) : t.session.noSchedule}
                    </p>
                    <p className="dq-wait__note">{t.session.goesLive}</p>
                  </div>
                </div>
                {teams.length > 0 ? (
                  <dl className="dq-wait__facts">
                    <div className="dq-wait__fact">
                      <dt>{teamsWord(teams.length)}</dt>
                      <dd>{teams.length}</dd>
                    </div>
                    <div className="dq-wait__fact">
                      <dt>{t.session.firstSlot}</dt>
                      <dd>{formatTime(teams[0].time)}</dd>
                    </div>
                    <div className="dq-wait__fact">
                      <dt>{t.session.lastSlot}</dt>
                      <dd>{formatTime(teams[teams.length - 1].time)}</dd>
                    </div>
                    {mine ? (
                      <div className="dq-wait__fact dq-wait__fact--you">
                        <dt>{t.session.yourTeam}</dt>
                        <dd>
                          {t.session.team} {mine.number} · {formatTime(mine.time)}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                ) : null}
              </section>
            </div>
          ) : null}
          {lateLimit !== null ? <p className="dq-notice dq-notice--info">{t.latePolicy.notice(lateLimit)}</p> : null}
        </div>
      ) : null}

      {!notStarted ? (
        <div className="mt-5">
          <LiveBoard sessionId={session.id} initial={snapshot} />
        </div>
      ) : null}

      {/* Before it starts the page is plain HTML; this renders it again when the TA changes or starts it. */}
      {notStarted ? <LiveRefresh sessionId={session.id} /> : null}
      {notStarted && teams.length > 0 ? (
        <h2 className="dq-section-title dq-overline mt-6">
          {t.session.scheduleTitle} · {teams.length} {teamsWord(teams.length)}, {t.session.inSlotOrder}
        </h2>
      ) : null}
      {!notStarted ? null : teams.length === 0 ? (
        <div className="mt-5">
          <StateMessage empty title={t.session.noTeams} body="" />
        </div>
      ) : (
        <ol className="dq-slots">
          {teams.map((team) => (
            <li key={`${team.lane}-${team.number}`} className={team.number === myTeam ? "dq-slot dq-slot--you" : "dq-slot"}>
              <span className="dq-slot__time">{formatTime(team.time)}</span>
              <span className="dq-slot__who">
                <span className="dq-slot__team">
                  {t.session.team} {team.number}
                  {team.number === myTeam ? <span className="dq-you">{t.live.you}</span> : null}
                </span>
                {team.leaderName ? (
                  <span className="dq-slot__name" dir="auto">
                    {team.leaderName}
                  </span>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
