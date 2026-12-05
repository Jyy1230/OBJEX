import {
  BedDouble,
  Accessibility,
  PersonStanding,
  Armchair,
  HeartHandshake,
  Flower2,
  LayoutGrid,
  PackageOpen,
} from "lucide-react";
export function categoryIcon(category: string) {
  return (
    (
      {
        "Hospital Beds": BedDouble,
        Wheelchairs: Accessibility,
        "Walking Aids": PersonStanding,
        "Commode Chairs": Armchair,
        "Patient Lifts / Hoists": PersonStanding,
        "Comfort & Wellness": HeartHandshake,
        "Home & Living": Flower2,
        Other: PackageOpen,
      } as Record<string, typeof LayoutGrid>
    )[category] ?? LayoutGrid
  );
}
