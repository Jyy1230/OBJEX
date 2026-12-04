import Link from "next/link";
import { ResumePlanAction } from "@/features/spatial/resume-space-check";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { primaryActionClass } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { legacyEquipment as equipment } from "@/features/planning/catalogue";
import { assetForEquipment } from "@/features/planning/assets";
import { EquipmentCard } from "@/features/planning/equipment-card";
import { Discovery } from "@/features/ai/discovery";
const steps = [
  { title: "Choose equipment", image: "step-choose.webp", href: "/equipment" },
  { title: "See it at home", image: "step-ar.webp", href: "/import" },
  { title: "Check your space", image: "step-measure.webp", href: "/space-fit" },
];
export default function Home() {
  return (
    <>
      <section className="home-hero warm-section">
        <div className="hero-copy">
          <h1 className="hero-title">
            Make room
            <br />
            for care.
          </h1>
          <p className="hero-description">Find equipment. Plan your space.</p>
        </div>
        <figure className="hero-illustration">
          <Image
            src="/images/clay-family.webp"
            alt="Clay illustration of a Malaysian caregiver sitting with her elderly mother"
            width={1000}
            height={667}
            sizes="(min-width:768px) 50vw, 100vw"
            priority
          />
          <figcaption className="sr-only">
            Conceptual brand illustration.
          </figcaption>
        </figure>
        <div className="hero-actions">
          <Link href="/equipment" className={primaryActionClass}>
            Start planning
            <ArrowRight size={18} aria-hidden />
          </Link>
          <ResumePlanAction />
        </div>
      </section>
      <Discovery />
      <section className="home-section" aria-labelledby="equipment-categories">
        <SectionHeading
          title="Explore equipment"
          action={
            <Link href="/equipment" className="text-action">
              View all
              <ArrowRight size={16} aria-hidden />
            </Link>
          }
        />
        <h2 id="equipment-categories" className="sr-only">
          Equipment categories
        </h2>
        <div className="catalogue-grid">
          {equipment.map((item) => (
            <EquipmentCard
              key={item.id}
              item={item}
              src={assetForEquipment(item.id)!.illustration}
              categoryOnly
            />
          ))}
        </div>
        <p className="mt-3 text-caption text-muted">
          Illustrative examples. Confirm actual equipment details with your
          supplier.
        </p>
        <Link href="/equipment/custom" className="text-action mt-2">
          Add custom equipment
          <ArrowRight size={16} aria-hidden />
        </Link>
      </section>
      <section
        className="home-section how-section warm-section"
        aria-labelledby="how-it-works"
      >
        <h2 id="how-it-works" className="text-h2 font-semibold">
          How it works
        </h2>
        <ol className="journey-steps">
          {steps.map((step, index) => (
            <li key={step.title}>
              <Link href={step.href} className="journey-step">
                <span className="section-step">{index + 1}</span>
                <Image
                  src={`/images/${step.image}`}
                  alt=""
                  width={80}
                  height={64}
                  sizes="80px"
                />
                <h3 className="font-semibold">{step.title}</h3>
                <ArrowRight size={17} aria-hidden />
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <p className="mt-5 text-caption text-muted">
        AR is an optional visual preview. Space checks use confirmed
        measurements, not a room scan or clinical assessment.
      </p>
    </>
  );
}
