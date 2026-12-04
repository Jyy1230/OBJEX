/** Saved-plan regression fixtures express an explicit Resume/Edit action. */
export async function openSavedFixture(page, value, options) {
  const url = new URL(value);
  if (["/space-fit", "/doorway", "/compare"].includes(url.pathname))
    url.searchParams.set("resume", "true");
  return page.goto(url.toString(), options);
}
