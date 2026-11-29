import { onMounted,onUnmounted,reactive } from 'vue';
import type { Controls } from '../../../shared/race';
const bindings:Record<string,keyof Controls>={ArrowUp:'throttle',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right',w:'throttle',s:'brake',a:'left',d:'right'};
/** 油料操作的快捷键：空格装油、回车交付、X 放桶、R 回收。 */
export const fuelKeys:{[key:string]:'load'|'unload'|'drop'|'recover'}={' ':'load',Enter:'unload',x:'drop',X:'drop',r:'recover',R:'recover'};
export function useControls(onFuel?:(action:'load'|'unload'|'drop'|'recover')=>void) {
 const state=reactive<Controls>({throttle:false,brake:false,left:false,right:false});
 const set=(key:keyof Controls,pressed:boolean)=>{state[key]=pressed;};
 const key=(event:KeyboardEvent)=>{
  if(event.target instanceof HTMLElement&&event.target.matches('select,input,textarea'))return;
  const fuelAction=fuelKeys[event.key];
  if(fuelAction){
   if(event.type==='keydown'&&!event.repeat){event.preventDefault();onFuel?.(fuelAction);}
   if(event.type==='keydown')event.preventDefault();
   return;
  }
  const action=bindings[event.key];
  if(!action)return;
  event.preventDefault();set(action,event.type==='keydown');
 };
 const reset=()=>Object.values(bindings).forEach(key=>set(key,false));
 onMounted(()=>{window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',reset);});
 onUnmounted(()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',reset);});
 return {state,set,reset};
}
