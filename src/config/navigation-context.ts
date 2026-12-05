export type MainSection = "/" | "/equipment" | "/my-plan";

/** Task routes retain their entry section; direct task links default to Equipment. */
export function navigationSection(
  path: string,
  previous: MainSection = "/equipment",
): MainSection {
  if (path === "/") return "/";
  if (path === "/my-plan" || path === "/report") return "/my-plan";
  if (path === "/equipment" || path.startsWith("/equipment/"))
    return "/equipment";
  return previous;
}
