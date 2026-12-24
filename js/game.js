// プロレスW 5人版：試合の進行
import * as T from '../lib/three.module.min.js';
import {body,ik,IX,N} from './rig.js?v=6';
import {S,SOLO,PAIR} from './moves.js?v=6';
import {RUSH} from './moves2.js?v=6';
import {CH} from './chars.js?v=6';
import {makeArena,makeWeapon,HALF} from './arena.js?v=6';
import {Sound} from './audio.js?v=6';
import {wear} from './model.js?v=6';
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot,any=a=>a[Math.random()*a.length|0],P=p=>Math.random()<p;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2,RAD=180/Math.PI,wrap=a=>{a=(a+Math.PI)%TAU;return(a<0?a+TAU:a)-Math.PI};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,store={get(k,d){try{return JSON.parse(localStorage.getItem('pww5_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('pww5_'+k,JSON.stringify(v))}catch{}}};
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.1,60),arena=makeArena(scene);
let W=1,H=1;function size(){W=innerWidth;H=innerHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}addEventListener('resize',size);size();
document.fonts?.load('76px "Dela Gothic One"','プロレスW').then(()=>arena.apron()).catch(()=>{});

// ---- 選手 ----
const EASE={s:t=>t*t*(3-2*t),l:t=>t,i:t=>t*t,o:t=>1-(1-t)*(1-t)},rI=IX.r[0],L=k=>IX[k][0];
function sample(keys,t,out){let i=0;while(i<keys.length-2&&t>keys[i+1].t)i++;const a=keys[i],b=keys[i+1]||a,u=b===a?0:EASE[b.e](clamp((t-a.t)/(b.t-a.t),0,1));for(let j=0;j<N;j++)out[j]=lerp(a.p[j],b.p[j],u);return out}
// 長い白鉢巻き（牛島）。たれは動きに合わせて揺れる
function headband(rig){const mt=new T.MeshStandardMaterial({color:0xfaf8f0,roughness:.8,flatShading:true,side:T.DoubleSide}),tails=[];
  for(const d of[-1,1]){let par=new T.Group();par.position.set(d*.03,.235,-.15);rig.J.hd.add(par);const seg=[];for(let i=0;i<7;i++){const g=new T.Group();if(i)g.position.y=-.1;par.add(g);const m=new T.Mesh(new T.BoxGeometry(.05,.104,.008),mt);m.position.y=-.05;m.castShadow=true;m.userData.keep=1;m.frustumCulled=false;g.add(m);seg.push(g);par=g}tails.push({d,seg})}
  rig.band={tails,px:0,pz:0,v:0}}
class Fighter{
  constructor(c){this.c=c;this.rig=body(c.scale,c.bulk||1.2);if(c.band)headband(this.rig);this.rig.root.visible=false;scene.add(this.rig.root);
    this.ready=wear(this.rig,new URL('../models/'+c.model+'.glb?v=6',import.meta.url).href,scene).catch(e=>console.warn(c.model+'のモデルを読みこめませんでした',e));
    this.cur=new Float32Array(S.idle);this.from=new Float32Array(N);this.buf=new Float32Array(N);this.clear()}
  clear(){Object.assign(this,{x:0,z:0,y:0,yaw:0,bt:1,bd:.15,ph:0,wsp:0,state:'idle',t:0,vx:0,vz:0,hp:100,sp:20,stun:0,leg:0,foul:0,combo:0,comboT:0,inv:0,blind:0,wpn:null,q:null,guard:false,boost:0,pins:0,ix:0,iz:0,cool:1.2,plan:null,hold:false,sq:0});this.cur.set(S.idle);this.from.set(S.idle);return this}
  show(v){this.rig.root.visible=v;return this}
  frame(x,z,yaw){const p=this.cur,c=Math.cos(this.yaw),s=Math.sin(this.yaw),dx=this.x+p[0]*c+p[2]*s-x,dz=this.z-p[0]*s+p[2]*c-z,c2=Math.cos(yaw),s2=Math.sin(yaw);
    p[0]=dx*c2-dz*s2;p[2]=dx*s2+dz*c2;p[rI+1]=wrap(p[rI+1]/RAD+this.yaw-yaw)*RAD;p[rI]=wrap(p[rI]/RAD)*RAD;p[rI+2]=wrap(p[rI+2]/RAD)*RAD;this.x=x;this.z=z;this.yaw=yaw;this.blend()}
  rebase(){const p=this.cur,c=Math.cos(this.yaw),s=Math.sin(this.yaw);this.frame(this.x+p[0]*c+p[2]*s,this.z-p[0]*s+p[2]*c,this.yaw+p[rI+1]/RAD);this.x=clamp(this.x,-HALF+.25,HALF-.25);this.z=clamp(this.z,-HALF+.25,HALF-.25)}
  blend(d=.16){this.from.set(this.cur);this.bt=0;this.bd=d}
  set(st,d=.16){this.state=st;this.t=0;this.did=0;this.guard=false;this.blend(d);return this}
  solo(n,fx,d=.05){this.set('solo',d);this.mv=n;this.fx=fx;this.adv=0}
  pose(dt,target){this.bt=Math.min(1,this.bt+dt/this.bd);const u=EASE.s(this.bt);
    for(let j=0;j<N;j++){let b=target[j],a=this.from[j];if(u<1&&j>=rI&&j<rI+3)a=b+wrap((a-b)/RAD)*RAD;this.cur[j]=lerp(a,b,u)}this.put(dt)}
  put(dt=0){const r=this.rig.root;r.position.set(this.x,this.y,this.z);r.rotation.y=this.yaw;this.rig.apply(this.cur,this.y);
    const b=this.rig.band;if(b&&dt){const p=this.rig.wp('hd'),v=clamp(((p.x-b.px)*Math.sin(this.yaw)+(p.z-b.pz)*Math.cos(this.yaw))/dt,-6,6);b.px=p.x;b.pz=p.z;b.v+=(v-b.v)*Math.min(1,dt*6);const t=time;
      for(const{d,seg}of b.tails)seg.forEach((g,i)=>g.rotation.set((i?0:.12)+clamp(b.v*.055,-.1,.24)+Math.sin(t*4+i*.7+d)*.05*(1+Math.abs(b.v)*.5),0,(i?0:d*.12)+Math.sin(t*3+i*.6+d*2)*.05))}}
  face(o,dt,k=9){this.yaw+=wrap(Math.atan2(o.x-this.x,o.z-this.z)-this.yaw)*Math.min(1,dt*k)}
  dir(){return[Math.sin(this.yaw),Math.cos(this.yaw)]}
}
const F=CH.map(c=>new Fighter(c));
const ref=(()=>{const c={model:'ref',scale:.95,bulk:.88};return new Fighter(c)})();
let me=F[0],op=F[2];const other=f=>f===me?op:me,human=f=>f===me&&!G.auto;
const tmp=new Float32Array(N);
function walkPose(f,dt,fwd,side,out=f.buf){const v=hyp(fwd,side);f.wsp=lerp(f.wsp,v,Math.min(1,dt*12));f.ph+=dt*(4+f.wsp*2.5);const a=out;a.set(S.idle);const k=clamp(f.wsp/2.2,0,1),s=Math.sin(f.ph),c=Math.cos(f.ph),sg=fwd>=-.3?1:-1,run=clamp((f.wsp-2.8)/2,0,1);
  const lf=30+run*30;a[L('lL')]=lerp(a[L('lL')],10+s*lf*sg,k);a[L('lR')]=lerp(a[L('lR')],10-s*lf*sg,k);a[L('kL')]=lerp(a[L('kL')],22+Math.max(0,c*sg)*(46+run*36),k);a[L('kR')]=lerp(a[L('kR')],22+Math.max(0,-c*sg)*(46+run*36),k);a[L('fL')]=a[L('fR')]=lerp(-10,0,k);
  a[L('aL')]-=s*22*k*(1+run*1.4);a[L('aR')]+=s*22*k*(1+run*1.4);a[L('sp')]+=run*12;const br=Math.sin(time*2.4+f.c.scale*50)*2;a[L('sp')]+=br;a[L('aL')]+=br*2;a[L('aR')]+=br*2;return a}

// ---- 試合の状態 ----
let G={mode:'title'},clip=null,slow=1,slowT=0,shake=0,hitstop=0,heat=.2,time=0,input={x:0,y:0},camAz=0,cs={p:V(5,3,7),l:V(0,1,0)},cut=0,seq=[],level=store.get('level',0);
const LV=[{n:'かんたん',think:1.5,dmg:.42,wit:.25},{n:'ふつう',think:1,dmg:.52,wit:.5},{n:'つよい',think:.6,dmg:.78,wit:.85}];
const wait=(t,f)=>seq.push({t,f}),pop=(e,t)=>{e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')},big=t=>pop($('big'),t),count=t=>pop($('cnt'),t);
const hint=(t,d=0)=>{if(d){G.hT=d}if(G.h!==t){G.h=t;$('hint').textContent=t}};
const slowmo=(k,t)=>{slow=k;slowT=t},dist=()=>hyp(op.x-me.x,op.z-me.z),downYaw=f=>f.yaw+Math.PI;
function hurt(o,d,{leg=0,stun=0}={}){const A=other(o),k=A.c.pow/o.c.tgh*(o===me?LV[level].dmg:.52)*(A.boost?1.25:1);d*=k;o.hp=Math.max(0,o.hp-d);o.leg=Math.min(5,o.leg+leg);o.stun+=stun*(o===me?.85:1);A.sp=Math.min(100,A.sp+d*(A.c.heel?1.15:1.35));o.sp=Math.min(100,o.sp+d*.8);heat=Math.min(1,heat+d*.03);return d}
function impact(p,o={}){shake=calm?0:(o.s||.08);hitstop=o.h??.05;arena.puff(p,V(0,.6,0),{col:o.col||0xfff3c0,size:o.z||.35,grow:1.5,life:.28,add:true,op:.8});arena.puff(p,V(0,.8,0),{col:o.c2||0xe9f6ff,size:.045,grow:0,life:.6,g:6,spread:2,n:o.n||7})}
function land(f,p=1){const k=f.c.id==='gouta'?1.3:1;Sound.slam(p*k);const w=f.rig.wp('sp');impact(w,{s:.1*p*k,h:.06*p});arena.puff(V(w.x,.08,w.z),V(0,.2,0),{col:0xcfd6e6,size:.3,grow:3,life:.6,op:.3,spread:1.4,n:8})}
const stand=f=>{f.boost=0;f.set('idle',.2)};
function lay(f,d){f.set('down',.12);f.dn=d;f.stun=0;f.boost=0}
function stagger(f,d=1.9){f.set('stagger',.1);f.dn=d;f.stun=0;f.boost=0}
function flop(f,yaw){dropW(f);if(yaw!=null)f.yaw=yaw;f.set('fall',.05);f.stun=0;f.boost=0}
const downTime=f=>rnd(1.7,2.2)+(100-f.hp)*.012+(human(f)?-.5:0);

// ---- ふたり技 ----
function pair(name,A,B,o={}){const m=PAIR[name];let yaw=o.yaw??Math.atan2(B.x-A.x,B.z-A.z);const b0=m.B[0].p,c=Math.cos(yaw),s=Math.sin(yaw);
  let ax=o.x??B.x-(b0[0]*c+b0[2]*s),az=o.z??B.z-(-b0[0]*s+b0[2]*c);
  if(o.x==null){const e=m.B[m.B.length-1].p;for(const[px,pz]of[[b0[0],b0[2]],[e[0],e[2]]]){const wx=ax+px*c+pz*s,wz=az-px*s+pz*c,l=HALF-.85;ax-=wx-clamp(wx,-l,l);az-=wz-clamp(wz,-l,l)}}
  for(const f of[A,B]){f.frame(ax,az,yaw);f.set('pair',o.bl??.2);f.vx=f.vz=0;f.q=null}
  if(m.snap)for(const[f,k]of[[A,m.A],[B,m.B]]){f.cur.set(k[0].p);f.blend(.01)}
  const keep=clip&&clip.name==='lock';clip={m,name,A,B,t:0,ev:(o.ev||[]).slice().sort((a,b)=>a[0]-b[0]),done:o.done,hold:m.hold,cs:V(ax,0,az),yaw,flip:keep?clip.flip:0,ca:m.cam};
  if(!clip.flip){clip.flip=1;if(!m.snap&&name!=='manji'){const a=yaw+m.cam.az/RAD;clip.flip=Math.abs(wrap(a-camAz))<=Math.abs(wrap(yaw-m.cam.az/RAD-camAz))?1:-1}}
  if(name!=='lock')cut=1;if(o.name)big(o.name)}
function endPair(){const c=clip;clip=null;c.A.rebase();c.B.rebase();c.done?.(c);camAz=Math.atan2(cam.position.x-c.cs.x,cam.position.z-c.cs.z)}
const NEAR={slam:1.42,suplex:1.78,ddt:.92,backdrop:1.42,armdrag:1.0,screw:1.2};
function doThrow(A,B,k,name,d,o={}){const t=NEAR[k];G.cl=null;pair(k,A,B,{name,ev:[[.1,()=>Sound.hit(.4)],[t*.55,()=>{Sound.whoosh();if(d>=11){slowmo(.55,.25);Sound.cheer()}}],[t,()=>{hurt(B,d*(o.k||1),{leg:k==='screw'?1:0});land(B,.8+d*.035);if(d>=9)Sound.cheer()}]],done:()=>{stand(A);A.cool=rnd(.2,.5);lay(B,downTime(B)+.3)}})}
function catchLeg(A,B){Sound.chop();big('足を取った！');slowmo(.35,.35);Sound.cheer();A.sp=Math.min(100,A.sp+8);wait(.5,()=>big('ドラゴンスクリュー'));doThrow(A,B,'screw','',11)}
function clinch(A,B){pair('lock',A,B,{bl:.14});Sound.hit(.35);G.cl={A,B,t:0,free:hyp(A.ix,A.iz)<.4,v:0,weak:B.was==='stagger',ch:human(A)?null:rnd(.35,.7)*LV[level].think};if(human(B))G.m={k:'tear',v:0,need:G.cl.weak?9:6}}
function clinchDo(k){const c=G.cl;if(!c||c.t<.16)return;G.m=null;const{A,B}=c,th=A.c.throws[k];
  if(['choke','bearhug'].includes(th[0]))return squeeze(A,B,th[0],th[1]);doThrow(A,B,th[0],th[1],th[2])}
function clinchBreak(){const{A,B}=G.cl;G.cl=null;G.m=null;clip=null;A.rebase();B.rebase();A.solo('shove');B.solo('shove');const[x,z]=A.dir();A.vx=-x*2.4;A.vz=-z*2.4;B.vx=x*2.4;B.vz=z*2.4;Sound.hit(.6);A.cool=.7;B.cool=.4;hint('ふりほどいた！',1.1)}
function whip(dx,dz){const{A,B}=G.cl;G.cl=null;G.m=null;clip=null;A.rebase();B.rebase();const l=hyp(dx,dz)||1;dx/=l;dz/=l;Math.abs(dx)>Math.abs(dz)?dz*=.25:dx*=.25;const n=hyp(dx,dz);A.solo('whip');A.yaw=Math.atan2(dx,dz);A.cool=.35;startRun(B,dx/n,dz/n,true);B.x+=dx/n*.4;B.z+=dz/n*.4;Sound.whoosh();big('ロープへ！')}
// 絞め技・関節技。v が 100 でギブアップか大ダメージ、0 で逃げられる
function squeeze(A,B,k,name){const spc=k==='manji',down=k==='four'||k==='armbar';G.cl=null;const at=PAIR[k].dur*.95;
  G.m={k:'hold',A,B,v:spc?60:38,t:0,at,spc,foul:k==='choke'?.0:null};pair(k,A,B,{name,yaw:down?downYaw(B):undefined,bl:.26,ev:[[at,()=>{Sound.slam(.3);hurt(B,3);if(spc){Sound.cheer();shake=.1}}]]})}
function holdTick(dt){const m=G.m;if(!clip||clip.t<m.at)return;const{A,B}=m;m.t+=dt;const cpuA=!human(A),cpuB=!human(B);
  m.v+=dt*(cpuA?(17+LV[level].wit*13):-15)+dt*(cpuB?-(5+B.hp*.09)*(LV[level].think<1?1.3:1):0)+dt*(100-B.hp)*.05;hurt(B,dt*(m.spc?3:1.5)*(m.v/70));
  if(P(dt*3))Sound.hit(.2);
  if(m.foul!=null){m.foul+=dt;const n=Math.floor(m.foul/.75);if(n>m.n0){count(n);Sound.warn(0)}m.n0=n;if(m.foul>3.2){G.m=null;A.sp=Math.min(100,A.sp+10);release();stagger(B,1.6);addFoul(A);big('放せ！');return}}
  if(m.v>=100){const giveup=B.hp<(m.spc?28:15);G.m=null;Sound.cheer();if(giveup)return win(A,'ギブアップ勝ち');hurt(B,m.spc?13:7,{leg:1});big('しめ上げた！');release()}
  else if(m.v<=0||m.t>7){G.m=null;big('ロープに逃げた！');release()}}
function release(){const{A,B,name}=clip;clip=null;A.rebase();B.rebase();if(name==='four'||name==='armbar')A.set('getup',.2);else stand(A);A.inv=.4;A.cool=.6;lay(B,.9);if(name==='choke'||name==='bearhug'){B.set('idle',.2);stagger(B,1.2)}}
// 倒れた相手へ
function doDrop(A,B){const[k,name,d]=A.c.drop,t=PAIR[k].impact;pair(k,A,B,{yaw:downYaw(B),bl:.28,name:k==='splash'?name:'',ev:[[t*.6,()=>Sound.whoosh()],[t,()=>{hurt(B,d);land(B,k==='splash'?1.2:.8)}]],done:()=>{stand(A);A.cool=.4;lay(B,.75+(100-B.hp)*.006)}})}
function special(A,B){const s=A.c.sp;A.sp=0;heat=1;Sound.cheer();const full=(d,pinIt)=>()=>{};
  if(s.k==='manji'){big(s.name);return squeeze(A,B,'manji',s.name)}
  if(s.k==='flash')return pair('flash',A,B,{name:s.name,yaw:Math.atan2(B.x-A.x,B.z-A.z),bl:.16,ev:[[.4,()=>slowmo(.45,.3)],[.74,()=>{hurt(B,24);Sound.chop();Sound.slam(.9);impact(B.rig.wp('hd',V(0,.12,0)),{s:.16,h:.12,z:.8,n:16,col:0xffc890});Sound.cheer()}],[1.18,()=>land(B,.8)]],done:()=>{lay(B,3);startPin(A,B)}});
  const cx=B.x>=0?1:-1,cz=B.z>=0?1:-1,t=PAIR[s.k].impact;pair(s.k,A,B,{name:s.name,yaw:Math.atan2(cx,cz),x:cx*3.02,z:cz*3.02,ev:[[.1,()=>Sound.cheer()],[t-1.02,()=>{slowmo(.42,.62);Sound.whoosh();if(human(A))G.ring={a:t-1.02,b:t-.36,hit:null}}],[t-.28,()=>{if(G.ring&&!G.ring.hit)G.ring=null}],
    [t,()=>{const pf=G.ring?.hit==='p';G.ring=null;hurt(B,pf?33:25);land(B,1.5);impact(B.rig.wp('sp'),{s:.24,h:.16,z:1.4,n:24});if(pf)big('完ぺき！');Sound.cheer()}]],done:()=>{G.ring=null;lay(B,4);startPin(A,B)}})}
const canSp=(A,B)=>{const s=A.c.sp;if(A.sp<(s.at||100)||clip||A.wpn)return false;const d=dist();return s.need==='down'?B.state==='down'&&d<4.5:s.need==='stagger'?B.state==='stagger'&&d<3.4:['idle','stagger'].includes(B.state)&&d<1.6};
const canMist=(A,B)=>A.c.id==='yomi'&&A.sp>=30&&!canSp(A,B);
function mist(A){const B=other(A);A.sp-=30;A.solo('mist',()=>{const w=A.rig.wp('hd',V(0,.05,.18)),[dx,dz]=A.dir();Sound.mist();big('毒霧！');for(let i=0;i<4;i++)wait(i*.05,()=>arena.puff(w,V(dx*4,.1,dz*4),{col:[0x2fbf4a,0x7be04f,0x1c8f6a,0xb6f05a][i],size:.2,grow:4,life:.95,op:.75,spread:.75,n:11}));
  wait(.16,()=>{if(clip||dist()>2.7||['down','getup','fall'].includes(B.state)||B.inv>0)return;hurt(B,3);stagger(B,3.6);B.blind=3.6;A.sp=Math.min(100,A.sp+8);Sound.cheer()})},.08)}

// ---- 走る・ロープ ----
function startRun(f,x,z,forced=false){f.set('run',.12);f.rx=x;f.rz=z;f.bnc=0;f.forced=forced;f.lean=0;f.far=0}
function runStep(f,dt){const o=other(f);if(f.lean>0){f.lean-=dt;const u=Math.sin(clamp(f.lean/.26,0,1)*Math.PI);f.pose(dt,S.rope);if(f.lean<=0){f.yaw=Math.atan2(f.rx,f.rz);f.boost=1;f.bnc++;f.blend(.08)}return}
  const v=(f.boost?5.9:5.2)*f.c.spd*(f.forced?.98:1);
  if(f.bnc&&!clip){const a=Math.atan2(o.x-f.x,o.z-f.z);if(Math.abs(wrap(a-f.yaw))<.7){f.yaw+=clamp(wrap(a-f.yaw),-1.6*dt,1.6*dt);[f.rx,f.rz]=f.dir()}}else f.yaw+=wrap(Math.atan2(f.rx,f.rz)-f.yaw)*Math.min(1,dt*16);
  f.x+=f.rx*v*dt;f.z+=f.rz*v*dt;f.far+=v*dt;f.pose(dt,walkPose(f,dt,v,0));if(P(dt*9))Sound.hit(.08);
  const l=HALF-.28,hx=Math.abs(f.x)>l&&f.x*f.rx>0,hz=Math.abs(f.z)>l&&f.z*f.rz>0;
  if(hx||hz){f.x=clamp(f.x,-l,l);f.z=clamp(f.z,-l,l);if(f.bnc>=(f.forced?1:2))return stand(f);
    const nx=hx?-Math.sign(f.rx):0,nz=hx?0:-Math.sign(f.rz),a=Math.atan2(o.x-f.x,o.z-f.z);let tx=Math.sin(a)*.8+nx,tz=Math.cos(a)*.8+nz;if(tx*nx+tz*nz<.4){tx=nx;tz=nz}const q=hyp(tx,tz);f.rx=tx/q;f.rz=tz/q;f.yaw=Math.atan2(nx,nz);f.lean=.26;f.far=0;f.sp=Math.min(100,f.sp+3);arena.push(f.x-nx,f.z-nz,f.c.id==='gouta'?.55:.42);Sound.rope?.();f.blend(.07);f.pose(dt,S.rope);return}
  if(human(f)&&!f.forced&&f.far>.6&&hyp(f.ix,f.iz)>.5&&f.ix*f.rx+f.iz*f.rz<-.55)return stand(f);
  if(f.forced&&f.bnc&&f.far>3.4)return stagger(f,.8);
  // ぶつかった
  if(!clip&&hyp(o.x-f.x,o.z-f.z)<.62&&!['down','fall','getup','out'].includes(o.state)){if(f.forced){stagger(f,1);return}hurt(o,3,{stun:22});Sound.hit(1);impact(o.rig.wp('sp',V(0,.3,.1)),{s:.05});const[x,z]=f.dir();o.vx=x*3.4;o.vz=z*3.4;if(o.state!=='rush')o.solo('hit');stand(f);f.vx=-x*1.2;f.vz=-z*1.2}}
function rush(f,k,name){const b=f.boost;f.set('rush',.07);f.boost=b;f.ru=RUSH[k];f.rk=k;f.rn=name;f.landed=0;Sound.whoosh()}
function rushStep(f,dt){const r=f.ru,o=other(f),[x,z]=f.dir();f.t+=dt;if(f.t<r.v[1]){const v=r.v[0]*(f.boost?1.12:1)*Math.min(1.12,f.c.spd);f.x+=x*v*dt;f.z+=z*v*dt}
  if(!f.did&&!clip&&f.t>r.a[0]&&f.t<r.a[1]){const dx=o.x-f.x,dz=o.z-f.z,ff=dx*x+dz*z,ss=Math.abs(dx*z-dz*x);if(ff>-.2&&ff<1.05&&ss<.62&&o.inv<=0&&!['down','fall','getup','pair','out'].includes(o.state)){
    const cnt=o.state==='run'||o.state==='rush'&&!o.did;if(o.state==='rush'&&!o.did&&o.t>o.ru.a[0]&&P(.5)){f.did=o.did=1;big('相打ち！');for(const[q,w]of[[f,o],[o,f]]){hurt(q,7);flop(q,Math.atan2(w.x-q.x,w.z-q.z))}Sound.slam(1);impact(o.rig.wp('sp',V(0,.4,0)),{s:.14,h:.1});return}
    f.did=1;const B=f.boost,d=(f.c.id==='gouta'?9.5:8)*(cnt?1.2:1);hurt(o,d);Sound.hit(1.3);Sound.slam(.7);impact(o.rig.wp('sp',V(0,.35,.1)),{s:.14,h:.1,n:14,z:B?.7:.4});if(B||cnt)Sound.cheer();big(cnt?'カウンター！':B?'反動 '+f.rn+'！':f.rn);flop(o,f.yaw+Math.PI);o.vx=x*2.6;o.vz=z*2.6}}
  if(r.end&&!f.landed&&f.t>r.dur*.6){f.landed=1;land(f,.5)}
  f.pose(dt,sample(r.k,f.t,f.buf));if(f.t>=r.dur){f.boost=0;if(r.up)f.set('getup',.05),f.t=.44;else if(r.end){f.did?f.set('getup',.05):lay(f,.9)}else if(!f.did){stand(f);f.cool=.5}else stand(f)}}

// ---- 打つ・蹴る・つかむ（人もコンピュータも同じ） ----
const FREE=['idle'];
function act(f,b){const o=other(f);if(G.mode!=='fight')return false;
  if(G.cl){if(G.cl.A!==f||b==='sp')return false;clinchDo({hit:0,kick:1,grab:2}[b]);return true}
  if(f.state==='out')return outAct(f,b);
  if(f.state==='run'){if(f.lean>0||f.forced&&!f.bnc)return false;if(b==='grab'){f.boost&&(f.wasB=1);return tryGrab(f)}rush(f,b==='hit'?f.c.runA:f.c.runB,b==='hit'?f.c.runAN:f.c.runBN);return true}
  if(f.state!=='idle'||clip)return false;const d=dist();
  if(b==='sp'){if(canSp(f,o))special(f,o);else if(canMist(f,o))mist(f);else return false;return true}
  if(o.state==='down'&&d<2.1&&o.inv>0)return false;if(o.state==='down'&&d<2.1&&o.t>.15){if(f.wpn&&b==='hit')return swing(f);if(b==='hit')doDrop(f,o);else if(b==='grab')startPin(f,o);else if(f.c.hold&&!(o.sq>G.t))o.sq=G.t+9,squeeze(f,o,...f.c.hold);else f.solo('stomp',()=>{if(clip||o.state!=='down'||dist()>1.9)return Sound.whoosh();hurt(o,3.5,{leg:1});land(o,.45);o.dn=Math.max(o.dn,o.t+.35)}),f.yaw=Math.atan2(o.x-f.x,o.z-f.z);return true}
  if(b==='hit'){if(f.wpn)return swing(f);strike(f)}else if(b==='kick')kick(f);else tryGrab(f);return true}
function connects(f,rg){const o=other(f),[x,z]=f.dir(),dx=o.x-f.x,dz=o.z-f.z,ff=dx*x+dz*z,ss=Math.abs(dx*z-dz*x);return !clip&&o.inv<=0&&ff>0&&ff<rg&&ss<.6&&!['down','fall','getup','pair','out'].includes(o.state)}
function hitOn(f,d,st,o2={}){const o=other(f),at=o.rig.wp('sp',V(0,.32,.12)),[x,z]=f.dir();
  if(o.state==='run'){hurt(o,d+4);big('カウンター！');Sound.hit(1.4);Sound.slam(.6);Sound.cheer();impact(at,{s:.14,h:.12,n:14,z:.6});flop(o,f.yaw+Math.PI);return}
  if(o.guard&&!o2.pierce){hurt(o,d*.2);o.solo('block');Sound.hit(.35);o.vx+=x*1.6;o.vz+=z*1.6;f.cool=Math.max(f.cool,.35);return}
  hurt(o,d,{leg:o2.leg||0,stun:st});impact(at,{s:.03+d*.008,h:.03+d*.006,n:5+d|0});o.vx+=x*1.5;o.vz+=z*1.5;
  if(o.state==='stagger')return;if(o.state==='rush'&&!o2.pierce)return;if(o.stun>=100){stagger(o,2.0);big('ふらついた！')}else o.solo('hit',null,.04)}
function strike(f){f.combo=f.comboT>0?(f.combo+1)%3:0;f.comboT=.9;const i=f.combo,n=f.c.hit[i],last=i===2;f.solo(n,()=>{if(!connects(f,last?1.55:1.4))return Sound.whoosh();n==='chop'?Sound.chop():Sound.hit(last?1.1:.8);const palm=n.startsWith('shotei');if(palm){Sound.slam(last?.6:.25);if(last){const o=other(f),[x,z]=f.dir();o.vx+=x*1.8;o.vz+=z*1.8}}hitOn(f,last?4.4:2.7,last?38:24)});f.adv=clamp(dist()-.85,0,.6)}
function kick(f){f.solo(f.c.kick,()=>{if(!connects(f,1.75))return Sound.whoosh();Sound.hit(1.1);Sound.slam(.25);hitOn(f,4.6,32,{leg:f.c.kick==='low'?1:.5})});f.adv=clamp(dist()-1.05,0,.45);f.isKick=1}
const kicking=o=>o.state==='solo'&&o.mv===o.c.kick&&!o.did;
function tryGrab(f){const o=other(f);
  if(kicking(o)&&dist()<2.1){catchLeg(f,o);return true}
  if(f.c.heel&&!f.wpn&&dist()>1.5&&Math.max(Math.abs(f.x),Math.abs(f.z))>HALF-.75&&f.state==='idle'){goOut(f);return true}
  const b=f.boost;f.solo('try',()=>{const d=dist();if(clip||d>1.5||o.inv>0||['down','fall','getup','pair','out'].includes(o.state))return Sound.whoosh();
    if(o.state==='run'){big('カウンター！');return doThrow(f,o,'armdrag',f.c.throws[0][0]==='armdrag'?f.c.throws[0][1]:'ショルダースルー',12)}
    if(kicking(o))return catchLeg(f,o);if(o.state==='rush'||o.state==='solo'&&SOLO[o.mv].hit&&!o.did)return Sound.whoosh();o.was=o.state;if(b)return doThrow(f,o,f.c.throws[1][0],f.c.throws[1][1],f.c.throws[1][2]*1.15);clinch(f,o)});f.adv=clamp(dist()-.9,0,b?1.2:.5);return true}

// ---- ヨミの反則 ----
const WP={hit:['ゴング',2],kick:['フォーク',3],grab:['椅子',2]};
function dropW(f){if(f.wpn){f.wpn.g.parent?.remove(f.wpn.g);f.wpn=null}}
function giveW(f,k,n){dropW(f);f.wpn={k,n,g:makeWeapon(k)};f.rig.J.hR.add(f.wpn.g);big(k+'！');Sound.cheer()}
function addFoul(f){f.foul++;if(f===me||f===op){const e=$('foul');e.hidden=false;e.textContent=`${f.c.name}の反則 ${f.foul} ／ 5`}if(f.foul>=5){win(other(f),'反則負け');return true}}
function goOut(f){const e=Math.abs(f.x)>Math.abs(f.z);f.nx=e?Math.sign(f.x):0;f.nz=e?0:Math.sign(f.z);if(f.nz<0){f.x=Math.abs(f.x)<2?(f.x<0?-2.2:2.2):f.x}f.yaw=Math.atan2(f.nx,f.nz);f.set('out',.15);f.ph2='exit';f.ot=0;f.on=0;big('場外へ！');Sound.whoosh()}
function outAct(f,b){if(f.ph2==='walk'&&!f.wpn){const[k,n]=WP[b]||[];if(!k)return false;f.ph2='pick';f.t=0;f.did=0;f.pk=[k,n];f.yaw=Math.atan2(-f.nx,-f.nz);f.blend(.15);return true}if(f.ph2==='walk'){f.ph2='back';f.t=0;f.blend(.12);f.yaw=Math.atan2(-f.nx,-f.nz);return true}return false}
function outStep(f,dt){f.t+=dt;const out=4.25,rim=HALF-.35;let p=S.idle;const place=r=>{if(f.nx)f.x=f.nx*r;else f.z=f.nz*r};
  if(f.ph2!=='exit'){f.ot+=dt;const n=Math.floor(f.ot/.95);if(n>f.on){f.on=n;count(n);Sound.ui();if(n>=10)return win(other(f),'リングアウト')}}
  if(f.ph2==='exit'||f.ph2==='back'){const u=clamp(f.t/.62,0,1),q=f.ph2==='exit'?u:1-u;place(lerp(rim,out,q));f.y=q>.6?lerp(0,-1.1,EASE.i((q-.6)/.4)):0;p=u>.12&&u<.86?S.slide:S.idle;if(p!==f.lp){f.blend(.14);f.lp=p}if(u>=1){if(f.ph2==='exit'){f.ph2='walk';f.t=0;f.y=-1.1;place(out);Sound.slam(.4)}else{f.y=0;place(rim);stand(f);f.inv=.5;f.cool=.2}f.blend(.15)}}
  else if(f.ph2==='pick'){p=sample(SOLO.stab.k,0,f.buf);p=f.buf;p.set(S.up1);p[L('sp')]=54+Math.sin(f.t*18)*4;p[L('aL')]=p[L('aR')]=96;if(f.t>.55&&!f.did){f.did=1;giveW(f,...f.pk)}if(f.t>.8){f.ph2='walk';f.t=0;f.blend(.2)}}
  else{let v=0;const tx=f.nx?0:1,tz=f.nx?1:0,s=f.ix*tx+f.iz*tz;v=s*2.6;let q=f.nx?f.z:f.x;q=clamp(q+v*dt,-2.5,2.5);if(f.nz<0&&Math.abs(q)<1.7)q=q<0?-1.7:1.7;f.nx?f.z=q:f.x=q;if(Math.abs(v)>.4)f.yaw+=wrap(Math.atan2(tx*v,tz*v)-f.yaw)*Math.min(1,dt*10);else f.yaw+=wrap(Math.atan2(-f.nx,-f.nz)-f.yaw)*Math.min(1,dt*6);p=walkPose(f,dt,Math.abs(v),0);
    // 武器を持ってリングへスティックを倒すと戻る
    if(human(f)&&f.wpn&&f.ix*-f.nx+f.iz*-f.nz>.6)outAct(f,'hit')}
  f.pose(dt,p)}
function swing(f){const w=f.wpn,fk=w.k==='フォーク',o=other(f);f.solo(fk?'stab':'swing',()=>{const dn=o.state==='down'&&dist()<1.6;if(!dn&&!connects(f,1.55))return Sound.whoosh();const at=o.rig.wp(dn?'sp':'hd',V(0,.12,.1));
    if(fk){hurt(o,3.5,{});Sound.chop();for(const t of[.0,.2,.4])wait(t,()=>{if(clip||G.mode!=='fight')return;hurt(o,2);Sound.hit(.7);impact(o.rig.wp('hd',V(0,.12,.1)),{s:.05,h:.03,col:0xffd060,c2:0xffb020,n:12})});if(!dn){stagger(o,2.2);o.blind=2.2}}
    else{Sound.clang();if(w.k==='ゴング')Sound.bell(1);Sound.slam(.7);hurt(o,w.k==='椅子'?11:8);impact(at,{s:.16,h:.12,n:16,col:0xffe0a0});if(!dn){if(w.k==='椅子')flop(o,f.yaw+Math.PI);else{stagger(o,3)}}}
    heat=1;Sound.boo?.();if(addFoul(f))return;if(--w.n<=0)wait(.55,()=>dropW(f))});f.adv=clamp(dist()-.9,0,.6);return true}

// ---- 3カウント ----
function startPin(A,B){dropW(A);pair('pin',A,B,{yaw:downYaw(B),bl:.25});G.pin={A,B,n:0,t:-.35};const y=clip.yaw,c=Math.cos(y),s=Math.sin(y);ref.x=clip.cs.x+1.25*c+.5*s;ref.z=clip.cs.z-1.25*s+.5*c;ref.yaw=y-Math.PI/2;ref.set('slap',.2);
  B.pins++;if(human(B))G.m={k:'kick',v:0,need:Math.round(3+B.pins*1.1+(100-B.hp)*.1+level*1.5)};else{const h=B.hp;G.pin.out=h<=0?9:h<9?(P(.45)?9:2.86):h<24?(P(.1+B.pins*.05)?9:rnd(2.5,2.9)):h<45?rnd(1.7,2.4):rnd(.7,1.5)}}
function pinTick(dt){const p=G.pin;p.t+=dt;const st=.82;if(p.out&&p.t/st>p.out&&p.t/st<3)return pinEnd(p.out>2.7?'カウント2.9！':'返した！');
  if(p.t>=st*(p.n+1)){p.n++;count(p.n);Sound.slam(.45);shake=calm?0:.03;heat=Math.min(1,heat+.2);if(p.n===3){G.pin=null;G.m=null;return win(p.A,'3カウント')}}}
function pinEnd(txt){const{A,B}=G.pin;G.pin=null;G.m=null;big(txt);Sound.cheer();clip=null;A.rebase();B.rebase();pair('kickout',A,B,{yaw:downYaw(B),bl:.1,done:()=>{stand(A);A.cool=.7;B.hp=human(B)?Math.max(B.hp-1,10):Math.max(B.hp-3,2);if(human(B)){B.set('getup');B.inv=1.2}else{lay(B,.25);B.inv=1.1}}});ref.set('idle',.3)}
function win(A,how){if(G.mode!=='fight')return;G.mode='over';G.won=A;const w=A,l=other(A);Sound.bell(3);G.m=G.ring=G.cl=null;for(const i of['mash','ring','warn'])$(i).hidden=true;big(how);heat=1;
  wait(1.3,()=>{if(clip){const c=clip;clip=null;c.A.rebase();c.B.rebase()}G.pin=null;for(const f of[w,l]){dropW(f);f.y=0;f.blind=0}w.x=clamp(w.x,-1,1);w.z=.9;if(hyp(w.x-l.x,w.z-l.z)<1.7){l.x=w.x>0?-1.5:1.5;l.z=-1}l.x=clamp(l.x,-2.4,2.4);l.z=clamp(l.z,-2.4,1);w.yaw=0;lay(l,999);w.cur.set(S.idle);w.solo('w');w.hold=true;G.cineW=w;ref.set('idle');ref.x=-1.9;ref.z=-1.9;cut=1;camAz=0;Sound.cheer()});
  wait(3.1,()=>{const a=A===me;$('et').textContent=a?'勝利！':'敗れた…';$('es').textContent=`${Math.floor(G.t/60)}分${Math.floor(G.t%60)}秒　${how}`;$('big').classList.remove('on');$('end').hidden=false;for(const i of['pad','stick','hud'])$(i).hidden=true})}

// ---- 入力 ----
const push=b=>{if(G.mode!=='fight')return;if(G.ring&&!G.ring.hit&&clip){const u=(clip.t-G.ring.a)/(G.ring.b-G.ring.a);G.ring.hit=Math.abs(u-.8)<.22?'p':'m';Sound.ui();return}
  const m=G.m;if(m){if(m.k==='kick'){m.v+=100/m.need;Sound.ui();if(m.v>=100&&G.pin)pinEnd('返した！');return}if(m.k==='tear'){m.v+=100/m.need;Sound.ui();if(m.v>=100&&G.cl)clinchBreak();return}if(m.k==='hold'){if(clip&&clip.t>=m.at){m.v+=human(m.A)?6.4:-6.4;Sound.hit(.2)}return}}
  if(me.state==='down'&&me.t<me.dn){me.dn-=.12;return}me.q={b,t:.28};flush()};
function flush(){if(me.q&&act(me,me.q.b))me.q=null}
for(const[i,b]of[['b1','hit'],['b2','grab'],['b3','kick'],['b4','sp']])$(i).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();push(b)});
let sid=null,sx=0,sy=0;const st=$('stick');
// 2回はじくとダッシュ
let fl={out:false,x:0,y:0,at:-9};
function flick(){const l=hyp(input.x,input.y);if(!fl.out&&l>.62){fl.out=true;const x=input.x/l,y=input.y/l,now=performance.now()/1000;if(now-fl.at<.42&&x*fl.x+y*fl.y>.6){fl.at=-9;dash(x,y)}else{fl.at=now;fl.x=x;fl.y=y}}else if(l<.35)fl.out=false}
const toWorld=(x,y)=>[x*Math.cos(camAz)+y*Math.sin(camAz),-x*Math.sin(camAz)+y*Math.cos(camAz)];
function dash(x,y){if(G.mode!=='fight'||me.state!=='idle'||clip)return;const[a,b]=toWorld(x,y),l=hyp(a,b);startRun(me,a/l,b/l);G.dashed=1}
addEventListener('pointerdown',e=>{if(G.mode!=='fight'||e.target.closest('button,#help'))return;if((G.ring&&!G.ring.hit)||G.m){push('hit');if(G.m?.k!=='tear')return}if(sid==null&&e.clientX<W*.62){sid=e.pointerId;sx=e.clientX;sy=e.clientY;st.style.left=sx+'px';st.style.top=sy+'px';st.style.opacity=1;fl.out=false}});
addEventListener('pointermove',e=>{if(e.pointerId!==sid)return;let x=e.clientX-sx,y=e.clientY-sy;const l=hyp(x,y),m=48;if(l>m){x*=m/l;y*=m/l}st.firstElementChild.style.transform=`translate(${x}px,${y}px)`;const k=l<8?0:1;input.x=x/m*k;input.y=y/m*k;flick()});
const rel=e=>{if(e.pointerId!==sid)return;sid=null;input.x=input.y=0;fl.out=false;st.firstElementChild.style.transform='';home()};addEventListener('pointerup',rel);addEventListener('pointercancel',rel);
function home(){st.style.left='88px';st.style.top=(H-112)+'px';st.style.opacity=.55}addEventListener('resize',home);
const keys={};addEventListener('keydown',e=>{if(e.repeat)return;keys[e.code]=1;const b={KeyJ:'hit',KeyK:'grab',KeyI:'kick',KeyL:'sp'}[e.code];if(b)push(b);kb()});addEventListener('keyup',e=>{keys[e.code]=0;kb()});
function kb(){if(sid!=null)return;const x=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),y=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0),l=hyp(x,y)||1;input.x=x/l;input.y=y/l;flick()}
for(const ev of['contextmenu','dblclick','gesturestart'])document.addEventListener(ev,e=>e.preventDefault());

// ---- コンピュータ ----
function think(f,dt){const o=other(f),lv=LV[level],d=dist();f.ix=f.iz=0;f.cool-=dt;
  if(f.state==='out'){f.pt=(f.pt||0)-dt;if(f.ph2==='walk'&&f.t>.35)act(f,any(['hit','kick','grab']));return}
  if(f.state==='run'){if(f.lean>0||f.forced&&!f.bnc)return;const[x,z]=f.dir(),ff=(o.x-f.x)*x+(o.z-f.z)*z,ss=Math.abs((o.x-f.x)*z-(o.z-f.z)*x);if(ff>0&&ff<1.75&&ss<.7&&!['down','getup','fall','out'].includes(o.state)){if(!f.forced||P(dt*7*lv.wit)){act(f,P(.55)?'hit':'kick')}}return}
  if(f.state==='solo'&&f.mv==='whip'&&f.t>.35&&o.state==='run')f.set('idle',.1);if(f.state!=='idle'||clip)return;const dx=o.x-f.x,dz=o.z-f.z,ux=dx/(d||1),uz=dz/(d||1);let go=0,side=Math.sin(time*.8+f.c.scale*90)*.35;
  // 走ってくる相手への反応
  if(o.state==='run'&&o.forced){f.guard=false;if(o.bnc&&!o.lean&&d<1.9&&!f.wh){f.wh=1;const r=Math.random();if(r<.45)act(f,'kick');else if(r<.8)act(f,'grab');else act(f,'hit')}else if(!f.wh&&d>1.2&&P(dt*.9)&&!o.bnc)startRun(f,ux,uz);return}f.wh=0;
  if((o.state==='run'||o.state==='rush')&&d<2.2&&!f.rx1){f.rx1=1;const r=Math.random();if(r<lv.wit*.4&&o.state==='run'&&d<1.7){act(f,P(.5)?'kick':'grab');return}if(r<lv.wit*.75)f.dodge=.45}if(o.state!=='run'&&o.state!=='rush')f.rx1=0;
  if(f.dodge>0){f.dodge-=dt;side=2.2*(f.ds||=P(.5)?1:-1);f.ix=uz*side;f.iz=-ux*side;return}f.ds=0;
  if(o.state==='solo'&&SOLO[o.mv].hit&&o.t<.06&&!f.gT&&P(lv.wit*.45)){f.gT=.45;if(kicking(o)&&P(lv.wit*.5)&&d<1.9){act(f,'grab');return}}
  if(f.gT>0){f.gT-=dt;f.guard=true;return}f.gT=0;f.guard=false;
  if(f.plan==='rope'){const l=Math.max(Math.abs(f.x),Math.abs(f.z));if(o.state==='out'||f.wpn){f.plan=null}else if(l>HALF-.7&&d>1.5){f.plan=null;f.cool=.4;act(f,'grab');return}else{const e=Math.abs(f.x)>Math.abs(f.z);f.ix=e?Math.sign(f.x||1):0;f.iz=e?0:Math.sign(f.z||1);if((f.pt-=dt)<0)f.plan=null;return}}
  if(o.state==='out'){f.ix=-f.x*.6;f.iz=-f.z*.6;return}
  if(o.state==='getup'||o.state==='fall'||o.inv>0){if(f.cool<=0&&o.t<.2&&d>.8&&P(.2*f.c.spd)){f.cool=.6;const e=Math.abs(ux)>Math.abs(uz);return startRun(f,e?-Math.sign(ux):0,e?0:-Math.sign(uz))}go=d<1.7?-.8:d>2.6?.5:0}
  else if(o.state==='down'){const near=d<1.85;if(f.cool<=0){if(canSp(f,o)&&o.t<1.2){f.cool=1;return void act(f,'sp')}if(f.c.heel&&!f.wpn&&f.foul<3&&P(.28)){f.plan='rope';f.pt=2.6;return}if(near){f.cool=rnd(.5,1.1)*lv.think;const r=Math.random();act(f,o.hp<30&&r<.7||r<.1?'grab':r<.72?'hit':'kick');return}}go=near?0:1.5}
  else if(o.state==='stagger'){if(f.cool<=0||d<1.4){if(canSp(f,o)&&P(.8)){f.cool=1;return void act(f,'sp')}if(d<1.35&&f.cool<.3){f.cool=rnd(.4,.8)*lv.think;return void act(f,f.wpn?'hit':P(.72)?'grab':'hit')}}go=2}
  else if(f.cool<=0){if(canSp(f,o)&&f.c.sp.need==='near'){f.cool=1;return void act(f,'sp')}
    if(canMist(f,o)&&d<2.2&&P(.35)){f.cool=1.2*lv.think;return void act(f,'sp')}
    if(d>2.1&&P(.42*f.c.spd)){f.cool=rnd(1,1.8)*lv.think;return P(.6)?startRun(f,ux,uz):startRun(f,Math.abs(ux)>Math.abs(uz)?-Math.sign(ux):0,Math.abs(ux)>Math.abs(uz)?0:-Math.sign(uz))}
    if(d<1.45){if(f.chain>0){f.chain--;f.cool=rnd(.02,.1);return void act(f,'hit')}const r=Math.random();if(r<.46){f.chain=any([0,1,2,2]);f.cool=.05;act(f,'hit')}else if(r<.68){act(f,'kick');f.cool=rnd(.7,1.4)*lv.think}else if(r<.92){act(f,'grab');f.cool=rnd(.7,1.3)*lv.think}else f.cool=.6;if(!f.chain&&f.cool<.5)f.cool=rnd(.5,1.2)*lv.think;return}go=1.7}
  else go=d>1.9?1.1:d<1.05?-.8:0;
  f.ix=ux*go/2.4+uz*side*.5;f.iz=uz*go/2.4-ux*side*.5}
function cpuClinch(dt){const c=G.cl;c.t+=dt;const A=c.A,B=c.B;
  if(human(A)){const l=hyp(input.x,input.y);if(l<.35)c.free=true;if(c.free&&l>.7&&c.t>.16){const[x,z]=toWorld(input.x,input.y);return whip(x,z)}
    if(!c.weak&&c.t>.8&&P(dt*(.5+LV[level].wit*1.4)))return clinchBreak();if(c.t>2.4)return clinchBreak()}
  else if(c.t>c.ch){const r=Math.random();if(r<.34){const e=Math.abs(A.x)>Math.abs(A.z);return whip(e?-Math.sign(A.x||1):rnd(-.2,.2),e?rnd(-.2,.2):-Math.sign(A.z||1))}clinchDo(r<.6?0:r<.84?1:2)}
  if(G.m?.k==='tear')G.m.v=Math.max(0,G.m.v-dt*16)}

// ---- 1人ぶんの進行 ----
function step(f,dt){const o=other(f);f.inv=Math.max(0,f.inv-dt);f.blind=Math.max(0,f.blind-dt);f.comboT-=dt;f.stun=Math.max(0,f.stun-dt*11);const dm=Math.exp(-dt*7);f.x+=f.vx*dt;f.z+=f.vz*dt;f.vx*=dm;f.vz*=dm;
  if(f!==ref&&G.mode==='fight'){if(human(f)){[f.ix,f.iz]=toWorld(input.x,input.y);if(f.q){f.q.t-=dt;if(f.q.t<=0)f.q=null;else flush()}}else think(f,dt)}else if(f!==ref)f.ix=f.iz=0;
  if(f.state==='pair')return;let p=S.idle;
  switch(f.state){
    case'idle':{const v=2.75*f.c.spd*(1-f.leg*.03),mx=f.ix*v,mz=f.iz*v;f.x+=mx*dt;f.z+=mz*dt;f.face(o,dt,10);const[x,z]=f.dir(),fw=mx*x+mz*z,sd=mx*z-mz*x;if(human(f))f.guard=dist()<2&&(f.ix*x+f.iz*z)<-.45;p=walkPose(f,dt,fw,sd);
      if(f.guard&&dist()<2){p[L('aL')]=p[L('aR')]=84;p[L('eL')]=p[L('eR')]=118;p[L('sp')]=20}
      if(f.wpn){p[L('aR')]=70;p[L('eR')]=100}break}
    case'solo':{const m=SOLO[f.mv];f.t+=dt;if(m.hit&&f.t<m.hit){if(f.adv){const[x,z]=f.dir();f.x+=x*f.adv*dt/m.hit;f.z+=z*f.adv*dt/m.hit}f.face(o,dt,f.mv==='w'?0:5)}if(m.hit&&!f.did&&f.t>=m.hit){f.did=1;f.fx?.();if(f.state!=='solo')return}
      if(f.t>=m.dur&&!f.hold){f.set('idle',.12);p=S.idle}else p=sample(m.k,f.hold?Math.min(f.t,1.2):f.t,f.buf);break}
    case'run':return runStep(f,dt),fence(f);
    case'rush':return rushStep(f,dt),fence(f);
    case'out':return outStep(f,dt);
    case'getup':f.t+=dt;p=sample(SOLO.getup.k,f.t,f.buf);if(f.t>SOLO.getup.dur){stand(f);f.inv=human(f)?.7:.35;f.cool=rnd(.1,.6)*LV[level].think}break;
    case'down':f.t+=dt;p=S.down;if(f.t>f.dn&&G.mode==='fight')f.set('getup');break;
    case'fall':f.t+=dt;p=sample(SOLO.fall.k,f.t,f.buf);if(f.t>.4&&!f.did){f.did=1;land(f,.8)}if(f.t>.62){f.rebase();lay(f,downTime(f));p=S.down}break;
    case'stagger':f.t+=dt;p=f.buf;p.set(f.blind>0?S.blind:S.stagger);p[L('sp')+2]+=Math.sin(f.t*5)*9;p[L('sp')]+=Math.sin(f.t*3.3)*5;f.yaw+=Math.sin(f.t*1.7)*dt*(f.blind>0?1.6:.5);if(f.t>f.dn){stand(f);f.cool=.4}break;
    case'slap':{f.t+=dt;const u=((G.pin?G.pin.t/.82:0)%1+1)%1;p=f.buf;p.set(S.up1);p[L('p')+1]=.38;p[L('sp')]=44;p[L('lL')]=p[L('lR')]=30;p[L('kL')]=p[L('kR')]=110;p[L('aR')]=u>.6?lerp(50,150,Math.sin((u-.6)/.4*Math.PI)):62;break}}
  fence(f);f.pose(dt,p)}
function fence(f){if(f.state==='out')return;const l=HALF-.28;f.x=clamp(f.x,-l,l);f.z=clamp(f.z,-l,l)}
// めりこみ防止
function apart(){if(clip||[me,op].some(f=>['down','fall','getup','run','rush','out'].includes(f.state)))return;const dx=op.x-me.x,dz=op.z-me.z,d=hyp(dx,dz)||.01,m=.74;if(d<m){const k=(m-d)/2/d;me.x-=dx*k;me.z-=dz*k;op.x+=dx*k;op.z+=dz*k}}
const tA=new Float32Array(N),tB=new Float32Array(N),vt=V();
function pairStep(dt){const c=clip,m=c.m;c.t+=dt;while(c.ev.length&&c.t>=c.ev[0][0]){const e=c.ev.shift();e[1]();if(clip!==c)return}
  const t=Math.min(c.t,m.dur);sample(m.A,t,tA);sample(m.B,t,tB);const hold=G.m?.k==='hold'&&c.t>=G.m.at,q=hold?G.m.v/100:0;
  if(hold){const w=Math.sin(time*19)*2.5;if(c.name==='four'){tA[L('sp')]-=q*24;tA[L('hd')]-=q*20;tA[L('p')+1]+=q*.05}else if(c.name==='armbar'){tA[L('p')+1]+=q*.16;tA[L('sp')]-=q*22}else tA[L('sp')]+=w*.8-(c.name==='bearhug'?q*10:0);
    if(c.name==='manji'){tB[L('sp')]+=w+q*8;tB[L('aR')+2]+=w*2}else if(c.name==='choke'||c.name==='bearhug'){tB[L('hd')]+=w*3;tB[L('lL')]+=Math.sin(time*12)*22;tB[L('lR')]-=Math.sin(time*12)*22;tB[L('kL')]+=20}else{tB[L('sp')]+=w*2+Math.sin(time*5)*10;tB[L('hd')+1]=Math.sin(time*9)*30;tB[L('aR')]+=Math.cos(time*8)*24;if(c.name==='four')tB[L('aL')]+=Math.sin(time*7)*24}}
  if(c.name==='lock'){const w=Math.sin(time*7)*3;tA[L('sp')]+=w;tB[L('sp')]-=w}
  if(c.name==='pin'&&G.pin&&human(c.B)){tB[L('lL')]+=Math.max(0,Math.sin(time*11))*22;tB[L('kL')]+=20}
  c.B.pose(dt,tB);c.A.pose(dt,tA);
  for(const[w,l,o,j,off,a,b]of m.ik||[]){if(t<a||t>b)continue;const k=Math.min(1,(c.t-a)/.12,b>8?1:(b-t)/.1),X=w==='A'?c.A:c.B,Y=w==='A'?c.B:c.A;ik(X.rig,l,Y.rig.wp(j,vt.set(...off),vt),k)}
  if(c.t>=m.dur&&!c.hold)endPair()}

// ---- カメラ ----
const cp=V(),cl=V();
function camera(dt){let k=Math.min(1,dt*4.5);const pf=Math.max(1,.95/cam.aspect),tall=cam.aspect<.8;
  if(G.mode==='title'){const a=Math.sin(time*.25)*.2,d=tall?7.2:5.6;cp.set(Math.sin(a)*d,1.3,Math.cos(a)*d);cl.set(0,tall?.98:1.12,0);k=1}
  else if(G.mode==='pick'){const s=tall?1:0,d=tall?4.9:4.0;cp.set(s?0:.75,1.2,d);cl.set(s?0:.75,s?.28:.95,0);k=1;cam.updateProjectionMatrix()}
  else if(G.cineW){const w=G.cineW,a=Math.sin(time*.5)*.3;cl.set(w.x,1.1,w.z);cp.set(w.x+Math.sin(a)*3.7*Math.sqrt(pf),.95,w.z+Math.cos(a)*3.7*Math.sqrt(pf))}
  else if(clip&&clip.name!=='lock'){const c=clip.ca,a=clip.yaw+c.az/RAD*clip.flip,e=(c.el+4)/RAD,d=c.d*Math.min(1.7,pf);vt.set(...c.look).applyAxisAngle(V(0,1,0),clip.yaw).add(clip.cs);cl.copy(vt);const aa=a+clip.t*.05*clip.flip;cp.set(Math.sin(aa)*Math.cos(e)*d,Math.sin(e)*d+.1,Math.cos(aa)*Math.cos(e)*d).add(vt)}
  else{const dx=op.x-me.x,dz=op.z-me.z,s=hyp(dx,dz);let a=Math.atan2(dx,dz)+Math.PI/2;a=Math.abs(wrap(a-camAz))<Math.PI/2?a:a+Math.PI;const mov=me.state==='run'||op.state==='run'||me.state==='rush'||me.state==='out'||op.state==='out';if(s>.9&&!mov)camAz=wrap(camAz+clamp(wrap(a-camAz)*.8,-.7,.7)*dt);
    const hw=Math.tan(21/RAD)*cam.aspect,sx=Math.abs(dx*Math.cos(camAz)-dz*Math.sin(camAz)),out=me.state==='out'||op.state==='out';let d=clamp((Math.min(Math.max(sx,s*.5),out?6:5)+(tall?1.45:1.7))/(2*hw),4.6,tall?(out?18:15.5):11);cl.set((me.x+op.x)/2,(tall?.75:.95)-(out?.45:0),(me.z+op.z)/2);const e=(tall?.36:.25)+(out?.2:0);cp.set(cl.x+Math.sin(camAz)*Math.cos(e)*d,cl.y+Math.sin(e)*d,cl.z+Math.cos(camAz)*Math.cos(e)*d)}
  if(G.mode==='fight'&&!clip&&(me.state==='run'||op.state==='run'||me.state==='out'))k=Math.min(1,dt*8);if(cut){k=1;cut=0}cs.p.lerp(cp,k);cs.l.lerp(cl,k);cam.position.copy(cs.p);cam.lookAt(cs.l);arena.ropes(cam.position);if(G.mode==='fight'||G.mode==='over')ref.show(hyp(ref.x-cam.position.x,ref.z-cam.position.z)>2.9||!!G.pin);if(shake>.002){cam.position.x+=(Math.random()-.5)*shake;cam.position.y+=(Math.random()-.5)*shake;shake*=Math.exp(-dt*9)}}

// ---- 表示 ----
const set=(id,k,v)=>{const e=$(id);if(e[k]!==v)e[k]=v},cls=(id,c,v)=>$(id).classList.toggle(c,!!v);
const brk=t=>t.replace(/(スラム|ブレーン|バスター|スクリュー|ラリアット|アタック|エルボー|キック|ドロップ|プレス|クロス|固め|背負い|ブーツ|ニー|DDT|ハッグ|ホイップ|ムーン|サルト|蹴り|逆十字|落とし|スピン|砕き|絞め|つけ)/g,'\u200b$1');
function ui(dt){if(G.mode!=='fight')return;for(const[f,s]of[[me,'A'],[op,'B']]){$('hp'+s).style.transform=`scaleX(${f.hp/100})`;$('sp'+s).style.transform=`scaleX(${f.sp/100})`;cls('sp'+s,'full',f.sp>=(f.c.sp.at||100))}
  const d=dist(),c=me.c,free=!clip&&me.state==='idle',dn=op.state==='down'&&d<2.1&&op.inv<=0,cl_=G.cl?.A===me,run=me.state==='run',out=me.state==='out',atRope=c.heel&&!me.wpn&&free&&d>1.5&&Math.max(Math.abs(me.x),Math.abs(me.z))>HALF-.75;
  const sh=s=>s.replace('（反則）','');const live0=!!G.m&&(G.m.k!=='hold'||clip&&clip.t>=G.m.at);let a='打つ',b='蹴る',g='つかむ';
  if(cl_)[a,b,g]=c.throws.map(t=>sh(t[1]));else if(out)[a,b,g]=me.wpn?['もどる','もどる','もどる']:['ゴング','フォーク','椅子'];else if(run)[a,b]=[c.runAN,c.runBN];else if(dn)[a,b,g]=[me.wpn?me.wpn.k:c.drop[1],c.hold&&!(op.sq>G.t)?c.hold[1]:'ふみつけ','フォール'];else{if(me.wpn)a=me.wpn.k;if(kicking(op)&&d<2.1)g='足を取る';else if(atRope)g='場外へ'}
  if(live0)a=b=g='連打！';for(const[i,t]of[['b1',a],['b3',b],['b2',g]]){set(i,'textContent',brk(t));cls(i,'long',t.length>4)}
  cls('b1','go',live0||cl_||dn&&free);cls('b3','go',live0||cl_);cls('b2','go',live0||cl_||kicking(op)&&d<2.1&&free||dn&&free&&op.hp<30);
  const sp=free&&canSp(me,op),ms=free&&canMist(me,op);$('b4').hidden=!(sp||ms||me.sp>=(c.sp.at||100)&&!out);set('b4','textContent',ms?'毒霧':brk(sh(c.sp.name)));cls('b4','go',sp);cls('b4','off',!sp&&!ms);cls('b4','long',!ms);
  G.hT=(G.hT||0)-dt;if(G.hT<=0){let h='';const k=G.m?.k;if(G.ring)h='輪が重なる時にタップ！';else if(k)h='';else if(cl_)h=G.t<40||G.cl.t>.7?'技をえらぶ！ スティックでロープに振る':'';else if(out)h=me.wpn?'カウント10までにもどれ！':'凶器をえらべ！';else if(kicking(op)&&d<2.1)h='「つかむ」で足を取れ！';else if(op.state==='run'&&op.forced&&op.bnc)h='かえってきた！ 打て！';else if(op.state==='run'&&op.forced)h='もどってくるぞ！';else if(op.state==='run'||op.state==='rush')h='よけるか、打ちかえせ！';else if(sp)h='「'+c.sp.name+'」のチャンス！';else if(dn&&free)h=op.hp<30?'弱っている！「フォール」':'';else if(free&&op.state==='stagger')h='ふらついた！「つかむ」';else if(free&&me.sp>=(c.sp.at||100))h=c.sp.need==='down'?'相手を倒して必殺！':c.sp.need==='stagger'?'ふらつかせて必殺！':'近づいて必殺！';else if(free&&G.t<7)h='近づいて「打つ」を連打';else if(free&&G.t<16&&!G.dashed)h='スティックを同じ方向に2回はじくとダッシュ';hint(h)}
  const w=$('warn'),wk=!clip&&(kicking(op)||(op.state==='run'&&!op.forced&&!op.lean)||op.state==='rush'&&!op.did);w.hidden=!wk;if(wk){const r=!kicking(op);w.className=r?'r':'';w.textContent=r?'！！':'！';const v=op.rig.wp('hd',V(0,.5,0)).project(cam);w.style.transform=`translate(${(v.x*.5+.5)*W}px,${(-v.y*.5+.5)*H}px) translate(-50%,-100%)`}
  const m=G.m,live=m&&(m.k!=='hold'||clip&&clip.t>=m.at);$('mash').hidden=!live;if(live){set('mt','textContent',m.k==='kick'?'連打で返せ！':m.k==='tear'?'連打でふりほどけ！':human(m.A)?'連打でしめ上げろ！':'連打で逃げろ！');$('mb').style.transform=`scaleX(${clamp(m.k==='hold'&&!human(m.A)?100-m.v:m.v,0,100)/100})`}
  const r=G.ring;$('ring').hidden=!r||!clip;if(r&&clip){const u=clamp((clip.t-r.a)/(r.b-r.a),0,1.2);const v=me.rig.wp('pel').project(cam);$('ring').style.left=(clamp(v.x,-.7,.7)*.5+.5)*W+'px';$('ring').style.top=(clamp(-v.y,-.6,.6)*.5+.5)*H+'px';$('ring').firstElementChild.style.transform=`translate(-50%,-50%) scale(${r.hit?1:Math.max(.9,1+(.8-u)*2.6)})`;$('ring').className=r.hit||''}}

// ---- 毎フレーム ----
function refStep(dt){if(ref.state==='slap')return step(ref,dt);let v=0;const mx=(me.x+op.x)/2,mz=(me.z+op.z)/2;if(G.mode==='fight'){let tx=clamp(mx-Math.sin(camAz)*2.1,-2.5,2.5),tz=clamp(mz-Math.cos(camAz)*2.1,-2.5,2.5);if(clip){const dx=ref.x-clip.cs.x,dz=ref.z-clip.cs.z,d=hyp(dx,dz)||1;tx=d<2.3?ref.x+dx/d:ref.x;tz=d<2.3?ref.z+dz/d:ref.z}for(const f of[me,op])if(f.state==='run'||f.state==='rush'){const ax=ref.x-f.x,az=ref.z-f.z,q=hyp(ax,az);if(q<1.3){tx=ref.x+ax/q*1.5;tz=ref.z+az/q*1.5}}
    const dx=tx-ref.x,dz=tz-ref.z,d=hyp(dx,dz);v=d>.3?Math.min(2.6,d*1.6):0;if(d>.01){ref.x=clamp(ref.x+dx/d*v*dt,-2.75,2.75);ref.z=clamp(ref.z+dz/d*v*dt,-2.75,2.75)}ref.yaw+=wrap(Math.atan2(mx-ref.x,mz-ref.z)-ref.yaw)*Math.min(1,dt*6)}ref.pose(dt,walkPose(ref,dt,v,0))}
function tick(raw){raw=Math.min(raw,.05);time+=raw;let dt=raw;if(slowT>0){slowT-=raw;dt*=slow}if(hitstop>0){hitstop-=raw;dt*=.06}
  if(G.mode==='title'||G.mode==='pick')stage(raw);else{if(G.mode==='fight')G.t+=dt;for(let i=0;i<seq.length;i++){const s=seq[i];s.t-=dt;if(s.t<=0){seq.splice(i--,1);s.f()}}
    if(G.cl)cpuClinch(dt);if(G.m?.k==='hold')holdTick(dt);if(G.pin)pinTick(dt);step(me,dt);step(op,dt);apart();if(clip)pairStep(dt);refStep(dt)}
  heat=Math.max(.15,heat-dt*.09);Sound.heat(heat);arena.crowd(raw,heat);arena.light(raw);arena.parts(dt);arena.ropeStep(dt);camera(raw);ui(raw)}

// ---- タイトル・選手えらび ----
let sel=store.get('me',0),foe=store.get('foe',2),phase=0,spin=0;if(foe===sel)foe=(sel+1)%5;
const tp=new Float32Array(N);
function stage(dt){spin+=dt;if(G.mode==='pick'){const f=F[phase?foe:sel];tp.set(phase?S.idle:S.idle);const u=Math.sin(spin*2);tp[L('sp')]+=u*2;tp[L('aL')]+=u*3;tp[L('aR')]+=u*3;f.yaw=Math.sin(spin*.6)*.55;f.pose(dt,tp);return}
  F.forEach((f,i)=>{tp.set(i===2||i===0||i===4?S.w:S.idle);tp[L('sp')]+=Math.sin(time*2+i)*1.5;if(i!==1&&i!==3)tp[L('hd')]=5;f.pose(dt,tp)})}
function hideAll(){document.body.classList.toggle('pk',G.mode==='pick');for(const f of F){dropW(f);f.show(false).clear()}ref.show(false)}
const SPOT=[[0,.75,0],[-1.02,-.1,.2],[1.75,-1.0,-.25],[1.0,-.1,-.2],[-1.75,-1.0,.25]];
function title(){G={mode:'title'};seq=[];clip=null;hideAll();const n=cam.aspect<.8;F.forEach((f,i)=>{const[x,z,y]=SPOT[i];f.show(true);f.x=x*(n?.62:1);f.z=z*(n?1.25:1);f.yaw=y});document.body.classList.remove('play');for(const i of['pick','mash','ring','warn','hud','pad','stick','end'])$(i).hidden=true;$('title').hidden=false;$('big').classList.remove('on');$('cnt').classList.remove('on');arena.dim=1;arena.moodT=.2;heat=.7;cut=1}
$('chips').innerHTML=CH.map((c,i)=>`<button data-i="${i}" style="--c:${c.col}"><b>${c.s}</b><small>${c.type}</small></button>`).join('');
$('lv').innerHTML=LV.map((l,i)=>`<button data-l="${i}">${l.n}</button>`).join('');
function show(){const i=phase?foe:sel,c=CH[i];hideAll();const f=F[i];f.show(true);f.x=0;f.z=0;f.yaw=0;$('ph').textContent=phase?'相手をえらぶ':'自分の選手をえらぶ';$('pn').textContent=c.name;$('pc').textContent=c.cry;$('pa').textContent=c.about;$('ps').innerHTML=['力','速さ','頑丈さ'].map((n,k)=>`<span>${n}<i>${'■'.repeat(c.sta[k])}<u>${'■'.repeat(5-c.sta[k])}</u></i></span>`).join('');$('px').textContent='必殺：'+c.sp.name;
  for(const b of $('chips').children){const k=+b.dataset.i;b.setAttribute('aria-pressed',k===i);b.disabled=!!phase&&k===sel}for(const b of $('lv').children)b.setAttribute('aria-pressed',+b.dataset.l===level);$('lv').hidden=!phase;$('ok2').textContent=phase?'試合開始':'この選手にする';cut=1}
function pickScreen(){Sound.init();G={mode:'pick'};phase=0;spin=0;$('title').hidden=$('end').hidden=true;$('pick').hidden=false;document.body.classList.remove('play');document.body.classList.add('pk');for(const i of['hud','pad','stick'])$(i).hidden=true;arena.moodT=.15;show()}
for(const b of $('chips').children)b.onclick=()=>{const i=+b.dataset.i;if(phase)foe=i;else sel=i;Sound.ui();show()};for(const b of $('lv').children)b.onclick=()=>{level=+b.dataset.l;store.set('level',level);Sound.ui();show()};
$('ok2').onclick=()=>{Sound.ui();if(!phase){phase=1;store.set('me',sel);if(foe===sel)foe=(sel+1)%5;show()}else{store.set('foe',foe);if(!store.get('seen',0)){store.set('seen',1);help('リングへ',start)}else start()}};$('back').onclick=()=>{if(phase){phase=0;show()}else title()};
function start(){Sound.init();hideAll();me=F[sel];op=F[foe];seq=[];clip=null;slow=1;slowT=0;G={mode:'fight',t:0};me.show(true);op.show(true);ref.show(true).clear();me.x=-1.4;me.yaw=Math.PI/2;op.x=1.4;op.yaw=-Math.PI/2;ref.z=-2.1;op.cool=1.8;camAz=0;input.x=input.y=0;
  for(const i of['title','pick','end','help','foul','mash','ring','warn'])$(i).hidden=true;for(const i of['hud','pad','stick'])$(i).hidden=false;$('cnt').classList.remove('on');$('nA').textContent=me.c.name;$('nB').textContent=op.c.name;document.body.classList.add('play');document.body.style.setProperty('--me',me.c.col);arena.moodT=me.c.bgm||op.c.bgm?.6:0;arena.dim=1;home();Sound.play(me.c.bgm?1:0);Sound.bell(1);big('ゴング！');cut=1}
let after=null;function help(t,f){$('ok').textContent=t;after=f;$('help').hidden=false}
$('go').onclick=pickScreen;$('how').onclick=()=>help('わかった',null);$('ok').onclick=()=>{$('help').hidden=true;const f=after;after=null;f?.()};$('again').onclick=start;$('repick').onclick=()=>{Sound.stop();pickScreen()};$('totitle').onclick=()=>{Sound.stop();title()};
let snd=true;$('snd').onclick=()=>{snd=!snd;Sound.mute(!snd);$('snd').textContent='音 '+(snd?'オン':'オフ')};
document.addEventListener('visibilitychange',()=>Sound.suspend(document.hidden));addEventListener('resize',()=>{if(G.mode==='title')title()});
title();
let last=0,run=true;function loop(n){if(run){const d=Math.min(.1,(n-last)/1000||0);last=n;if(!document.hidden){tick(d);R.render(scene,cam)}}requestAnimationFrame(loop)}requestAnimationFrame(loop);
// 動作確認用
if(location.hash==='#test')window.__t={F,CH,ref,arena,pair,start,title,pickScreen,push,dash,act,input,startRun,stagger,lay,special,squeeze,giveW,goOut,clinch,startPin,win,get me(){return me},get op(){return op},get G(){return G},get clip(){return clip},choose(a,b,l=1){sel=a;foe=b;level=l},ready:Promise.all([...F,ref].map(f=>f.ready)),stop(){run=false},adv(s,h=1/30){for(let i=0;i<s/h-1e-6;i++)tick(h)},draw(){R.render(scene,cam)},cut(){cut=1}};
