// 試合の進行
import * as T from '../lib/three.module.min.js';
import {makeRig,LOOK,ik,IX,N,P} from './rig.js';
import {S,SOLO,PAIR,WIND,LARIAT,DROPKICK} from './moves.js';
import {makeArena,makeWeapon,HALF} from './arena.js';
import {Sound} from './audio.js';
import {wear} from './model.js';
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a);
const V=(x,y,z)=>new T.Vector3(x,y,z),TAU=Math.PI*2,wrap=a=>{a=(a+Math.PI)%TAU;return (a<0?a+TAU:a)-Math.PI};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.1,60),arena=makeArena(scene);
let W=1,H=1;function size(){W=innerWidth;H=innerHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}addEventListener('resize',size);size();
document.fonts?.load('76px "Dela Gothic One"','プロレスW').then(()=>arena.apron()).catch(()=>{});

// ---- 選手 ----
const EASE={s:t=>t*t*(3-2*t),l:t=>t,i:t=>t*t,o:t=>1-(1-t)*(1-t)};
function sample(keys,t,out){let i=0;while(i<keys.length-2&&t>keys[i+1].t)i++;const a=keys[i],b=keys[i+1]||a,u=b===a?0:EASE[b.e](clamp((t-a.t)/(b.t-a.t),0,1));for(let j=0;j<N;j++)out[j]=lerp(a.p[j],b.p[j],u);return out}
const rI=IX.r[0],RAD=180/Math.PI;
class Fighter{
  constructor(looks){this.rigs=looks.map(l=>makeRig(LOOK[l]));this.rigs.forEach((r,i)=>{r.root.visible=!i;scene.add(r.root)});this.rig=this.rigs[0];this.x=0;this.z=0;this.yaw=0;this.cur=new Float32Array(S.idle);this.from=new Float32Array(N);this.tgt=new Float32Array(N);this.bt=1;this.bd=.15;this.ph=0;this.sp=0;this.state='idle';this.t=0;this.vx=this.vz=0}
  look(i){this.rig.root.visible=false;this.rig=this.rigs[i];this.rig.root.visible=true}
  // 見た目を変えずに基準の位置と向きだけ移す
  frame(x,z,yaw){const p=this.cur,c=Math.cos(this.yaw),s=Math.sin(this.yaw),wx=this.x+p[0]*c+p[2]*s,wz=this.z-p[0]*s+p[2]*c,dx=wx-x,dz=wz-z,c2=Math.cos(yaw),s2=Math.sin(yaw);
    p[0]=dx*c2-dz*s2;p[2]=dx*s2+dz*c2;p[rI+1]=wrap(p[rI+1]/RAD+this.yaw-yaw)*RAD;p[rI]=wrap(p[rI]/RAD)*RAD;p[rI+2]=wrap(p[rI+2]/RAD)*RAD;this.x=x;this.z=z;this.yaw=yaw;this.blend()}
  rebase(){const p=this.cur,c=Math.cos(this.yaw),s=Math.sin(this.yaw);this.frame(this.x+p[0]*c+p[2]*s,this.z-p[0]*s+p[2]*c,this.yaw+p[rI+1]/RAD);this.x=clamp(this.x,-HALF+.25,HALF-.25);this.z=clamp(this.z,-HALF+.25,HALF-.25)}
  blend(d=.16){this.from.set(this.cur);this.bt=0;this.bd=d}
  set(st,d=.16){this.state=st;this.t=0;this.did=false;this.blend(d)}
  pose(dt,target,near){ // 角度は近い回り方で補間
    this.bt=Math.min(1,this.bt+dt/this.bd);const u=EASE.s(this.bt);
    for(let j=0;j<N;j++){let b=target[j],a=this.from[j];if(u<1&&j>=rI&&j<rI+3)a=b+wrap((a-b)/RAD)*RAD;this.cur[j]=lerp(a,b,u)}
    this.put()}
  put(){const r=this.rig.root;r.position.set(this.x,0,this.z);r.rotation.y=this.yaw;this.rig.apply(this.cur);const tl=this.rig.J.tail;if(tl){const t=performance.now()/1000;tl.forEach((g,i)=>g.rotation.set(-.12+Math.sin(t*2-i*.5)*.1,0,Math.sin(t*2.6-i*.6)*.16))}}
  face(o,dt,k=9){const a=Math.atan2(o.x-this.x,o.z-this.z);this.yaw+=wrap(a-this.yaw)*Math.min(1,dt*k)}
  dir(){return[Math.sin(this.yaw),Math.cos(this.yaw)]}
}
const me=new Fighter(['wataru','nue']),op=new Fighter(['gou','ren']),ref=new Fighter(['ref']);
// 全員にローポリのモデルを着せる（読みこめないときは、もとの体のまま）
const dress=(rig,who)=>wear(rig,new URL('../models/'+who+'.glb?v=3',import.meta.url).href,scene).catch(e=>console.warn(who+'のモデルを読みこめませんでした',e));
[[me,0,'wataru'],[me,1,'nue'],[op,0,'gou'],[op,1,'ren'],[ref,0,'ref']].forEach(([f,i,w])=>dress(f.rigs[i],w));
const L=k=>IX[k][0];
function walkPose(f,dt,fwd,side,out){const v=Math.hypot(fwd,side);f.sp=lerp(f.sp,v,Math.min(1,dt*12));f.ph+=dt*(4+f.sp*2.6);const a=out;a.set(S.idle);const k=clamp(f.sp/2.2,0,1),s=Math.sin(f.ph),c=Math.cos(f.ph),sg=fwd>=-.3?1:-1,run=clamp((f.sp-2.4)/2,0,1);
  const lf=30+run*26;a[L('lL')]=lerp(a[L('lL')],10+s*lf*sg,k);a[L('lR')]=lerp(a[L('lR')],10-s*lf*sg,k);a[L('kL')]=lerp(a[L('kL')],22+Math.max(0,c*sg)*(46+run*30),k);a[L('kR')]=lerp(a[L('kR')],22+Math.max(0,-c*sg)*(46+run*30),k);a[L('fL')]=a[L('fR')]=lerp(-10,0,k);
  a[L('aL')]-=s*22*k*(1+run);a[L('aR')]+=s*22*k*(1+run);a[L('sp')]+=run*8;const br=Math.sin(performance.now()/420)*2;a[L('sp')]+=br;a[L('aL')]+=br*2;a[L('aR')]+=br*2;return a}

// ---- 対戦相手 ----
const FOES=[{name:'岩鉄ゴウ',walk:1,kick:12,rest:1,guard:1},{name:'迅雷レン',walk:1.45,kick:9,rest:.8,guard:1.1}];
let foe=0;try{foe=+localStorage.getItem('prow_foe')===1?1:0}catch{}
function pick(i){foe=i;try{localStorage.setItem('prow_foe',i)}catch{}for(const b of document.querySelectorAll('#pick button'))b.setAttribute('aria-pressed',+b.dataset.o===i)}

