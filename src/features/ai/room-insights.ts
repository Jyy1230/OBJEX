import type { AIResults } from "./contracts";

/** Keep the existing room response envelope; compact only validated AI prose. */
function sentence(text: string, words = 28) {
  const clean = text.replace(/\s+/g, " ").trim();
  const first = clean.match(/^.*?[.!?](?:\s|$)/)?.[0].trim() ?? clean;
  const parts = first.split(" ");
  return parts.length > words
    ? parts
        .slice(0, words)
        .join(" ")
        .replace(/[,:;]$/, "") + "…"
    : first;
}
export function roomInsightParts(text: string, fallback = "Room detail") {
  const colon = text.indexOf(":");
  if (colon > 0 && colon <= 60 && text.slice(0, colon).split(/\s+/).length <= 7)
    return {
      title: text.slice(0, colon).trim(),
      description: text.slice(colon + 1).trim(),
    };
  const title = /blur|unclear|image|photo/i.test(text)
    ? "Photo clarity"
    : /floor|space|area/i.test(text)
      ? "Floor space"
      : /furniture|cabinet|table|bed/i.test(text)
        ? "Furniture nearby"
        : /route|obstruct|path/i.test(text)
          ? "Possible obstruction"
          : fallback;
  return { title, description: text.trim() };
}
function compactItem(text: string) {
  const { title, description } = roomInsightParts(text);
  return `${title}: ${sentence(description, 24)}`;
}
export function compactRoomResult(
  room: AIResults["analyse-room"],
): AIResults["analyse-room"] {
  const seen = new Set<string>();
  let count = 0;
  const checks = (items: string[]) =>
    items.map(compactItem).filter((text) => {
      const key = roomInsightParts(text)
        .description.toLowerCase()
        .replace(/[.!?]+$/, "");
      if (!key || seen.has(key) || count >= 3) return false;
      seen.add(key);
      count++;
      return true;
    });
  const concerns = checks(room.concerns);
  const observations = checks(room.observations);
  return {
    ...room,
    description: sentence(room.description),
    concerns,
    observations,
    measure: [...new Set(room.measure.map(compactItem))].slice(0, 3),
    preparation: room.preparation.slice(0, 1).map((text) => sentence(text)),
  };
}
