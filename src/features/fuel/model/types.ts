export type Phase = 'idle'|'loading'|'unloading';
export type TransferKind = 'load'|'unload';

export interface PlanOption {
 /** 每趟装多少桶。 */
 barrels:number;
 /** 需要的往返趟数。 */
 trips:number;
 /** 到达门前站制动牌时的速度。 */
 arrival:number;
 /** 该载重下的真实制动距离。 */
 brake:number;
 feasible:boolean;
}