// ---- 試合の状態 ----
let G={mode:'title'},clip=null,slow=1,slowT=0,shake=0,hitstop=0,heat=.2,time=0,input={x:0,y:0},camAz=.5,cs={p:V(5,3,7),l:V(0,1,0)},cut=0,seq=[];
const wait=(t,f)=>seq.push({t,f});
let bigT;function big(t){const b=$('big');b.textContent=t;b.classList.remove('on');void b.offsetWidth;b.classList.add('on')}
function count(t){const b=$('cnt');b.textContent=t;b.classList.remove('on');void b.offsetWidth;b.classList.add('on')}
const hint=t=>{if(G.h!==t){G.h=t;$('hint').textContent=t}};
function reset(){G={mode:'fight',hpA:100,hpB:100,sp:20,leg:0,nue:false,nueT:0,used:false,foul:0,combo:0,comboT:0,strikes:0,pins:0,ai:1.6,blind:0,mist:0,wuse:0,dmgT:0,t:0,kicks:0};seq=[];clip=null;slow=1;slowT=0;dropWeapon();
  me.look(0);arena.moodT=0;arena.dim=1;document.body.classList.remove('nue');$('myname').textContent='天城ワタル';
  for(const [f,x,y] of[[me,-1.3,Math.PI/2],[op,1.3,-Math.PI/2]]){f.x=x;f.z=0;f.yaw=y;f.cur.set(S.idle);f.set('idle');f.hold=f.charge=f.landed=f.kneel=false;f.adv=f.inv=f.vx=f.vz=0}ref.x=0;ref.z=-2.2;ref.yaw=0;ref.set('idle');
  $('foul').hidden=true;$('mash').hidden=$('ring').hidden=$('warn').hidden=true;camAz=0;Sound.play(0);$('cnt').classList.remove('on')}
function hurtB(d,leg=0){const k=(G.nue?1.2:1)*.46*FOES[foe].guard;G.hpB=Math.max(0,G.hpB-d*k);G.leg=Math.min(5,G.leg+leg);G.sp=Math.min(100,G.sp+d*.5);heat=Math.min(1,heat+d*.03)}
function hurtA(d){G.hpA=Math.max(0,G.hpA-d);G.sp=Math.min(100,G.sp+d*.7);heat=Math.min(1,heat+.15)}
function impact(p,o={}){shake=calm?0:(o.s||.08);hitstop=o.h??.05;arena.puff(p,V(0,.6,0),{col:o.col||0xfff3c0,size:o.z||.35,grow:1.5,life:.28,add:true,op:.8});arena.puff(p,V(0,.8,0),{col:0xe9f6ff,size:.045,grow:0,life:.6,g:6,spread:2,n:o.n||7})}
const slowmo=(k,t)=>{slow=k;slowT=t};

// ふたり技の開始。A,B＝選手、yaw＝基準の向き
function pair(name,A,B,o={}){const m=PAIR[name];let yaw=o.yaw??Math.atan2(B.x-A.x,B.z-A.z),b0=m.B[0].p,c=Math.cos(yaw),s=Math.sin(yaw);
  let ax=o.x??B.x-(b0[0]*c+b0[2]*s),az=o.z??B.z-(-b0[0]*s+b0[2]*c);
  if(o.x==null){const e=m.B[m.B.length-1].p;for(const [px,pz] of[[b0[0],b0[2]],[e[0],e[2]]]){const wx=ax+px*c+pz*s,wz=az-px*s+pz*c,l=HALF-.85;ax-=wx-clamp(wx,-l,l);az-=wz-clamp(wz,-l,l)}}
  for(const f of[A,B]){f.frame(ax,az,yaw);f.set('pair',o.bl??.2);f.vx=f.vz=0}
  if(m.snap)for(const [f,k] of[[A,m.A],[B,m.B]]){f.cur.set(k[0].p);f.blend(.01)}
  clip={m,name,A,B,t:0,ev:(o.ev||[]).slice().sort((a,b)=>a[0]-b[0]),done:o.done,hold:m.hold&&!o.nohold,cs:V(ax,0,az),yaw,ca:o.cam||m.cam,flip:Math.random()<.5&&!m.snap?-1:1,big:o.big};
  G.last=name;cut=1;if(m.name&&!o.quiet)big((A===op?'':'')+m.name)}
function endPair(){const c=clip;clip=null;for(const f of[c.A,c.B]){f.rebase()}c.done?.(c);cut=1}
const lay=(f,d)=>{f.set('down',.12);f.dn=d};
const stand=f=>{f.set('idle',.2)};

// ---- 技 ----
const dist=()=>Math.hypot(op.x-me.x,op.z-me.z);
const downYaw=f=>f.yaw+Math.PI;
function doScrew(counter){G.kicks++;if(!counter)Sound.whoosh();
  pair('screw',me,op,{ev:[[.03,()=>{Sound.chop();if(counter){big('足を取った！');slowmo(.35,.35);Sound.cheer()}}],[.5,()=>{Sound.whoosh();if(counter)big('ドラゴンスクリュー')}],[1.2,()=>{hurtB(counter?12:8,1);land(op,1)}]],quiet:counter,done:()=>{stand(me);lay(op,1.9);op.kneel=counter||Math.random()<.5}})}
