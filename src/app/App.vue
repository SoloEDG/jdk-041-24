<script setup lang="ts">
import { Flag,TimerReset,ClipboardList } from 'lucide-vue-next';
import { Circuit,TrackPicker } from '../features/track';
import { DrivePad } from '../features/drive';
import { SurfaceReadout } from '../features/surface';
import { RaceClock } from '../features/timing';
import { GhostToggle } from '../features/ghost';
import { FuelPanel,RaceRecap } from '../features/fuel';
import { useRace } from './session';
import { ref } from 'vue';
const {index,track,controls,car,next,elapsed,racing,status,best,shown,surface,ghost,start,reset,
 fuel,plan,activeStation,groundDrops,stations,doLoad,doUnload,doDrop,doRecover}=useRace();
const recap=ref(false);
</script>
<template>
<header><h1><Flag :size="22"/>砾线拉力</h1><TrackPicker :index="index" @select="reset"/></header>
<main>
  <RaceClock :elapsed="elapsed" :next="next" :count="track.marks.length-1" :best="best?.time??null" :status="status"/>
  <Circuit :track="track" :car="car" :ghost="ghost" :next="next" :drops="groundDrops"/>
  <div class="tools"><SurfaceReadout :surface="surface"/><b data-testid="speed">{{Math.round(car.speed*26)}} km/h</b>
    <b data-testid="load">载重 {{fuel.barrels}} 桶</b></div>
  <FuelPanel :track="track" :fuel="fuel" :plan="plan" :active="activeStation" :racing="racing"
   :can-drop="fuel.barrels>0" :can-recover="groundDrops.length>0"
   @load="doLoad" @unload="doUnload" @drop="doDrop" @recover="doRecover"/>
  <div class="controls"><DrivePad @key="controls.set"/><GhostToggle :available="!!best" :active="shown" @toggle="shown=!shown"/>
    <button @click="start"><TimerReset :size="16"/>{{racing?'重赛':'开始'}}</button>
    <button @click="recap=!recap" :disabled="!best"><ClipboardList :size="16"/>复盘</button></div>
  <RaceRecap :run="best" :open="recap" @close="recap=false"/>
</main>
</template>
