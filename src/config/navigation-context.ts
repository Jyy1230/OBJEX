export type MainSection = "/" | "/equipment" | "/import" | "/my-plan";

/** Task routes retain their entry section; direct task links default to Equipment. */
export function navigationSection(
  path: string,
  previous: MainSection = "/equipment",
): MainSection {
  if (path === "/") return "/";
  if (path === "/import" || path === "/preview") return "/import";
  if (path === "/my-plan" || path === "/report") return "/my-plan";
  if (
    path === "/equipment" ||
    path.startsWith("/equipment/") ||
    ["/space-fit", "/compare"].includes(path)
  )
    return "/equipment";
  return previous;
}
