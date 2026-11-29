<script setup lang="ts">
import { computed } from 'vue';
import { Fuel, PackagePlus, PackageMinus, Container, TriangleAlert, CircleCheck } from 'lucide-vue-next';
import type { Station, Track } from '../../../shared/race';
import type { FuelRuntime } from '../model/engine';
import type { FuelPlan } from '../lib/plan';
import { GATE } from '../lib/gate';
defineProps<{
 fuel:FuelRuntime;
 plan:FuelPlan|null;
 active:Station|null;
 racing:boolean;
 canDrop:boolean;
 canRecover:boolean;
}>()
const emit=defineEmits<{ load:[]; unload:[]; drop:[]; recover:[] }>();
const filled=(n:number):number[]=>Array.from({length:4},(_,i)=>i).filter(i=>i<n);
const pending=(f:FuelRuntime):string|null=>f.phase==='idle'?null:`${f.kind==='load'?'装油':'交付'}中 ${f.done}/${f.done+f.pending} 桶`;
const gateText=(f:FuelRuntime):string=>f.gateQualified===null?'待判定':f.gateQualified?'资格保留':'资格受损';
const secs=(ms:number)=>(ms/GATE.transferMs).toFixed(1);
</script>
<template>
<section class="fuel" aria-label="油料运送">
 <div class="row head">
  <Fuel :size="16"/><strong>油料</strong>
  <span data-testid="fuel-barrels">车上 <b>{{fuel.barrels}}</b> / 4 桶</span>
  <span class="gate" :class="fuel.gateQualified===null?'wait':fuel.gateQualified?'good':'bad'" data-testid="fuel-gate">{{gateText(fuel)}}</span>
 </div>
 <div class="barrels" :data-load="String(fuel.barrels)" aria-label="载重">
  <span v-for="i in filled(fuel.barrels)" :key="'f'+i" class="barrel" data-filled="1" :title="'载重 '+(i+1)+' 桶'"><Container :size="14"/></span>
  <span v-for="i in filled(4-fuel.barrels)" :key="'e'+i" class="barrel empty"><Container :size="14"/></span>
 </div>
 <div v-if="plan" class="plan" data-testid="fuel-plan">
  <span class="meta">门前段 {{plan.gate.board}}px · 停靠圈 {{plan.gate.bay}}px · 助跑 {{Math.round(plan.runUp)}}px</span>
  <span v-for="o in plan.options" :key="o.barrels" class="opt" :class="o.feasible?'ok':'bad'" :data-option="o.barrels"
   :title="'越牌速度 '+o.arrival.toFixed(2)+'，制动需 '+Math.round(o.brake)+'px'">
   {{o.barrels}}桶/趟 ×{{o.trips}} · {{o.feasible?'可停稳':'停不住'}}
  </span>
  <span v-if="plan.choice" class="choice" data-testid="fuel-choice">按真实路线可执行：每趟 {{plan.choice.barrels}} 桶，共 {{plan.choice.trips}} 趟</span>
  <span v-else class="warn"><TriangleAlert :size="13"/>没有可执行方案</span>
 </div>
 <div class="row actions">
  <button type="button" :disabled="!racing||active?.role!=='source'" @click="emit('load')" data-testid="fuel-load">
   <PackagePlus :size="15"/>装油 <span class="k">空格+1</span><span v-if="pending(fuel)" class="wait">{{pending(fuel)}}</span></button>
  <button type="button" :disabled="!racing||active?.role!=='sink'" @click="emit('unload')" data-testid="fuel-unload">
   <PackageMinus :size="15"/>交付 <span v-if="pending(fuel)" class="wait">{{pending(fuel)}}</span></button>
  <button type="button" :disabled="!racing||!canDrop" @click="emit('drop')" data-testid="fuel-drop">放桶 <span class="k">X</span></button>
  <button type="button" :disabled="!racing||!canRecover" @click="emit('recover')" data-testid="fuel-recover">回收</button>
 </div>
 <div class="row status">
  <span v-if="active" data-testid="fuel-here">在 {{active.name}}（{{active.role==='source'?'取油站':active.role==='gate'?'门前站':'交付站'}}）</span>
  <span v-else data-testid="fuel-here">站外，不停车不能搬运</span>
  <span v-if="fuel.gateReason" class="reason"><TriangleAlert :size="13"/>{{fuel.gateReason}}</span>
 </div>
 <p class="note">搬运每桶耗时 {{secs(GATE.transferMs)}}s，等待计入用时；搬完才改变车重。立即离站只带走已搬完的桶。</p>
</section>
</template>
<style scoped>
.fuel{display:grid;gap:6px;padding:9px 11px;border:1px solid #4f6d66;border-radius:6px;background:#203634;font-size:12.5px;}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}
.head strong{color:#ffd098;}
.barrels{display:flex;gap:3px;}
.barrel{color:#ff9a3c;}
.barrel.empty{opacity:.22;}
.gate{padding:1px 7px;border-radius:4px;border:1px solid #6d8d83;color:#cfe5da;}
.gate.good{border-color:#8ad6a0;color:#b8f2c4;}
.gate.bad{border-color:#ff8a7a;color:#ffb7ad;}
.plan{display:flex;gap:6px;flex-wrap:wrap;color:#a9c7bd;}
.plan .meta{color:#8fb3a7;}
.opt{padding:1px 6px;border-radius:4px;border:1px solid #56706a;}
.opt.ok{border-color:#8ad6a0;color:#c5f2cd;}
.opt.bad{border-color:#c56f60;color:#ffc0b6;text-decoration:line-through;}
.choice{flex-basis:100%;color:#ffd098;font-weight:600;}
.warn{display:flex;gap:4px;align-items:center;color:#ffb7ad;}
.actions button{min-height:30px;font-size:12px;}
.actions .k{color:#8fb3a7;font-size:10.5px;}
.wait{color:#ffd098;}
.reason{display:flex;gap:4px;align-items:center;color:#ffb7ad;}
.note{margin:0;color:#8fb3a7;font-size:11.5px;}
</style>
