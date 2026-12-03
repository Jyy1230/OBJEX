import Link from "next/link";
import Image from "next/image";
import { ArrowRight, HeartHandshake, Ruler, Scan } from "lucide-react";
import { primaryActionClass } from "@/components/ui/button";
import { equipment } from "@/features/planning/catalogue";
export default function Home() {
  return <>
    <section className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
      <div><p className="eyebrow">A little preparation. More peace of mind.</p><h1 className="max-w-sm text-display font-semibold leading-tight">Make room<br />for care.</h1><p className="mt-6 max-w-md leading-relaxed text-muted">Bringing someone home starts with making space. Explore home care equipment and plan a room that works for your family.</p><Link href="/equipment" className={`${primaryActionClass} mt-8`}>Start planning<ArrowRight size={18} /></Link><Link href="/my-plan" className="mt-4 flex min-h-12 items-center gap-2 text-small text-accent">Continue to My Plan <ArrowRight size={16} /></Link></div>
      <div className="relative overflow-hidden rounded-card bg-[#EAE5D9]"><Image src="/illustrations/home.svg" width={720} height={580} priority alt="Illustration of a warm home with a sofa, soft furnishings and an open window" className="w-full"/><p className="absolute bottom-4 left-4 rounded-control bg-background px-4 py-2 text-small">Familiar spaces. Thoughtful care.</p></div>
    </section>
    <section className="mt-12"><div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Start with what you need</p><h2 className="text-h2 font-semibold">Care, one piece at a time.</h2></div><Link className="inline-flex min-h-12 items-center gap-2 text-small text-accent" href="/equipment">Browse equipment<ArrowRight size={18}/></Link></div><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{equipment.map(item => <Link key={item.id} href={`/equipment?category=${encodeURIComponent(item.category)}`} className="overflow-hidden rounded-card border border-border bg-surface"><Image src={`/illustrations/${item.image}.svg`} width={500} height={340} alt={`${item.category} illustration`}/><h3 className="p-4 text-small font-semibold">{item.category}</h3></Link>)}</div></section>
    <section className="mt-12 grid gap-6 rounded-card bg-[#D5E7E3] p-6 md:grid-cols-3 md:p-8">{[{icon: HeartHandshake,title:"Choose with care",text:"Explore equipment types before speaking with a supplier."},{icon: Scan,title:"Picture it at home",text:"Import a 3D model to visualise it in your room with AR."},{icon: Ruler,title:"Measure, then confirm",text:"Check a footprint using measurements you provide."}].map(({icon: Icon,title,text})=><div key={title}><Icon aria-hidden="true" className="mb-4 text-accent"/><h3 className="font-semibold">{title}</h3><p className="mt-2 text-small leading-relaxed text-muted">{text}</p></div>)}</section>
  </>;
}
