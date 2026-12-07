const aliases = [
  ["remote", "远程", "居家", "telecommute"],
  ["backend", "back end", "后端"],
  ["frontend", "front end", "前端"],
  ["engineer", "工程师"],
  ["developer", "开发"],
  ["design", "设计"],
  ["worldwide", "全球"],
  ["intern", "实习"],
  ["product", "产品"],
  ["data", "数据"],
  ["security", "安全"],
  ["blockchain", "区块链"],
  ["fullstack", "full stack", "全栈"],
];
const normalize = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
function words(v: any): string {
  if (typeof v === "string") return v;
  if (!v || typeof v !== "object") return "";
  return Object.entries(v)
    .filter(([k]) => !["id", "hash", "sha256", "history"].includes(k))
    .map(([, x]) => words(x))
    .join(" ");
}
export function matches(q: string, ...fields: any[]) {
  const query = normalize(q);
  if (!query) return true;
  const text = normalize(words(fields));
  const terms = query
    .replace(
      /(远程|后端|前端|工程师|开发|全球|实习|设计|产品|数据|安全|区块链|全栈)/g,
      " $1 ",
    )
    .trim()
    .split(/\s+/);
  return terms.every(
    (term) =>
      text.includes(term) ||
      aliases.some(
        (group) => group.includes(term) && group.some((x) => text.includes(x)),
      ),
  );
}
