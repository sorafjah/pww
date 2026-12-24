// 会場：リング・観客・照明・けむり
import * as T from '../lib/three.module.min.js';
export const HALF=3.0;
export function makeArena(scene){
  scene.background=new T.Color(0x0c0a18);scene.fog=new T.Fog(0x0c0a18,14,34);
  const up={};
  const amb=new T.HemisphereLight(0xe6e8ff,0x7a5a5a,1.25);scene.add(amb);
  const key=new T.SpotLight(0xfff2dc,170,24,.62,.55,1.7);key.position.set(2.5,9.5,4);key.target.position.set(0,0,0);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0006;key.shadow.normalBias=.02;key.shadow.camera.near=4;key.shadow.camera.far=16;scene.add(key,key.target);
  const r1=new T.DirectionalLight(0x8fe0ff,.9);r1.position.set(-6,4,-6);const r2=new T.DirectionalLight(0xffa0b8,.6);r2.position.set(7,3,-5);scene.add(r1,r2);
  const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');
  const draw=()=>{g.fillStyle='#dfe3ea';g.fillRect(0,0,1024,1024);g.strokeStyle='#c3cad6';g.lineWidth=2;for(let i=0;i<=1024;i+=256){g.beginPath();g.moveTo(i,0);g.lineTo(i,1024);g.stroke()}
    g.save();g.translate(512,512);g.fillStyle='#17233f';g.beginPath();g.arc(0,0,250,0,7);g.fill();g.fillStyle='#dfe3ea';g.beginPath();g.arc(0,0,228,0,7);g.fill();
    const w=(x0,x1,col)=>{g.save();g.beginPath();g.rect(x0,-240,x1-x0,480);g.clip();g.strokeStyle=col;g.lineWidth=58;g.lineJoin='miter';g.beginPath();g.moveTo(-160,-120);g.lineTo(-85,115);g.lineTo(0,-70);g.lineTo(85,115);g.lineTo(160,-120);g.stroke();g.restore()};w(-300,0,'#0f9c98');w(0,300,'#4a2590');g.restore()};
  draw();const mt=new T.CanvasTexture(c);mt.colorSpace=T.SRGBColorSpace;mt.anisotropy=8;
  const mat=new T.Mesh(new T.PlaneGeometry(7,7),new T.MeshStandardMaterial({map:mt,roughness:.85}));mat.rotation.x=-Math.PI/2;mat.receiveShadow=true;scene.add(mat);
  const ac=document.createElement('canvas');ac.width=1024;ac.height=128;const h=ac.getContext('2d');h.fillStyle='#161d38';h.fillRect(0,0,1024,128);h.fillStyle='#f2c230';h.fillRect(0,0,1024,8);h.font='900 74px "Dela Gothic One","Noto Sans CJK JP",sans-serif';h.textAlign='center';h.fillStyle='#fff';h.fillText('プロレスW',512,92);
  up.apron=()=>{h.fillStyle='#161d38';h.fillRect(300,14,424,110);h.fillStyle='#fff';h.font='76px "Dela Gothic One","Noto Sans CJK JP",sans-serif';h.fillText('プロレスW',512,92);at.needsUpdate=true};
  const at=new T.CanvasTexture(ac);at.colorSpace=T.SRGBColorSpace;const am=new T.MeshStandardMaterial({map:at,roughness:.9});
  for(let i=0;i<4;i++){const p=new T.Mesh(new T.PlaneGeometry(7,1.1),am);const a=i*Math.PI/2;p.position.set(Math.sin(a)*3.5,-.55,Math.cos(a)*3.5);p.rotation.y=a;scene.add(p)}
  const fl=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({color:0x1a1830,roughness:.8}));fl.rotation.x=-Math.PI/2;fl.position.y=-1.1;scene.add(fl);
  const ramp=new T.Mesh(new T.BoxGeometry(2.4,.9,12),new T.MeshStandardMaterial({color:0x2c2a4c,roughness:.5}));ramp.position.set(0,-.65,-9.7);scene.add(ramp);
  const edge=new T.MeshBasicMaterial({color:0x35d6d0});for(const x of[-1.2,1.2]){const e=new T.Mesh(new T.BoxGeometry(.06,.06,12),edge);e.position.set(x,-.18,-9.7);scene.add(e)}
  // 入場ゲートの大きなW
  const gate=new T.Group();const ln=(x0,y0,x1,y1,col)=>{const l=Math.hypot(x1-x0,y1-y0),m=new T.Mesh(new T.BoxGeometry(.42,l+.3,.3),new T.MeshBasicMaterial({color:col}));m.position.set((x0+x1)/2,(y0+y1)/2,0);m.rotation.z=-Math.atan2(x1-x0,y1-y0);gate.add(m)};
  ln(-3,4.6,-1.6,.6,0x18b9b3);ln(-1.6,.6,0,3.7,0x18b9b3);ln(0,3.7,1.6,.6,0x6a3bd0);ln(1.6,.6,3,4.6,0x6a3bd0);gate.position.set(0,1.0,-16);scene.add(gate);
  // ポストとロープ
  const post=new T.MeshStandardMaterial({color:0x8d95a8,metalness:.6,roughness:.35}),pads=[0x0f9c98,0x4a2590];
  for(const [i,x,z] of[[0,1,1],[1,1,-1],[0,-1,-1],[1,-1,1]]){const p=new T.Mesh(new T.CylinderGeometry(.06,.06,2.5,12),post);p.position.set(x*3.22,.15,z*3.22);p.castShadow=true;scene.add(p);
    const q=new T.Mesh(new T.BoxGeometry(.2,1.0,.2),new T.MeshStandardMaterial({color:pads[i],roughness:.6}));q.position.set(x*3.1,.82,z*3.1);q.rotation.y=Math.PI/4;q.castShadow=true;scene.add(q)}
  const ropes=[],rc=[0xf4f4f0,0xf2c230,0xf4f4f0],bend=[0,1,2,3].map(()=>({at:0,d:0,v:0,on:0}));
  for(let k=0;k<3;k++)for(let i=0;i<4;i++){const geo=new T.CylinderGeometry(.02,.02,6.2,6,20,true),m=new T.Mesh(geo,new T.MeshStandardMaterial({color:rc[k],roughness:.5,transparent:true}));const a=i*Math.PI/2;geo.rotateZ(Math.PI/2);m.rotation.y=a;m.position.set(Math.sin(a)*3.1,.45+k*.4,Math.cos(a)*3.1);m.frustumCulled=false;m.userData={n:[Math.sin(a),Math.cos(a)],i,k,b:geo.attributes.position.array.slice()};scene.add(m);ropes.push(m)}
  up.ropes=p=>{for(const r of ropes){const o=p.x*r.userData.n[0]+p.z*r.userData.n[1]>2.9?.22:1;r.material.opacity=o}};
  // ロープのしなり：side=どの辺か、at=辺の上の位置
  up.push=(x,z,d)=>{const s=Math.abs(x)>Math.abs(z)?(x>0?1:3):(z>0?0:2),b=bend[s];b.at=[x,-z,-x,z][s];b.d=d;b.v=0;b.on=1};
  up.ropeStep=dt=>{for(let i=0;i<4;i++){const b=bend[i];if(!b.on)continue;b.v+=(-b.d*420-b.v*9)*dt;b.d+=b.v*dt;if(Math.abs(b.d)<.002&&Math.abs(b.v)<.05){b.on=0;b.d=0}
    for(const m of ropes){if(m.userData.i!==i)continue;const o=m.userData.b,q=m.geometry.attributes.position;for(let j=0;j<o.length;j+=3){const x=o[j],w=x<b.at?(x+3.1)/(b.at+3.1):(3.1-x)/(3.1-b.at);q.array[j+2]=o[j+2]+b.d*w*(m.userData.k===0?.6:1)}q.needsUpdate=true}}};
  // 場外の柵
  const fm=new T.MeshStandardMaterial({color:0x23284a,roughness:.6}),ft=new T.MeshStandardMaterial({color:0x8d95a8,metalness:.5,roughness:.4});
  for(let i=0;i<4;i++){const a=i*Math.PI/2,g=new T.Group();for(const x of i===2?[-3.6,3.6]:[0]){const w=i===2?4:11;const f=new T.Mesh(new T.BoxGeometry(w,.72,.08),fm);f.position.set(x,-.74,0);const t=new T.Mesh(new T.BoxGeometry(w,.06,.12),ft);t.position.set(x,-.36,0);g.add(f,t)}g.position.set(Math.sin(a)*5.5,0,Math.cos(a)*5.5);g.rotation.y=a;scene.add(g)}
  // 観客
  const body=new T.CapsuleGeometry(.24,.42,3,8),hd=new T.SphereGeometry(.16,10,8),st=new T.BoxGeometry(.05,.34,.05);
  const list=[];for(let row=0;row<7;row++){const R=7.9+row*1.15,nn=Math.floor(R*2*Math.PI/.78);for(let i=0;i<nn;i++){const a=i/nn*6.283+row*.3;const x=Math.sin(a)*R,z=Math.cos(a)*R;if(Math.abs(x)<1.7&&z<0)continue;list.push([x,-.72+row*.36,z,Math.random()*6.28,Math.random()])}}
  const N=list.length,im=new T.InstancedMesh(body,new T.MeshLambertMaterial(),N),ih=new T.InstancedMesh(hd,new T.MeshLambertMaterial(),N),is=new T.InstancedMesh(st,new T.MeshBasicMaterial(),N);
  const pal=[0x2f3a66,0x4a3565,0x6b2f45,0x2b5560,0x55506e,0x3b3b55],sk=[0xb98a70,0x9c7058,0xc59a80],pen=[0x35e0d8,0xb07bff,0xffd24a];const co=new T.Color();
  list.forEach((l,i)=>{im.setColorAt(i,co.set(pal[i*7%6]));ih.setColorAt(i,co.set(sk[i%3]));is.setColorAt(i,co.set(pen[i*5%3]))});
  for(const x of[im,ih,is]){x.frustumCulled=false;scene.add(x)}
  const M=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),V=new T.Vector3(),O=new T.Vector3(1,1,1),Zr=new T.Vector3(0,0,0);let ct=0,cn=0;
  up.crowd=(dt,heat)=>{ct+=dt*(1.1+heat*2.2);cn++;if(cn%2)return;list.forEach((l,i)=>{const b=Math.abs(Math.sin(ct*2.2+l[3]))*(.03+heat*.17);M.makeTranslation(l[0],l[1]+b,l[2]);im.setMatrixAt(i,M);M.makeTranslation(l[0],l[1]+.55+b,l[2]);ih.setMatrixAt(i,M);
      const on=l[4]>.52;Q.setFromEuler(E.set(0,0,Math.sin(ct*2+l[3]*.4)*.6));M.compose(V.set(l[0]*.985,l[1]+.75+b*1.4,l[2]*.985),Q,on?O:Zr);is.setMatrixAt(i,M)});im.instanceMatrix.needsUpdate=ih.instanceMatrix.needsUpdate=is.instanceMatrix.needsUpdate=true};
  // 光の筋
  const bg=new T.ConeGeometry(1.5,9,24,1,true);bg.translate(0,-4.5,0);const beams=[];for(let i=0;i<4;i++){const m=new T.Mesh(bg,new T.MeshBasicMaterial({color:i%2?0x9a6bff:0x3fe0d8,transparent:true,opacity:.05,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));m.position.set(i<2?-5:5,8.5,i%2?-5:4);scene.add(m);beams.push(m)}
  let bt=0;up.mood=0;up.moodT=0;const cA=new T.Color(0xfff2dc),cB=new T.Color(0xc7a2ff),fA=new T.Color(0x0c0a18),fB=new T.Color(0x1c0830);
  up.light=dt=>{bt+=dt;up.mood+=(up.moodT-up.mood)*Math.min(1,dt*3);key.color.lerpColors(cA,cB,up.mood*.75);key.intensity=170*(up.dim??1);amb.intensity=(1.25-.3*up.mood)*(.35+.65*(up.dim??1));scene.background.lerpColors(fA,fB,up.mood);scene.fog.color.copy(scene.background);beams.forEach((b,i)=>{b.rotation.z=Math.sin(bt*.5+i*1.7)*.45;b.rotation.x=Math.cos(bt*.4+i)*.35;b.material.opacity=.04+.03*Math.sin(bt+i)})};
  // けむり・火花
  const pc=document.createElement('canvas');pc.width=pc.height=64;const pg=pc.getContext('2d'),gr=pg.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');pg.fillStyle=gr;pg.fillRect(0,0,64,64);const pt=new T.CanvasTexture(pc);
  const pool=[];for(let i=0;i<110;i++){const s=new T.Sprite(new T.SpriteMaterial({map:pt,transparent:true,depthWrite:false}));s.visible=false;scene.add(s);pool.push({s,l:0})}let pi=0;
  up.puff=(pos,vel,{col=0xffffff,size=.2,grow=1,life=.6,g=0,op=.9,spread=0,n=1,add=false}={})=>{for(let i=0;i<n;i++){const o=pool[pi++%pool.length],R=()=>(Math.random()-.5)*2*spread;o.s.visible=true;o.s.position.copy(pos);o.v=new T.Vector3(vel.x+R(),vel.y+R(),vel.z+R());o.l=o.L=life*(.7+Math.random()*.6);o.a=size;o.gw=grow;o.g=g;o.op=op;o.s.material.color.set(col);o.s.material.blending=add?T.AdditiveBlending:T.NormalBlending;o.s.scale.setScalar(size)}};
  up.parts=dt=>{for(const o of pool){if(o.l<=0)continue;o.l-=dt;if(o.l<=0){o.s.visible=false;continue}o.v.y-=o.g*dt;o.v.multiplyScalar(1-dt*1.6);o.s.position.addScaledVector(o.v,dt);if(o.s.position.y<.03&&o.g){o.s.position.y=.03;o.v.y*=-.3}const k=1-o.l/o.L;o.s.scale.setScalar(o.a*(1+k*o.gw));o.s.material.opacity=o.op*Math.min(1,(1-k)*1.6)}};
  up.crowd(0,0);up.crowd(0,0);return up}
