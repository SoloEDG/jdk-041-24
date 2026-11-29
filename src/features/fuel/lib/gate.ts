import type { Point, Station, Surface, Track } from '../../../shared/race';
import { loadFactors } from '../../../shared/cargo';
import { traction } from '../../surface/model/traction';
import { boardPoint, routeLegs, segmentDirection, segmentLen, segmentSurface, stationPoint } from './route';

export const GATE = {
 /** 越制动牌所需的最低速度：低于此值说明是提前刹停再蹭过去，不算按方向进站。 */
 armSpeed: 3.0,
 /** 速度低于此值视为已经停稳。 */
 stopSpeed: 0.25,
 /** 搬运一桶油所需的真实时间（毫秒）。 */
 transferMs: 700,
 maxFrames: 8000,
};

/** 只推进速度的一帧；与 drive() 共用同一套载重规则。 */
export function velocityStep(speed:number,throttle:boolean,brake:boolean,surface:Surface,barrels:number):number {
 const {grip,limit,drag}=traction[surface];
 const f=loadFactors(barrels);
 const speed0=speed+(throttle?.11*f.accel:0);
 return Math.max(0,Math.min(limit,(speed0-(brake?.22*grip*f.brake:0))*drag));
}

/** 沿路段全油门加速，返回末端速度。 */
export function speedAlong(legs:{len:number; surface:Surface}[],barrels:number):number {
 let speed=0;
 for(const leg of legs){
  let travelled=0, guard=0;
  while(travelled<leg.len&&guard++<GATE.maxFrames){
   speed=velocityStep(speed,true,false,leg.surface,barrels);
   travelled+=speed;
  }
 }
 return speed;
}

/** 从给定速度全制动到停所需的路程。 */
export function brakingDistance(speed0:number,surface:Surface,barrels:number):number {
 let speed=speed0, travelled=0, guard=0;
 while(speed>1e-4&&guard++<GATE.maxFrames){
  speed=velocityStep(speed,false,true,surface,barrels);
  travelled+=speed;
 }
 return travelled;
}

export interface GateProbe {
 /** 越过制动牌时的速度（决定是否按要求方向进站）。 */
 boardSpeed:number;
 /** 该载重从越牌速度起，全制动停稳所需的距离。 */
 braking:number;
 /** 门前制动段 + 停靠圈的总可用长度。 */
 available:number;
 reachable:boolean;
 armed:boolean;
}

/**
 * 按真实路线复算门前资格：从站 A 冲到制动牌，全制动时是否能在
 * “门前制动段 + 停靠圈”里停稳。载重越大，制动距离越长，越难通过。
 */
export function probeGate(track:Track,from:Station,gate:Station,barrels:number):GateProbe {
 const gateLen=segmentLen(track,gate.seg);
 const legs=routeLegs(track,from.seg,from.t,gate.seg,gate.t-(gate.board??0)/gateLen);
 const surface=segmentSurface(track,gate.seg);
 const boardSpeed=speedAlong(legs,barrels);
 const braking=brakingDistance(boardSpeed,surface,barrels);
 const available=(gate.board??0)+gate.bay;
 const reachable=braking<=available;
 const armed=boardSpeed>=(gate.arm??GATE.armSpeed);
 return {boardSpeed,braking,available,reachable,armed};
}

export function runUpDistance(track:Track,from:Station,gate:Station):number {
 const gateLen=segmentLen(track,gate.seg);
 return routeLegs(track,from.seg,from.t,gate.seg,gate.t-(gate.board??0)/gateLen)
  .reduce((sum,leg)=>sum+leg.len,0);
}

export interface LineCross {
 crossed:boolean;
 /** 是否沿行进方向越线。 */
 forward:boolean;
 /** 越线速度。 */
 speed:number;
}

export interface LineCross {
 crossed:boolean;
 /** 是否沿行进方向越线。 */
 forward:boolean;
 /** 越线速度。 */
 speed:number;
}

/** 车辆这一帧是否越过制动牌，以及越线方向与速度。 */
export function crossGateLine(track:Track,gate:Station,before:Point,after:Point):LineCross {
 const line=boardPoint(track,gate);
 const dir=segmentDirection(track,gate.seg);
 const from=(before.x-line.x)*dir.x+(before.y-line.y)*dir.y;
 const to=(after.x-line.x)*dir.x+(after.y-line.y)*dir.y;
 const speed=Math.hypot(after.x-before.x,after.y-before.y);
 if(from<0&&to>=0)return {crossed:true,forward:true,speed};
 if(from>=0&&to<0)return {crossed:true,forward:false,speed};
 return {crossed:false,forward:false,speed:0};
}
