export function lastWorkspace(demo: boolean, recruiter: boolean) {
  const prefix = demo
    ? recruiter
      ? "#/demo-recruit"
      : "#/demo"
    : recruiter
      ? "#/recruit"
      : "#/app";
  const last = sessionStorage.getItem("applymentor.last." + prefix);
  return last && (last === prefix || last.startsWith(prefix + "/"))
    ? last
    : prefix;
}
