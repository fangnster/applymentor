// This small bridge has no access to the contents of either workspace.
export type Area = "home" | "seeker" | "recruit";
export type Action = "search" | "result" | "save" | "star" | "support";
export const hosted =
  typeof location !== "undefined" &&
  ((location.origin === "https://fangnster.github.io" &&
    /^\/applymentor\/(index\.html|(?:jobs|recruit|recruit-en)(?:\.html)?)?$/.test(
      location.pathname,
    )) ||
    (location.origin === "https://applymentor-web.pages.dev" &&
      /^\/(index\.html|(?:jobs|recruit|recruit-en)(?:\.html)?)?$/.test(
        location.pathname,
      )));
let send: (event: Action | "settings", area?: Area, linked?: boolean) => void;
type Side = Exclude<Area, "home">;
// Only a test query can select QA. No campaign value, URL or browser ID is sent.
export const qa =
  hosted && new URLSearchParams(location.search).get("am_test") === "1";
export const key = "applymentor.usage.v1" + (qa ? ".qa" : "");
export const stepsKey = key + ".steps";
export function stepChoice() {
  try {
    return localStorage.getItem(stepsKey);
  } catch {
    return "no";
  }
}
export function enabledDay() {
  return hosted && choice() === "yes" && stepChoice() === "yes"
    ? beijingDay()
    : undefined;
}
export const blocked = () =>
  navigator.doNotTrack === "1" ||
  (navigator as Navigator & { globalPrivacyControl?: boolean })
    .globalPrivacyControl === true;
export function choice() {
  try {
    if (blocked()) return "blocked";
    const v = localStorage.getItem(key);
    return v === "yes" || v === "no" ? v : "ask";
  } catch {
    return "blocked";
  }
}
export const beijingDay = () => Math.floor((Date.now() + 28800000) / 86400000);

// During lazy loading retain at most one small batch of already authorized
// actions in memory. Never capture input text, object references or a URL.
const early: [number, Action, Area, boolean][] = [];
if (hosted)
  window.addEventListener("storage", (e) => {
    if (!e.key || [key, stepsKey, key + ".channels"].includes(e.key))
      early.length = 0;
  });
let fresh = new WeakMap<object, number>();
let entry: { side: Side; day: number; until: number } | undefined;
let scope = 0;
export function forgetFlow() {
  early.length = 0;
  fresh = new WeakMap();
  entry = undefined;
  scope++;
}
export function homeLink(side: Side, e: MouseEvent) {
  const day = send && enabledDay();
  if (
    day !== undefined &&
    !e.defaultPrevented &&
    !e.altKey &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.shiftKey &&
    e.button === 0
  )
    entry = { side, day, until: performance.now() + 30000 };
}
export function consumeHomeLink(area: Area) {
  const hit = entry;
  entry = undefined;
  return (
    hit?.side === area &&
    hit.day === enabledDay() &&
    performance.now() < hit.until
  );
}
// Object identity only, never read a field, serialize a key or identify a person.
export function startSearch(side: Side) {
  const day = enabledDay(),
    version = scope;
  count("search", side, day !== undefined);
  let counted = false;
  return (results: object[]) => {
    if (!results.length) return;
    const linked =
      day !== undefined && version === scope && enabledDay() === day;
    if (linked) for (const result of results) fresh.set(result, day);
    if (!counted) count("result", side, linked);
    counted = true;
  };
}
export function fromSearch(row: object | null) {
  return !!row && fresh.has(row) && fresh.get(row) === enabledDay();
}
export function listen(fn: typeof send) {
  send = fn;
  for (const [day, action, area, linked] of early.splice(0)) {
    if (day === beijingDay() && choice() === "yes") fn(action, area, linked);
  }
  return () => {
    if (send === fn) {
      send = undefined;
    }
  };
}
export function count(event: Action | "settings", area?: Area, linked = false) {
  if (send) send(event, area, linked);
  else if (
    hosted &&
    area &&
    event !== "settings" &&
    early.length < 12 &&
    choice() === "yes"
  )
    early.push([beijingDay(), event, area, linked]);
}

// Only the opt-in panel on the hosted community route installs this sink.
// No workspace field, query, chosen focus, question or feedback outcome.
type NoteAction = "note_read" | "note_copy" | "note_plan" | "note_source";
type ForumAction = "forum_question" | "forum_draft" | "forum_feedback";
export type NoteMetric = NoteAction | ForumAction;
type NoteSink = (
  role: "recruit" | "seeker",
  metric: NoteMetric,
  id?: number,
) => void;
let notes: NoteSink | undefined;
const listeners = new Set<() => void>();
const counted = new Set<string>();
export function connectNotes(fn: NoteSink) {
  notes = fn;
  listeners.forEach((update) => update());
  return () => {
    if (notes !== fn) return;
    notes = undefined;
    listeners.forEach((update) => update());
  };
}
export function watchNotes(update: () => void) {
  listeners.add(update);
  update();
  return () => {
    listeners.delete(update);
  };
}
export function notesEnabled() {
  return Boolean(notes);
}
export function communityCount(
  hiring: boolean,
  action: NoteAction,
  id: number,
): void;
export function communityCount(hiring: boolean, action: ForumAction): void;
export function communityCount(
  hiring: boolean,
  action: NoteMetric,
  id?: number,
) {
  if (!notes) return;
  const side = hiring ? "recruit" : "seeker";
  if (id !== undefined) {
    const marker = side + "." + action + "." + id;
    if (counted.has(marker)) return;
    counted.add(marker);
  }
  notes(side, action, id);
}
