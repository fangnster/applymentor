const sources = [
  "direct",
  "github",
  "profile",
  "linkedin",
  "v2ex",
  "devto",
  "juejin",
  "eleduck",
  "x",
  "2ai",
  "ai55",
  "atb",
  "maimai",
  "reddit",
  "search",
  "class",
  "phd",
  "other",
];
const actions = ["search", "result", "save"];

export function increments(row) {
  if (
    !Array.isArray(row) ||
    row.some((v) => typeof v !== "string" && !Number.isInteger(v))
  )
    return null;
  const marker = row.at(-1);
  const parts = typeof marker === "string" ? marker.split(":") : [];
  const flow = ["flow_home", "flow_other"].includes(parts[0]) ? parts[0] : null;
  const channel = flow && parts.length === 2 ? parts[1] : null;
  if (flow && parts.length !== 1 && !sources.includes(channel)) return null;
  if (flow) row = row.slice(0, -1);
  if (![3, 4, 5].includes(row.length)) return null;
  const [mode, area, metric, source, kind] = row;
  const card = ["note_read", "note_copy", "note_source", "note_plan"].includes(
    metric,
  );
  const forum = ["forum_question", "forum_feedback", "forum_draft"].includes(
    metric,
  );
  if (
    !["live", "qa"].includes(mode) ||
    !["home", "seeker", "recruit"].includes(area) ||
    !(
      ["open", "star", "support"].includes(metric) ||
      (area !== "home" && (actions.includes(metric) || forum || card))
    )
  )
    return null;
  const entries = [[area, metric]];
  if (card) {
    if (
      row.length !== 4 ||
      !Number.isInteger(source) ||
      source < 1 ||
      source > 100
    )
      return null;
    entries[0][1] = metric + "_" + source;
  } else if (forum) {
    if (row.length !== 3) return null;
  } else if (row.length === 4) {
    if (
      area !== "recruit" ||
      !["search", "save"].includes(metric) ||
      source !== "daily"
    )
      return null;
    entries.push([area, metric + "_browser"]);
  }
  if (row.length === 5) {
    if (
      metric !== "open" ||
      !sources.includes(source) ||
      !["first", "d7", "again"].includes(kind)
    )
      return null;
    entries.push(["site", "browser"], ["site", "src_" + source]);
    if (kind !== "again") entries.push(["site", kind]);
  }
  if (flow) {
    if (metric !== "open" && !actions.includes(metric)) return null;
    if (area === "home" && flow !== "flow_home") return null;
    entries.push([area, flow + "_" + metric]);
    // Preserve legacy totals. Never combine channels with referrer details,
    // individual notes or feedback. A shared daily denominator and one increment per workspace step.
    if (channel) {
      if (row.length === 5) {
        if (source !== channel) return null;
        entries.push(["site", "channel_" + channel + "_visit"]);
      }
      if (area !== "home")
        entries.push([area, "channel_" + channel + "_" + metric]);
    }
  }
  return entries;
}

export function receipt(value) {
  return (
    typeof value === "string" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
      value,
    )
  );
}
