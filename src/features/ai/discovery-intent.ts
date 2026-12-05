// Shared conservative intent matching. Explicit category selection is authoritative.
export const discoveryCategories = [
  "Hospital Beds",
  "Wheelchairs",
  "Walking Aids",
  "Commode Chairs",
  "Patient Lifts / Hoists",
  "Comfort & Wellness",
  "Home & Living",
  "Other",
] as const;
export type DiscoveryCategory = (typeof discoveryCategories)[number];
export const discoveryRooms = [
  "Bedroom",
  "Living room",
  "Bathroom",
  "Other",
] as const;
export type DiscoveryRoom = (typeof discoveryRooms)[number];
const patterns: [DiscoveryCategory, RegExp][] = [
  ["Comfort & Wellness", /massage (?:chair|lounger)|按摩椅/i],
  [
    "Home & Living",
    /snake plant|sansevieria|house ?plant|indoor plant|虎尾兰/i,
  ],
  [
    "Patient Lifts / Hoists",
    /\b(?:patient (?:lifts?|hoists?)|transfer (?:lifts?|hoists?)|hoists?)\b|pengangkat pesakit|移位机|移位機/i,
  ],
  [
    "Hospital Beds",
    /\b(?:hospital|care|medical|adjustable|nursing) beds?\b|katil hospital|病床|护理床|医院床/i,
  ],
  ["Wheelchairs", /\bwheel[ -]?chairs?\b|kerusi roda|轮椅|輪椅/i],
  [
    "Walking Aids",
    /\b(?:walking (?:frames?|aids?|sticks?)|walkers?|rollators?|crutches|canes?)\b|alat bantu berjalan|助行器|拐杖/i,
  ],
  [
    "Commode Chairs",
    /\b(?:commodes?|toilet chairs?|bedside toilets?)\b|kerusi tandas|便椅|坐便椅/i,
  ],
];
export function inferCategories(text: string): DiscoveryCategory[] {
  // Exclusions do not become positive suggestions.
  const clauses = text.split(/[.!?;\n,]+|\bbut\b/i);
  return patterns
    .filter(([, pattern]) =>
      clauses.some((clause) => {
        const match = pattern.exec(clause);
        if (!match) return false;
        const prefix = clause.slice(0, match.index);
        return !/\b(?:no|not|without|exclude|don't need|do not need|instead of)\b[^.!?;]*$/i.test(
          prefix,
        );
      }),
    )
    .map(([category]) => category);
}
export function inferredRoom(text: string): DiscoveryRoom | undefined {
  const matches: DiscoveryRoom[] = [];
  if (/\bbedrooms?\b|bilik tidur|卧室|臥室/i.test(text))
    matches.push("Bedroom");
  if (/\bliving rooms?\b|ruang tamu|客厅|客廳/i.test(text))
    matches.push("Living room");
  if (/\bbathrooms?\b|bilik air|浴室|厕所|廁所/i.test(text))
    matches.push("Bathroom");
  return matches.length === 1 ? matches[0] : undefined;
}
export function discoveryConflict(
  text: string,
  room?: DiscoveryRoom,
  categories?: DiscoveryCategory[],
) {
  const inferred = inferredRoom(text);
  if (room && room !== "Other" && inferred && inferred !== room)
    return `Your description mentions ${inferred.toLowerCase()}, but you selected ${room.toLowerCase()}. Please confirm the room.`;
  const explicit = inferCategories(text);
  if (
    categories?.length &&
    explicit.some((category) => !categories.includes(category))
  )
    return "Your description and selected equipment types do not match. Please confirm the equipment you want to explore.";
  return "";
}
