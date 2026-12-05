import Link from "next/link";
import { findEquipment, priceLabel } from "./catalogue";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
export function EquipmentCard({
  item,
  src,
  confirmed = false,
  modelAvailable = false,
  categoryOnly = false,
}: {
  item: { id: string; name: string; category: string };
  src: string;
  confirmed?: boolean;
  modelAvailable?: boolean;
  categoryOnly?: boolean;
}) {
  const research = findEquipment(item.id)?.research;
  return (
    <article
      className={`equipment-card ${categoryOnly ? "category-card" : ""}`}
    >
      <Link
        href={
          categoryOnly
            ? `/equipment?category=${encodeURIComponent(item.category)}`
            : `/equipment/${item.id}`
        }
        aria-label={
          categoryOnly
            ? `Explore ${item.category}`
            : `View details: ${item.name}`
        }
        className="equipment-card-link"
      >
        <div className="equipment-card-image">
          <Image
            src={src}
            alt={
              categoryOnly
                ? `${item.category} conceptual category illustration`
                : research
                  ? modelAvailable
                    ? `${item.name} Hi3D-generated model render`
                    : `${item.category} category illustration — not this product`
                  : `${item.name} legacy example illustration`
            }
            width={640}
            height={640}
            sizes="(min-width:1024px) 250px, (min-width:640px) 30vw, 45vw"
          />
          {!categoryOnly && (
            <span className="equipment-example">
              {research
                ? modelAvailable
                  ? "Hi3D model render"
                  : "Category illustration"
                : "Legacy example"}
            </span>
          )}
        </div>
        <div className="equipment-card-body">
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 font-semibold text-small">
              {categoryOnly ? item.category : item.name}
            </h3>
            {/* Chevron = go to a page in this app; ↗ is reserved for external supplier links. */}
            <ChevronRight
              size={18}
              className="shrink-0 text-accent"
              aria-hidden="true"
            />
          </div>
          {!categoryOnly && (
            <>
              {research && (
                <>
                  <p className="mt-2 text-caption">{research.supplier}</p>
                  <p className="text-caption font-semibold text-accent">
                    {priceLabel(findEquipment(item.id)!)}
                  </p>
                </>
              )}
              {confirmed && (
                <p className="mt-2 text-caption text-success">
                  User-confirmed dimensions
                </p>
              )}
              {!modelAvailable && findEquipment(item.id)?.modelNotice && (
                <p className="mt-2 text-caption text-muted">
                  {findEquipment(item.id)!.modelNotice}
                </p>
              )}
              {modelAvailable && (
                <p className="mt-2 text-caption text-success">
                  Matching 3D model available
                </p>
              )}
            </>
          )}
        </div>
      </Link>
    </article>
  );
}
