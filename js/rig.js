// 選手の体：関節・見た目・ポーズの適用・手足を相手に届かせる計算(IK)
import * as T from '../lib/three.module.min.js';
const D=Math.PI/180;
export const TH=.44,SH=.43,UA=.29,FA=.27;
// ポーズは数値の並び。角度は度。前に上げる＝プラス、外にひらく＝プラス
const F=[['p',3],['r',3],['sp',3],['hd',3],['aL',3],['eL',1],['aR',3],['eR',1],['lL',3],['kL',1],['lR',3],['kR',1],['fL',1],['fR',1],['g',1]];
export const IX={};let n=0;for(const [k,c] of F){IX[k]=[n,c];n+=c}
export const N=n;
const DEF={p:[0,.93,0],r:[0,0,0],sp:[0,0,0],hd:[0,0,0],aL:[0,0,12],eL:15,aR:[0,0,12],eR:15,lL:[0,0,4],kL:4,lR:[0,0,4],kR:4,fL:0,fR:0,g:1};
export function P(o,base){const a=base?Float32Array.from(base):new Float32Array(N);
  const s=base?o:{...DEF,...o};
  if(s.a){s.aL=s.aR=s.a}if(s.e!=null)s.eL=s.eR=s.e;if(s.l){s.lL=s.lR=s.l}if(s.k!=null)s.kL=s.kR=s.k;
  for(const k in s){if(!IX[k])continue;const [i,c]=IX[k];if(c===1)a[i]=s[k];else for(let j=0;j<c;j++)a[i+j]=s[k][j]}
  return a}

function lathe(pts,seg=16){pts=pts.filter(p=>p[0]>.001);if(pts[0][1]>pts[pts.length-1][1])pts.reverse();return new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),seg)}
function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;return t}
const css=c=>'#'+new T.Color(c).getHexString();

function faceTex(s){return cv(512,256,(g,w,h)=>{
  g.fillStyle=css(s.skin);g.fillRect(0,0,w,h);const cx=w*.25,ey=h*.5;
  if(s.paint)s.paint(g,cx,ey);
  if(s.beard){g.fillStyle=s.beard;g.beginPath();g.ellipse(cx,ey+62,58,34,0,0,7);g.fill();g.fillStyle=css(s.skin);g.beginPath();g.ellipse(cx,ey+34,34,16,0,0,7);g.fill()}
  for(const d of[-1,1]){const x=cx+d*21;
    g.fillStyle='#fff';g.beginPath();g.ellipse(x,ey,11,6.5,d*-.12,0,7);g.fill();
    g.fillStyle=s.eye||'#26201c';g.beginPath();g.arc(x-d*1,ey,5.6,0,7);g.fill();g.fillStyle='#000';g.beginPath();g.arc(x-d,ey,2.8,0,7);g.fill();
    g.strokeStyle='#1a1210';g.lineWidth=3;g.beginPath();g.ellipse(x,ey+1,12,8,0,Math.PI*1.08,Math.PI*1.92);g.stroke();
    g.strokeStyle=s.brow;g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(x-d*11,ey-13);g.lineTo(x+d*13,ey-19);g.stroke()}
  g.strokeStyle='#7a3a30';g.lineWidth=4;g.beginPath();g.moveTo(cx-13,ey+42);g.quadraticCurveTo(cx,ey+(s.smile?48:39),cx+13,ey+42);g.stroke();
})}

