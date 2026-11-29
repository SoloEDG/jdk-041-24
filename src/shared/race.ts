export interface Point { x:number; y:number }

/** 站点角色：装油、门前登记、交付。 */
export type StationRole = 'source'|'gate'|'sink';

export interface Station {
 id:string;
 name:string;
 role:StationRole;
 /** 所在赛道段与段内位置（0..1，沿行进方向）。 */
 seg:number;
 t:number;
 /** 停靠区半径（像素）。 */
 bay:number;
 /** 门前站：制动牌到站心的距离（像素），即可用的全部制动段。 */
 board?:number;
 /** 门前站：越过制动牌所需的最低进站速度。 */
 arm?:number;
 /** 门前站：越线判定宽度（像素）。 */
 span?:number;
 /** 取油站库存（桶）。 */
 stock?:number;
 /** 交付站需求（桶）。 */
 demand?:number;
}

export interface Track { id:string; name:string; marks:Point[]; width:number; gravel:number[]; stations:Station[] }
export interface Car extends Point { angle:number; speed:number; barrels?:number }
export interface Sample extends Car { time:number }

export type LogKind = 'pickup'|'deliver'|'drop'|'recover'|'gate';

export interface RunLog {
 time:number;
 kind:LogKind;
 stationId?:string;
 text:string;
 x?:number;
 y?:number;
 barrels:number;
 outcome?:'pass'|'overshoot'|'direction';
}

export interface RunDrop { id:number; x:number; y:number; time:number; stationId?:string; recoveredAt?:number }
export interface LoadChange { time:number; barrels:number }

/** 完赛时可复盘的油料记录：取送顺序、油桶去向、各载重生效时刻。 */
export interface RunAudit {
 qualified:boolean;
 reason:string;
 log:RunLog[];
 drops:RunDrop[];
 loadChanges:LoadChange[];
 delivered:Record<string,number>;
 demand:Record<string,number>;
 onboard:number;
}

export interface Run { time:number; samples:Sample[]; audit?:RunAudit }
export type Surface = 'tarmac'|'gravel'|'grass';
export interface Controls { throttle:boolean; brake:boolean; left:boolean; right:boolean }
