import type { Track } from '../../../shared/race';
export const tracks:Track[]=[
 {
  id:'valley',name:'松谷环线',width:38,gravel:[2,3],
  marks:[{x:220,y:320},{x:630,y:320},{x:710,y:220},{x:602,y:104},{x:250,y:105},{x:120,y:220}],
  stations:[
   {id:'v-depot',name:'松谷油站',role:'source',seg:0,t:0.08,bay:30,stock:6},
   {id:'v-gate',name:'松谷门前站',role:'gate',seg:0,t:0.72,bay:26,board:40,arm:3,span:26},
   {id:'v-sink',name:'北坡交付场',role:'sink',seg:3,t:0.72,bay:30,demand:4},
  ],
 },
 {
  id:'ridge',name:'北岭碎石场',width:33,gravel:[0,2,4],
  marks:[{x:225,y:330},{x:595,y:330},{x:700,y:263},{x:585,y:140},{x:374,y:211},{x:230,y:92},{x:110,y:223}],
  stations:[
   {id:'r-depot',name:'北岭油站',role:'source',seg:3,t:0.05,bay:30,stock:6},
   {id:'r-gate',name:'北岭门前站',role:'gate',seg:3,t:0.85,bay:26,board:28,arm:3,span:24},
   {id:'r-sink',name:'碎石交付场',role:'sink',seg:5,t:0.70,bay:30,demand:4},
  ],
 },
];
export function spawn(track:Track) {
 const [a,b]=track.marks;
 return {...a,angle:Math.atan2(b.y-a.y,b.x-a.x),speed:0,barrels:0};
}
