import React from "react";
import { unproven } from "./roleFit";
import { maxNotes, maxNoteLength, validNote, type T } from "./webJobs";

type NotesProps = {
  notes: string[];
  saveNotes: (next: string[]) => boolean;
  t: T;
  preview?: (next: string[]) => string;
};

// Every control is explicitly non-submitting: the posting editor lives in a form.
export function NoteEditor({
  notes,
  saveNotes,
  t,
  preview,
  index = -1,
  focus,
}: NotesProps & { index?: number; focus?: string }) {
  const [draft, write] = React.useState<string | null>(null);
  const edit = index >= 0;
  if (draft === null)
    return (
      <button
        type="button"
        className="plain"
        onClick={() => write(notes[index] ?? "")}
      >
        {edit ? t("Edit", "修改") : t("Add experience", "补充经历")}
      </button>
    );
  const value = draft.trim();
  const next = edit
    ? notes.map((s, i) => (i === index ? value : s))
    : [...notes, value];
  const problem =
    !edit && next.length > maxNotes
      ? t("Edit or remove an entry first.", "已满 40 条，请先修改或删除一条。")
      : !value
        ? ""
        : !validNote(value)
          ? t(
              "Use at least five characters. Leave out personal contact details.",
              "至少写 5 个字，请去掉个人联系方式。",
            )
          : notes.some((s, i) => i !== index && s === value)
            ? t("Already saved.", "这条经历已保存。")
            : unproven.test(value)
              ? t(
                  "Describe a completed task. Leave out plans or work you did not do.",
                  "只写实际完成的工作。计划或没做过的事可以跳过。",
                )
              : "";
  return (
    <div className="ws-notes">
      <label>
        {focus
          ? t("What did you do personally?", "你亲自做了什么？") + " · " + focus
          : t("One thing you did", "补充一段真实经历")}
        <textarea
          rows={3}
          autoFocus
          maxLength={maxNoteLength}
          placeholder={t(
            "In one sentence, describe the work, your role and the result.",
            "用一句话写清业务对象、你做的事和结果。",
          )}
          value={draft}
          onChange={(e) => write(e.target.value.replace(/[\r\n]+/g, " "))}
        />
      </label>
      <small>
        {t(
          "Saved in this browser for all roles. No changes to your résumé or drafts.",
          "保存在本浏览器，所有职位共用。不会改写底稿和投递版本。",
        )}
      </small>
      <div aria-live="polite">{problem || (value && preview?.(next))}</div>
      <div className="ws-tools">
        <button
          type="button"
          className="primary"
          disabled={!value || !!problem || notes[index] === value}
          onClick={() => {
            if (saveNotes(next)) write(null);
          }}
        >
          {t("Save & update matches", "保存并更新匹配")}
        </button>
        <button type="button" onClick={() => write(null)}>
          {t("Cancel", "取消")}
        </button>
      </div>
    </div>
  );
}

export function ExperienceNotes(props: NotesProps) {
  const { t, notes, saveNotes } = props;
  return (
    <div className="ws-notes">
      <div className="ws-row">
        <b>
          {t("My experience", "我的补充经历")} · {notes.length}
        </b>
        <NoteEditor {...props} />
      </div>
      {!!notes.length && (
        <details>
          <summary>{t("Review or remove entries", "查看、修改或删除")}</summary>
          {notes.map((note, index) => (
            <div key={note} className="ws-notes">
              <p>{note}</p>
              <div className="ws-tools">
                <NoteEditor {...props} index={index} />
                <button
                  type="button"
                  className="plain"
                  onClick={() => {
                    if (
                      confirm(
                        t(
                          "Remove this entry and update all matches?",
                          "删除这条补充经历，并重新匹配所有职位？",
                        ),
                      )
                    )
                      saveNotes(notes.filter((_, i) => i !== index));
                  }}
                >
                  {t("Remove", "删除")}
                </button>
              </div>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
