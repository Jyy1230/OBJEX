import { equipment, legacyEquipment, retiredEquipment, findEquipment } from "../planning/catalogue";
import { blankAllowances, equipmentCategories, type Plan, type CustomEquipment, type SpatialMeasurements } from "./types";
export const PLAN_KEY="ruang:plan:v1";
export const PLAN_EVENT="ruang-plan-updated";
export const emptyPlan=():Plan=>({version:2,selected:[],measurements:{},checklist:[],customEquipment:{},doorways:{},optional:{},preparation:{}});
export const customId=(id:unknown):id is string=>typeof id==="string"&&/^user-[a-f0-9-]{36}$/i.test(id);
export const validId=(id:unknown):id is string=>typeof id==="string"&&(id==="custom"||Boolean(findEquipment(id))||customId(id));
const object=(v:unknown):v is Record<string,unknown>=>Boolean(v)&&typeof v==="object"&&!Array.isArray(v);
export function migratePlan(raw:unknown):Plan {
 if(!object(raw))return emptyPlan();
 const base=emptyPlan(); const customs:Record<string,CustomEquipment>={};
 if(object(raw.customEquipment))for(const [id,value]of Object.entries(raw.customEquipment)){if(customId(id)&&object(value)&&typeof value.name==="string"&&equipmentCategories.includes(value.category as CustomEquipment["category"]))customs[id]={...value,id,name:value.name.slice(0,120),category:value.category as CustomEquipment["category"],referenceImage:typeof value.referenceImage==="string"&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value.referenceImage)&&value.referenceImage.length<=120000?value.referenceImage:undefined,supplier:typeof value.supplier==="string"?value.supplier.slice(0,200):undefined,notes:typeof value.notes==="string"?value.notes.slice(0,2000):undefined};}
 const known=(id:unknown):id is string=>validId(id)&&(!customId(id)||Boolean(customs[id]));
 const measurements:Record<string,SpatialMeasurements>={};if(object(raw.measurements))for(const[id,value]of Object.entries(raw.measurements)){if(known(id)&&object(value)){const m={...value} as SpatialMeasurements;if(!m.mode){m.mode=typeof m.clearance==="number"&&m.clearance>0?"advanced":"basic";if(m.mode==="advanced"){const a=blankAllowances();for(const s of Object.keys(a) as (keyof typeof a)[])a[s].value=m.clearance;m.allowances=a;m.allowancesConfirmed=false;}}measurements[id]=m;}}
 return {...raw,...base,version:2,customEquipment:customs,measurements,selected:Array.isArray(raw.selected)?[...new Set(raw.selected.filter(known))]:[],checklist:Array.isArray(raw.checklist)?raw.checklist.filter((x):x is string=>typeof x==="string"):[],preferred:known(raw.preferred)?raw.preferred:undefined,doorways:object(raw.doorways)?raw.doorways as Plan["doorways"]:{},optional:object(raw.optional)?raw.optional as Plan["optional"]:{},preparation:object(raw.preparation)?raw.preparation as Plan["preparation"]:{},scenario:object(raw.scenario)?raw.scenario as SpatialMeasurements:undefined};
}
export function readPlan():Plan {try{return migratePlan(JSON.parse(localStorage.getItem(PLAN_KEY)??"null"));}catch{return emptyPlan();}}
export function persistPlan(plan:Plan,storage:Pick<Storage,"setItem">=localStorage){const json=JSON.stringify(plan);if(new Blob([json]).size>2_000_000)throw new Error("This plan is too large to save. Remove optional reference images and try again.");try{storage.setItem(PLAN_KEY,json);}catch{throw new Error("Browser storage is full or unavailable. Remove optional reference images, free storage, or download your summary. Your previous saved plan is unchanged. Keep forms open to retain unsaved inputs.");}}
export function resolveEquipment(plan:Plan,id:string){const item=findEquipment(id);if(item)return {...item,custom:false as const,referenceImage:undefined,supplier:item.research?.supplier,notes:undefined};const custom=plan.customEquipment[id];if(custom)return {...custom,custom:true as const,description:"Your equipment details; not independently verified."};if(id==="custom")return {id,name:"Custom equipment",category:"Other" as const,custom:true as const,description:"Legacy custom equipment",referenceImage:undefined,supplier:undefined,notes:undefined};return undefined;}
/** New choices exclude retired predefined products; saved history stays resolvable separately. */
export function selectableEquipment(plan:Plan){return [...equipment.map(item=>resolveEquipment(plan,item.id)!),...Object.keys(plan.customEquipment).map(id=>resolveEquipment(plan,id)!)];}
export function allEquipment(plan:Plan){return [...selectableEquipment(plan),...[...legacyEquipment,...retiredEquipment].filter(item=>plan.selected.includes(item.id)||plan.preferred===item.id||Boolean(plan.measurements[item.id])||Boolean(plan.doorways[item.id])).map(item=>resolveEquipment(plan,item.id)!)];}
export function saveCustom(plan:Plan,item:CustomEquipment,m:SpatialMeasurements):Plan {if(!customId(item.id)||!item.name.trim()||!equipmentCategories.includes(item.category))throw new Error("Enter a name and valid equipment category.");for(const value of [m.width,m.depth])if(typeof value!=="number"||!Number.isFinite(value)||value<=0||value>10000)throw new Error("Enter physical width and depth between 0 and 10,000 cm.");if(m.height!==undefined&&(!Number.isFinite(m.height)||m.height<=0||m.height>10000))throw new Error("Enter a valid optional height.");if(item.referenceImage&&(!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(item.referenceImage)||item.referenceImage.length>120000))throw new Error("Use an optimised reference image up to 90KB.");return {...plan,customEquipment:{...plan.customEquipment,[item.id]:{...item,name:item.name.trim()}},measurements:{...plan.measurements,[item.id]:{...plan.measurements[item.id],...m}},selected:plan.selected.includes(item.id)?plan.selected:[...plan.selected,item.id]};}
export function removeCustom(plan:Plan,id:string):Plan {if(!plan.customEquipment[id])return plan;const copy=structuredClone(plan);delete copy.customEquipment[id];delete copy.measurements[id];delete copy.doorways[id];delete copy.optional[id];delete copy.preparation[id];copy.selected=copy.selected.filter(x=>x!==id);if(copy.preferred===id)delete copy.preferred;return copy;}

/** Clear planning records only after UI confirmation; custom definitions/sizes are opt-in. */
export function resetSavedPlan(plan: Plan, includeCustom = false): Plan {
 const next = emptyPlan();
 if (!includeCustom) {
  next.customEquipment = plan.customEquipment;
  for (const id of Object.keys(plan.customEquipment)) {
   if (plan.measurements[id]) next.measurements[id] = plan.measurements[id];
   if (plan.doorways[id]) next.doorways[id] = plan.doorways[id];
  }
 }
 return next;
}
