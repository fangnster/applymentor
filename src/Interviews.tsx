import { canSuggest } from "./noticeRules";
import { useState } from "react";
import { api, download } from "./common";
import { ics } from "./domain";
import "./connections.css";

type Round = {
  id: string;
  title: string;
  start: string;
  end: string;
  zone: string;
  event?: string;
  etag?: string;
};
const localZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
export function normalizeInterviews(j: any, now = Date.now()) {
  const interviews: Round[] = Array.isArray(j.interviews)
    ? j.interviews
    : Number.isFinite(Date.parse(j.when))
      ? [
          {
            id: j.id,
            title: j.company + " · " + j.title,
            start: j.when,
            end: new Date(Date.parse(j.when) + 2700000).toISOString(),
            zone: localZone(),
          },
        ]
      : [];
  const next = interviews
    .filter((r) => Date.parse(r.start) > now)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0];
  return { ...j, interviews, when: next?.start ?? null };
}

function wall(ms: number, zone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(ms)
      .map((p) => [p.type, p.value]),
  );
  return (
    parts.year +
    "-" +
    parts.month +
    "-" +
    parts.day +
    "T" +
    parts.hour +
    ":" +
    parts.minute
  );
}

// Round-trip offsets on both sides of a transition. Reject gaps and folds.
export function instant(value: string, zone: string) {
  const ms = Date.parse(value + "Z");
  if (!Number.isFinite(ms) || !/^[a-z][a-z0-9_+./-]*$/i.test(zone))
    throw Error("Check date and time zone / 请核对日期和时区");
  const offsets = new Set(
    [-36, 0, 36].map((h) => {
      const probe = ms + h * 3600000;
      return Date.parse(wall(probe, zone) + "Z") - probe;
    }),
  );
  const hits = [...offsets]
    .map((o) => ms - o)
    .filter((n) => wall(n, zone) === value);
  if (hits.length !== 1)
    throw Error(
      "Invalid or ambiguous local time. Enter the equivalent UTC time instead. / 时间无效或存在夏令时歧义，请改用 UTC",
    );
  return new Date(hits[0]).toISOString();
}
async function remoteId(job: string, id: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify([job, id])),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export default function Interviews({ j, edit, t, demo, go }: any) {
  const rounds: Round[] = normalizeInterviews(j).interviews;
  const empty = {
    id: "",
    title: "",
    time: "",
    zone: localZone(),
    minutes: "45",
  };
  const [form, set] = useState(empty),
    [working, wait] = useState(false),
    [message, note] = useState("");
  const [review, setReview] = useState<{
    summary: string;
    resolve: (ok: boolean) => void;
  } | null>(null);
  function decide(ok: boolean) {
    review?.resolve(ok);
    setReview(null);
  }
  const selected = rounds.find((r) => r.id === form.id);
  const label = (key: keyof typeof form, name: string, type = "text") => (
    <label>
      {name}
      <input
        type={type}
        value={form[key]}
        disabled={key === "title" && !!selected?.event}
        onChange={(e) => set({ ...form, [key]: e.target.value })}
      />
    </label>
  );
  const call = (path: string, data: any) => api("connections/" + path, data);
  async function run(fn: () => Promise<void>) {
    wait(true);
    note("");
    try {
      await fn();
    } catch (e) {
      note(
        String(e) +
          " · " +
          t(
            "If a Google write was attempted, check the remote event before retrying.",
            "如已尝试写入 Google，请先核对远端日程。",
          ),
      );
    } finally {
      wait(false);
    }
  }
  function save(id: string, r: Round | null, action: string, schedule = false) {
    const list = rounds.filter((x) => x.id !== id);
    if (r) list.push(r);
    const { interviews, when } = normalizeInterviews({
      ...j,
      interviews: list,
    });
    edit(
      j,
      {
        interviews,
        when,
        ...(schedule &&
        (j.status === "Interview" || canSuggest(j.status, "Interview"))
          ? { status: "Interview", followPaused: true }
          : {}),
      },
      [
        action,
        r?.title || rounds.find((x) => x.id === id)?.title,
        r?.start,
        r?.end,
        r?.event,
      ]
        .filter(Boolean)
        .join(" · "),
    );
    set(empty);
  }
  async function sync(
    r: Round,
    action: "create" | "move" | "cancel" | "check",
    proposed = r,
    existing = "",
  ) {
    const event = existing || r.event || (await remoteId(j.id, r.id));
    if (action === "check") {
      if (rounds.some((x) => x.id !== r.id && x.event === event))
        throw Error(t("Already linked to another round.", "已关联到另一轮。"));
      const remote = await call("event", { event });
      if (remote.status) {
        note(
          t(
            "Event missing or canceled. Verify the account and event in Google.",
            "日程不存在或已取消，请核对 Google 账号和日程。",
          ) +
            " " +
            event,
        );
        if (
          r.event &&
          confirm(
            t(
              "After checking Google, remove this local round?",
              "核对 Google 后，移除此本地轮次？",
            ),
          )
        )
          save(r.id, null, "Calendar removed");
        return;
      }
      const changed =
        remote.etag !== r.etag ||
        Date.parse(remote.start) !== Date.parse(r.start) ||
        Date.parse(remote.end) !== Date.parse(r.end);
      if (!changed) {
        note(t("Calendar matches.", "日历一致。"));
        return;
      }
      if (
        confirm(
          [
            t(
              "Calendar differs. Replace this local round with the remote details?",
              "日历存在差异。用远端信息替换此轮？",
            ),
            event,
            remote.title,
            remote.start,
            remote.end,
            t("Local", "本地"),
            r.title,
            r.start,
            r.end,
          ].join("\n"),
        )
      )
        save(
          r.id,
          {
            ...r,
            event,
            etag: remote.etag,
            title: remote.title || r.title,
            start: remote.start,
            end: remote.end,
          },
          "Calendar reconciled",
        );
      return;
    }
    if (action !== "create" && !r.etag)
      throw Error(t("Check Google event first.", "请先核对 Google 日程。"));
    const payload = {
      action,
      event,
      etag: r.etag || "",
      title: proposed.title,
      start: proposed.start,
      end: proposed.end,
    };
    const { token, duplicate, previous } = await call("preview", payload);
    if (
      duplicate &&
      !confirm(
        t(
          "Already attempted. Have you checked Google and decided to repeat?",
          "曾尝试过此请求。已核对 Google 并决定重复操作？",
        ),
      )
    )
      return;
    const summary = [
      action === "create"
        ? t(
            "Create on primary calendar without guests?",
            "在主日历创建无参与者的日程？",
          )
        : action === "move"
          ? t("Move and notify guests?", "改期并通知参与者？")
          : t(
              "Cancel in Google, notify guests and remove locally?",
              "在 Google 取消、通知参与者并移除本地记录？",
            ),
      event,
    ];
    if (previous)
      summary.push(
        previous.title,
        previous.start,
        previous.end,
        previous.guests.join(", "),
      );
    if (action !== "cancel")
      summary.push(proposed.title, proposed.start, proposed.end, proposed.zone);
    if (
      !(await new Promise<boolean>((resolve) =>
        setReview({ summary: summary.join("\n"), resolve }),
      ))
    )
      return;
    const result = await call("confirm", {
      token,
      payload,
      repeat: !!duplicate,
    });
    save(
      r.id,
      action === "cancel"
        ? null
        : {
            ...proposed,
            event: result.id,
            etag: result.etag,
            start: result.start,
            end: result.end,
          },
      "Google Calendar · " + action + " · " + event,
    );
  }
  function submit() {
    run(async () => {
      const start = instant(form.time, form.zone),
        minutes = Number(form.minutes);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)
        throw Error(t("Use 1–1440 minutes.", "时长为 1–1440 分钟。"));
      const r = {
        ...selected,
        id: selected?.id || crypto.randomUUID(),
        title: form.title.trim() || j.company + " · " + j.title,
        start,
        end: new Date(Date.parse(start) + minutes * 60000).toISOString(),
        zone: new Intl.DateTimeFormat("en", {
          timeZone: form.zone,
        }).resolvedOptions().timeZone,
      };
      if (selected?.event) await sync(selected, "move", r);
      else save(r.id, r, "Interview", true);
    });
  }
  return (
    <section className="interviews">
      {review && (
        <dialog
          className="cx-review"
          aria-label="Google Calendar"
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => decide(false)}
        >
          <h3>Google Calendar</h3>
          <pre>{review.summary}</pre>
          <button autoFocus onClick={() => decide(false)}>
            {t("Cancel", "返回")}
          </button>
          <button onClick={() => decide(true)}>
            {t("Confirm Google Calendar change", "确认更改 Google 日历")}
          </button>
        </dialog>
      )}
      <h3>{t("Interview rounds", "面试轮次")}</h3>
      <small>
        {t(
          "Enter the time yourself. Saving a local round advances an earlier stage to Interview. Offers and closed outcomes stay unchanged. No AI tokens.",
          "请自行填写时间。保存本机轮次会把较早阶段推进到面试，已有录用或已结束的结果保持不变。无需 AI token。",
        )}
      </small>
      {!demo && (
        <p>
          {t(
            "Save locally, then optionally sync a round. Enable and connect Calendar in ",
            "先保存至本地，再按需同步。启用并连接日历请前往 ",
          )}
          <button onClick={() => go("connections/" + j.id)}>
            {t("Connections", "外部连接")}
          </button>
        </p>
      )}
      <fieldset disabled={working}>
        {rounds.map((r) => (
          <article key={r.id}>
            <strong>{r.title}</strong>
            <p>
              {wall(Date.parse(r.start), r.zone)} –{" "}
              {wall(Date.parse(r.end), r.zone)} · {r.zone}
              <br />
              {r.start} · {r.end}
            </p>
            {r.event && <small>Google · {r.event}</small>}
            <div className="actions left">
              <button
                onClick={() =>
                  download(
                    "interview.ics",
                    new Blob(
                      [
                        ics(
                          r.title,
                          r.start,
                          (Date.parse(r.end) - Date.parse(r.start)) / 60000,
                          r.id,
                        ),
                      ],
                      { type: "text/calendar;charset=utf-8" },
                    ),
                  )
                }
              >
                ICS ↓
              </button>
              <button
                onClick={() =>
                  set({
                    id: r.id,
                    title: r.title,
                    time: wall(Date.parse(r.start), r.zone),
                    zone: r.zone,
                    minutes: String(
                      (Date.parse(r.end) - Date.parse(r.start)) / 60000,
                    ),
                  })
                }
              >
                {t("Edit round", "编辑轮次")}
              </button>
              {!r.event && (
                <button onClick={() => save(r.id, null, "Interview removed")}>
                  {t("Remove local time", "移除本地时间")}
                </button>
              )}
              {!demo && (
                <>
                  <button onClick={() => run(() => sync(r, "check"))}>
                    {t("Check Google event", "核对 Google 日程")}
                  </button>
                  {!r.event && (
                    <button
                      onClick={() => {
                        const id = prompt(
                          t(
                            "Enter an existing Google event ID. Review its details before linking.",
                            "输入已有 Google 日程 ID，关联前请核对详情。",
                          ),
                          j.googleEventId || "",
                        )?.trim();
                        if (id) run(() => sync(r, "check", r, id));
                      }}
                    >
                      {t("Link existing event…", "关联已有日程…")}
                    </button>
                  )}
                  {r.event && (
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            t(
                              "Keep both copies and stop syncing this round? Creating another event could duplicate it.",
                              "保留两份记录并解除关联？再次创建可能导致日程重复。",
                            ),
                          )
                        ) {
                          const local = { ...r };
                          delete local.event;
                          delete local.etag;
                          save(
                            r.id,
                            local,
                            "Google Calendar unlinked · " + r.event,
                          );
                        }
                      }}
                    >
                      {t("Unlink Google event…", "解除 Google 日程关联…")}
                    </button>
                  )}
                  {r.event ? (
                    <button onClick={() => run(() => sync(r, "cancel"))}>
                      {t("Cancel Google event…", "取消 Google 日程…")}
                    </button>
                  ) : (
                    <button onClick={() => run(() => sync(r, "create"))}>
                      {t("Create Google event…", "创建 Google 日程…")}
                    </button>
                  )}
                </>
              )}
            </div>
          </article>
        ))}
        <h4>
          {selected ? t("Edit round", "编辑轮次") : t("Add round", "添加轮次")}
        </h4>
        {label(
          "title",
          t(
            "Round title (defaults to company and role)",
            "轮次名称（默认公司和职位）",
          ),
        )}
        {label(
          "time",
          t(
            "Confirmed interview · local date and time",
            "已确认面试 · 当地日期时间",
          ),
          "datetime-local",
        )}
        {label(
          "zone",
          t(
            "Time zone, e.g. Asia/Shanghai or UTC",
            "时区，例如 Asia/Shanghai 或 UTC",
          ),
        )}
        {label("minutes", t("Duration in minutes", "时长（分钟）"), "number")}
        <div className="actions left">
          {demo && (
            <button
              onClick={() =>
                set({
                  ...form,
                  zone: localZone(),
                  time: wall(Date.now() + 86400000, localZone()),
                })
              }
            >
              {t("Choose tomorrow", "选择明天")}
            </button>
          )}
          <button className="primary" disabled={!form.time} onClick={submit}>
            {selected?.event
              ? t("Review Google move…", "审核 Google 改期…")
              : demo
                ? t("Simulate scheduling", "模拟排期")
                : t("Save interview locally", "本地登记面试")}
          </button>
          {selected && (
            <button onClick={() => set(empty)}>
              {t("Stop editing", "取消编辑")}
            </button>
          )}
        </div>
      </fieldset>
      <p role="status">
        {working
          ? t(
              "Stay here until the result is saved.",
              "请留在此页直到结果保存。",
            )
          : message}
      </p>
    </section>
  );
}
