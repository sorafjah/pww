// ローポリのモデル(models/*.glb)を読みこみ、ゲームの体の関節に合わせて動かす
import * as T from '../lib/three.module.min.js';
const TYPE={5126:Float32Array,5123:Uint16Array,5121:Uint8Array},SIZE={SCALAR:1,VEC3:3,VEC4:4};
// このゲームの glb 専用の読みこみ（メッシュ1つ・骨17本）
async function load(url){
  const r=await fetch(url);if(!r.ok)throw Error(r.status);const buf=await r.arrayBuffer(),n=new DataView(buf).getUint32(12,true);
  const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n))),bin=28+n;
  const attr=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],C=TYPE[a.componentType],k=SIZE[a.type];return new T.BufferAttribute(new C(buf.slice(bin+v.byteOffset,bin+v.byteOffset+v.byteLength)),k,!!a.normalized)};
  const p=g.meshes[0].primitives[0],geo=new T.BufferGeometry();
  for(const [k,name] of[['POSITION','position'],['NORMAL','normal'],['COLOR_0','color'],['JOINTS_0','skinIndex'],['WEIGHTS_0','skinWeight']])geo.setAttribute(name,attr(p.attributes[k]));
  geo.setIndex(attr(p.indices));
  // 骨の最初の位置（親をたどって足し合わせる）
  const joints=g.skins[0].joints,pos={},walk=(i,at)=>{const nd=g.nodes[i],w=new T.Vector3().fromArray(nd.translation||[0,0,0]).add(at);pos[nd.name]=w;(nd.children||[]).forEach(c=>walk(c,w))};
  walk(joints[0],new T.Vector3());
  return{geo,names:joints.map(i=>g.nodes[i].name),pos}}

// 骨ごとに「どの関節の、どの位置・向きに合わせるか」
const TORSO={hips:['pel',0,0,0],spine:['sp',0,.04,0],chest:['sp',0,.18,0],neck:['hd',0,-.04,-.01],head:['hd',0,.009,0]};
const LIMB={arm:'a',fore:'e',hand:'h',thigh:'l',shin:'k',foot:'f'};
const cache={};
export async function wear(rig,url,scene){
  const {geo,names,pos}=await(cache[url]||=load(url)),down=new T.Vector3(0,-1,0),links=[];
  const bones=names.map(name=>{const b=new T.Bone();b.name=name;b.matrixAutoUpdate=b.matrixWorldAutoUpdate=false;return b});
  const inverses=names.map(n=>new T.Matrix4().makeTranslation(-pos[n].x,-pos[n].y,-pos[n].z));
  const mesh=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.6,flatShading:true}));
  mesh.castShadow=true;mesh.frustumCulled=false;mesh.bind(new T.Skeleton(bones,inverses),new T.Matrix4());
  names.forEach((name,i)=>{
    let joint,off=[0,0,0],fix=new T.Quaternion();
    if(TORSO[name]){const [j,...o]=TORSO[name];joint=j;off=o}
    else{const part=name.slice(0,-1),q=name.slice(-1);joint=LIMB[part]+q;
      // モデルは腕が斜め、ゲームの体は真下が基本なので、その差を直す
      const seg=part==='thigh'?['thigh','shin']:part==='shin'||part==='foot'?['shin','foot']:['arm','fore'];
      if(part!=='foot')fix.setFromUnitVectors(pos[seg[1]+q].clone().sub(pos[seg[0]+q]).normalize(),down);
      else off=[0,.04,0]}
    links.push({bone:bones[i],j:rig.J[joint],nj:name==='neck'?rig.J.sp:null,off:new T.Vector3(...off),fix})});
  rig.root.traverse(o=>{if(o.isMesh&&!o.userData.keep)o.visible=false});   // もとの体は見えなくする（鵺のしっぽは残す）
  rig.root.add(mesh);
  const p=new T.Vector3(),q=new T.Quaternion(),q2=new T.Quaternion(),s=new T.Vector3().setScalar(rig.scale);
  const sync=()=>{if(!rig.root.visible)return;rig.root.updateWorldMatrix(false,true);
    for(const l of links){p.copy(l.off).applyMatrix4(l.j.matrixWorld);l.j.getWorldQuaternion(q);
      if(l.nj){l.nj.getWorldQuaternion(q2);q.slerp(q2,.6)}
      l.bone.matrixWorld.compose(p,q.multiply(l.fix),s)}};
  const before=scene.onBeforeRender;scene.onBeforeRender=(...a)=>{before.apply(scene,a);sync()};
}
