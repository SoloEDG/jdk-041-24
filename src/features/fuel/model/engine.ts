import type { Point, RunDrop, RunLog, Station, Track } from '../../../shared/race';
import { MAX_BARRELS } from '../../../shared/cargo';
import { GATE, brakingDistance } from '../lib/gate';
import { lateralDistance, segmentDirection, segmentSurface, stationPoint } from '../lib/route';
import type { Phase, TransferKind } from './types';

export interface FuelRuntime {
 /** 车上实际桶数，直接决定车重与制动/轮胎响应。 */
 barrels:number;
 onboard:{ id:number; origin:string }[];
 /** 途中放下的油桶，占据真实坐标。 */
 drops:RunDrop[];
 stock:Record<string,number>;
 delivered:Record<string,number>;
 log:RunLog[];
 /** 每次载重变化及其生效时刻。 */
 loadChanges:{ time:number; barrels:number }[];
 /** 搬运状态：idle / loading / unloading。 */
 phase:Phase;
 kind:TransferKind|null;
 stationId:string|null;
 /** 本批还要搬几桶、已经搬了几桶、当前这桶已等待的毫秒。 */
 pending:number;
 done:number;
 waited:number;
 /** 门前资格：null=未经过，true=保留，false=已损害。 */
 gateQualified:boolean|null;
 gateReason:string;
 /** 每次门前评估：时间、载重、制动牌速度、所需制动距离、可用长度、结论。 */
 gateChecks:{ time:number; barrels:number; entrySpeed:number; braking:number; available:number; ok:boolean }[];
 nextId:number;
 /** 每次状态变更自增，供外部 shallowRef 触发重渲染。 */
 revision:number;
}

export function createFuel(track:Track):FuelRuntime {
 const stock:Record<string,number>={}, delivered:Record<string,number>={};
 for(const s of track.stations){
  if(s.role==='source')stock[s.id]=s.stock??MAX_BARRELS;
  if(s.role==='sink')delivered[s.id]=0;
 }
 return {barrels:0,onboard:[],drops:[],stock,delivered,log:[],loadChanges:[{time:0,barrels:0}],
  phase:'idle',kind:null,stationId:null,pending:0,done:0,waited:0,
  gateQualified:null,gateReason:'',gateChecks:[],nextId:1,revision:0};
}

/** 站点停靠圈：横向与纵向都落在 bay 内。 */
export function atStation(track:Track,station:Station,point:Point):boolean {
 const center=stationPoint(track,station);
 const dir=segmentDirection(track,station.seg);
 const lateral=lateralDistance(point,center,dir);
 const along=Math.abs((point.x-center.x)*dir.x+(point.y-center.y)*dir.y);
 return lateral<=station.bay&&along<=station.bay;
}

export function noteLoad(fuel:FuelRuntime,time:number,barrels:number):void {
 const last=fuel.loadChanges.at(-1);
 if(last&&last.barrels===barrels&&Math.abs(last.time-time)<1e-6)return;
 fuel.loadChanges.push({time,barrels});
}

export interface GateVerdict {
 ok:boolean;
 armed:boolean;
 braking:number;
 available:number;
 reason:string;
}

/**
 * 门前判定：必须按要求方向、以足够速度越过制动牌（armSpeed 门槛），
 * 并且该载重能在「门前制动段 + 停靠圈」内停稳。
 * 任一不满足即损害资格：提前刹停再蹭过去、或满载冲线都算不合格。
 */
export function gateVerdict(track:Track,gate:Station,barrels:number,boardSpeed:number,forward:boolean):GateVerdict {
 const available=(gate.board??0)+gate.bay;
 const braking=brakingDistance(boardSpeed,segmentSurface(track,gate.seg),barrels);
 const armed=forward&&boardSpeed>=(gate.arm??GATE.armSpeed);
 const stops=braking<=available;
 const ok=armed&&stops;
 const reason=ok?'':[
  !forward?'反向越过制动牌，未按要求方向进站':'',
  forward&&boardSpeed<(gate.arm??GATE.armSpeed)?`越牌速度 ${boardSpeed.toFixed(2)} 低于 ${(gate.arm??GATE.armSpeed).toFixed(1)}，属于提前刹停再蹭线`:'',
  stops?'':`${barrels} 桶从 ${boardSpeed.toFixed(2)} 起制动需 ${Math.round(braking)}px，门前可用 ${available}px（制动段 ${gate.board??0} + 停靠圈 ${gate.bay}）`,
 ].filter(Boolean).join('；');
 return {ok,armed,braking,available,reason};
}