export function makeRig(s){
  const b=s.bulk||1, root=new T.Group(), J={}, tip={};
  const std=(c,r=.6,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,flatShading:!!s.flat,...o});
  const skin=std(s.skin,.52), pants=std(s.pants?0xffffff:s.pantsC,.62,s.pants?{map:cv(128,256,s.pants)}:{}), boot=std(s.boot,.45), trim=std(s.trim,.5), hair=std(s.hair,.75), top=s.top?std(s.top,.7,s.topTex?{map:cv(256,128,s.topTex),color:0xffffff}:{}):skin;
  const add=(par,geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;par.add(m);return m};
  const node=(k,par,x,y,z,ord)=>{const g=new T.Group();g.position.set(x,y,z);if(ord)g.rotation.order=ord;par.add(g);J[k]=g;return g};
  const S=new T.SphereGeometry(1,20,14);
  const hv=s.heavy?1:0,TB=b*(1+hv*.04),LB=b*(1+hv*.03);
  const pel=node('pel',root,0,.93,0,'YXZ');
  add(pel,S,pants,0,-.01,0,.168*b,.135,.135*b);
  add(pel,lathe([[.158,-.02],[.166,.03],[.16,.09],[.15,.095]],22),trim,0,.0,0,b,1,.8*b);
  const sp=node('sp',pel,0,.08,0);
  add(sp,lathe([[0,-.06],[.13,-.05],[.142,0],[.146,.08],[.162,.18],[.19,.29],[.198,.37],[.175,.45],[.11,.505],[.065,.54],[.055,.6],[0,.6]].map(q=>[q[0]*(hv&&q[1]<.2?1.13:1),q[1]]),24),top,0,0,0,TB,1,(hv?.8:.74)*b);
  if(!hv)for(const d of[-1,1]){add(sp,S,top,d*.078*b,.345,.085*b,.09*b,.07,.052*b);add(sp,S,top,d*.1*b,.44,-.03,.1*b,.06,.075*b)}
  for(const d of[-1,1]){if(!s.top)for(let i=0;i<3;i++)add(sp,S,skin,d*.036*b,.05+i*.07,.1*b,.04*b,.037,.013)}
  if(hv){for(const d of[-1,1]){{const pc=add(sp,S,top,d*.082*b,.352,.1*b,.11*b,.08,.062*b);pc.rotation.set(0,d*.3,d*.16)};const t=add(sp,S,top,d*.085*b,.488,-.025,.11*b,.05,.075*b);t.rotation.z=-d*.45;add(sp,S,top,d*.09*b,.27,-.028*b,.095*b,.17,.082*b)}
    add(sp,lathe([[.092,.45],[.082,.52],[.076,.6],[.07,.64]],18),skin,0,0,-.008,b,1,.95*b)}
  const nk=node('hd',sp,0,.55,0);
  const head=add(nk,new T.SphereGeometry(1,28,20),new T.MeshStandardMaterial({map:faceTex(s),roughness:.55}),0,.125,.012,.108,.138,.12);
  add(nk,S,skin,0,.105,.13,.017,.024,.02);add(nk,S,skin,0,.045,.045,.07,.05,.07);
  for(const d of[-1,1])add(nk,S,skin,d*.107,.12,0,.018,.032,.022);
  s.hairFn&&s.hairFn(nk,(...a)=>add(nk,...a),hair,S,trim);
  for(const [q,d] of[['L',1],['R',-1]]){
    const sh=node('a'+q,sp,d*.212*b,.425,0,'XZY');
    add(sh,S,top===skin||s.sleeve?top:skin,-d*.012,-.012,0,.082*b,.092,.08*b);add(sp,S,top,d*.15*b,.425,0,.095*b,.062,.082*b);
    add(sh,lathe([[.07,.02],[.0745,-.05],[.07,-.11],[.061,-.18],[.0515,-.25],[.051,-.3]].map(p=>[p[0]*b,p[1]])),s.sleeve?top:skin);
    const el=node('e'+q,sh,0,-UA,0);add(el,S,s.pad?trim:skin,0,0,0,(s.pad?.056:.0515)*b,.0515*b,(s.pad?.056:.0515)*b);
    add(el,lathe([[.051,.01],[.052,-.01],[.057,-.07],[.045,-.17],[.034,-.25],[0,-.26]].map(p=>[p[0]*b,p[1]])),skin);
    add(el,lathe([[.046,-.15],[.044,-.25],[.03,-.255]].map(p=>[p[0]*b,p[1]])),s.wrist?std(s.wrist):trim);
    const ha=node('h'+q,el,0,-FA,0);add(ha,S,skin,0,-.03,.005,.036*b,.052,.045*b);add(ha,S,skin,-d*.03,-.02,.025,.015,.032,.017);
    if(hv){add(sh,S,skin,-d*.004,-.025,0,.108*b,.11,.1*b);add(sh,S,skin,0,-.14,.022*b,.064*b,.095,.062*b);add(sh,S,skin,0,-.15,-.022*b,.064*b,.1,.062*b);add(el,S,skin,0,-.075,0,.063*b,.08,.06*b)}
    const hp=node('l'+q,pel,d*.098*b,-.03,0,'XZY');
    const w=s.flare||0;
    if(hv){add(hp,S,pants,0,-.17,.012,.102*b,.19,.1*b)}
    add(hp,lathe([[0,.05],[.08,.04],[.099,-.06],[.092,-.2],[.07+w*.5,-.38],[.062+w*.7,-.46]].map(p=>[p[0]*b,p[1]]),18),pants);
    const kn=node('k'+q,hp,0,-TH,0);add(kn,S,s.flare?pants:trim,0,0,s.flare?0:.012,(.064+w*.6)*b,.07,(.066+w*.6)*b);
    add(kn,lathe(s.flare?[[.066+w*.6,.02],[.075+w*.8,-.15],[.08+w,-.33],[.03,-.32]].map(p=>[p[0]*b,p[1]]):[[0,.03],[.062,.02],[.071,-.1],[.056,-.24],[.05,-.36],[0,-.38]].map(p=>[p[0]*b,p[1]]),18),s.flare?pants:boot);
    if(s.flare)add(kn,lathe([[0,0],[.05,-.02],[.05,-.36],[0,-.38]]),boot);
    const ft=node('f'+q,kn,0,-SH,0);add(ft,S,boot,0,.0,0,.055*b,.055,.06*b);add(ft,S,boot,0,-.02,.065,.05*b,.04,.115);
  }
  s.extra&&s.extra(J,add,{skin,pants,trim,hair,S,std});
  root.scale.setScalar(s.scale||1);
  const pts=[['fL',0,-.06,.15,0],['fL',0,-.06,-.04,0],['fR',0,-.06,.15,0],['fR',0,-.06,-.04,0],['kL',0,0,0,.07],['kR',0,0,0,.07],['hL',0,-.04,0,.03],['hR',0,-.04,0,.03],['eL',0,0,0,.05],['eR',0,0,0,.05],['pel',0,0,0,.125],['sp',0,.35,0,.14],['hd',0,.12,0,.12]].map(a=>[a[0],new T.Vector3(a[1],a[2],a[3]),a[4]]);
  const v=new T.Vector3(),sc=s.scale||1;
  const rig={root,J,spec:s,scale:sc,skin,
    apply(a,floor=0){
      const g=(k,i=0)=>a[IX[k][0]+i];
      J.pel.position.set(g('p'),g('p',1),g('p',2));J.pel.position.divideScalar(sc);J.pel.position.y=g('p',1);
      J.pel.rotation.set(g('r')*D,g('r',1)*D,g('r',2)*D);
      J.sp.rotation.set(g('sp')*D,g('sp',1)*D,g('sp',2)*D);J.hd.rotation.set(g('hd')*D,g('hd',1)*D,g('hd',2)*D);
      for(const [q,d] of[['L',1],['R',-1]]){
        J['a'+q].rotation.set(-g('a'+q)*D,d*g('a'+q,1)*D,d*g('a'+q,2)*D);J['e'+q].rotation.set(-g('e'+q)*D,0,0);
        J['l'+q].rotation.set(-g('l'+q)*D,d*g('l'+q,1)*D,d*g('l'+q,2)*D);J['k'+q].rotation.set(g('k'+q)*D,0,0);J['f'+q].rotation.set(g('f'+q)*D,0,0)}
      root.updateWorldMatrix(true,true);
      let m=9;for(const [k,o,r] of pts){v.copy(o).applyMatrix4(J[k].matrixWorld);m=Math.min(m,v.y-r*sc)}
      m-=floor;const dy=m<0?-m:-m*g('g');if(Math.abs(dy)>1e-4){J.pel.position.y+=dy/sc;root.updateWorldMatrix(true,true)}
    },
    wp(k,o,out=new T.Vector3()){return (o?out.copy(o):out.set(0,0,0)).applyMatrix4(J[k].matrixWorld)}
  };
  root.traverse(o=>{o.frustumCulled=false});
  return rig}