function land(f,p=1){Sound.slam(p);const w=f.rig.wp('sp');impact(w,{s:.1*p,h:.06*p});arena.puff(V(w.x,.08,w.z),V(0,.2,0),{col:0xcfd6e6,size:.3,grow:3,life:.6,op:.3,spread:1.4,n:8})}
function doSlam(A,B){pair('slam',A,B,{ev:[[.1,()=>Sound.hit(.4)],[.9,()=>Sound.whoosh()],[1.42,()=>{land(B,1.1);if(B===op){hurtB(8);Sound.cheer()}else hurtA(11)}]],done:()=>{stand(A);if(B===op){lay(op,2.0);op.kneel=G.hpB<70&&Math.random()<.5}else afterHurt(1.0)}})}
function doSuplex(A,B){pair('suplex',A,B,{ev:[[.1,()=>Sound.hit(.4)],[.6,()=>Sound.whoosh()],[1.05,()=>{Sound.cheer();slowmo(.5,.3)}],[1.78,()=>{land(B,1.3);if(B===op){hurtB(11);Sound.cheer()}else hurtA(13)}]],done:()=>{stand(A);if(B===op){lay(op,1.8);op.kneel=G.hpB<70&&Math.random()<.5}else afterHurt(1.0)}})}
function doElbow(){const y=downYaw(op);pair('elbowdrop',me,op,{yaw:y,bl:.28,ev:[[.5,()=>Sound.whoosh()],[.86,()=>{hurtB(6);land(op,.8)}]],done:()=>{stand(me);lay(op,.8);op.kneel=Math.random()<.35}})}
function doFlash(){pair('flash',me,op,{yaw:op.yaw+Math.PI,bl:.14,ev:[[.4,()=>slowmo(.45,.3)],[.74,()=>{hurtB(15);Sound.chop();Sound.slam(.9);impact(op.rig.wp('hd',V(0,.12,0)),{s:.16,h:.12,z:.8,n:16,col:0xbfffff});Sound.cheer()}],[1.18,()=>land(op,.8)]],done:()=>{lay(op,3);startPin(me,op,.0)}})}
function doMoon(){const cx=op.x>=0?1:-1,cz=op.z>=0?1:-1;G.sp=0;let tap=0;heat=1;
  pair('moon',me,op,{yaw:Math.atan2(cx,cz),x:cx*3.02,z:cz*3.02,ev:[[.1,()=>{Sound.cheer()}],[1.36,()=>{slowmo(.42,.62);Sound.whoosh();G.ring={a:1.36,b:2.0,hit:null}}],[2.12,()=>{if(G.ring&&!G.ring.hit)G.ring=null}],[2.42,()=>{const pf=G.ring?.hit==='p';G.ring=null;hurtB(pf?34:25);land(op,1.5);impact(op.rig.wp('sp'),{s:.24,h:.16,z:1.4,n:24});if(pf)big('完ぺき！');Sound.cheer();G.hpA=Math.max(1,G.hpA-4);G.knee=1}]],
    done:()=>{lay(op,4);G.ring=null;startPin(me,op,pfv())}});const pfv=()=>0}
function doFour(){G.m={k:'four',v:35,t:0};pair('four',me,op,{yaw:downYaw(op),bl:.28,ev:[[.8,()=>Sound.whoosh()],[1.45,()=>{Sound.slam(.4);hurtB(3)}]],done:()=>{}})}
function doMist(){me.set('solo',.08);me.solo='mist';me.fx=()=>{const w=me.rig.wp('hd',V(0,.05,.18)),[dx,dz]=me.dir();Sound.mist();big('黒雲の霧');for(let i=0;i<4;i++)wait(i*.05,()=>arena.puff(w,V(dx*4,.1,dz*4),{col:[0x7b3fd0,0x4a1f8f,0xff8a1e,0x9a5cff][i],size:.2,grow:4,life:.95,op:.75,spread:.75,n:11}));G.mist=8;wait(.16,()=>{if(dist()<2.7&&op.state!=='pair'&&op.state!=='down'&&!clip){hurtB(3);op.set('stagger');op.dn=4.2;G.blind=4.2;G.sp=Math.min(100,G.sp+12);Sound.cheer()}})}}
const WN=['椅子','ゴング','くさり','ハリセン'];let wpn=null;
function dropWeapon(){if(wpn){wpn.g.parent?.remove(wpn.g);wpn=null}}
function giveWeapon(){dropWeapon();const k=WN[Math.floor(Math.random()*WN.length)];wpn={k,n:3,g:makeWeapon(k)};me.rig.J.hR.add(wpn.g);big(k+'！');Sound.cheer()}
function morph(){G.nue=true;G.used=true;G.nueT=45;me.set('solo',.25);me.solo='morph';me.fx=null;op.set('stagger');op.dn=2.2;Sound.morph();cut=1;G.cine=1.9;arena.dim=.25;big('');
  wait(.5,()=>arena.puff(V(me.x,.3,me.z),V(0,1,0),{col:0x5b2ab0,size:.7,grow:2.4,life:.8,op:.7,spread:.9,n:18}));
  wait(1.12,()=>{me.look(1);arena.puff(V(me.x,1,me.z),V(0,1.4,0),{col:0xff8a1e,size:.12,grow:.4,life:.9,g:2,spread:3,n:20,add:true});arena.dim=1;arena.moodT=1;document.body.classList.add('nue');$('myname').textContent='鵺（ヌエ）';big('鵺、覚醒');Sound.play(1);Sound.cheer();heat=1;G.hpA=Math.min(100,G.hpA+30);G.sp=Math.max(G.sp,50);shake=calm?0:.14})}
function unmorph(){G.nue=false;dropWeapon();arena.puff(V(me.x,1,me.z),V(0,.6,0),{col:0x5b2ab0,size:.7,grow:2,life:.9,op:.8,spread:.8,n:20});wait(.12,()=>me.look(0));arena.moodT=0;document.body.classList.remove('nue');$('myname').textContent='天城ワタル';big('表の顔へ');Sound.play(0)}

// ---- 3カウント ----
function startPin(A,B){pair('pin',A,B,{yaw:downYaw(B),bl:.25,quiet:true});G.pin={A,B,n:0,t:-.35,by:A===me};
  ref.x=B.x;ref.z=B.z;const y=clip.yaw,c=Math.cos(y),s=Math.sin(y);ref.x=clip.cs.x+1.25*c+.5*s;ref.z=clip.cs.z-1.25*s+.5*c;ref.yaw=y-Math.PI/2;ref.set('slap',.2);
  if(A===op){G.pins++;G.m={k:'kick',v:0,need:7+G.pins*3}}}
function pinTick(dt){const p=G.pin;p.t+=dt;const step=.82;
  if(p.by){const out=G.hpB<=0?9:G.hpB<10?2.88:G.hpB<30?2.45:1.4;if(p.t/step>out&&p.t/step<3)return pinEnd(out>2.7?'カウント2.9！':'返した！')}
  if(p.t>=step*(p.n+1)){p.n++;count(p.n);Sound.slam(.45);shake=calm?0:.03;heat=Math.min(1,heat+.2);if(p.n===3){G.pin=null;G.m=null;return win(p.by,'3カウント')}}}
function pinEnd(txt){const p=G.pin;G.pin=null;G.m=null;big(txt);Sound.cheer();const A=p.A,B=p.B;clip=null;for(const f of[A,B])f.rebase();
  pair('kickout',A,B,{yaw:downYaw(B),quiet:true,bl:.1,done:()=>{stand(A);if(B===op){G.kicked=true;lay(op,.7);op.kneel=false;G.ai=.6}else{G.hpA=Math.max(G.hpA,22);me.set('getup');me.inv=1.6}}});ref.set('idle',.3)}
