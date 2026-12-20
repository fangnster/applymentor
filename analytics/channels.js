import labels from "./channels.json" with { type: "json" };

// Only explicit campaigns may travel in URLs. Referrer categories stay local.
export const campaigns = Object.keys(labels);
export const sources = ["direct", ...campaigns, "search", "other"];

export function campaign(params) {
  const tags = params.getAll("utm_source");
  const value = tags.length === 1 ? tags[0].toLowerCase() : "";
  return campaigns.includes(value) ? value : "";
}

// Only for fixed in-app paths. Never forward the visitor's full query.
export function localLink(path) {
  const source = campaign(new URLSearchParams(location.search));
  if (!source || !path.startsWith("./")) return path;
  const url = new URL(path, location.href);
  url.searchParams.set("utm_source", source);
  return url.href;
}
