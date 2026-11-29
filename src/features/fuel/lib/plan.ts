import type { Station, Track } from '../../../shared/race';
import { MAX_BARRELS } from '../../../shared/cargo';
import { probeGate, runUpDistance } from './gate';
import type { PlanOption } from '../model/types';

export interface FuelPlan {
 source:Station;
 gate:Station;
 sink:Station;
 demand:number;
 stock:number;
 runUp:number;
 options:PlanOption[];
 /** 可行的最少往返方案；没有可行方案时为 null。 */
 choice:PlanOption|null;
}

/** 在给定赛道地形与载重响应下，规划按真实路线可执行的油量方案。 */
export function planFuel(track:Track):FuelPlan|null {
 const source=track.stations.find(s=>s.role==='source');
 const gate=track.stations.find(s=>s.role==='gate');
 const sink=track.stations.find(s=>s.role==='sink');
 if(!source||!gate||!sink)return null;
 const demand=sink.demand??MAX_BARRELS;
 const stock=source.stock??MAX_BARRELS;
 const runUp=runUpDistance(track,source,gate);
 const options:PlanOption[]=[];
 for(let barrels=1;barrels<=Math.min(MAX_BARRELS,stock);barrels++){
  const probe=probeGate(track,source,gate,barrels);
  const trips=Math.ceil(demand/barrels);
  options.push({barrels,trips,arrival:probe.boardSpeed,brake:probe.braking,feasible:probe.reachable&&probe.armed});
 }
 const feasible=options.filter(o=>o.feasible);
 // 往返最省的方案优先；同趟数时选装得多的，少跑空趟。
 const choice=feasible.length?feasible.slice().sort((a,b)=>a.trips-b.trips||b.barrels-a.barrels)[0]:null;
 return {source,gate,sink,demand,stock,runUp,options,choice};
}
