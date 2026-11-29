<script setup lang="ts">
import { segments } from '../lib/geometry';
import type { Car, RunDrop, Station, Track } from '../../../shared/race';
import { boardPoint, stationPoint, segmentDirection } from '../../fuel/lib/route';
defineProps<{ track:Track; car:Car; ghost:Car|null; next:number; drops?:RunDrop[] }>();
const pose=(car:Car)=>'translate('+car.x+' '+car.y+') rotate('+car.angle*180/Math.PI+')';
const roleColor=(role:string)=>role==='source'?'#7ec8ff':role==='gate'?'#fdce7e':'#a6f0a6';
/** 门前制动段的带状区域（制动牌 → 站心），即唯一可用的刹车段。 */
function boardBand(track:Track,s:Station):string {
 const b=boardPoint(track,s), c=stationPoint(track,s);
 const dir=segmentDirection(track,s.seg);
 const nx=-dir.y, ny=dir.x;
 const half=track.width+5;
 const p=(x:number,y:number)=>`${x} ${y}`;
 return 'M'+[p(b.x+nx*half,b.y+ny*half),p(c.x+nx*half,c.y+ny*half),p(c.x-nx*half,c.y-ny*half),p(b.x-nx*half,b.y-ny*half)].join(' L')+' Z';
}
</script>
<template>
<svg viewBox="0 0 820 432" aria-label="拉力赛道" data-testid="circuit">
 <defs><pattern id="terrain" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1" fill="#63a48b"/></pattern></defs>
 <rect width="820" height="432" fill="url(#terrain)"/>
 <line v-for="{a,b,i} in segments(track)" :key="'side'+i" :x1="a.x" :y1="a.y" :x2="b.x" :y2="b.y" stroke="#0a282c" :stroke-width="track.width*2+10" stroke-linecap="round"/>
 <line v-for="{a,b,i} in segments(track)" :key="'road'+i" :x1="a.x" :y1="a.y" :x2="b.x" :y2="b.y" :stroke="track.gravel.includes(i)?'#8b7565':'#465658'" :stroke-width="track.width*2" stroke-linecap="round"/>
 <line v-for="{a,b,i} in segments(track)" :key="'center'+i" :x1="a.x" :y1="a.y" :x2="b.x" :y2="b.y" stroke="#a8b6a3" stroke-width="1" stroke-dasharray="6 8" opacity=".7"/>
 <circle v-for="(p,i) in track.marks" :key="i" :cx="p.x" :cy="p.y" :r="i===next?13:5" :fill="i===next?'#fdce7e':'#9eada6'" :data-next="i===next"/>
 <!-- 站点与门前制动牌 -->
 <g v-for="(s,i) in track.stations" :key="'st'+i" :data-station="s.id">
  <circle :cx="stationPoint(track,s).x" :cy="stationPoint(track,s).y" :r="s.bay" :fill="roleColor(s.role)" fill-opacity=".14" :stroke="roleColor(s.role)" stroke-width="1.5"/>
  <path v-if="s.role==='gate'&&s.board!==undefined" :d="boardBand(track,s)" fill="#fdce7e" fill-opacity=".16" stroke="#fdce7e" stroke-opacity=".5" stroke-width="1"/>
  <rect v-if="s.role==='gate'&&s.board!==undefined" :x="boardPoint(track,s).x-2.5" :y="boardPoint(track,s).y-track.width" width="5" :height="track.width*2" fill="#fdce7e" fill-opacity=".85"/>
  <text :x="stationPoint(track,s).x" :y="stationPoint(track,s).y-1.5*s.bay-4" fill="#eaf2e7" font-size="11" text-anchor="middle">{{s.name}}</text>
 </g>
 <!-- 途中放下的油桶 -->
 <g v-for="d in (drops??[]).filter(x=>x.recoveredAt===undefined)" :key="'drop'+d.id" :data-drop="d.id" :transform="'translate('+d.x+' '+d.y+')'">
  <circle r="5" fill="#ff9a3c" stroke="#3a2314" stroke-width="1"/>
  <text y="2" font-size="6" text-anchor="middle" fill="#3a2314">{{d.id}}</text>
 </g>
 <g v-if="ghost" :transform="pose(ghost)" opacity=".55" data-testid="ghost-car"><rect x="-12" y="-7" width="24" height="14" rx="3" fill="#c3ffe8"/></g>
 <g :transform="pose(car)" data-testid="race-car"><rect x="-12" y="-7" width="24" height="14" rx="3" fill="#ff704f"/><path d="M4-5h5v10H4z" fill="#f5efd7"/><path d="M-8-7h4V7h-4z" fill="#734321"/></g>
</svg>
</template>
<style scoped>svg {display:block;width:100%;aspect-ratio:820/432;background:#28534b;border:1px solid #66897c;border-radius:5px;}</style>
