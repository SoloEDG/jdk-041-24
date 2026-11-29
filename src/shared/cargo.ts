/** 油料运送的载重内核：每桶油都会同时削弱加速、制动与转向响应。 */
export const MAX_BARRELS = 4;

export const loadModel = { accel:0.05, brake:0.45, grip:0.10, steer:0.08 };

export interface LoadFactors { accel:number; brake:number; steer:number }

/** 桶数 → 三项响应系数（空载为 1，载重越大越低于 1）。 */
export function loadFactors(barrels:number):LoadFactors {
 const b=Math.max(0,barrels);
 return {
  accel:1/(1+loadModel.accel*b),
  brake:1/((1+loadModel.brake*b)*(1+loadModel.grip*b)),
  steer:1/(1+loadModel.steer*b),
 };
}
