import { useEffect, useRef, useState } from "react";
import {
  professionalProfile,
  readProfileLink,
  locationHint,
  siteSignals,
  related,
  roleHistory,
  routeForShanghai,
  pull,
  handles,
  professionalEvidence,
  type Related,
  type ProfessionalProfile,
  type Translate,
} from "./verification";
import { reviewSite, savedProfile, savedIntro } from "./publicSite";
import type { Contact, RecruitingState } from "./recruiting";

type CheckProps = {
  login: string;
  source: string;
  accountId?: number;
  site?: string;
  brief: string;
  t: Translate;
  onChecked?: (value?: ProfessionalProfile) => void;
  onSave?: (value: ProfessionalProfile) => Promise<boolean>;
};

export function ProfileCheck({
  login,
  source,
  accountId,
  site,
  brief,
  t,
  onChecked,
  onSave,
}: CheckProps) {
  const [profile, setProfile] = useState<ProfessionalProfile>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<Related[]>();
  const [checking, setChecking] = useState(false);
  const [moreError, fail] = useState(false);
  const [linkStatus, linkState] = useState("");
  const [pageStatus, setPageStatus] = useState("");
  const [importError, setImportError] = useState(false);
  const [saved, setSaved] = useState(false);
  const active = useRef<AbortController>(undefined);
  useEffect(() => () => active.current?.abort(), []);
  const targets = [...new Set([site, profile?.website].filter(Boolean))];
  const review = profile?.siteReview;
  const assessment = profile && siteSignals(profile);
  function update(value: ProfessionalProfile) {
    setProfile(value);
    setSaved(false);
    onChecked?.(value);
  }
  function mergeProfile(value: ProfessionalProfile) {
    if (profile?.account === value.account) {
      if (review && (review.url === site || review.url === value.website))
        value.siteReview = review;
      if (
        profile.crossCheck &&
        (profile.crossSource === site ||
          profile.crossSource === value.website ||
          profile.crossSource === value.linkedin)
      ) {
        value.crossCheck = profile.crossCheck;
        value.crossSource = profile.crossSource;
        if (
          profile.siteOnly &&
          profile.location &&
          value.location &&
          routeForShanghai({
            ...value,
            location: profile.location + " / " + value.location,
          }) === "hold"
        )
          value.crossCheck = "conflict";
      }
    }
    update(value);
  }
  async function fromFile(file?: File) {
    if (!file || busy || checking || !accountId) return;
    setImportError(false);
    setChecking(true);
    try {
      if (file.size > 1500000) throw Error("size");
      mergeProfile(savedProfile(await file.text(), login, accountId, source));
      setError("");
    } catch {
      setImportError(true);
    } finally {
      setChecking(false);
    }
  }
  async function importIntro(file?: File) {
    if (!profile || !file || busy || checking) return;
    setChecking(true);
    try {
      if (file.size > 1500000) throw Error("size");
      update(savedIntro(await file.text(), profile));
      linkState("found");
    } catch (e) {
      linkState(
        e instanceof Error && e.message === "hidden" ? "hidden" : "invalid",
      );
    } finally {
      setChecking(false);
    }
  }
  async function scan(url: string) {
    if (busy || checking || !targets.includes(url) || (!profile && !accountId))
      return;
    const controller = new AbortController();
    active.current = controller;
    setChecking(true);
    setPageStatus("reading");
    try {
      const siteReview = await reviewSite(url, login, controller.signal);
      if (controller.signal.aborted) return;
      const current: ProfessionalProfile = profile || {
        login,
        account: String(accountId),
        url: "https://github.com/" + login,
        source,
        siteOnly: true,
        location: "",
        company: "",
        bio: "",
        website: url,
        linkedin: "",
        socialChecked: false,
        emailListed: false,
        checked: new Date().toISOString().slice(0, 10),
      };
      update({ ...current, siteReview });
      setPageStatus("");
    } catch {
      setPageStatus("failed");
    } finally {
      setChecking(false);
    }
  }
  async function verify() {
    if (busy || checking) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    linkState("");
    setError("");
    setSaved(false);
    setHistory(undefined);
    fail(false);
    if (!profile) onChecked?.();
    try {
      const result = await professionalProfile(
        login,
        source,
        accountId,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        mergeProfile(result);
      }
    } catch (e) {
      if (controller.signal.aborted) return;
      const reason = e instanceof Error ? e.message : "";
      setError(
        reason === "identity"
          ? t(
              "Identity mismatch. Check the PR author manually.",
              "账号和原始提交不一致，请手动核对。",
            )
          : reason.startsWith("quota:")
            ? t(
                "GitHub limit reached. Retry after ",
                "GitHub 暂时限流，可在以下时间后重试 ",
              ) + reason.slice(6)
            : /^(403|429)/.test(reason)
              ? t(
                  "GitHub limit reached. Retry later.",
                  "GitHub 暂时限流，请稍后重试。",
                )
              : t(
                  "Profile unavailable. Open the original profile or retry.",
                  "读取失败，可打开 GitHub 主页或重试。",
                ),
      );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  async function more() {
    if (!profile || checking) return;
    setChecking(true);
    fail(false);
    try {
      const rows = await related(profile);
      if (active.current?.signal.aborted) return;
      const otherWorks = roleHistory(rows, brief, source);
      setHistory(otherWorks);
      const updated = { ...profile, otherWorks };
      setProfile(updated);
      setSaved(false);
      onChecked?.(updated);
    } catch {
      fail(true);
    } finally {
      setChecking(false);
    }
  }
  async function readIntro() {
    if (!profile || checking) return;
    setChecking(true);
    linkState("reading");
    try {
      const next = await readProfileLink(profile, active.current?.signal);
      if (active.current?.signal.aborted) return;
      linkState(next ? "found" : "unknown");
      if (next) {
        setProfile(next);
        setSaved(false);
        onChecked?.(next);
      }
    } catch {
      linkState("failed");
    } finally {
      setChecking(false);
    }
  }
  function compare(url: string, status: ProfessionalProfile["crossCheck"]) {
    if (!profile) return;
    const updated = {
      ...profile,
      website:
        status === "site-contact" && url === site ? site : profile.website,
      crossSource: status ? url : undefined,
      crossCheck: status,
    };
    setProfile(updated);
    setSaved(false);
    onChecked?.(updated);
  }
  function checkSiteCity(city: string) {
    if (
      !site ||
      !accountId ||
      checking ||
      busy ||
      (profile && !profile.siteOnly)
    )
      return;
    const updated: ProfessionalProfile = {
      login,
      account: String(accountId),
      url: "https://github.com/" + login,
      source,
      siteOnly: true,
      siteReview: review,
      location: city,
      company: "",
      bio: "",
      website: site,
      linkedin: "",
      socialChecked: false,
      emailListed: false,
      checked: new Date().toISOString().slice(0, 10),
      crossSource: site,
      crossCheck: city === "conflict" ? "conflict" : "site-contact",
    };
    if (city === "conflict") updated.location = "";
    if (city || review) {
      if (!city) {
        updated.crossCheck = undefined;
        updated.crossSource = undefined;
      }
      update(updated);
    } else {
      setProfile(undefined);
      setSaved(false);
      onChecked?.();
    }
  }
  const outside = { target: "_blank", rel: "noopener noreferrer" };
  return (
    <div className="pc">
      <button
        className="plain pc-read"
        type="button"
        disabled={busy || checking}
        onClick={verify}
      >
        {busy
          ? t("Checking GitHub…", "正在核对 GitHub…")
          : profile && !profile.siteOnly
            ? t("Refresh profile", "刷新公开资料")
            : t(
                "Check location, experience & contact",
                "核验地点、经历与联系渠道",
              )}
      </button>
      {error && <small role="alert">{error}</small>}
      {error && accountId && (
        <details className="pc-import">
          <summary>
            {t(
              "Check a saved GitHub profile offline",
              "用保存的 GitHub 主页继续核验",
            )}
          </summary>
          <small>
            {t(
              "Open the public profile and save the page as HTML only. The file stays on this device. The account and ID must match the PR.",
              "打开下方公开主页，另存为「仅 HTML」，再选择文件。只在浏览器读取，账号和编号必须与提交人一致。",
            )}
          </small>
          <a href={"https://github.com/" + login} {...outside}>
            GitHub · @{login} ↗
          </a>
          <input
            type="file"
            accept=".html,.htm"
            aria-label={t("Saved GitHub profile", "选择已保存的 GitHub 主页")}
            disabled={busy || checking}
            onChange={(e) => {
              const f = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              fromFile(f);
            }}
          />
          {importError && (
            <small role="alert">
              {t(
                "Could not match the account. Use the original public profile.",
                "无法核对同一账号，请选择原始公开主页。",
              )}
            </small>
          )}
        </details>
      )}
      {targets.map((url) => (
        <div key={url} className="pc-check-site">
          <button
            type="button"
            className="plain pc-scan"
            disabled={busy || checking}
            onClick={() => scan(url)}
          >
            {pageStatus === "reading"
              ? t("Reading site…", "读取中…")
              : t("Check site & CV", "核验网站与履历")}{" "}
            · {new URL(url).hostname}
          </button>
          <small>
            {t(
              "Visits the site directly without sign-in. The site can see your IP.",
              "点击后直连该网站，不带登录信息。网站可见你的 IP。",
            )}
          </small>
        </div>
      ))}
      {pageStatus === "failed" && (
        <small role="alert">
          {t(
            "Site unavailable or browser access blocked. Open the source for manual review.",
            "网站无法读取或限制跨域访问，请打开原文人工核对。",
          )}
        </small>
      )}
      {review && (
        <div className="pc-sheet pc-report" aria-live="polite">
          <strong>
            {assessment.conflict
              ? t("Conflict · hold", "资料冲突，暂缓联系")
              : !review.backlink
                ? t("No matching GitHub link", "未找到同账号回链")
                : t(
                    "Website links back to this account",
                    "网站指回同一 GitHub 账号",
                  )}
          </strong>
          {review.backlink && (
            <dl>
              <dt>{t("Work city", "工作城市")}</dt>
              <dd>
                {review.locations.length
                  ? review.locations
                      .map((city) =>
                        t(
                          city[0].toUpperCase() + city.slice(1),
                          (
                            {
                              shanghai: "上海",
                              hangzhou: "杭州",
                              suzhou: "苏州",
                              wuxi: "无锡",
                              nanjing: "南京",
                              beijing: "北京",
                              shenzhen: "深圳",
                              guangzhou: "广州",
                            } as Record<string, string>
                          )[city] || city,
                        ),
                      )
                      .join(" / ")
                  : t("Not explicit on site", "网站未明确注明")}
                {!!profile.location &&
                  !profile.siteOnly &&
                  " · GitHub " + profile.location}
              </dd>
              <dt>{t("Mentions", "技术线索")}</dt>
              <dd>
                {review.skills.join(" · ") || t("Check manually", "待人工核对")}
              </dd>
              {review.workLine && (
                <>
                  <dt>{t("In their words", "经历原文")}</dt>
                  <dd>{review.workLine}</dd>
                </>
              )}
              <dt>{t("Contact", "联系入口")}</dt>
              <dd>
                {!review.skills.length && (review.email || review.linkedin) && (
                  <small>
                    {t(
                      "Site contact only. Work not matched.",
                      "仅有网站联系线索，尚未匹配职业经历。",
                    )}
                  </small>
                )}
                {review.email && !assessment.conflict && (
                  <a href={review.url} {...outside}>
                    {t("See public email on site", "到原网站查看公开邮箱")} ↗
                  </a>
                )}
                {review.linkedin && !assessment.conflict && (
                  <a href={review.linkedin} {...outside}>
                    {t("LinkedIn listed on site", "网站关联的领英")} ↗
                  </a>
                )}
                {(assessment.conflict || (!review.email && !review.linkedin)) &&
                  t("None confirmed", "尚未核实")}
              </dd>
            </dl>
          )}
          <a href={review.url} {...outside}>
            {t("Original site", "网站原文")} ↗
          </a>{" "}
          {review.cv && (
            <a href={review.cv} {...outside}>
              {t("Public CV", "公开履历")} ↗
            </a>
          )}
          {review.partial && (
            <small>{t("CV check incomplete", "履历未完整返回")}</small>
          )}
          <small>
            {t(
              "Check the source. Role, availability and interest remain unconfirmed.",
              "请核对原文。实际分工、到岗和求职意愿仍需确认。",
            )}
          </small>
          {profile.siteOnly && onSave && (
            <button
              type="button"
              className="plain"
              disabled={saved}
              onClick={async () => setSaved(await onSave(profile))}
            >
              {saved
                ? t("Saved locally", "已保存到本机")
                : t("Save check locally", "保存本次核验到本机")}
            </button>
          )}
        </div>
      )}

      {site && (
        <div className="pc-site">
          <a href={site} {...outside}>
            {t("Check same-account GitHub Pages", "查看同账号个人网站")} ↗
          </a>
          {(!profile || profile.siteOnly) && (
            <details className="pc-compare">
              <summary>
                {t("Review the site manually", "手动核对网站信息")}
              </summary>
              <small>
                {t(
                  "Check the GitHub backlink, matching work, work city and public contact. If uncertain, leave unchecked. Interest remains unknown.",
                  "请核对网站指回同一账号、相关成果、工作地点及公开联系入口。资料不足请留空，求职意愿仍需本人确认。",
                )}
              </small>
              <label>
                {t("Manual check", "网站核对结果")}
                <select
                  disabled={checking || busy}
                  value={
                    profile?.crossCheck === "conflict"
                      ? "conflict"
                      : profile?.location || ""
                  }
                  onChange={(e) => checkSiteCity(e.currentTarget.value)}
                >
                  <option value="">{t("Not checked", "尚未确认")}</option>
                  {["Shanghai", "Hangzhou", "Suzhou", "Wuxi", "Nanjing"].map(
                    (city, i) => (
                      <option key={city} value={city}>
                        {t(
                          city + " · matching work & contact",
                          ["上海", "杭州", "苏州", "无锡", "南京"][i] +
                            " · 成果相符且有联系入口",
                        )}
                      </option>
                    ),
                  )}
                  <option value="conflict">
                    {t("Conflict · hold", "资料冲突，暂缓")}
                  </option>
                </select>
              </label>
              {profile?.siteOnly &&
                !review &&
                (onSave ? (
                  <button
                    className="plain"
                    type="button"
                    disabled={saved}
                    onClick={async () => setSaved(await onSave(profile))}
                  >
                    {saved
                      ? t("Saved locally", "已保存到本机")
                      : t("Save check locally", "保存本次核验到本机")}
                  </button>
                ) : (
                  <small>
                    {t(
                      "Saved locally when shortlisted.",
                      "加入名单后才保存到本机。",
                    )}
                  </small>
                ))}
            </details>
          )}
        </div>
      )}
      {profile && !profile.siteOnly && (
        <div className="pc-sheet">
          <div className="pc-by">
            <a {...outside} href={profile.url}>
              GitHub · @{profile.login} ↗
            </a>{" "}
            {profile.imported
              ? t("From saved HTML", "本机导入的主页副本")
              : t("Self-reported", "本人自述")}{" "}
            · {profile.checked}
          </div>
          {profile.bio &&
            /open to (?:new |ai |work|opportunities)|looking for (?:a |new )?(?:job|opportunit)|求职中|寻找机会/i.test(
              profile.bio,
            ) && (
              <small>
                {t(
                  "Bio mentions interest in opportunities. Confirm recency and location.",
                  "公开简介提到愿意了解机会，时效与地点待核实。",
                )}
              </small>
            )}
          <strong className="pc-next">
            {assessment.conflict ||
            profile.crossCheck === "conflict" ||
            (/上海|shanghai/i.test(brief) &&
              routeForShanghai(profile) === "hold")
              ? t(
                  "Hold · confirm location and identity",
                  "暂缓联系 · 先核对地点和身份",
                )
              : /上海|shanghai/i.test(brief) &&
                  routeForShanghai(profile) === "move"
                ? t(
                    "Ask about relocation to Shanghai first",
                    "先询问是否考虑到上海工作",
                  )
                : assessment.contact ||
                    profile.linkedin ||
                    profile.emailListed ||
                    profile.crossCheck === "site-contact"
                  ? t(
                      "Contact route listed · confirm work location first",
                      "有公开联系入口，先确认到岗意愿",
                    )
                  : !profile.socialChecked
                    ? t("Contact check incomplete", "联系渠道核验未完成")
                    : t(
                        "Find a professional contact route first",
                        "待补职业联系渠道",
                      )}
          </strong>
          <dl>
            <dt>{t("Location", "地点")}</dt>
            <dd>{locationHint(brief, profile.location, t)}</dd>
            <dt>{t("Experience", "经历")}</dt>
            <dd>
              {[profile.company, profile.bio].filter(Boolean).join(" · ") ||
                t("No employer or bio listed", "未填写机构或简介")}
              <small>
                {t(
                  "Confirm role and dates independently.",
                  "任职、时间与个人分工需另行核实。",
                )}
              </small>
              {!history && (
                <button
                  className="plain pc-more"
                  type="button"
                  onClick={more}
                  disabled={checking}
                >
                  {checking
                    ? t("Checking…", "查询中…")
                    : t("Check other merged PRs", "查同账号其他已合并贡献")}
                </button>
              )}
              {moreError && (
                <small>
                  {t(
                    "Could not load other contributions. Retry later.",
                    "暂时无法读取其他贡献，可稍后重试。",
                  )}
                </small>
              )}
              {!!history?.length && (
                <details className="pc-hist">
                  <summary>
                    {t("Other merged contributions", "其他已合并贡献")} ·{" "}
                    {history.length}
                  </summary>
                  {history.map((row) => (
                    <a
                      className="pc-work"
                      key={row.source}
                      href={row.source}
                      {...outside}
                    >
                      {row.date} · {pull(row.source)?.label} · {row.title} ↗
                    </a>
                  ))}
                </details>
              )}
              {history?.length === 0 && (
                <small>
                  {t(
                    "No other public work in this sample.",
                    "本次查询没有其他相关记录。",
                  )}
                </small>
              )}
            </dd>
            <dt>{t("Contact", "联系")}</dt>
            <dd>
              {profile.linkedin && (
                <a {...outside} href={profile.linkedin}>
                  {t("LinkedIn linked by author", "本人关联的 LinkedIn")} ↗
                </a>
              )}
              {profile.readmeSource && (
                <a {...outside} href={profile.readmeSource}>
                  {t("Check original bio link", "核对个人简介原链接")} ↗
                </a>
              )}
              {!profile.linkedin && (
                <div>
                  <button
                    type="button"
                    className="plain pc-readme"
                    onClick={readIntro}
                    disabled={checking}
                  >
                    {linkStatus === "reading"
                      ? t("Looking up…", "读取中…")
                      : t(
                          "Check profile README for LinkedIn",
                          "补查个人简介中的领英链接",
                        )}
                  </button>
                  {(profile.imported ||
                    ["unknown", "failed", "invalid", "hidden"].includes(
                      linkStatus,
                    )) && (
                    <details className="pc-import pc-intro">
                      <summary>
                        {t(
                          "Use saved profile README",
                          "用本机保存的个人简介核验",
                        )}
                      </summary>
                      <a
                        href={
                          profile.url +
                          "/" +
                          profile.login +
                          "/blob/HEAD/README.md"
                        }
                        {...outside}
                      >
                        {t("Open public README", "打开同账号个人简介")} ↗
                      </a>
                      <small>
                        {t(
                          "Save this GitHub file page as HTML only. Only a unique LinkedIn link from this profile is accepted.",
                          "将 GitHub 文件页面另存为仅 HTML。仅识别同账号个人简介中唯一的领英链接。",
                        )}
                      </small>
                      <input
                        aria-label={t("Saved README", "选择已保存的个人简介")}
                        type="file"
                        accept=".html,.htm"
                        disabled={checking || busy}
                        onChange={(e) => {
                          const f = e.currentTarget.files?.[0];
                          e.currentTarget.value = "";
                          importIntro(f);
                        }}
                      />
                      {linkStatus === "hidden" && (
                        <small role="status">
                          {t(
                            "No unique visible LinkedIn link. HTML comments are excluded.",
                            "未找到唯一可见的领英链接。已忽略注释内容。",
                          )}
                        </small>
                      )}
                      {linkStatus === "invalid" && (
                        <small role="alert">
                          {t(
                            "No matching profile or unique link.",
                            "账号不符或未能确认唯一链接。",
                          )}
                        </small>
                      )}
                    </details>
                  )}
                  {(linkStatus === "unknown" || linkStatus === "failed") && (
                    <small>
                      {t(
                        "No unique link confirmed. Check the public page manually.",
                        "未能确认唯一链接，请手动打开 GitHub 主页核实。",
                      )}
                    </small>
                  )}
                </div>
              )}
              {profile.emailListed && (
                <a {...outside} href={profile.url}>
                  {t("View email on GitHub", "到 GitHub 查看公开邮箱")} ↗
                </a>
              )}
              {!profile.linkedin &&
                !profile.emailListed &&
                profile.socialChecked &&
                t(
                  "No direct LinkedIn or public email in profile fields.",
                  "主页字段未列出领英或公开邮箱。",
                )}
              {!profile.socialChecked && (
                <span>
                  {t(
                    "Social accounts could not be checked.",
                    "关联账号查询失败，可重试。",
                  )}
                </span>
              )}
              {profile.website && (
                <a {...outside} href={profile.website}>
                  {t("Check author-listed site", "查看自填网站")} ·{" "}
                  {new URL(profile.website).hostname} ↗
                </a>
              )}
              <small>
                {t(
                  "Message access and interest unknown. Nothing sent.",
                  "能否私信、是否愿意沟通均未确认。未发送消息。",
                )}
              </small>
            </dd>
          </dl>
          {(profile.linkedin || profile.website || site) && (
            <details className="pc-hist pc-compare">
              <summary>
                {t("Compare the linked profile", "跨站核对身份与经历")}
              </summary>
              <small>
                {t(
                  "Open a link above. Check the project, employer or a link back to this GitHub account. A name alone is insufficient.",
                  "先打开上方链接，核对同一项目、任职信息或指回本人 GitHub 的链接。不要只按姓名判断。",
                )}
              </small>
              <label>
                {t("Manual review", "人工核对结果")}
                <select
                  disabled={checking}
                  value={
                    profile.crossCheck
                      ? profile.crossCheck + "|" + profile.crossSource
                      : ""
                  }
                  onChange={(e) => {
                    const [choice, url] = e.currentTarget.value.split("|");
                    compare(url, choice as ProfessionalProfile["crossCheck"]);
                  }}
                >
                  <option value="">{t("Not checked", "尚未确认")}</option>
                  {[...new Set([profile.linkedin, profile.website, site])]
                    .filter(Boolean)
                    .map((url) => (
                      <optgroup key={url} label={new URL(url).hostname}>
                        <option value={"match|" + url}>
                          {url === profile.linkedin
                            ? "LinkedIn"
                            : t("Site", "个人网站")}{" "}
                          · {t("Work matches", "经历相符")}
                        </option>
                        {(url === profile.website || url === site) && (
                          <option value={"site-contact|" + url}>
                            {t(
                              "Site · work matches and lists a contact",
                              "个人网站 · 成果相符且有联系渠道",
                            )}
                          </option>
                        )}
                        <option value={"conflict|" + url}>
                          {url === profile.linkedin
                            ? "LinkedIn"
                            : t("Site", "个人网站")}{" "}
                          · {t("Conflict, pause", "资料冲突，暂缓")}
                        </option>
                      </optgroup>
                    ))}
                </select>
              </label>
            </details>
          )}
          {onSave ? (
            <button
              type="button"
              className="plain"
              disabled={saved}
              onClick={async () => setSaved(await onSave(profile))}
            >
              {saved
                ? t("Saved locally", "已保存到本机")
                : t("Save check locally", "保存本次核验到本机")}
            </button>
          ) : (
            <small>
              {t(
                "New shortlist entries include a local snapshot.",
                "新加入名单时一并保存本机核验摘要。",
              )}
            </small>
          )}
        </div>
      )}
    </div>
  );
}

// Append dated evidence, retaining previous notes and avoiding exact duplicates.
export function withProfile(
  contact: Contact,
  value: ProfessionalProfile,
  t: Translate,
) {
  const extra = professionalEvidence(value, t).filter(
    (v) =>
      !contact.evidence.some(
        (e) =>
          e.source === v.source && e.date === v.date && e.excerpt === v.excerpt,
      ),
  );
  return { ...contact, evidence: [...contact.evidence, ...extra] };
}
export function LeadProfile({
  contact,
  brief,
  s,
  save,
  t,
}: {
  contact: Contact;
  brief: string;
  s: RecruitingState;
  save: (value: RecruitingState) => Promise<boolean>;
  t: Translate;
}) {
  const logins = handles(contact);
  const evidence = contact.evidence.find(
    (e) => pull(e.source) && /^(?:PR author|PR 提交人) · /i.test(e.excerpt),
  );
  if (!evidence || !logins.length) return null;
  if (logins.length !== 1)
    return (
      <p>
        {t(
          "Multiple GitHub accounts. Verify attribution manually.",
          "有多个 GitHub 账号，请先核对原始署名。",
        )}
      </p>
    );
  return (
    <ProfileCheck
      key={contact.id}
      brief={brief}
      source={evidence.source}
      login={logins[0]}
      t={t}
      onSave={(value) =>
        save({
          ...s,
          contacts: s.contacts.map((c) =>
            c.id === contact.id ? withProfile(c, value, t) : c,
          ),
        })
      }
    />
  );
}
