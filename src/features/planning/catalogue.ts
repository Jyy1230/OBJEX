export const equipment = [
  { id: "care-bed", name: "Adjustable care bed", category: "Hospital Beds", image: "bed", description: "Plan room for the bed footprint, transfers and caregiver access. Confirm the full external dimensions with your supplier." },
  { id: "wheelchair", name: "Everyday wheelchair", category: "Wheelchairs", image: "wheelchair", description: "Consider doorways, turning room and transfers. Ask your supplier about the overall width, including wheels." },
  { id: "walking-frame", name: "Walking frame", category: "Walking Aids", image: "walker", description: "Think about a clear route between rooms and space to move. Discuss the right walking aid with your care team." },
  { id: "commode", name: "Bedside commode", category: "Commode Chairs", image: "commode", description: "Plan a practical location with privacy and caregiver access. Confirm suitability and measurements with your supplier." },
] as const;
export type EquipmentId = typeof equipment[number]["id"];
export const categories = equipment.map(item => item.category);
export function findEquipment(id: string) { return equipment.find(item => item.id === id); }