// 二本の骨のIK：手(足)を目標へ
const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion();
function turn(j,from,to){q1.setFromUnitVectors(from,to);j.getWorldQuaternion(q2);q1.multiply(q2);j.parent.getWorldQuaternion(q3).invert();j.quaternion.copy(q3.multiply(q1));j.updateWorldMatrix(false,true)}
export function ik(rig,limb,target,w=1){
  if(w<=0)return;const q=limb[1],arm=limb[0]==='a',u=rig.J[limb],m=rig.J[(arm?'e':'k')+q],e=rig.J[(arm?'h':'f')+q];
  const l1=(arm?UA:TH)*rig.scale,l2=(arm?FA:SH)*rig.scale;
  A.setFromMatrixPosition(u.matrixWorld);B.setFromMatrixPosition(m.matrixWorld);C.setFromMatrixPosition(e.matrixWorld);
  X.copy(target).lerp(C,1-w).sub(A);let d=X.length();X.normalize();d=Math.min(d,(l1+l2)*.995);d=Math.max(d,Math.abs(l1-l2)+.06);
  Y.copy(B).sub(A);Y.addScaledVector(X,-Y.dot(X));if(Y.lengthSq()<1e-6)Y.set(0,arm?-1:1,.01);Y.normalize();
  const c=(l1*l1+d*d-l2*l2)/(2*l1*d),h=Math.sqrt(Math.max(0,1-c*c));
  const E=new T.Vector3().copy(A).addScaledVector(X,l1*c).addScaledVector(Y,l1*h),G=new T.Vector3().copy(A).addScaledVector(X,d);
  turn(u,Z.copy(B).sub(A).normalize().clone(),E.clone().sub(A).normalize());
  B.setFromMatrixPosition(m.matrixWorld);C.setFromMatrixPosition(e.matrixWorld);
  turn(m,C.clone().sub(B).normalize(),G.sub(B).normalize())}

