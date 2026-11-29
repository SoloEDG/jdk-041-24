import type { RunAudit, Track } from '../../../shared/race';
import type { FuelRuntime } from './engine';

/** 收尾时把油料运行状态固化成可复盘的记录。 */
export function auditFuel(fuel:FuelRuntime,track:Track):RunAudit {
 const demand:Record<string,number>={};
 for(const s of track.stations)if(s.role==='sink')demand[s.id]=s.demand??0;
 const sinks=track.stations.filter(s=>s.role==='sink');
 const full=sinks.every(s=>(fuel.delivered[s.id]??0)>=(s.demand??0));
 const qualified=fuel.gateQualified===true&&full;
 let reason:string;
 if(fuel.gateQualified===null)reason='未经过门前站，无法判定进站资格';
 else if(fuel.gateQualified===false)reason='门前资格受损：'+fuel.gateReason;
 else if(!full)reason='门前资格保留，但交付量未达需求';
 else reason='门前资格保留，油料足额送达';
 return {qualified,reason,log:fuel.log.map(l=>({...l})),drops:fuel.drops.map(d=>({...d})),
  loadChanges:fuel.loadChanges.map(l=>({...l})),delivered:{...fuel.delivered},demand,onboard:fuel.barrels};
}
