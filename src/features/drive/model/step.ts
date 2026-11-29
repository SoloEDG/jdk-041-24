import { Vector } from 'matter-js';
import type { Car, Controls, Surface } from '../../../shared/race';
import { loadFactors } from '../../../shared/cargo';
import { traction } from '../../surface';

export function drive(car:Car,input:Controls,surface:Surface,step=1):Car {
 const {grip,limit,drag}=traction[surface];
 const {accel,brake,steer}=loadFactors(car.barrels??0);
 const steerInput=Number(input.right)-Number(input.left);
 const speed0=car.speed+(input.throttle?.11*accel:0)*step;
 const speed=Math.max(0,Math.min(limit,(speed0-Number(input.brake)*.22*grip*brake*step)*drag**step));
 const angle=car.angle+steerInput*(.012+speed*.011)*grip*steer*step;
 const next=Vector.add(car,Vector.rotate({x:speed*step,y:0},angle));
 return {x:Math.max(12,Math.min(808,next.x)),y:Math.max(12,Math.min(420,next.y)),angle,speed,barrels:car.barrels??0};
}
