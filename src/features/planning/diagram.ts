import type { Measurements } from "./fit";
/** Drawing extents only: uses the chosen result and never changes fit calculations. */
export function footprintLayout(room: Pick<Measurements,"roomWidth"|"roomDepth"|"clearance">, footprint:{width:number;depth:number}) {
  const {roomWidth:rw,roomDepth:rd,clearance:a}=room;const {width:w,depth:d}=footprint;
  if(![rw,rd,w,d].every(n=>Number.isFinite(n)&&n>0)||!Number.isFinite(a)||a<0)throw new Error("Invalid diagram measurements");
  const x=(rw-w)/2,y=(rd-d)/2;
  const minX=Math.min(0,x-a),minY=Math.min(0,y-a),maxX=Math.max(rw,x+w+a),maxY=Math.max(rd,y+d+a);
  const span=Math.max(maxX-minX,maxY-minY),margin=span*.18,font=span*.045;
  return {rw,rd,w,d,a,x,y,margin,font,grid:span/10,viewBox:[minX-margin,minY-margin,maxX-minX+2*margin,maxY-minY+2*margin].join(" ")};
}
