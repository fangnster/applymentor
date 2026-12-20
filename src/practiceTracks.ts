import type { Listing, Saved } from "./webJobs";

import { suggested, type Topic } from "./roleFocus";
export {
  topicNames,
  groups,
  detectTopic,
  suggested,
  type Topic,
} from "./roleFocus";

export function practiceTopic(job: Listing): Topic {
  if (job.focus) return job.focus;
  // Keep answers saved by the original four-option picker with the same prompts.
  if ((job as Saved).answers?.some((answer) => answer.trim())) {
    if (
      /数[据據]分析|數據分析|data analys|business analytics|经营分析|商业分析/i.test(
        job.title,
      )
    )
      return "data";
    if (
      job.topic === "other" &&
      /信用分析|信[貸贷]分析|信用研究|\bcredit\b/i.test(job.title)
    )
      return "credit";
    return job.topic;
  }
  return job.topic === "other" ? suggested(job) : job.topic;
}

export function switchTrack(job: Saved, focus: Topic) {
  const old = practiceTopic(job);
  if (old === focus) return { focus, topic: focus };
  const history = { ...job.practiceHistory };
  if (job.answers.some(Boolean)) history[old] = job.answers;
  const answers = history[focus] ?? ["", "", ""];
  delete history[focus];
  return { focus, topic: focus, practiceHistory: history, answers };
}
