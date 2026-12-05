import { Store, ArrowUpRight } from "lucide-react";
import { supplierUrlForEquipment } from "./supplier-url";

export function SupplierAction({
  id,
  name,
  iconOnly = false,
}: {
  id: string;
  name: string;
  iconOnly?: boolean;
}) {
  const href = supplierUrlForEquipment(id);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={iconOnly ? "plan-icon-action" : "result-supplier-action"}
      aria-label={`View supplier: ${name} (opens in a new tab)`}
      title="View supplier (opens in a new tab)"
    >
      <Store size={iconOnly ? 21 : 20} strokeWidth={1.8} aria-hidden />
      {!iconOnly && (
        <>
          <span>View supplier</span>
          <ArrowUpRight size={14} strokeWidth={1.8} aria-hidden />
        </>
      )}
    </a>
  );
}
