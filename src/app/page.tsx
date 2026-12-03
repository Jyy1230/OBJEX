import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Scan, Armchair, Ruler } from "lucide-react";
import { primaryActionClass } from "@/components/ui/button";
import { equipment } from "@/features/planning/catalogue";
export default function Home() {
  return <>
    <section className="grid items-center gap-5 md:grid-cols-2 md:gap-10">
      <div className="md:col-start-1 md:row-start-1"><h1 className="max-w-sm text-display font-semibold leading-[1.12] tracking-tight">Make room<br/>for care.</h1><p className="mt-3 text-body text-foreground">Plan care equipment for your home.</p></div>
      <figure className="overflow-hidden rounded-card md:col-start-2 md:row-span-2 md:row-start-1"><Image src="/images/clay-family.webp" alt="Clay illustration of a Malaysian family caregiver sitting with her elderly mother" width={1000} height={667} sizes="(min-width:768px) 50vw, 100vw" priority className="aspect-[3/2] w-full object-cover"/><figcaption className="sr-only">Conceptual brand illustration, not a photograph.</figcaption></figure>
      <Link href="/equipment" className={`${primaryActionClass} relative w-full md:col-start-1 md:row-start-2 md:self-start`}>Start planning<ArrowRight size={20} className="absolute right-4" aria-hidden="true"/></Link>
    </section>
    <section className="mt-7" aria-labelledby="equipment-categories"><div className="mb-4 flex items-center justify-between"><h2 id="equipment-categories" className="text-h3 font-semibold">Explore equipment</h2><Link href="/equipment" className="inline-flex min-h-11 items-center gap-1 text-small text-accent">View all<ArrowRight size={16}/></Link></div><div className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-4">{equipment.map(item=><Link key={item.id} href={`/equipment?category=${encodeURIComponent(item.category)}`}><Image src={`/images/clay-${item.image}.webp`} width={640} height={640} sizes="(min-width:768px) 240px, 45vw" alt={`${item.category} conceptual clay illustration`} style={{backgroundColor:({bed:"#CDDCD1",wheelchair:"#EBD1B7",walker:"#F3EADD",commode:"#F0D2C3"} as Record<string,string>)[item.image]}} className="aspect-[3/2] w-full rounded-control object-contain"/><h3 className="mt-2 text-small font-medium">{item.category}</h3></Link>)}</div></section>
    <section className="mt-7 mb-2 border-t border-border pt-5" aria-labelledby="how-it-works"><h2 id="how-it-works" className="mb-4 text-h3 font-semibold">Plan in three simple steps</h2><ol className="grid grid-cols-3 gap-3">{[{icon:Armchair,title:"Choose equipment",href:"/equipment"},{icon:Scan,title:"View in your room",href:"/import"},{icon:Ruler,title:"Check your space",href:"/space-fit"}].map(({icon:Icon,title,href},index)=><li key={title}><Link href={href} className="flex min-h-24 flex-col items-start gap-3"><span className="flex items-center gap-2"><span className="step-number">{index+1}</span><Icon size={19} className="text-accent" aria-hidden="true"/></span><span className="text-caption font-medium leading-relaxed">{title}</span></Link></li>)}</ol><p className="mt-3 text-caption text-muted">Illustrative equipment · Confirm physical dimensions before checking fit.</p></section>
  </>;
}
