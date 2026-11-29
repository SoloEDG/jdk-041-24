import { computed,onMounted,onUnmounted,ref,shallowRef,watch } from 'vue';
import type { Car, Run, Sample, Station } from '../shared/race';
import { tracks,spawn } from '../features/track';
import { drive,useControls } from '../features/drive';
import { surfaceAt } from '../features/surface';
import { maxDuration,sampleInterval } from '../features/timing';
import { ghostAt,readBest,storeBest } from '../features/ghost';
import {
 atStation,advanceTransfer,createFuel,dropBarrel,judgeGate,nearbyDrop,queueLoad,queueUnload,recoverDrop,
} from '../features/fuel/model/engine';
import type { FuelRuntime } from '../features/fuel/model/engine';
import { auditFuel } from '../features/fuel/model/audit';
import { crossGateLine } from '../features/fuel/lib/gate';
import { planFuel } from '../features/fuel/lib/plan';

const RECOVER_RADIUS=24;

export function useRace() {
 const index=ref(0),track=computed(()=>tracks[index.value]);
 const controls=useControls(action=>{
  if(action==='load')doLoad();
  else if(action==='unload')doUnload();
  else if(action==='drop')doDrop();
  else doRecover();
 });
 const car=shallowRef<Car>(spawn(track.value)),next=ref(1),elapsed=ref(0),racing=ref(false),status=ref('');
 const best=shallowRef<Run|null>(readBest(track.value.id)),shown=ref(true);
 const fuel=shallowRef<FuelRuntime>(createFuel(track.value));
 const surface=computed(()=>surfaceAt(track.value,car.value));
 const plan=computed(()=>planFuel(track.value));
 const ghost=computed(()=>shown.value&&elapsed.value>0?ghostAt(best.value,elapsed.value):null);
 const stations=computed(()=>track.value.stations);
 const activeStation=computed(()=>stations.value.find(s=>atStation(track.value,s,car.value))??null);
 const groundDrops=computed(()=>fuel.value.drops.filter(d=>d.recoveredAt===undefined));
 let samples:Sample[]=[], request=0, last=0;

 function reset(i=index.value) {
  index.value=i;car.value=spawn(track.value);next.value=1;elapsed.value=0;racing.value=false;
  status.value='';samples=[];controls.reset();best.value=readBest(track.value.id);
  fuel.value=createFuel(track.value);
 }

 function start() {reset();racing.value=true;samples=[{...car.value,time:0}];}

 /** shallowRef 不会追踪内部字段变更，用 revision 递增后重新赋值。 */
 function bump():void { fuel.value.revision++; fuel.value={...fuel.value}; }

 function doLoad():void {
  const source=activeStation.value;
  if(!racing.value||source?.role!=='source')return;
  if(fuel.value.barrels>=4){status.value='车上已满 4 桶';return;}
  queueLoad(fuel.value,source);bump();
 }

 function doUnload():void {
  const sink=activeStation.value;
  if(!racing.value||sink?.role!=='sink')return;
  queueUnload(fuel.value,sink);bump();
 }

 function doDrop():void {
  if(!racing.value||fuel.value.barrels<=0)return;
  dropBarrel(fuel.value,{x:car.value.x,y:car.value.y},elapsed.value);bump();
 }

 function doRecover():void {
  if(!racing.value)return;
  const drop=nearbyDrop(fuel.value,car.value,RECOVER_RADIUS);
  if(drop){recoverDrop(fuel.value,drop,elapsed.value);bump();}
 }

 /** 门前站：越过制动牌即判定一次；按方向且能停稳才算合格。 */
 function checkGate(before:{x:number;y:number},after:{x:number;y:number}):void {
  const gate=stations.value.find(s=>s.role==='gate');
  const cross=gate?crossGateLine(track.value,gate,before,after):null;
  if(!gate||!cross||!cross.crossed)return;
  // 越过门前线的瞬间读取真实速度：越线越快，制动段里越刹不住。
  judgeGate(track.value,fuel.value,gate,elapsed.value,Math.max(cross.speed,car.value.speed),cross.forward);bump();
 }

 function tick(now:number) {
  const delta=last?Math.min(40,now-last):0;last=now;
  if(racing.value&&delta) {
   const before=car.value;
   car.value=drive(before,controls.state,surface.value,delta/16.667);
   car.value.barrels=fuel.value.barrels;
   elapsed.value+=delta;
   advanceTransfer(track.value,fuel.value,delta,elapsed.value,car.value,car.value.speed);bump();
   car.value.barrels=fuel.value.barrels;
   if(elapsed.value-samples.at(-1)!.time>=sampleInterval)samples.push({...car.value,time:elapsed.value});
   checkGate(before,car.value);
   if(crossedMark(before,car.value)) {
    if(next.value===0) {
     const run={time:elapsed.value,samples:[...samples,{...car.value,time:elapsed.value}],audit:auditFuel(fuel.value,track.value)};
     status.value=run.audit.qualified?'完赛 · 油料资格通过':'完赛 · 油料资格未通过';
     if(run.audit.qualified&&(!best.value||run.time<best.value.time)) {
      best.value=run;status.value=storeBest(track.value.id,run)?'新的个人最佳':'个人最佳未能保存';
     }
     racing.value=false;
    } else next.value=(next.value+1)%track.value.marks.length;
   }
   if(elapsed.value>maxDuration&&racing.value){racing.value=false;status.value='计时结束';}
  }
  request=requestAnimationFrame(tick);
 }

 /** 复用计时模块的过点判定。 */
 function crossedMark(before:{x:number;y:number},after:{x:number;y:number}):boolean {
  const gate=track.value.marks[next.value];
  const origin=track.value.marks[(next.value+track.value.marks.length-1)%track.value.marks.length];
  const dx=gate.x-origin.x, dy=gate.y-origin.y;
  const length=Math.hypot(dx,dy)||1;
  const ux=dx/length, uy=dy/length;
  const from=(before.x-gate.x)*ux+(before.y-gate.y)*uy;
  const to=(after.x-gate.x)*ux+(after.y-gate.y)*uy;
  if(from>=0||to<0)return false;
  const alpha=-from/(to-from);
  const ax=before.x+(after.x-before.x)*alpha, ay=before.y+(after.y-before.y)*alpha;
  return Math.abs((ax-gate.x)*uy-(ay-gate.y)*ux)<=track.value.width;
 }

 watch(track,()=>{reset(index.value);});

 onMounted(()=>{request=requestAnimationFrame(tick);});
 onUnmounted(()=>cancelAnimationFrame(request));
 return {index,track,controls,car,next,elapsed,racing,status,best,shown,surface,ghost,start,reset,
  fuel,plan,activeStation,groundDrops,stations,doLoad,doUnload,doDrop,doRecover,
  loading:computed(()=>fuel.value.phase==='loading'),unloading:computed(()=>fuel.value.phase==='unloading')};
}
