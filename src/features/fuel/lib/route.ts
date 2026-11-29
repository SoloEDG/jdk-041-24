import { Vector } from 'matter-js';
import type { Point, Station, Surface, Track } from '../../../shared/race';

export function segmentLen(track:Track,index:number):number {
 const a=track.marks[index], b=track.marks[(index+1)%track.marks.length];
 return Vector.magnitude(Vector.sub(b,a));
}

export function segmentSurface(track:Track,index:number):Surface {
 return track.gravel.includes(index)?'gravel':'tarmac';
}

export function segmentDirection(track:Track,index:number):Point {
 const a=track.marks[index], b=track.marks[(index+1)%track.marks.length];
 return Vector.normalise(Vector.sub(b,a));
}

export function pointOnSegment(track:Track,seg:number,t:number):Point {
 const a=track.marks[seg], b=track.marks[(seg+1)%track.marks.length];
 return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
}

export function stationPoint(track:Track,station:Station):Point {
 return pointOnSegment(track,station.seg,station.t);
}

/** 制动牌：门前站站心沿行进方向之前 board 像素处。 */
export function boardPoint(track:Track,station:Station):Point {
 const len=segmentLen(track,station.seg);
 return pointOnSegment(track,station.seg,station.t-(station.board??0)/len);
}

export interface Leg { len:number; surface:Surface }

/** 沿行进方向把 (fromSeg,fromT) → (toSeg,toT) 拆成带路面类型的路段。 */
export function routeLegs(track:Track,fromSeg:number,fromT:number,toSeg:number,toT:number):Leg[] {
 const n=track.marks.length;
 const legs:Leg[]=[];
 let seg=fromSeg, t=fromT;
 if(seg===toSeg&&toT>t)return [{len:(toT-t)*segmentLen(track,seg),surface:segmentSurface(track,seg)}];
 for(let steps=0;steps<=n;steps++){
  const len=segmentLen(track,seg);
  if(seg===toSeg){legs.push({len:(toT-t)*len,surface:segmentSurface(track,seg)});break;}
  legs.push({len:(1-t)*len,surface:segmentSurface(track,seg)});
  seg=(seg+1)%n; t=0;
 }
 return legs.filter(l=>l.len>0.01);
}

/** 点相对中心、沿给定方向的横向偏移。 */
export function lateralDistance(point:Point,center:Point,direction:Point):number {
 return Math.abs(Vector.cross(Vector.sub(point,center),direction));
}

export function forwardOffset(point:Point,center:Point,direction:Point):number {
 return Vector.dot(Vector.sub(point,center),direction);
}
