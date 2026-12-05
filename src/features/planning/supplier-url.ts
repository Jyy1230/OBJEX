import { findEquipment } from "./catalogue";

export function validSupplierUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return;
  try {
    const url = new URL(value);
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      return;
    return url.href;
  } catch {
    return;
  }
}

export function supplierUrlForEquipment(id: string) {
  return validSupplierUrl(findEquipment(id)?.research?.source);
}
