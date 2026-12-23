import { WorkspaceTrail, type TrailStep } from "./WorkspaceUI";
import { suggested as roleDirection } from "./roleFocus";
import type { Role } from "./recruiting";

export function RecruitTrail({ base, t, title, role, back }: {
  base: string; t: (en: string, zh: string) => string; title: string;
  role?: { id: string; title: string }; back?: () => void;
}) {
  const steps: TrailStep[] = [
    role
      ? { label: t("Back to projects", "返回招聘项目"), href: base + "/roles" }
      : { label: t("Recruiter workspace", "猎头工作台"), href: base },
  ];
  if (role) {
    steps.push(back
      ? { label: role.title, title: role.title, onClick: back }
      : { label: "← " + role.title, title: role.title, href: base + "/role/" + role.id });
  }
  return <WorkspaceTrail t={t} steps={steps} current={title} />;
}

export function assignmentFocus(role: Role) {
  return roleDirection({
    title: role.title,
    summary: [role.task, role.intake].filter(Boolean).join("\n"),
  });
}