/** 记录并判定一次门前越牌；返回本次是否合格。 */
export function judgeGate(track:Track,fuel:FuelRuntime,gate:Station,time:number,boardSpeed:number,forward:boolean):GateVerdict {
 const verdict=gateVerdict(track,gate,fuel.barrels,boardSpeed,forward);
 fuel.gateChecks.push({time,barrels:fuel.barrels,entrySpeed:boardSpeed,braking:verdict.braking,available:verdict.available,ok:verdict.ok});
 if(fuel.gateQualified===null)fuel.gateQualified=verdict.ok;
 else fuel.gateQualified=fuel.gateQualified&&verdict.ok;
 if(!verdict.ok)fuel.gateReason=verdict.reason;
 fuel.log.push({time,kind:'gate',stationId:gate.id,barrels:fuel.barrels,outcome:verdict.ok?'pass':(forward?'overshoot':'direction'),
  text:`${gate.name}：${fuel.barrels} 桶、越牌速度 ${boardSpeed.toFixed(2)}，需制动 ${Math.round(verdict.braking)}px / 可用 ${verdict.available}px，${verdict.ok?'合格':'未通过'}`});
 return verdict;
}

export function failGateDirection(fuel:FuelRuntime,gate:Station,time:number,text:string):void {
 fuel.gateQualified=false;
 fuel.gateReason=text;
 fuel.log.push({time,kind:'gate',stationId:gate.id,barrels:fuel.barrels,outcome:'direction',text});
}

/** 开始（或追加）一次装油：只排队，重量在每桶搬完后才生效。 */
export function queueLoad(fuel:FuelRuntime,source:Station):boolean {
 if(fuel.kind!=='load'&&fuel.pending>0)return false;
 const room=MAX_BARRELS-fuel.barrels-fuel.pending;
 const available=(fuel.stock[source.id]??0)-0;
 if(room<=0||available<=0)return false;
 if(fuel.kind!=='load'||fuel.stationId!==source.id){
  fuel.kind='load';fuel.stationId=source.id;fuel.phase='loading';fuel.done=0;fuel.waited=0;fuel.pending=0;
 }
 fuel.pending+=1;
 return true;
}

/** 开始（或追加）一次卸油。 */
export function queueUnload(fuel:FuelRuntime,sink:Station):boolean {
 if(fuel.kind!=='unload'&&fuel.pending>0)return false;
 const remaining=(sink.demand??MAX_BARRELS)-(fuel.delivered[sink.id]??0);
 const available=fuel.barrels-fuel.pending;
 if(remaining<=0||available<=0)return false;
 if(fuel.kind!=='unload'||fuel.stationId!==sink.id){
  fuel.kind='unload';fuel.stationId=sink.id;fuel.phase='unloading';fuel.done=0;fuel.waited=0;fuel.pending=0;
 }
 fuel.pending+=1;
 return true;
}

/** 取消尚未搬完的批次；已经搬完的桶保留。 */
export function cancelTransfer(fuel:FuelRuntime):void {
 fuel.pending=0;fuel.phase='idle';fuel.kind=null;fuel.stationId=null;fuel.done=0;fuel.waited=0;
}

export interface TransferDone { count:number; kind:TransferKind; stationId:string }

/**
 * 推进搬运计时：每一桶耗时 TRANSFER_MS，搬完才改变车重。
 * 停稳在站内才累计等待；仍在站内但没停稳则暂停计时；
 * 驶出停靠圈即取消剩余批次，只保留已经搬完的桶。
 */
