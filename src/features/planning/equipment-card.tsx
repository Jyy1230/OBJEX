import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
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
            alt={`${item.name} conceptual clay illustration`}
            width={640}
            height={640}
            sizes="(min-width:1024px) 250px, (min-width:640px) 30vw, 45vw"
          />
          {!categoryOnly && <span className="equipment-example">Example</span>}
        </div>
        <div className="equipment-card-body">
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 font-semibold text-small">
              {categoryOnly ? item.category : item.name}
            </h3>
            <ArrowUpRight
              size={17}
              className="shrink-0 text-accent"
              aria-hidden="true"
            />
          </div>
          {!categoryOnly && (
            <>
              <p className="mt-1 text-caption text-muted">{item.category}</p>
              {confirmed && (
                <p className="mt-2 text-caption text-success">
                  User-confirmed dimensions
                </p>
              )}
              {modelAvailable && (
                <p className="mt-2 text-caption text-success">
                  Matching 3D model available
                </p>
              )}
              <span className="mt-3 inline-flex items-center text-small font-medium text-accent">
                View details
              </span>
            </>
          )}
        </div>
      </Link>
    </article>
  );
}
