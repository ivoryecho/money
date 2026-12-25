// The jobs under Work: one main job, and freelance beside it. Anything with no job written on it belongs to the main one.
export const live = S => S.jobs.filter(j => !j.done);
export const mainJob = S => S.jobs.find(j => j.main && !j.done) || live(S)[0] || S.jobs[0];
// A task follows its project. x is a task, an event, a project or something that repeats.
export function jobOf(S, x) {
  const id = (x.project && S.projects.find(p => p.id === x.project) || x).job;
  return S.jobs.find(j => j.id === id) || mainJob(S);
}
export const inJob = (S, x, id) => !id || jobOf(S, x)?.id === id;
// Work left open in a finished job stays out of every list until the job comes back.
export const off = (S, x) => (x.cal === 'work' || !x.cal) && !!jobOf(S, x)?.done;
// The name to show beside something, only once there is more than one job to tell apart.
export const tag = (S, x) => { const j = jobOf(S, x); return j && !j.main && S.jobs.length > 1 ? j.name : ''; };
export const holds = (S, id) => ['projects', 'repeats', 'tasks', 'events'].some(k => S[k].some(x => (k === 'projects' || k === 'repeats' || x.cal === 'work') && jobOf(S, x)?.id === id));

export function finishJob(S, id, today) {
  for (const k of ['projects', 'repeats', 'tasks', 'events']) for (const x of S[k]) if ((k === 'projects' || k === 'repeats' || x.cal === 'work') && !x.project && jobOf(S, x)?.id === id) x.job = id;
  const j = S.jobs.find(j => j.id === id); j.done = today; if (j.main) { j.main = false; const next = live(S)[0]; if (next) next.main = true; }
}
export function reopenJob(S, id, today) { S.jobs.find(j => j.id === id).done = null; for (const r of S.repeats) if (r.job === id) r.since = today; }
export function makeMain(S, id) {
  for (const k of ['projects', 'repeats', 'tasks', 'events']) for (const x of S[k]) if ((k === 'projects' || k === 'repeats' || x.cal === 'work') && !x.project) x.job = jobOf(S, x)?.id;
  for (const j of S.jobs) j.main = j.id === id;
}