// リング下から出てくるもの
export function makeWeapon(k){const g=new T.Group(),m=(c,me=0)=>new T.MeshStandardMaterial({color:c,roughness:.4,metalness:me});const a=(geo,mat,x,y,z,rx=0,rz=0)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.castShadow=true;g.add(o)};
  if(k==='椅子'){const s=m(0x9aa3b5,.6),c=m(0x2456a8);for(const x of[-.19,.19])a(new T.CylinderGeometry(.014,.014,.85),s,x,-.4,0);a(new T.BoxGeometry(.38,.2,.03),c,0,-.12,0);a(new T.BoxGeometry(.38,.36,.035),c,0,-.5,.03)}
  else if(k==='ゴング'){a(new T.SphereGeometry(.17,20,10,0,7,0,1.6),m(0xe0b23a,.75),0,-.2,.05,1.57);a(new T.BoxGeometry(.3,.42,.05),m(0x5c3a22),0,-.2,0)}
  else{const s=m(0xd5dbe6,.85);a(new T.CylinderGeometry(.014,.011,.2,6),s,0,-.12,0);a(new T.BoxGeometry(.075,.02,.016),s,0,-.23,0);for(const x of[-.03,-.01,.01,.03])a(new T.CylinderGeometry(.005,.004,.1,5),s,x,-.29,0)}
  return g}
