import { evaluate, prepareEvidence } from "./domain";
// Only the local worker sees the selected profile facts. No provider calls.
let profile: any, prepared: any;
self.onmessage = ({ data }) => {
  if (data.profile) {
    profile = data;
    prepared = prepareEvidence(data);
    return;
  }
  for (let i = 0; i < data.jobs.length; i += 40) {
    self.postMessage(
      data.jobs
        .slice(i, i + 40)
        .map((j) => [j.id, evaluate(j, profile, prepared)]),
    );
  }
};