function afterHurt(d){me.set('down',.12);me.dn=d;if(G.hpA<=0){G.ai=9;wait(.5,()=>{if(G.mode==='fight'&&me.state==='down'&&!clip)startPin(op,me)})}}
function win(a,how){if(G.mode!=='fight')return;G.mode='over';G.won=a;Sound.bell(3);G.m=null;G.ring=null;$('mash').hidden=$('ring').hidden=$('warn').hidden=true;big(how);heat=a?1:.5;
  wait(1.3,()=>{if(clip){const c=clip;clip=null;c.A.rebase();c.B.rebase()}dropWeapon();const w=a?me:op,l=a?op:me;if(Math.hypot(w.x-l.x,w.z-l.z)<1.3||a){w.x=w.x>0?-.4:.4;w.z=.9;if(Math.hypot(w.x-l.x,w.z-l.z)<1.5){l.x=w.x>0?-1.5:1.5;l.z=-1}}w.yaw=0;lay(l,999);l.kneel=false;w.cur.set(S.idle);w.set('solo',.05);w.solo='w';w.hold=true;w.fx=null;G.cineW=w;ref.set('idle');ref.x=-1.9;ref.z=-1.9;cut=1;camAz=0;Sound.cheer()});
  wait(3.1,()=>{$('et').textContent=a?'勝利！':'敗れた…';const m=Math.floor(G.t/60),s=Math.floor(G.t%60);$('es').textContent=`${m}分${s}秒　${how}`+(a?'':'\n黄色の「！」に「つかむ」で返せます');$('big').classList.remove('on');$('end').hidden=false;$('pad').hidden=$('stick').hidden=true;$('hud').hidden=true})}

// ---- ボタン ----
const busy=()=>clip||me.state!=='idle'||G.mode!=='fight';
function strike(){if(busy())return;const d=dist();
  if(op.state==='kneel'&&d<4.5)return doFlash();
  if(op.state==='down'&&d<2.6)return doElbow();
  G.combo=G.comboT>0?G.combo+1:1;G.comboT=.85;let n=wpn?'swing':G.nue?(G.combo%3?'slash':'lowdrop'):['chop','elbow','lowdrop'][(G.combo-1)%3];
  me.set('solo',.05);me.solo=n;me.adv=clamp(d-.85,0,.75);me.fx=()=>{const d=dist();if(clip||d>(n==='lowdrop'?1.65:1.4)){Sound.whoosh();return}if(op.state==='down'||op.state==='pair')return;
    if(op.state==='kick'||op.state==='charge'||op.state==='dropkick'){hurtB(1);Sound.hit(.5);return} // 攻撃中の相手は止まらない
    const at=op.rig.wp('sp',V(0,.32,.12));
    if(wpn){Sound.clang();Sound.slam(.7);hurtB(9);impact(at,{s:.14,h:.1,n:14});op.set('fallS',.05);G.foul++;$('foul').hidden=false;$('foul').textContent='反則カウント '+G.foul+' ／ 5';if(G.foul>=5)return win(false,'反則負け');if(--wpn.n<=0)wait(.3,dropWeapon);return}
    if(op.state!=='stagger'&&op.state!=='kneel'&&G.ai<=0){op.set('kick');Sound.warn(0);hurtB(1);Sound.hit(.5);return}
    if(op.state!=='stagger'&&G.strikes>=4&&Math.random()<.75){G.strikes=1;op.set('solo',.05);op.solo='block';op.fx=null;Sound.hit(.3);G.ai=.05;hint('ガードされた！ 反撃が来るぞ');G.hT=1.6;return}
    G.strikes++;const f=n==='lowdrop';hurtB(f?5:3,f?1:0);n==='chop'?Sound.chop():Sound.hit(1);impact(at,{s:f?.09:.04,h:f?.07:.04});
    if(f){op.set('stagger',.08);op.dn=1.9}else if(op.state!=='stagger'){op.set('solo',.04);op.solo='hit';op.fx=null}
    const [x,z]=me.dir();op.vx+=x*1.4;op.vz+=z*1.4}}
function grab(){if(busy())return;const d=dist();
  if(op.state==='kick'&&d<2.5&&op.t>.12&&op.t<.86)return doScrew(true);
  if(op.state==='down'&&d<2.6)return G.lock>0?doElbow():doFour();
  if(G.nue&&!wpn&&d>1.3&&Math.max(Math.abs(me.x),Math.abs(me.z))>HALF-.75){me.set('solo');me.solo='reach';me.fx=null;const e=Math.abs(me.x)>Math.abs(me.z);me.yaw=e?(me.x>0?1:-1)*Math.PI/2:me.z>0?0:Math.PI;big('リングの下から…');wait(.62,()=>{if(me.solo==='reach'&&me.state==='solo')giveWeapon()});return}
  if(d<1.75&&(op.state==='stagger'||op.state==='kneel')){G.strikes=0;if(!(G.leg%2))return doScrew(false);G.th=(G.th||0)+1;return G.th%2?doSlam(me,op):doSuplex(me,op)}
  if(d<1.5&&op.state==='idle'){G.strikes=0;if(Math.random()<.55)return (Math.random()<.5?doSlam:doSuplex)(me,op);op.set('solo',.05);op.solo='block';op.fx=null;me.set('solo',.05);me.solo='hit';me.fx=null;Sound.hit(.5);G.ai=.35;hint('ふりほどかれた！ ふらつかせてからつかもう');G.hT=1.6;return}
  me.set('solo',.05);me.solo='chop';me.fx=()=>Sound.whoosh()}
function special(){if(G.ring&&!G.ring.hit&&clip){const u=(clip.t-G.ring.a)/(G.ring.b-G.ring.a);G.ring.hit=Math.abs(u-.8)<.2?'p':'m';Sound.ui();return}
  if(busy())return;if(G.sp>=100&&op.state==='down'&&dist()<4)return doMoon();
  if(G.nue){if(G.mist<=0)doMist();return}
  if(G.sp>=100){hint('相手を倒してから 月面！');G.hT=1.5;return}
  me.set('solo');me.solo='w';me.fx=null;me.charge=true;Sound.cheer();heat=Math.min(1,heat+.3)}
