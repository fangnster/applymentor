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
