// Split by fixed editorial priority. Downloading the second part never
// discloses a user's city, keywords or job choice in a request path.
export function splitDirectory({ checked, jobs }) {
  const selected = new Set();
  for (const [city, role] of [
    [
      /^(Hong Kong|香港)$/i,
      /credit analyst|credit analysis|信用分析|信贷分析/i,
    ],
    [/^(Shanghai|上海市?)$/i, /data analyst|数据分析/i],
  ]) {
    const local = jobs.filter((j) => city.test(j.city) && role.test(j.title));
    // Diversify the fast initial results across employers.
    const boards = new Set();
    const first = local.filter(
      (j) => !boards.has(j.source) && boards.add(j.source),
    );
    for (const job of [...new Set([...first, ...local])].slice(0, 32))
      selected.add(job);
  }
  const compact = ({ title, city, url, checked: verified }) =>
    verified && verified !== checked
      ? { title, city, url, checked: verified }
      : { title, city, url };
  return {
    quick: { checked, jobs: jobs.filter((j) => selected.has(j)).map(compact) },
    rest: jobs.filter((j) => !selected.has(j)).map(compact),
  };
}