function awaken(){if(busy()||G.nue||G.used||(G.hpA>50&&!G.kicked))return;morph()}
function mash(){const m=G.m;if(!m)return false;if(m.k==='kick'){m.v+=100/m.need;Sound.ui();if(m.v>=100&&G.pin)pinEnd('返した！')}else if(clip?.t>1.45){m.v+=6.2;Sound.hit(.25)}return true}
function press(f){if(G.mode!=='fight')return;if(G.ring&&!G.ring.hit)return special();if(mash())return;f()}
for(const [i,f] of[['b1',strike],['b2',grab],['b3',special],['b4',awaken]])$(i).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();press(f)});
// 画面のどこでも：左でスティック、連打・タイミングは全面
let sid=null,sx=0,sy=0;const st=$('stick');
addEventListener('pointerdown',e=>{if(G.mode!=='fight'||e.target.closest('button,#help'))return;if((G.ring&&!G.ring.hit)||G.m){press(()=>{});return}if(sid==null&&e.clientX<W*.62){sid=e.pointerId;sx=e.clientX;sy=e.clientY;st.style.left=sx+'px';st.style.top=sy+'px';st.style.opacity=1}});
addEventListener('pointermove',e=>{if(e.pointerId!==sid)return;let x=e.clientX-sx,y=e.clientY-sy;const l=Math.hypot(x,y),m=48;if(l>m){x*=m/l;y*=m/l}st.firstElementChild.style.transform=`translate(${x}px,${y}px)`;const k=l<8?0:1;input.x=x/m*k;input.y=y/m*k});
const rel=e=>{if(e.pointerId!==sid)return;sid=null;input.x=input.y=0;st.firstElementChild.style.transform='';home()};addEventListener('pointerup',rel);addEventListener('pointercancel',rel);
function home(){st.style.left='88px';st.style.top=(H-112)+'px';st.style.opacity=.55}addEventListener('resize',home);
const keys={};addEventListener('keydown',e=>{if(e.repeat)return;keys[e.code]=1;const f={KeyJ:strike,KeyK:grab,KeyL:special,KeyI:awaken}[e.code];if(f)press(f);kb()});addEventListener('keyup',e=>{keys[e.code]=0;kb()});
function kb(){if(sid!=null)return;const x=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),y=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0),l=Math.hypot(x,y)||1;input.x=x/l;input.y=y/l}
for(const ev of['contextmenu','dblclick','gesturestart'])document.addEventListener(ev,e=>e.preventDefault());

// ---- 相手の考え ----
function ai(dt){if(op.state!=='idle')return;const d=dist();op.face(me,dt,7);let v=0;const hard=1-G.hpB/100;
  if(me.state==='down'||me.inv>0||G.mode!=='fight'){v=d<2?-1:0}
  else if(G.ai<=0){if(foe&&d>1.5&&d<3.3&&Math.random()<.5){op.set('dropkick');Sound.warn(1);return}if(!foe&&d>2.1&&Math.random()<.5){op.set('charge');Sound.warn(1);return}if(d<1.75){const r=Math.random();if(r<.3&&d<1.4&&!me.charge&&me.state==='idle'&&G.t>12&&G.hpB<80){(foe?doSuplex:doSlam)(op,me);G.ai=rnd(1.6,2.4);return}op.set('kick');Sound.warn(0);return}v=1.9}
  else v=d>1.7?1.25:d<1.1?-.8:0;
  v*=FOES[foe].walk;
  const [x,z]=op.dir(),side=Math.sin(time*.8)*.5;op.mx=x*v+z*side;op.mz=z*v-x*side;op.fw=v;op.x+=op.mx*dt;op.z+=op.mz*dt;G.next=lerp(1.7,.85,hard)}
const tmp=new Float32Array(N);
function solo(f,dt){const m=SOLO[f.solo];f.t+=dt;if(m.hit&&!f.did&&f.t>=m.hit){f.did=true;f.fx?.()}if(f.adv&&f.t<m.hit){const [x,z]=f.dir();f.x+=x*f.adv*dt/m.hit;f.z+=z*f.adv*dt/m.hit}
  if(f.solo==='w'&&f.charge&&f.t>.5&&f.t<1.3)G.sp=Math.min(100,G.sp+dt*38);
  if(f.t>=m.dur&&!f.hold){f.charge=false;f.adv=0;stand(f);return S.idle}return sample(m.k,f.hold?Math.min(f.t,1.2):f.t,tmp)}
