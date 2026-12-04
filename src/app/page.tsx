import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Box, ScanLine, Ruler } from "lucide-react";
import { primaryActionClass } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { equipment } from "@/features/planning/catalogue";
import { assetForEquipment } from "@/features/planning/assets";
import { EquipmentCard } from "@/features/planning/equipment-card";
import { Discovery } from "@/features/ai/discovery";
const steps = [
  {
    title: "Choose your equipment",
    text: "Explore care equipment or add your own.",
    icon: Box,
    href: "/equipment",
  },
  {
    title: "See it in your room",
    text: "Import a matching model to try an AR preview.",
    icon: ScanLine,
    href: "/import",
  },
  {
    title: "Measure. Compare. Prepare.",
    text: "Check your space and build a plan to discuss.",
    icon: Ruler,
    href: "/space-fit",
  },
];
export default function Home() {
  return (
    <>
      <section className="home-hero">
        <div className="hero-enter">
          <p className="eyebrow">FOR FAMILIES. FOR CAREGIVERS.</p>
          <h1 className="hero-title">
            Make room
            <br />
            for care.
          </h1>
          <p className="hero-description">
            A little clarity before care comes home. Explore equipment, preview
            it with AR and plan with your measurements.
          </p>
          <div className="hero-actions">
            <Link href="/equipment" className={primaryActionClass}>
              Start planning
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/my-plan" className="text-action">
              Resume My Plan
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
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
      </section>
      <Discovery />
      <section className="home-section" aria-labelledby="equipment-categories">
        <SectionHeading
          title="Explore equipment"
          description="Find a starting point for your home."
          action={
            <Link href="/equipment" className="text-action">
              View all
              <ArrowRight size={16} />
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
        <Link href="/equipment/custom" className="text-action mt-3">
          Have something else in mind? Add custom equipment
          <ArrowRight size={16} />
        </Link>
      </section>
      <section className="home-section" aria-labelledby="how-it-works">
        <p className="eyebrow">FROM QUESTIONS TO A PLAN</p>
        <h2 id="how-it-works" className="text-h2 font-semibold">
          Three steps to a clearer space.
        </h2>
        <ol className="journey-steps">
          {steps.map((step, index) => (
            <li key={step.title}>
              <Reveal delay={index * 60}>
                <Link href={step.href} className="journey-step">
                  <div className="journey-step-top">
                    <span className="section-step">0{index + 1}</span>
                    <step.icon size={24} strokeWidth={1.6} aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-2 text-small text-muted">{step.text}</p>
                  <ArrowRight
                    size={18}
                    className="mt-4 text-accent"
                    aria-hidden="true"
                  />
                </Link>
              </Reveal>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-caption text-muted">
          AR is an optional visual preview. Space checks use confirmed
          measurements, not a room scan or clinical assessment.
        </p>
      </section>
    </>
  );
}
