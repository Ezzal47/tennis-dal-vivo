// Atleta realistico: corpo MakeHuman (CC0) deformato da 21 ossa, che si orientano sulle articolazioni calcolate dal gioco.
// Assi locali: guarda verso +z, destra = -x, y in alto. Unità: metri.
import * as T from './lib/three.module.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
let D=null;
export async function loadAthlete(){
  const u=n=>new URL('lib/'+n,document.baseURI).href,[j,b]=await Promise.all([fetch(u('atleta.json')).then(r=>r.json()),fetch(u('atleta.bin')).then(r=>r.arrayBuffer())]);
  const n=j.v,g=new T.BufferGeometry();let o=0;const q=new Uint16Array(b,o,n*3),P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=q[i]*j.scale[i%3]+j.min[i%3];o+=Math.ceil(n*6/4)*4;
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b,o,n*4),4,true));o+=n*4;
  const N=new Float32Array(n*3),I8=new Int8Array(b,o-n*4,n*4);for(let i=0;i<n;i++){const x=I8[i*4],y=I8[i*4+1],z=I8[i*4+2],l=Math.hypot(x,y,z)||1;N[i*3]=x/l;N[i*3+1]=y/l;N[i*3+2]=z/l}g.setAttribute('normal',new T.BufferAttribute(N,3));
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(b,o,n*4),4));o+=n*4;g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(b,o,n*4),4,true));o+=n*4;
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(b,o,n*4),4,true));o+=n*4;g.setAttribute('uv',new T.BufferAttribute(new Float32Array(b,o,n*2),2));o+=n*8;
  g.setIndex(new T.BufferAttribute(new Uint32Array(b,o,j.i),1));j.groups.forEach((k,i)=>g.addGroup(k.s,k.c,i));
  D={g,j,B:Object.fromEntries(j.bones.map((k,i)=>[k.n,{i,h:V(...k.h),t:V(...k.t)}]))};return D;
}
export const ready=()=>!!D;
const tex=(w,h,f,srgb=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t};
let cloth=null,pores=null;
const q0=new T.Quaternion(),q1=new T.Quaternion(),a=V(0,0,0),b=V(0,0,0),c=V(0,0,0),m=new T.Matrix4(),m2=new T.Matrix4();
const basis=(y,z,out)=>{const Y=a.copy(y).normalize(),Z=b.copy(z).addScaledVector(Y,-z.dot(Y));if(Z.lengthSq()<1e-6)Z.set(Y.z,Y.x,Y.y).addScaledVector(Y,-(Y.z*Y.x+Y.x*Y.y+Y.y*Y.z));Z.normalize();c.crossVectors(Y,Z);return out.setFromRotationMatrix(m.makeBasis(c,Y,Z))};
export class Athlete extends T.Group{
  kit(o){const c=this.sh.image,g=c.getContext('2d');this.draw(g,c.width,c.height,o);this.sh.needsUpdate=true;this.pants.color.set(o.shorts);this.band?.color.set(o.trim)}
  constructor(o){
    super();
    cloth??=tex(256,256,(g,w)=>{g.fillStyle='#808080';g.fillRect(0,0,w,w);for(let y=0;y<w;y+=4)for(let x=0;x<w;x+=4){g.fillStyle=(x+y)/4%2?'#6e6e6e':'#949494';g.fillRect(x,y,3,3)}},0);cloth.repeat.set(9,9);
    const F=(col,o2={})=>new T.MeshStandardMaterial({color:col,roughness:.82,vertexColors:false,...o2});
    this.draw=(g,w,h,o)=>{g.fillStyle=o.shirt;g.fillRect(0,0,w,h);const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#ffffff18');s.addColorStop(1,'#00000022');g.fillStyle=s;g.fillRect(0,0,w,h);
      g.fillStyle=o.trim;g.beginPath();g.moveTo(0,h*.30);g.lineTo(w/2,h*.44);g.lineTo(w,h*.30);g.lineTo(w,h*.37);g.lineTo(w/2,h*.51);g.lineTo(0,h*.37);g.fill();g.fillStyle='#ffffffcc';g.beginPath();g.moveTo(0,h*.385);g.lineTo(w/2,h*.525);g.lineTo(w,h*.385);g.lineTo(w,h*.40);g.lineTo(w/2,h*.54);g.lineTo(0,h*.40);g.fill();g.fillStyle=o.trim;g.fillRect(0,0,w,h*.035)};this.sh=tex(1024,512,(g,w,h)=>this.draw(g,w,h,o));const shirt=F('#fff',{map:this.sh,bumpMap:cloth,bumpScale:.4});
    const M={pelle:new T.MeshPhysicalMaterial({color:o.skin,roughness:.52,vertexColors:true,sheen:.35,sheenRoughness:.5,sheenColor:new T.Color('#ff9a70')}),maglia:shirt,calzoncini:F(o.shorts,{bumpMap:cloth,bumpScale:.4}),calze:F('#f4f4f2'),scarpe:F('#ffffff',{roughness:.45,map:tex(256,128,(g,w,h)=>{g.fillStyle=o.shoe||'#f7f7f7';g.fillRect(0,0,w,h)})}),polsini:F('#ffffff',{roughness:.95}),capelli:F(o.hair,{roughness:.6}),occhi:new T.MeshStandardMaterial({vertexColors:true,roughness:.15})};
    this.bn=D.j.bones.map(k=>{const x=new T.Bone();x.position.set(...k.h);this.add(x);return x});
    this.pants=M.calzoncini;const sk=new T.Skeleton(this.bn,D.j.bones.map(k=>new T.Matrix4().makeTranslation(-k.h[0],-k.h[1],-k.h[2])));
    const me=this.mesh=new T.SkinnedMesh(D.g,D.j.groups.map(k=>M[k.n]));me.bindMode='attached';me.bind(sk,new T.Matrix4());me.castShadow=me.receiveShadow=true;me.frustumCulled=false;this.add(me);
    if(o.band){const h=D.B.head,k=new T.Mesh(new T.TorusGeometry(.079,.011,10,36),this.band=F(o.band,{roughness:.95}));k.position.set(0,.142,.012);k.scale.set(1,1.27,2.1);k.rotation.x=Math.PI/2-.12;this.bn[h.i].add(k)}
    this.off=[];
  }
  set(n,p,q){const k=this.bn[D.B[n].i];k.position.copy(p);k.quaternion.copy(q)}
  // orienta l'osso n dal punto A verso B; ref = direzione "davanti" dell'osso, refB = la stessa nella posa di base
  aim(n,A,Bp,ref,refB,out=new T.Quaternion()){const k=D.B[n],y0=k.t.clone().sub(k.h),y1=Bp.clone().sub(A);basis(y0,refB,q0);basis(y1,ref,q1);out.copy(q1).multiply(q0.invert());this.set(n,A,out);return out}
}
export const bone=n=>D.B[n],palm=()=>D.j.palm.map(p=>V(...p)),len=(a,b)=>D.B[a].h.distanceTo(D.B[b].h);
