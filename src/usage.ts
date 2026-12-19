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
let send: (event: Action | "settings", area?: Area) => void;
export function listen(fn: typeof send) {
  send = fn;
  return () => {
    if (send === fn) send = undefined;
  };
}
export function count(event: Action | "settings", area?: Area) {
  send?.(event, area);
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
