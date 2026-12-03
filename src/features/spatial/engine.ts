import { checkFit } from "../planning/fit";
import { blankAllowances, sides, type Allowances, type SpatialMeasurements, type DoorwayInput } from "./types";
const positive=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n)&&n>0&&n<=10000;
const cm=(n:number)=>Number(n.toPrecision(14));
const unused=(n:number)=>Math.abs(n)<1e-7?0:cm(n);
const nonnegative=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=10000;
/** Sides are equipment-relative: front is the bottom at 0°. Rotate clockwise, including purpose labels. */
export function rotateAllowances(a:Allowances):Allowances {return {left:{...a.front},right:{...a.rear},front:{...a.right},rear:{...a.left}};}
export function assessPlanning(m:SpatialMeasurements) {
 if(m.confirmed!==true)throw new Error("Confirm physical equipment width and depth before checking fit.");
 if(![m.width,m.depth,m.roomWidth,m.roomDepth].every(positive))throw new Error("Enter valid equipment and floor dimensions in cm (greater than 0, up to 10,000).");
 if(m.height!==undefined&&!positive(m.height))throw new Error("Enter a valid optional physical height.");
 if(m.orientation&&!['auto','original','rotated'].includes(m.orientation))throw new Error("Choose a valid orientation.");
 const advanced=m.mode==="advanced"; const a=m.allowances??blankAllowances();
 if(advanced&&sides.some(side=>a[side]?.value!==undefined&&!nonnegative(a[side].value)))throw new Error("Allowances must be finite numbers from 0 to 10,000 cm.");
 const reviewed=!advanced||(m.allowancesConfirmed===true&&sides.every(side=>nonnegative(a[side]?.value)));
 const evaluate=(rotated:boolean)=>{
  const width=rotated?m.depth!:m.width!,depth=rotated?m.width!:m.depth!;
  const mapped=rotated?rotateAllowances(a):a;
  const values=Object.fromEntries(sides.map(s=>[s,advanced&&nonnegative(mapped[s]?.value)?mapped[s].value:0])) as Record<typeof sides[number],number>;
  const requiredWidth=cm(width+values.left+values.right),requiredDepth=cm(depth+values.front+values.rear);
  const footprint=checkFit({width,depth,roomWidth:m.roomWidth!,roomDepth:m.roomDepth!,clearance:0});
  const allowanceFit=advanced&&reviewed?requiredWidth<=m.roomWidth!+1e-7&&requiredDepth<=m.roomDepth!+1e-7:null;
  return {orientation:rotated?"rotated" as const:"original" as const,width,depth,mapped,values,requiredWidth,requiredDepth,footprintFits:footprint.state==="Footprint Fits",allowanceFits:allowanceFit,unusedWidth:unused(m.roomWidth!-requiredWidth),unusedDepth:unused(m.roomDepth!-requiredDepth),footprintUnusedWidth:m.roomWidth!-width,footprintUnusedDepth:m.roomDepth!-depth};
 };
 const original=evaluate(false),rotated=evaluate(true); const rank=(x:typeof original)=>x.footprintFits?(advanced&&reviewed?(x.allowanceFits?2:1):2):0;
 const selected=m.orientation==="original"?original:m.orientation==="rotated"?rotated:rank(rotated)>rank(original)?rotated:original;
 const status=!selected.footprintFits?"Footprint does not fit":advanced&&!reviewed?"Review allowances":advanced&&!selected.allowanceFits?"Requires more space":"Matches your space criteria";
 return {...selected,advanced,reviewed,status,original,rotated};
}
export function safePlanning(m:SpatialMeasurements|undefined) {try{return m?assessPlanning(m):null;}catch{return null;}}
export function checkDoorway(input:DoorwayInput|undefined) {
 if(!input||!positive(input.doorwayWidth)||!positive(input.transportWidth)||!['assembled','folded','disassembled','custom'].includes(input.configuration??"")||input.confirmed!==true||!nonnegative(input.extra??0))return {state:"Measurements required" as const,required:null,remaining:null};
 const required=input.transportWidth+(input.extra??0),raw=input.doorwayWidth-required,remaining=Math.abs(raw)<1e-7?0:raw;
 return {state:remaining>0?"Width fits" as const:remaining===0?"No spare width" as const:"Width does not fit" as const,required,remaining};
}
export function compareSpatial(options:{id:string;category:string;measurements:SpatialMeasurements;doorway?:DoorwayInput}[],scenario:SpatialMeasurements) {
 const sameCategory=options.length>1&&options.every(x=>x.category===options[0].category);
 const rows=options.map(option=>{const m={...option.measurements,roomWidth:scenario.roomWidth,roomDepth:scenario.roomDepth,mode:scenario.mode,allowances:scenario.allowances,allowancesConfirmed:scenario.allowancesConfirmed,orientation:scenario.orientation};const space=safePlanning(m);const doorInput=option.doorway?{...option.doorway,...(scenario.comparisonDoorwayWidth!==undefined?{doorwayWidth:scenario.comparisonDoorwayWidth,extra:scenario.comparisonDoorwayExtra??0}:{})}:undefined;const doorway=checkDoorway(doorInput);return {...option,doorInput,space,doorway,matches:Boolean(space?.footprintFits&&(!space.advanced||space.allowanceFits===true)),missing:[...(!space?["Confirm equipment and room measurements"]:space.advanced&&!space.reviewed?["Confirm all four selected allowances"]:[]),...(doorway.state==="Measurements required"?["Doorway not assessed"]:[])]};});
 // Doorways are supplementary unless both options have comparable doorway criteria.
 const doorwayComparable=rows.length>1&&rows.every(x=>x.doorway.remaining!==null)&&rows.every(x=>x.doorInput?.doorwayWidth===rows[0].doorInput?.doorwayWidth&&(x.doorInput?.extra??0)===(rows[0].doorInput?.extra??0));
 const doorwayCriteriaValid=(scenario.comparisonDoorwayWidth===undefined||positive(scenario.comparisonDoorwayWidth))&&(scenario.comparisonDoorwayExtra===undefined||nonnegative(scenario.comparisonDoorwayExtra))&&(scenario.comparisonDoorwayExtra===undefined||scenario.comparisonDoorwayWidth!==undefined);
 const categoryComparable=sameCategory&&options[0].category!=="Other";
 const definitive=categoryComparable&&doorwayCriteriaValid&&(scenario.comparisonDoorwayWidth===undefined||doorwayComparable)&&rows.every(x=>x.space&&(!x.space.advanced||x.space.reviewed));
 const matching=definitive?rows.filter(x=>x.matches&&(!doorwayComparable||x.doorway.remaining!>=0)):[];
 const preferred=matching.length===1?matching[0].id:null;
 return {sameCategory,definitive,rows,preferred,doorwayComparable,explanation:!sameCategory?"Choose options in the same equipment category.":!categoryComparable?"Other is too broad for a definitive ranking. Compare measurements manually or choose a specific shared category.":!doorwayCriteriaValid?"Check the shared doorway width and extra allowance.":!definitive?"Measurements needed. Confirm equipment dimensions and shared planning criteria.":matching.length===rows.length?"Tie: both options match your spatial criteria. Smaller equipment is not automatically better.":matching.length===1?"One option matches your selected room and allowance criteria. This is a spatial comparison only.":"Neither option matches all selected space criteria. Review dimensions or your available space."};
}