export function advanceTransfer(track:Track,fuel:FuelRuntime,delta:number,time:number,car:Point,speed:number):TransferDone|null {
 if(fuel.phase==='idle'||fuel.kind===null||fuel.stationId===null)return null;
 const station=track.stations.find(s=>s.id===fuel.stationId);
 if(!station){cancelTransfer(fuel);return null;}
 if(!atStation(track,station,car)){cancelTransfer(fuel);return null;}
 if(speed>GATE.stopSpeed)return null;
 const kind=fuel.kind, stationId=station.id;
 fuel.waited+=delta;
 let completed=0;
 while(fuel.pending>0&&fuel.waited>=GATE.transferMs){
  fuel.waited-=GATE.transferMs;
  fuel.pending-=1;
  if(kind==='load'){
   const stock=fuel.stock[station.id]??0;
   if(stock<=0||fuel.barrels>=MAX_BARRELS)break;
   fuel.stock[station.id]=stock-1;
   fuel.onboard.push({id:fuel.nextId++,origin:station.id});
   fuel.barrels+=1;
  }else{
   const demand=station.demand??MAX_BARRELS;
   if(fuel.barrels<=0||(fuel.delivered[station.id]??0)>=demand)break;
   fuel.onboard.pop();
   fuel.barrels-=1;
   fuel.delivered[station.id]=(fuel.delivered[station.id]??0)+1;
  }
  fuel.done+=1;
  completed+=1;
  noteLoad(fuel,time,fuel.barrels);
  fuel.log.push({
   time,kind:kind==='load'?'pickup':'deliver',stationId:station.id,barrels:fuel.barrels,
   text:kind==='load'
    ?`${station.name}：搬上 1 桶，车上 ${fuel.barrels} 桶（耗时 ${GATE.transferMs}ms）`
    :`${station.name}：搬下 1 桶，车上 ${fuel.barrels} 桶（耗时 ${GATE.transferMs}ms）`,
  });
 }
 if(fuel.pending<=0)cancelTransfer(fuel);
 return completed?{count:completed,kind,stationId}:null;
}

/** 途中放桶：立刻从车上卸下，桶占据当前位置。 */
export function dropBarrel(fuel:FuelRuntime,point:Point,time:number):RunDrop|null {
 if(fuel.barrels<=0)return null;
 if(fuel.pending>0)cancelTransfer(fuel);
 const drop:RunDrop={id:fuel.nextId++,x:point.x,y:point.y,time};
 fuel.drops.push(drop);
 fuel.onboard.pop();
 fuel.barrels-=1;
 noteLoad(fuel,time,fuel.barrels);
 fuel.log.push({time,kind:'drop',x:point.x,y:point.y,barrels:fuel.barrels,text:`放下油桶 #${drop.id}（${Math.round(point.x)},${Math.round(point.y)}）`});
 return drop;
}

/** 回收身边的油桶。 */
export function recoverDrop(fuel:FuelRuntime,drop:RunDrop,time:number):boolean {
 if(fuel.barrels>=MAX_BARRELS||drop.recoveredAt!==undefined)return false;
 drop.recoveredAt=time;
 fuel.onboard.push({id:drop.id,origin:'drop'});
 fuel.barrels+=1;
 noteLoad(fuel,time,fuel.barrels);
 fuel.log.push({time,kind:'recover',x:drop.x,y:drop.y,barrels:fuel.barrels,text:`回收油桶 #${drop.id}（${Math.round(drop.x)},${Math.round(drop.y)}）`});
 return true;
}

/** 找出离车最近、还能回收的油桶。 */
export function nearbyDrop(fuel:FuelRuntime,point:Point,radius:number):RunDrop|null {
 let best:RunDrop|null=null, bestDist=radius;
 for(const drop of fuel.drops){
  if(drop.recoveredAt!==undefined)continue;
  const dist=Math.hypot(drop.x-point.x,drop.y-point.y);
  if(dist<bestDist){best=drop;bestDist=dist;}
 }
 return best;
}

export function pendingTransfer(fuel:FuelRuntime):boolean {
 return fuel.phase!=='idle'&&fuel.pending>0;
}
