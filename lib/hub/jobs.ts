/** Game hub: the job list and yes/no questions, on top of team_tasks + team/jobs.json. Pure. */
import { TEAM_PEOPLE, type TeamPerson } from "../teamRoom/config";
import { jobOwners, markerJobId, type TeamJob } from "../teamRoom/jobs";

export interface TaskRow { id: number; owner: string; made_by: string; title: string; done_at: string | null; created_at: string }
export interface HubJob { ref: string; owner: TeamPerson; title: string; prompt: string | null; from: string }
export interface Question { id: number; from: string; text: string; answer: "yes" | "no" | null; at: string }
/** What a person's chat last said it was doing. */
export interface Now { ref: string | null; title: string; note: string; at: string; area?: string | null }

const ASK = /^\[(yes\?|yes|no)\] /;
export const askTitle = (text: string) => `[yes?] ${text}`.slice(0, 200);
export const answerTitle = (title: string, yes: boolean) => title.replace(ASK, yes ? "[yes] " : "[no] ");

export function questions(tasks: TaskRow[]): Question[] {
  return tasks.filter((t) => ASK.test(t.title)).sort((a, b) => b.id - a.id).map((t) => {
    const tag = ASK.exec(t.title)![1];
    return { id: t.id, from: t.owner, text: t.title.replace(ASK, ""), answer: tag === "yes?" ? null : (tag as "yes" | "no"), at: t.done_at ?? t.created_at };
  });
}

/** Everything still to do: typed jobs ("t12") and pushed jobs ("job:some-id"). */
export function openJobs(tasks: TaskRow[], pushed: TeamJob[]): HubJob[] {
  const typed: HubJob[] = tasks
    .filter((t) => !t.done_at && !ASK.test(t.title) && !markerJobId(t as never))
    .map((t) => ({ ref: `t${t.id}`, owner: t.owner as TeamPerson, title: t.title, prompt: null, from: t.made_by }));
  const fromFile: HubJob[] = pushed.flatMap((j) => jobOwners(j).filter((who) => {
    const marks = tasks.filter((t) => t.owner === who && markerJobId(t as never) === j.id).sort((a, b) => b.id - a.id);
    return !marks[0]?.done_at;
  }).map((who) => ({ ref: `job:${j.id}`, owner: who, title: j.title, prompt: j.prompt, from: j.from })));
  return [...typed, ...fromFile];
}

export const asPerson = (s: unknown): TeamPerson | null =>
  TEAM_PEOPLE.find((p) => p.toLowerCase() === String(s ?? "").trim().toLowerCase()) ?? null;
