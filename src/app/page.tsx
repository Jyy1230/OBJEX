import Link from "next/link";
import { ArrowRight, Armchair, Lamp, Shapes } from "lucide-react";
import { EmptyStage } from "@/components/ui/empty-stage";
import { primaryActionClass } from "@/components/ui/button";

export default function Home() {
  return <>
    <section className="grid items-center gap-8 py-4 md:grid-cols-2 md:gap-12 md:py-8">
      <div>
        <p className="mb-5 text-caption font-semibold uppercase tracking-widest text-accent">Beyond dimensions</p>
        <h1 className="font-heading text-display leading-tight font-bold tracking-tight">Imagine it.<br /><span className="text-accent">Make it real.</span></h1>
        <p className="mt-5 max-w-md leading-relaxed text-muted">From a reference image to a new perspective. A creative space for turning objects into 3D and exploring how they belong in your world.</p>
        <Link href="/create" className={`${primaryActionClass} mt-8`}>Start creating<ArrowRight size={20} aria-hidden="true" /></Link>
        <p className="mt-4 text-caption text-muted">Sample viewer available in 3D Preview · Generation coming later</p>
      </div>
      <EmptyStage />
    </section>
    <section className="mt-12 border-t border-border pt-8" aria-labelledby="possibilities">
      <p className="mb-3 text-caption uppercase tracking-widest text-muted">One workflow. Many possibilities.</p>
      <h2 id="possibilities" className="text-h2 font-semibold">Start with your space. Think beyond it.</h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-3">{[
        { title: "Furniture", text: "For compact rooms and considered choices.", icon: Armchair },
        { title: "Home décor", text: "Explore the details that make a space yours.", icon: Lamp },
        { title: "Everyday objects", text: "Room for concepts, collectibles and more.", icon: Shapes },
      ].map(({ title, text, icon: Icon }) => <li key={title} className="rounded-card border border-border bg-surface p-6"><Icon size={24} className="mb-4 text-accent" aria-hidden="true" /><h3 className="text-h3 font-semibold">{title}</h3><p className="mt-2 text-small leading-relaxed text-muted">{text}</p></li>)}</ul>
    </section>
  </>;
}
