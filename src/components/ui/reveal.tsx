"use client";
import { useEffect, useRef, type ReactNode, type CSSProperties } from "react";
/** Contents stay visible without JS/observer/reduced-motion. No geometry or AR container is transformed. */
export function Reveal({children,delay=0}: {children:ReactNode;delay?:number}) {
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{const element=ref.current;if(!element||!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){element.classList.add('reveal-once');observer.disconnect();}},{threshold:.12});observer.observe(element);return()=>observer.disconnect();
  },[]);
  return <div ref={ref} className="h-full" style={{"--reveal-delay":`${delay}ms`} as CSSProperties}>{children}</div>;
}