function step(f,dt){const o=f===me?op:me;f.inv=Math.max(0,(f.inv||0)-dt);let p=S.idle;const damp=Math.exp(-dt*7);f.x+=f.vx*dt;f.z+=f.vz*dt;f.vx*=damp;f.vz*=damp;
  switch(f.state){
    case'idle':{let fw=0,sd=0;if(f===me&&G.mode==='fight'){const a=camAz,mx=input.x*Math.cos(a)+input.y*Math.sin(a),mz=-input.x*Math.sin(a)+input.y*Math.cos(a),v=(G.nue?3.5:3.0)*(G.knee?.95:1);f.x+=mx*v*dt;f.z+=mz*v*dt;f.face(o,dt,10);const [x,z]=f.dir();fw=(mx*x+mz*z)*v;sd=(mx*z-mz*x)*v}else if(f===op&&!clip){f.mx=f.mz=0;f.fw=0;ai(dt);if(f.state!=='idle')return step(f,0);fw=f.fw;sd=.4}p=walkPose(f,dt,fw,sd,tmp);break}
    case'solo':p=solo(f,dt);break;
    case'getup':f.t+=dt;p=sample(SOLO.getup.k,f.t,tmp);if(f.t>SOLO.getup.dur){stand(f);if(f===op){G.ai=rnd(.1,.5);}else f.inv=.6}break;
    case'tokneel':f.t+=dt;p=sample(SOLO.tokneel.k,f.t,tmp);if(f.t>.5){f.set('kneel',.05);f.dn=2.1}break;
    case'kneel':f.t+=dt;p=S.kneel;f.face(o,dt,3);if(f.t>f.dn){stand(f);G.ai=.7}break;
    case'down':f.t+=dt;p=S.down;if(f.t>f.dn&&G.mode==='fight'){if(f===op&&f.kneel){f.kneel=false;f.set('tokneel')}else if(!(f===me&&G.hpA<=0))f.set('getup')}break;
    case'fallS':f.t+=dt;p=sample(SOLO.fall.k,f.t,tmp);if(f.t>.4&&!f.did){f.did=true;land(f,.8)}if(f.t>.62){f.rebase();if(f===op){lay(f,2.0);f.kneel=Math.random()<.5}else afterHurt(.8);p=S.down}break;
    case'stagger':f.t+=dt;p=tmp;p.set(f===op&&G.blind>0?S.blind:S.stagger);p[L('sp')+2]+=Math.sin(f.t*5)*9;p[L('sp')]+=Math.sin(f.t*3.3)*5;if(f===op){f.yaw+=Math.sin(f.t*1.7)*dt*(G.blind>0?1.8:.5);f.x+=Math.sin(f.t*2)*dt*.35}if(f.t>f.dn)stand(f);break;
    case'kick':f.t+=dt;p=sample(SOLO.kick.k,f.t,tmp);if(f.t<.62)f.face(o,dt,4);if(f.t>.45&&f.t<.78){const [x,z]=f.dir();f.x+=x*dt*1.5;f.z+=z*dt*1.5}
      if(!f.did&&f.t>.8){f.did=true;const [x,z]=f.dir(),dx=o.x-f.x,dz=o.z-f.z,ff=dx*x+dz*z,ss=Math.abs(dx*z-dz*x);if(!clip&&ff>0&&ff<1.6&&ss<.5&&!me.inv&&!['down','getup','pair'].includes(me.state)){hurtA(FOES[foe].kick);Sound.hit(1.2);Sound.slam(.4);impact(me.rig.wp('sp',V(0,.2,.1)),{col:0xffa0a0});me.charge=false;if(wpn)dropWeapon();me.vx=x*2.5;me.vz=z*2.5;if(G.hpA<=0)me.set('fallS',.05);else{me.set('solo',.04);me.solo='hit';me.fx=null}}else Sound.whoosh()}
      if(f.t>1.35){stand(f);G.ai=rnd(.8,1.5)*(G.next||1.5)*FOES[foe].rest}break;
    case'dropkick':{f.t+=dt;p=sample(DROPKICK,f.t,tmp);if(f.t<.5)f.face(o,dt,8);
      if(f.t>.55&&f.t<1.15){const [x,z]=f.dir();f.x+=x*dt*4.4;f.z+=z*dt*4.4}
      if(!f.did&&f.t>.82&&f.t<1.1){const [x,z]=f.dir(),dx=o.x-f.x,dz=o.z-f.z,ff=dx*x+dz*z,ss=Math.abs(dx*z-dz*x);if(!clip&&ff>-.1&&ff<1.25&&ss<.55&&!me.inv&&!['down','getup','pair'].includes(me.state)){f.did=true;hurtA(14);Sound.hit(1.3);Sound.slam(.7);impact(me.rig.wp('sp',V(0,.4,.1)),{s:.14,h:.1,col:0xffa0a0});me.charge=false;dropWeapon();me.yaw=f.yaw+Math.PI;me.set('fallS',.05)}}
      if(!f.landed&&f.t>1.3){f.landed=true;land(f,.6)}
      if(f.t>1.45){f.landed=false;if(f.did){f.set('getup',.05)}else{lay(f,1.9);f.kneel=false;if(G.mode==='fight'){hint('かわした！ 今がチャンス');G.hT=1.3;G.sp=Math.min(100,G.sp+8)}}G.ai=1.2}break}
    case'charge':{f.t+=dt;const w=.75;if(f.t<w){p=WIND;f.face(o,dt,8);f.t<.05&&(f.hitc=false)}else{const [x,z]=f.dir();f.x+=x*dt*5.6;f.z+=z*dt*5.6;walkPose(f,dt,5.4,0,tmp);p=tmp;for(const k of['aL','aR','eL','eR','sp']){const [i,c]=IX[k];for(let j=0;j<c;j++)p[i+j]=LARIAT[i+j]}
        const dx=o.x-f.x,dz=o.z-f.z;if(!f.hitc&&!clip&&Math.hypot(dx,dz)<.85&&!me.inv&&!['down','getup','pair'].includes(me.state)){f.hitc=true;hurtA(16);Sound.slam(.8);Sound.hit(1.3);impact(me.rig.wp('sp',V(0,.4,.1)),{s:.14,h:.1,col:0xffa0a0});me.charge=false;dropWeapon();me.yaw=f.yaw+Math.PI;me.set('fallS',.05)}
        const lim=HALF-.35;if(f.t>1.75||Math.abs(f.x)>lim||Math.abs(f.z)>lim){const miss=!f.hitc;f.x=clamp(f.x,-lim,lim);f.z=clamp(f.z,-lim,lim);if(miss&&G.mode==='fight'){f.set('stagger',.12);f.dn=2.2;Sound.hit(.7);hint('かわした！ 今がチャンス');G.hT=1.3;G.sp=Math.min(100,G.sp+8)}else stand(f);G.ai=1.2}}break}
    case'slap':{f.t+=dt;const pt=G.pin?G.pin.t/.82:0,u=(pt%1+1)%1;p=tmp;p.set(S.up1);p[L('p')+1]=.38;p[L('sp')]=44;p[L('lL')]=30;p[L('lR')]=30;p[L('kL')]=p[L('kR')]=110;p[L('aR')]=u>.6?lerp(50,150,Math.sin((u-.6)/.4*Math.PI)):62;break}
  }
  if(f!==ref){const l=HALF-.3;f.x=clamp(f.x,-l,l);f.z=clamp(f.z,-l,l)}
  f.pose(dt,p)}
const tA=new Float32Array(N),tB=new Float32Array(N),vt=V();
function pairStep(dt){const c=clip,m=c.m;c.t+=dt;while(c.ev.length&&c.t>=c.ev[0][0]){const e=c.ev.shift();e[1]();if(clip!==c)return}
  const t=Math.min(c.t,m.dur);sample(m.A,t,tA);sample(m.B,t,tB);
  if(c.name==='four'&&c.t>1.45){const w=Math.sin(time*19)*2.5,q=(G.m?.v||0)/100;tA[L('sp')]-=q*24;tA[L('hd')]-=q*20;tB[L('sp')]+=w*2+Math.sin(time*5)*10;tB[L('hd')+1]=Math.sin(time*9)*30;tB[L('aL')]+=Math.sin(time*7)*24;tB[L('aR')]+=Math.cos(time*8)*24;tA[L('p')+1]+=q*.05}
  if(c.name==='pin'&&G.pin&&!G.pin.by){tB[L('lL')]+=Math.max(0,Math.sin(time*11))*22;tB[L('kL')]+=20}
  c.B.pose(dt,tB);c.A.pose(dt,tA);
  for(const [w,l,o,j,off,a,b] of m.ik||[]){if(t<a||t>b)continue;const k=Math.min(1,(t-a)/.12,(b-t)/.1),X=w==='A'?c.A:c.B,Y=o==='A'?c.A:c.B;ik(X.rig,l,Y.rig.wp(j,vt.set(...off),vt),k)}
  if(c.t>=m.dur&&!c.hold)endPair()}