// ---- 選手の見た目（すべてこのゲームのためのオリジナル） ----
const cone=(l,r)=>{const g=new T.ConeGeometry(r,l,7);g.translate(0,l/2,0);return g};
function spike(nk,mat,x,y,z,rx,rz,l,r){const m=new T.Mesh(cone(l,r),mat);m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.castShadow=true;nk.add(m);return m}
export const LOOK={
  wataru:{heavy:1,bulk:1.2,scale:1.07,skin:0xd9a07c,pantsC:0x1d3fb8,boot:0xf2f3f0,trim:0xd9a62a,hair:0x2f5fd0,brow:'#1d3c8c',smile:1,wrist:0xf2f3f0,
    pants(g,w,h){g.fillStyle='#1d3fb8';g.fillRect(0,0,w,h);const wave=(y,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=4)g.lineTo(x,y+Math.sin(x/w*Math.PI*8)*9);g.lineTo(w,h);g.fill()};wave(h*.56,'#d9a62a');wave(h*.6,'#f4f4f0');wave(h*.76,'#d9a62a');wave(h*.8,'#14297a')},
    hairFn(nk,add,m,S,trim){add(S,m,0,.185,-.022,.115,.088,.118);const cap=add(new T.SphereGeometry(1,28,14,0,Math.PI*2,0,Math.PI*.34),m,0,.128,.008,.115,.146,.128);cap.rotation.x=-.2;for(let i=-3;i<=3;i++){spike(nk,m,i*.03,.215,.06-Math.abs(i)*.014,.45-Math.abs(i)*.05,-i*.2,.13,.04);spike(nk,m,i*.032,.225,-.02,-.35,-i*.25,.12,.045);spike(nk,m,i*.03,.17,-.085,-1.5,-i*.22,.1,.04)};const hm=new T.MeshStandardMaterial({color:0xfafafa,roughness:.8});
      const band=new T.Mesh(new T.TorusGeometry(.113,.018,8,40),hm);band.position.set(0,.172,.004);band.rotation.x=Math.PI/2-.12;band.scale.set(1,1.08,1.25);band.castShadow=true;nk.add(band);
      add(S,hm,0,.158,-.125,.03,.026,.022);
      for(const d of[-1,1]){const t=add(new T.BoxGeometry(1,1,1),hm,d*.04,.02,-.15,.036,.29,.009);t.rotation.set(.16,0,d*.2)}}},
  nue:{heavy:1,bulk:1.2,scale:1.07,skin:0xcf9a80,pantsC:0x2a1846,boot:0x1b1226,trim:0xe8641b,hair:0x3a2068,brow:'#e8641b',eye:'#ffd02e',flare:.045,wrist:0x2a1846,
    paint(g,cx,ey){g.fillStyle='#3b1c6e';g.fillRect(cx-75,ey-26,150,46);g.fillStyle='#ff8a1e';
      for(const d of[-1,1])for(let i=0;i<3;i++){const y=ey+16+i*15;g.beginPath();g.moveTo(cx+d*78,y-8);g.lineTo(cx+d*(26+i*5),y+4);g.lineTo(cx+d*78,y+5);g.fill()}
      g.beginPath();g.moveTo(cx-9,ey-60);g.lineTo(cx+9,ey-60);g.lineTo(cx,ey+6);g.fill();
      for(const d of[-1,1]){g.beginPath();g.moveTo(cx+d*18,ey-62);g.lineTo(cx+d*34,ey-62);g.lineTo(cx+d*17,ey-24);g.fill()}},
    pants(g,w,h){g.fillStyle='#2a1846';g.fillRect(0,0,w,h);g.fillStyle='#e8641b';for(let y=6;y<h;y+=34)for(const x of[0,64]){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+24,y+20,x+46,y+6);g.quadraticCurveTo(x+26,y+9,x,y-9);g.fill()}},
    hairFn(nk,add,m,S){const tipM=new T.MeshStandardMaterial({color:0xe8641b,roughness:.7}),red=new T.MeshStandardMaterial({color:0xb0246a,roughness:.7});
      add(S,m,0,.168,-.022,.115,.108,.122);
      const cap=add(new T.SphereGeometry(1,28,14,0,Math.PI*2,0,Math.PI*.35),m,0,.128,.008,.115,.146,.128);cap.rotation.x=-.22;
      for(let i=0;i<9;i++){const a=.55-i*.27,y=.125+Math.cos(a*.9)*.125,z=.008+Math.sin(a)*.11,len=[.2,.27,.31,.32,.31,.29,.26,.23,.2][i];
        spike(nk,i%3===1?tipM:i%3?m:red,0,y,z,a*.85,0,len,.042);for(const d of[-1,1]){spike(nk,(i+d+3)%3?m:red,d*.036,y-.01,z-.01,a*.85-.06,-d*.14,len*.9,.038);spike(nk,i%2?red:tipM,d*.068,y-.028,z-.018,a*.85-.1,-d*.34,len*.7,.032)}}
      for(let i=-4;i<=4;i++){spike(nk,i%2?m:red,i*.028,.19-Math.abs(i)*.006,-.09,-2.82-(i%2)*.06,i*.035,.37-Math.abs(i)*.018,.03)}
      for(const d of[-1,1]){spike(nk,m,d*.098,.19,-.005,-2.95,d*.05,.24,.022);spike(nk,tipM,d*.04,.245,.085,2.3,d*.5,.13,.016)}},
    extra(J,add,m){const tail=[],mt=m.std(0x5fbf5a,.5),mt2=m.std(0xd9e85a,.5);let par=J.pel;const low=new T.SphereGeometry(1,7,5);for(let i=0;i<9;i++){const g=new T.Group();g.position.set(0,i?-.075:-.02,i?0:-.14);par.add(g);add(g,low,i%2?mt:mt2,0,-.035,0,.034-i*.001,.052,.034-i*.001).userData.keep=1;tail.push(g);par=g}
      add(par,low,mt,0,-.09,.01,.042,.05,.055).userData.keep=1;J.tail=tail}},
  gou:{heavy:1,skin:0xb97c58,pantsC:0x7a1f1a,top:0x7a1f1a,boot:0x241c1a,trim:0x2a2624,hair:0x1c1613,brow:'#1c1613',beard:'#2a1c15',bulk:1.34,scale:1.1,pad:1,
    topTex(g,w,h){g.fillStyle='#8a231c';g.fillRect(0,0,w,h);g.fillStyle='#c9b79a';for(let x=0;x<w;x+=64)g.fillRect(x+26,0,12,h)},
    hairFn(nk,add,m,S){for(let i=0;i<6;i++)add(S,m,0,.255-Math.max(0,i-2)*.035,.055-i*.034,.03,.032,.032);}},
  ren:{heavy:1,bulk:1.12,scale:1.04,flat:1,pad:1,skin:0xd9925f,pantsC:0x1f2a6b,boot:0xe8e6ee,trim:0xffc21a,hair:0xf2f0e6,brow:'#8d93a3',eye:'#1c2a5c',wrist:0xf6f3ea,
    pants(g,w,h){g.fillStyle='#1f2a6b';g.fillRect(0,0,w,h);g.fillStyle='#ffc21a';
      for(const x of[32,96]){g.beginPath();[[8,30],[-18,128],[-2,128],[-14,226],[20,104],[3,104],[20,30]].forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](x+a,b));g.fill()}},
    hairFn(nk,add,m,S){const m2=new T.MeshStandardMaterial({color:0xc9d3dc,roughness:.7,flatShading:true});
      add(S,m,0,.178,-.028,.114,.098,.116);
      const cap=add(new T.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI*.34),m,0,.128,.008,.115,.146,.128);cap.rotation.x=-.22;
      for(let i=-2;i<=2;i++){spike(nk,m,i*.035,.235-Math.abs(i)*.012,.065,-.25,-i*.28,.11,.036);spike(nk,i%2?m2:m,i*.042,.24-Math.abs(i)*.018,.005,-.85,-i*.3,.14,.042);spike(nk,m,i*.042,.205-Math.abs(i)*.016,-.07,-1.45,-i*.28,.14,.042);spike(nk,i%2?m:m2,i*.038,.14,-.095,-2.05,-i*.25,.12,.038)}}},
  ref:{skin:0xdcae8c,pantsC:0x1d1d22,top:0xffffff,sleeve:1,boot:0x18181b,trim:0x111114,hair:0x3a2a20,brow:'#3a2a20',bulk:.88,scale:.95,
    topTex(g,w,h){g.fillStyle='#f4f4f0';g.fillRect(0,0,w,h);g.fillStyle='#3a3f4a';for(let x=0;x<w;x+=32)g.fillRect(x,0,14,h)},
    hairFn(nk,add,m,S){add(S,m,0,.17,-.02,.116,.1,.12)}}
};
