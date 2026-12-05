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
  const candidates = (["concerns", "observations"] as const).flatMap((field) =>
    room[field]
      .map(compactItem)
      .map((text) => ({ field, text }))
      .filter(({ text }) => {
        const key = roomInsightParts(text)
          .description.toLowerCase()
          .replace(/[.!?]+$/, "");
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      }),
  );
  // Keep relevant furniture from being crowded out by generic concerns.
  const nearbyFurniture = (text: string) =>
    /\b(?:furniture|cabinet|table|bed|chair|sofa|couch|wardrobe|dresser|desk|shelf|shelves|divider|stool|bench|ottoman|recliner)\b/i.test(
      text,
    );
  const selected = new Set(
    [...candidates]
      .sort(
        (a, b) =>
          Number(nearbyFurniture(b.text)) - Number(nearbyFurniture(a.text)),
      )
      .slice(0, 3),
  );
  const concerns = candidates
    .filter((item) => item.field === "concerns" && selected.has(item))
    .map((item) => item.text);
  const observations = candidates
    .filter((item) => item.field === "observations" && selected.has(item))
    .map((item) => item.text);
  return {
    ...room,
    description: sentence(room.description),
    concerns,
    observations,
    measure: [...new Set(room.measure.map(compactItem))].slice(0, 3),
    preparation: room.preparation.slice(0, 1).map((text) => sentence(text)),
  };
}
