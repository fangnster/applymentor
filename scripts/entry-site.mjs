import { campaign, campaigns } from "../analytics/channels.js";

// Run the same allowlist check in standalone HTML as in the application.
// Do not depend on storage, a consent choice or the regional probe.
export const sourceExpression = `(() => {
  const campaigns = ${JSON.stringify(campaigns)};
  return (${campaign})(new URLSearchParams(location.search));
})()`;

// Only decorate fixed navigation links, never assets, outbound links,
// fragment-only table of contents links or the reader's query string.
export function tagNavigation(source) {
  if (!source) return;
  for (const a of document.querySelectorAll("a[href]")) {
    const raw = a.getAttribute("href");
    const internal =
      /^(?:\.\.?\/\?lang=|\.\/(?:job-search|recruiting)-(?:zh|en)\.html$|(?:zh|en)\.html$)/.test(
        raw,
      );
    const peer =
      a.matches("a.alternate") &&
      (raw.startsWith("https://applymentor-web.pages.dev/") ||
        raw.startsWith("https://fangnster.github.io/applymentor/"));
    if (!internal && !peer) continue;
    const url = new URL(a.href);
    url.searchParams.set("utm_source", source);
    a.href = url.href;
    a.rel = "noreferrer";
  }
}

// Inlined in the public home and guides only. Change links, never the open
// page, a bookmark, a workspace's storage origin or an installed application.
export function recommendEntry() {
  const primary = "https://fangnster.github.io/applymentor/";
  const mirror = "https://applymentor-web.pages.dev/";
  const base = new URL("./", location.href).href;
  const here = new URL(location.href);
  const guide = document.querySelector("a.try");
  const alternate = document.querySelector("a.alternate");
  const root = document.documentElement;
  const params = here.searchParams;
  const file = location.pathname.split("/").pop();
  if (
    (base !== primary && base !== mirror) ||
    (guide
      ? !alternate ||
        !/^(?:job-search|recruiting)-(?:en|zh)(?:\.html)?$/.test(file)
      : file && file !== "index.html") ||
    (here.hash && here.hash !== "#/") ||
    [...params.keys()].some((k) => !["lang", "utm_source"].includes(k)) ||
    window.top !== window.self
  )
    return;

  // Check names only. An IndexedDB-only shortlist must be protected even
  // when the user cleared localStorage independently.
  function emptyStorage(storage) {
    for (let i = 0; i < storage.length; i++) {
      if (/^apply(?:mentor|trellis)[.:]/i.test(storage.key(i))) return false;
    }
    return true;
  }
  function eligible() {
    try {
      return (
        navigator.onLine &&
        !navigator.connection?.saveData &&
        !navigator.serviceWorker?.controller &&
        !navigator.standalone &&
        !matchMedia("(display-mode: standalone)").matches &&
        !matchMedia("(display-mode: minimal-ui)").matches &&
        emptyStorage(localStorage) &&
        emptyStorage(sessionStorage)
      );
    } catch {
      return false;
    }
  }

  async function choose() {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone || !zone.includes("/") || zone.startsWith("Etc/")) return;
    const mainland =
      /^Asia\/(Shanghai|Chongqing|Chungking|Harbin|Urumqi|Kashgar)$/.test(zone);
    const preferred = mainland ? mirror : primary;
    if (preferred === base || !eligible() || !indexedDB.databases) return;
    const abort = new AbortController();
    let reset;
    function pinPending(event) {
      if (!reset && event.target.closest?.("a,button")) stay();
    }
    function stay(event) {
      if (event?.type === "am-stay") {
        // Respect the explicit choice on the next guide in this tab.
        try {
          sessionStorage.setItem("applymentor.entry.stay", "1");
        } catch {}
      }
      abort.abort();
      clearTimeout(timeout);
      document.removeEventListener("pointerdown", pinPending, true);
      document.removeEventListener("focusin", pinPending, true);
      for (const type of events) window.removeEventListener(type, stay);
      reset?.();
    }
    const timeout = setTimeout(stay, 2600);
    const events = ["pagehide", "offline", "hashchange", "storage", "am-stay"];
    for (const type of events) window.addEventListener(type, stay);
    document.addEventListener("pointerdown", pinPending, true);
    document.addEventListener("focusin", pinPending, true);
    try {
      const dbs = await indexedDB.databases();
      if (
        dbs.some((db) => /^apply(?:mentor|trellis)[.:]/i.test(db.name)) ||
        abort.signal.aborted ||
        !eligible()
      )
        return;
      // Static, 41 bytes. No IP lookup, app data, referrer or visitor URL.
      const res = await fetch(preferred + "published-commit.txt", {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        priority: "low",
        signal: abort.signal,
      });
      if (
        !res.ok ||
        !/^[a-f0-9]{40}$/.test((await res.text()).trim()) ||
        abort.signal.aborted ||
        !eligible()
      )
        return;
      clearTimeout(timeout);
      if (guide) {
        const local = guide.href,
          remote = alternate.href;
        if (new URL("./", remote).href !== preferred) return;
        const label = alternate.textContent;
        const original = guide.textContent;
        const zh = root.lang.startsWith("zh");
        guide.href = remote;
        guide.rel = "noreferrer";
        guide.textContent = mainland
          ? zh
            ? "在备用站体验 →"
            : "Try on the alternate site →"
          : zh
            ? "在主站体验 →"
            : "Try on the main site →";
        alternate.href = local;
        alternate.textContent = root.lang.startsWith("zh")
          ? "留在本站"
          : "Stay on this site";
        reset = () => {
          guide.href = local;
          guide.textContent = original;
          alternate.href = remote;
          alternate.textContent = label;
        };
      } else {
        root.dataset.amEntry = mainland ? "backup" : "main";
        reset = () => {
          delete root.dataset.amEntry;
          dispatchEvent(new Event("am-entry"));
        };
        dispatchEvent(new Event("am-entry"));
      }
    } finally {
      if (!reset) stay();
    }
  }
  void choose().catch(() => {});
}
