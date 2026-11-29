<script setup lang="ts">
import { computed } from 'vue';
import { ClipboardList,CircleCheck,CircleX } from 'lucide-vue-next';
import type { Run } from '../../../shared/race';
import { formatTime } from '../../timing/model/clock';
defineProps<{ run:Run|null; open:boolean }>();
defineEmits<{ close:[] }>();
const rows=(run:Run|null)=>run?.audit?.log??[];
const fmt=(ms:number)=>formatTime(Math.round(ms));
const kindName=(k:string)=>k==='pickup'?'取油':k==='deliver'?'交付':k==='drop'?'放桶':k==='recover'?'回收':'门前';
</script>
<template>
<section v-if="open&&run?.audit" class="recap" aria-label="完赛复盘" data-testid="recap">
 <header class="row">
  <ClipboardList :size="16"/><strong>完赛复盘</strong>
  <span class="verdict" :class="run.audit.qualified?'good':'bad'">
   <component :is="run.audit.qualified?CircleCheck:CircleX" :size="14"/>{{run.audit.qualified?'资格通过':'资格未通过'}}
  </span>
  <button type="button" class="close" @click="$emit('close')">收起</button>
 </header>
 <p class="reason">{{run.audit.reason}}</p>
 <div class="grid">
  <div>
   <h4>取送顺序</h4>
   <ol data-testid="recap-order">
    <li v-for="(e,i) in rows(run)" :key="i" :class="e.outcome??'ok'" :data-kind="e.kind">
     <b class="t">{{fmt(e.time)}}</b>
     <span class="tag">{{kindName(e.kind)}}</span>
     <span class="txt">{{e.text}}</span>
    </li>
   </ol>
  </div>
  <div>
   <h4>油桶去向</h4>
   <ul data-testid="recap-drops">
    <li v-for="d in run.audit.drops" :key="d.id" :data-drop="d.id">
     #{{d.id}} 放下于 ({{Math.round(d.x)}},{{Math.round(d.y)}}) {{fmt(d.time)}}
     <span v-if="d.recoveredAt!==undefined"> · 已于 {{fmt(d.recoveredAt)}} 回收</span>
     <span v-else> · 仍留在场内</span>
    </li>
    <li v-if="run.audit.drops.length===0" class="muted">本次未在途中放桶</li>
   </ul>
   <h4>各载重生效时刻</h4>
   <ul data-testid="recap-loads">
    <li v-for="(l,i) in run.audit.loadChanges" :key="i">{{fmt(l.time)}} · 车上 {{l.barrels}} 桶</li>
   </ul>
   <p class="deliver" data-testid="recap-delivered">送达 {{Object.values(run.audit.delivered).reduce((a,b)=>a+b,0)}} / {{Object.values(run.audit.demand).reduce((a,b)=>a+b,0)}} 桶</p>
  </div>
 </div>
</section>
</template>
<style scoped>
.recap{display:grid;gap:8px;padding:10px;border:1px solid #66897c;border-radius:6px;background:#1e3331;font-size:12.5px;}
.row{display:flex;gap:8px;align-items:center;}
.verdict{display:flex;gap:4px;align-items:center;padding:1px 7px;border-radius:4px;}
.verdict.good{color:#b8f2c4;border:1px solid #8ad6a0;}
.verdict.bad{color:#ffb7ad;border:1px solid #ff8a7a;}
.close{margin-left:auto;min-height:26px;}
.reason{margin:0;color:#cfe5da;}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;}
h4{margin:0 0 4px;color:#ffd098;font-size:12.5px;}
ol,ul{margin:0;padding-left:16px;display:grid;gap:2px;}
li b.t{font-variant-numeric:tabular-nums;color:#ffd098;margin-right:5px;}
li .tag{display:inline-block;min-width:26px;color:#9fc8ba;}
li.overshoot .txt,li.direction .txt{color:#ffb7ad;}
.muted{color:#8ba79d;}
.deliver{margin:4px 0 0;color:#ffd098;}
</style>
