// Split by fixed editorial priority. Downloading the second part never
// discloses a user's city, keywords or job choice in a request path.
export function splitDirectory({ checked, jobs }) {
  const priority = new Set(), overflow = new Set();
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
    const ranked = [...new Set([...first, ...local])].slice(0, 32);
    for (const job of ranked.slice(0, 6)) priority.add(job);
    for (const job of ranked.slice(6)) overflow.add(job);
  }
  // Give each market a chance before filling more slots for the same city.
  for (const place of [
    /^(上海|Shanghai)$/i, /^(北京|Beijing)$/i, /^(深圳|Shenzhen)$/i,
    /^(杭州|Hangzhou)$/i, /^(广州|Guangzhou)$/i, /^(南京|Nanjing)$/i,
    /^(成都|Chengdu)$/i, /^(武汉|Wuhan)$/i, /^(苏州|Suzhou)$/i, /^(西安|Xi'an)$/i,
  ]) {
    const local = jobs.filter(j => place.test(j.city) && !/实习|校招|intern\b|培训|销售/i.test(j.title));
    for (const role of [
      /大模型算法|大模型推理|机器学习|AI engineer/i,
      /软件(开发|工程师)|java.{0,6}开发|后[端台]开发|前端开发|software engineer/i,
      /数据分析|data analyst/i,
      /信用分析|量化研究|证券分析|反洗钱|quantitative research|credit analyst/i,
    ]) {
      const row = local.find(j => role.test(j.title));
      if (row) priority.add(row);
    }
  }
  const compact = ({ title, city, url, checked: verified }) =>
    verified && verified !== checked
      ? { title, city, url, checked: verified }
      : { title, city, url };
  const selected = new Set();
  let remaining = 6200;
  for (const job of new Set([...priority, ...overflow])) {
    const size = Buffer.byteLength(JSON.stringify(compact(job)));
    if (size > remaining || selected.size >= 64) break;
    selected.add(job);
    remaining -= size;
  }
  return {
    quick: { checked, jobs: jobs.filter((j) => selected.has(j)).map(compact) },
    rest: jobs.filter((j) => !selected.has(j)).map(compact),
  };
}
