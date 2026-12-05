import Link from "next/link";
import { HeroAnimation } from "@/features/home/hero-animation";
import { StartPlanningAction } from "@/features/spatial/active-session";
import { ResumePlanAction } from "@/features/spatial/resume-space-check";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";
import {
  legacyEquipment,
  equipment,
  categories,
} from "@/features/planning/catalogue";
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
            Make room{" "}
            <br />
            for care.
          </h1>
          <p className="hero-description">Find equipment. Plan your space.</p>
        </div>
        <figure className="hero-illustration">
          <HeroAnimation />
          <figcaption className="sr-only">
            Conceptual brand illustration.
          </figcaption>
        </figure>
        <div className="hero-actions">
          <StartPlanningAction />
          <ResumePlanAction />
        </div>
      </section>
      <Discovery />
      <section className="home-section" aria-labelledby="equipment-categories">
        <SectionHeading
          title="Explore equipment"
          action={
            <Link href="/equipment" className="text-action">
              View all<span className="sr-only"> equipment</span>
              <ArrowRight size={16} aria-hidden />
            </Link>
          }
        />
        <h2 id="equipment-categories" className="sr-only">
          Equipment categories
        </h2>
        <div className="catalogue-grid">
          {categories.map((category) => {
            const item =
              legacyEquipment.find((item) => item.category === category) ??
              equipment.find((item) => item.category === category)!;
            return (
              <EquipmentCard
                key={item.id}
                item={item}
                src={
                  category === "Comfort & Wellness"
                    ? "/images/comfort-wellness.webp"
                    : category === "Home & Living"
                      ? "/images/home-living.webp"
                      : legacyEquipment.includes(item)
                        ? assetForEquipment(item.id)!.illustration
                        : "/images/step-ar.webp"
                }
                categoryOnly
              />
            );
          })}
        </div>
        <Link href="/equipment/custom" className="home-custom-equipment">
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
    </>
  );
}