// ---- カメラ ----
const cp=V(),cl=V();
function camera(dt){let k=Math.min(1,dt*4.5);const pf=Math.max(1,.95/cam.aspect);
  if(G.mode==='title'){const a=Math.sin(time*.25)*.28,n=cam.aspect<.8;cp.set(Math.sin(a)*4.6*(n?1.25:1),1.25,Math.cos(a)*4.6*(n?1.25:1));cl.set(0,n?1.12:1.3,0);k=1}
  else if(clip&&!(G.mode==='over'&&G.cineW)){const c=clip.ca,a=clip.yaw+c.az*Math.PI/180*clip.flip,e=(c.el+4)*Math.PI/180,d=c.d*Math.min(1.7,pf);vt.set(c.look[0],c.look[1],c.look[2]).applyAxisAngle(V(0,1,0),clip.yaw).add(clip.cs);cl.copy(vt);const aa=a+clip.t*.07;cp.set(Math.sin(aa)*Math.cos(e)*d,Math.sin(e)*d+.1,Math.cos(aa)*Math.cos(e)*d).add(vt)}
  else if(G.cineW){const w=G.cineW,a=Math.sin(time*.5)*.3;cl.set(w.x,1.15,w.z);cp.set(w.x+Math.sin(a)*3.6*Math.sqrt(pf),.95,w.z+Math.cos(a)*3.6*Math.sqrt(pf))}
  else if(G.cine>0){const [x,z]=me.dir();cl.set(me.x,.95+(1.9-G.cine)*.2,me.z);cp.set(me.x+(x*.9+z*.45)*2.9*Math.sqrt(pf),.9,me.z+(z*.9-x*.45)*2.9*Math.sqrt(pf))}
  else{const dx=op.x-me.x,dz=op.z-me.z,s=Math.hypot(dx,dz);let a=Math.atan2(dx,dz)+Math.PI/2;a=Math.abs(wrap(a-camAz))<Math.PI/2?a:a+Math.PI;if(s>.9)camAz+=clamp(wrap(a-camAz)*.9,-.85,.85)*dt;
    const hw=Math.tan(21*Math.PI/180)*cam.aspect,d=clamp((Math.min(s,3.6)+1.7)/(2*hw),4.7,10.5);cl.set((me.x+op.x)/2,cam.aspect<.8?.75:.95,(me.z+op.z)/2);const e=cam.aspect<.8?.36:.24;cp.set(cl.x+Math.sin(camAz)*Math.cos(e)*d,cl.y+Math.sin(e)*d,cl.z+Math.cos(camAz)*Math.cos(e)*d)}
  if(cut){k=1;cut=0}cs.p.lerp(cp,k);cs.l.lerp(cl,k);cam.position.copy(cs.p);cam.lookAt(cs.l);arena.ropes(cam.position);if(G.mode!=='title')ref.rig.root.visible=Math.hypot(ref.x-cam.position.x,ref.z-cam.position.z)>2.9||!!G.pin;if(shake>.002){cam.position.x+=(Math.random()-.5)*shake;cam.position.y+=(Math.random()-.5)*shake;shake*=Math.exp(-dt*9)}}

// ---- 表示 ----
const set=(id,k,v)=>{const e=$(id);if(e[k]!==v)e[k]=v};
function ui(dt){const f=G.mode==='fight';if(!f)return;$('hpA').style.transform=`scaleX(${G.hpA/100})`;$('hpB').style.transform=`scaleX(${G.hpB/100})`;$('spA').style.transform=`scaleX(${G.sp/100})`;set('leg','textContent','●'.repeat(G.leg)+'○'.repeat(5-G.leg));
  const d=dist(),free=!clip&&me.state==='idle',dn=op.state==='down'&&d<2.6,kn=op.state==='kneel',full=G.sp>=100;
  set('b1','textContent',kn?'閃光！':dn?'エルボー':wpn?wpn.k:'打つ');set('b2','textContent',op.state==='kick'&&op.t<.86?'足を取る':dn?(G.lock>0?'エルボー':'4の字'):G.nue&&!wpn&&d>1.3&&Math.max(Math.abs(me.x),Math.abs(me.z))>HALF-.75?'リング下':'つかむ');set('b3','textContent',G.ring?'今だ！':full&&(op.state==='down'||!G.nue)?'月面':G.nue?'霧':'ポーズ');
  $('b1').classList.toggle('go',free&&kn);$('b2').classList.toggle('go',free&&op.state==='kick'&&op.t>.1&&op.t<.86);$('b3').classList.toggle('go',!!G.ring||(free&&full&&op.state==='down'));$('b3').classList.toggle('off',G.nue&&G.mist>0&&!(full&&op.state==='down'));
  $('b4').hidden=!(!G.nue&&!G.used&&(G.hpA<=50||G.kicked)&&G.hpA>0&&free);
  G.hT=(G.hT||0)-dt;if(G.hT<=0){let h='';if(G.ring)h='輪が重なる時にタップ！';else if(G.m)h='';else if(op.state==='kick'&&op.t<.8)h='「つかむ」で足を取れ！';else if(op.state==='charge'||op.state==='dropkick'&&op.t<1.05)h='横によけろ！';else if(!$('b4').hidden)h='「覚醒」できる！';else if(free&&kn)h='ヒザをついた！「打つ」で閃光ひざ蹴り';else if(free&&dn)h=full?'「月面」のチャンス！':G.leg>=2&&!(G.lock>0)?'足が弱っている！「つかむ」で4の字':'倒れた！「打つ」か「つかむ」';else if(free&&op.state==='stagger')h=G.blind>0?'目が見えていない！「つかむ」':'ふらついた！「つかむ」';else if(free&&G.t<9)h='近づいて「打つ」を3回';else if(G.nue&&!wpn&&G.foul<4)h='リングのはしで「つかむ」と…？';hint(h)}
  const w=$('warn'),wk=(op.state==='kick'&&op.t<.8)||(op.state==='charge'&&op.t<1.1)||(op.state==='dropkick'&&op.t<.85);w.hidden=!wk||!!clip;if(wk){const c=op.state!=='kick';w.className=c?'r':'';w.textContent=c?'！！':'！';vt.copy(op.rig.wp('hd',vt.set(0,.36,0),vt)).project(cam);w.style.left=clamp((vt.x*.5+.5)*W,40,W-40)+'px';w.style.top=Math.max(120,(-vt.y*.5+.5)*H)+'px'}
  const m=G.m;$('mash').hidden=!m||(m.k==='four'&&(!clip||clip.t<1.45));if(m){set('mt','textContent',m.k==='four'?'連打でしめ上げろ！':'連打で返せ！');$('mb').style.transform=`scaleX(${clamp(m.v/100,0,1)})`}
  $('ring').hidden=!G.ring;if(G.ring&&clip&&!G.ring.hit){const u=(clip.t-G.ring.a)/(G.ring.b-G.ring.a);$('ring').firstElementChild.style.transform=`translate(-50%,-50%) scale(${Math.max(.3,1+(0.8-u)*3)})`}}

