import { equipment, findEquipment } from "../planning/catalogue";
import type { AIResults } from "./contracts";
import type { DiscoveryCategory } from "./discovery-intent";

const images: Partial<Record<DiscoveryCategory, string>> = {
  "Hospital Beds": "/images/clay-bed.webp",
  Wheelchairs: "/images/clay-wheelchair.webp",
  "Walking Aids": "/images/clay-walker.webp",
  "Commode Chairs": "/images/clay-commode.webp",
  "Comfort & Wellness": "/images/comfort-wellness.webp",
  "Home & Living": "/images/home-living.webp",
};
function concise(text: string, count: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  const sentence = clean.match(/^.*?[.!?](?:\s|$)/)?.[0].trim() ?? clean;
  const words = sentence.split(" ");
  return words.length > count
    ? words
        .slice(0, count)
        .join(" ")
        .replace(/[,:;]$/, "") + "…"
    : sentence;
}
/** Support validated legacy envelopes while presenting category-level results only. */
export function finderResults(data: AIResults["discover-equipment"]) {
  const active = new Set(equipment.map((item) => item.category));
  const candidates =
    data.categories ??
    data.recommendations.flatMap((item) => {
      const product = findEquipment(item.equipmentId);
      return product
        ? [
            {
              category: product.category as DiscoveryCategory,
              bullets: [item.reason, ...item.considerations],
            },
          ]
        : [];
    });
  const groups: {
    category: DiscoveryCategory;
    image: string;
    bullets: string[];
  }[] = [];
  for (const candidate of candidates) {
    const image = images[candidate.category];
    if (!active.has(candidate.category) || !image) continue;
    const bullets = [
      ...new Set(
        candidate.bullets.map((text) => concise(text, 15)).filter(Boolean),
      ),
    ].slice(0, 2);
    if (!bullets.length) continue;
    const existing = groups.find(
      (item) => item.category === candidate.category,
    );
    if (existing)
      existing.bullets = [...new Set([...existing.bullets, ...bullets])].slice(
        0,
        2,
      );
    else if (groups.length < 3)
      groups.push({ category: candidate.category, image, bullets });
  }
  return {
    goal: data.goal ? concise(data.goal, 28) : "",
    categories: groups,
    nextStep: data.nextStep
      ? concise(data.nextStep, 24)
      : "Explore a category, compare product details and check your available space.",
  };
}
