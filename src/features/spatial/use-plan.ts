"use client";
import { useEffect,useState } from "react";
import { emptyPlan,readPlan,persistPlan,PLAN_EVENT } from "./store";
import type { Plan } from "./types";
export function usePlan(){const[plan,setPlan]=useState<Plan>(emptyPlan),[ready,setReady]=useState(false),[warning,setWarning]=useState(""),[saved,setSaved]=useState(0);useEffect(()=>{const restore=()=>{setPlan(readPlan());setReady(true);};const t=setTimeout(restore,0);window.addEventListener('storage',restore);window.addEventListener(PLAN_EVENT,restore);return()=>{clearTimeout(t);window.removeEventListener('storage',restore);window.removeEventListener(PLAN_EVENT,restore);};},[]);
 function update(next:Plan){try{persistPlan(next);setPlan(next);setWarning("");setSaved(x=>x+1);window.dispatchEvent(new Event(PLAN_EVENT));return true;}catch(e){setWarning(e instanceof Error?e.message:"Plan could not be saved.");return false;}}
 return {plan,ready,warning,saved,update};}
