// 選手の体：関節・見た目・ポーズの適用・手足を相手に届かせる計算(IK)
import * as T from '../lib/three.module.min.js';
const D=Math.PI/180;
export const TH=.44,SH=.43,UA=.29,FA=.27;
// ポーズは数値の並び。角度は度。前に上げる＝プラス、外にひらく＝プラス
const F=[['p',3],['r',3],['sp',3],['hd',3],['aL',3],['eL',1],['aR',3],['eR',1],['lL',3],['kL',1],['lR',3],['kR',1],['fL',1],['fR',1],['g',1],['wL',2],['wR',2]];
export const IX={};let n=0;for(const [k,c] of F){IX[k]=[n,c];n+=c}
export const N=n;
const DEF={p:[0,.93,0],r:[0,0,0],sp:[0,0,0],hd:[0,0,0],aL:[0,0,12],eL:15,aR:[0,0,12],eR:15,lL:[0,0,4],kL:4,lR:[0,0,4],kR:4,fL:0,fR:0,g:1,wL:[0,0],wR:[0,0]};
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
        J['h'+q].rotation.set(-g('w'+q)*D,d*g('w'+q,1)*D,0);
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

// 関節の土台。見た目は models/*.glb をかぶせる
export const body=(scale=1,bulk=1.2)=>makeRig({heavy:1,bulk,scale,skin:0xd9a07c,pantsC:0x222233,boot:0x111111,trim:0x888888,hair:0x222222,brow:'#222'});
