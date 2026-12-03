import { ArrowDownUp, ArrowLeftRight, Ruler, Info, CheckCircle2, AlertTriangle, CircleX, ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
export function Badge({children}: {children:ReactNode}) { return <span className="badge">{children}</span>; }
export function Metrics({values}: {values: readonly (readonly [string,string])[]}) { const icons=[ArrowLeftRight,ArrowDownUp,Ruler];return <dl className="metrics">{values.map(([label,value],index)=>{const Icon=icons[index%3];return <div key={label}><dt><Icon size={14} aria-hidden="true"/>{label}</dt><dd>{value}</dd></div>;})}</dl>; }
export function Disclosure({title,children,open=false}: {title:string;children:ReactNode;open?:boolean}) { return <details className="disclosure" open={open||undefined}><summary><Info size={16} aria-hidden="true"/>{title}<ChevronDown aria-hidden="true" className="disclosure-chevron ml-auto" size={17}/></summary><div className="disclosure-body">{children}</div></details>; }

export function FitStatus({state}: {state:string}) { const Icon=state==="Footprint Fits"?CheckCircle2:state==="Needs Review"?AlertTriangle:CircleX;return <span className="inline-flex items-center gap-2"><Icon size={18} aria-hidden="true"/>{state==="Footprint Fits"?"Footprint fits":state==="Needs Review"?"Review measurements":state==="Does Not Fit"?"Footprint does not fit":state}</span>; }
