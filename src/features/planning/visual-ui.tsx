import { ArrowDownUp, ArrowLeftRight, Ruler, Info } from "lucide-react";
import type { ReactNode } from "react";
export function Badge({children}: {children:ReactNode}) { return <span className="badge">{children}</span>; }
export function Metrics({values}: {values: readonly (readonly [string,string])[]}) { const icons=[ArrowLeftRight,ArrowDownUp,Ruler];return <dl className="metrics">{values.map(([label,value],index)=>{const Icon=icons[index%3];return <div key={label}><dt><Icon size={14} aria-hidden="true"/>{label}</dt><dd>{value}</dd></div>;})}</dl>; }
export function Disclosure({title,children,open=false}: {title:string;children:ReactNode;open?:boolean}) { return <details className="disclosure" open={open||undefined}><summary><Info size={16} aria-hidden="true"/>{title}<span aria-hidden="true" className="ml-auto">＋</span></summary><div className="disclosure-body">{children}</div></details>; }
