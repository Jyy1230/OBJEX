import type { PlanningIssue } from "./planning-facts";
import { spacePath } from "./workflow";
export function preparationPath(view = "dashboard", id?: string) {
  const q = new URLSearchParams();
  if (view !== "dashboard") q.set("view", view);
  if (id) q.set("equipment", id);
  return "/my-plan" + (q.size ? "?" + q : "");
}
export function preparationIssueHref(issue: PlanningIssue) {
  return issue.action.href.startsWith("/my-plan")
    ? preparationPath("checklist", issue.equipmentId) +
        "#step-" +
        issue.id.split(":").at(-1)
    : issue.action.href;
}
export function preparationStepHref(id: string, step: string) {
  return step === "selected"
    ? "/equipment"
    : step === "dimensions"
      ? spacePath(id)
      : step === "floor"
        ? spacePath(id, "room")
        : step === "footprint"
          ? spacePath(id, "results")
          : step === "allowances"
            ? spacePath(id, "access")
            : step === "doorway"
              ? `/doorway?equipment=${encodeURIComponent(id)}`
              : preparationPath("checklist", id) + "#step-" + step;
}