// ---- 1コマ ----
function tick(raw){let dt=Math.min(raw,.05);if(slowT>0){slowT-=dt;dt*=slow}if(hitstop>0){hitstop-=raw;dt*=.04}time+=dt;
  for(const s of seq)s.t-=dt;const due=seq.filter(s=>s.t<=0);seq=seq.filter(s=>s.t>0);due.forEach(s=>s.f());
  if(G.mode==='title'){me.pose(dt,titlePose(0));op.pose(dt,titlePose(1))}
  else{if(G.mode==='fight'){G.t+=dt;G.comboT-=dt;G.mist-=dt;G.lock=(G.lock||0)-dt;G.blind-=dt;if(!clip&&!['down','kick','charge','dropkick','kneel','getup'].includes(op.state))G.ai-=dt;if(G.cine>0)G.cine-=dt;else if(G.nue){G.nueT-=dt;if(G.nueT<=0&&!clip&&me.state==='idle')unmorph()}
      if(G.pin)pinTick(dt);const m=G.m;if(m&&m.k==='four'&&clip?.t>1.45){m.t+=dt;m.v-=dt*(17+(5-G.leg)*2);hurtB(dt*1.1);G.sp-=dt*1;if(m.v>=100){G.m=null;hurtB(13,1);Sound.cheer();if(G.hpB<=12||(G.leg>=5&&G.hpB<=30)){win(true,'ギブアップ勝ち')}else{big('しめ上げた！');brk()}}else if(m.v<=0||m.t>6){G.m=null;big('ロープに逃げた！');brk()}}}
    if(clip)pairStep(dt);for(const f of[op,me])if(!clip||(f!==clip.A&&f!==clip.B))step(f,dt);
    if(!clip&&![me.state,op.state].includes('down')&&op.state!=='dropkick'&&G.mode==='fight'){const dx=op.x-me.x,dz=op.z-me.z,d=Math.hypot(dx,dz)||1,mn=.72;if(d<mn){const k=(mn-d)/2/d;op.x+=dx*k;op.z+=dz*k;me.x-=dx*k;me.z-=dz*k}}
    refStep(dt)}
  heat=Math.max(.15,heat-dt*.09);if(G.mode==='over'&&G.won)heat=1;Sound.heat(heat);arena.crowd(raw,heat);arena.light(raw);arena.parts(dt);camera(raw);ui(raw)}
const brk=()=>{const c=clip;clip=null;c.A.rebase();c.B.rebase();me.set('getup',.2);me.inv=.5;lay(op,1.0);op.kneel=Math.random()<.4;G.lock=6;cut=1};
function refStep(dt){if(ref.state==='idle'&&G.mode==='fight'&&!clip){const mx=(me.x+op.x)/2,mz=(me.z+op.z)/2,tx=clamp(mx-Math.sin(camAz)*2.1,-2.6,2.6),tz=clamp(mz-Math.cos(camAz)*2.1,-2.6,2.6),dx=tx-ref.x,dz=tz-ref.z,d=Math.hypot(dx,dz);const v=d>.35?Math.min(2,d*1.4):0;if(d>.01){ref.x+=dx/d*v*dt;ref.z+=dz/d*v*dt}ref.yaw+=wrap(Math.atan2(mx-ref.x,mz-ref.z)-ref.yaw)*Math.min(1,dt*6);ref.pose(dt,walkPose(ref,dt,v,0,tmp))}else if(ref.state==='slap')step(ref,dt);else ref.pose(dt,walkPose(ref,dt,0,0,tmp));
  // 技の近くにいたら離れる
  if(clip&&ref.state==='idle'){const dx=ref.x-clip.cs.x,dz=ref.z-clip.cs.z,d=Math.hypot(dx,dz)||1;if(d<2.3){ref.x=clamp(ref.x+dx/d*dt*3,-2.75,2.75);ref.z=clamp(ref.z+dz/d*dt*3,-2.75,2.75)}}}
// タイトル：表と裏が背中合わせで「W」
const titleP=new Float32Array(N);function titlePose(){titleP.set(S.w);titleP[L('sp')]+=Math.sin(time*2)*1.5;titleP[L('hd')]=14;return titleP}
let nueT=null;
function title(){G={mode:'title'};seq=[];clip=null;dropWeapon();document.body.classList.remove('nue','play');if(!nueT){nueT=new Fighter(['nue']);dress(nueT.rig,'nue')}
  op.rig.root.visible=false;ref.rig.root.visible=false;nueT.rig.root.visible=true;me.look(0);me.x=-.56;me.z=0;me.yaw=.22;me.cur.set(S.w);me.set('t');nueT.x=.56;nueT.z=-.1;nueT.yaw=-.22;nueT.cur.set(S.w);
  $('title').hidden=false;$('big').classList.remove('on');$('cnt').classList.remove('on');for(const i of['mash','ring','warn','hud','pad','stick','end'])$(i).hidden=true;arena.dim=1;arena.moodT=.35;heat=.7;cut=1}
function start(){Sound.init();$('title').hidden=$('end').hidden=$('help').hidden=true;if(nueT)nueT.rig.root.visible=false;op.look(foe);ref.rig.root.visible=true;$('opname').textContent=FOES[foe].name;for(const i of['hud','pad','stick'])$(i).hidden=false;document.body.classList.add('play');home();reset();Sound.bell(1);big('ゴング！');cut=1}
let seen=false;try{seen=!!localStorage.getItem('prow_seen')}catch{}
let after=null;$('go').onclick=()=>{Sound.init();if(!seen){seen=true;try{localStorage.setItem('prow_seen','1')}catch{}after=start;$('help').hidden=false;$('ok').textContent='リングへ'}else start()};
$('how').onclick=()=>{$('ok').textContent='わかった';$('help').hidden=false};$('ok').onclick=()=>{$('help').hidden=true;const f=after;after=null;f?.()};$('again').onclick=start;for(const b of document.querySelectorAll('#pick button'))b.onclick=()=>pick(+b.dataset.o);pick(foe);$('totitle').onclick=()=>{Sound.stop();title()};
let snd=true;$('snd').onclick=()=>{snd=!snd;Sound.mute(!snd);$('snd').textContent='音 '+(snd?'オン':'オフ')};
document.addEventListener('visibilitychange',()=>Sound.suspend(document.hidden));
const baseTick=tick;function frame(raw){if(G.mode==='title'&&nueT)nueT.pose(Math.min(raw,.05),titlePose());baseTick(raw);R.render(scene,cam)}
title();
let last=0,run=true;function loop(n){if(run){const d=Math.min(.1,(n-last)/1000||0);last=n;if(!document.hidden)frame(d)}requestAnimationFrame(loop)}requestAnimationFrame(loop);
// 動作確認用
if(location.hash==='#test')window.__t={me,op,ref,arena,pair,reset,start,title,strike,grab,special,morph,giveWeapon,press,input,get G(){return G},get clip(){return clip},pick,doSuplex,stop(){run=false},adv(s,h=1/30){for(let i=0;i<s/h-1e-6;i++)baseTick(h)},draw(){R.render(scene,cam)},doScrew,doFour,doMoon,doFlash,doElbow,doSlam,doMist,startPin,lay,dist,win,cut(){cut=1}};
