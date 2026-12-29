// Scena 3D: stadio in notturna, atleti realistici. Coordinate di gioco (x, y, z verso il rivale) -> three (x, y, -z).
import * as T from './lib/three.module.js';
import{loadAthlete,Athlete,bone,palm,len}from'./atleta.js?v=18';
const V=(x,y,z)=>new T.Vector3(x,y,z),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,sm=k=>{k=cl(k,0,1);return k*k*(3-2*k)};
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const canvas=(w,h,f,srgb=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const M=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.8,...o}),MB=(color,o={})=>new T.MeshBasicMaterial({color,...o});
const rd=new T.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,powerPreference:'high-performance'});
rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=1.08;rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFShadowMap;
const sc=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.2,220);sc.background=new T.Color('#0a1424');sc.fog=new T.Fog('#0b1628',40,120);
const add=(geo,mat,x,y,z,p=sc,sh=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);if(sh)m.castShadow=true;p.add(m);return m},box=(w,h,d)=>new T.BoxGeometry(w,h,d),flat=m=>{m.rotation.x=-Math.PI/2;return m};
/* luci: riflettori */
sc.add(new T.HemisphereLight('#bcd2ff','#27466e',.75));
const key=new T.DirectionalLight('#fff3df',2.7);key.position.set(-10,20,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-12,right:12,top:19,bottom:-19,near:1,far:60});key.shadow.bias=-.0005;key.shadow.normalBias=.015;key.shadow.radius=3;sc.add(key);
const rim=new T.DirectionalLight('#bfd8ff',1.7);rim.position.set(12,14,-16);sc.add(rim);const fill=new T.DirectionalLight('#dfe9ff',.7);fill.position.set(6,9,20);sc.add(fill);
{const e=new T.Scene();e.background=new T.Color('#0d1a30');for(const[x,z]of[[-14,-12],[14,-12],[-14,12],[14,12],[0,-20],[0,20]]){const m=new T.Mesh(box(9,.4,4),MB('#ffffff'));m.material.color.multiplyScalar(9);m.position.set(x,15,z);e.add(m)}const f=new T.Mesh(new T.CircleGeometry(60,20),MB('#1c4680'));f.rotation.x=-Math.PI/2;f.position.y=-2;e.add(f);const p=new T.PMREMGenerator(rd);sc.environment=p.fromScene(e,.02,.1,200).texture;sc.environmentIntensity=.5}
/* campo in cemento */
const speck=canvas(512,512,(g,w)=>{g.fillStyle='#808080';g.fillRect(0,0,w,w);const d=g.getImageData(0,0,w,w);for(let i=0;i<d.data.length;i+=4){const n=(R()-.5)*46;d.data[i]+=n;d.data[i+1]+=n;d.data[i+2]+=n}g.putImageData(d,0,0)},0);speck.wrapS=speck.wrapT=T.RepeatWrapping;speck.repeat.set(16,20);
// tre superfici: fuori, dentro, impronte, polvere, terreno intorno, ruvidità
const SF=[['#12365c','#1f62b5','#06182c','#9fc0ea','#0c2440',.78],['#8d4226','#b9582f','#5c2411','#e0986c','#5a2a18',.95],['#29582a','#3c7a34','#6f7a35','#a8bd80','#173a1a',.92]];
function paint(c,k0){const g=c.getContext('2d'),w=c.width,h=c.height,k=w/32,X=x=>w/2+x*k,Y=z=>h/2-z*k,[out,inn,mark]=SF[k0];g.globalAlpha=1;g.fillStyle=out;g.fillRect(0,0,w,h);g.fillStyle=inn;if(k0!==1)g.fillRect(X(-5.485),Y(11.885),10.97*k,23.77*k);else{g.globalAlpha=.75;g.fillRect(X(-7.5),Y(16),15*k,32*k);g.globalAlpha=1}
  if(k0===2)for(let i=-10;i<10;i++){g.fillStyle=i%2?'#ffffff0d':'#00200012';g.fillRect(X(-16),Y(i*2+2),w,2*k)}
  if(k0===1)for(let i=0;i<500;i++){const x=R()*w,y=R()*h;g.strokeStyle=R()<.5?'#ffd9b80d':'#4a180810';g.lineWidth=1+R()*2;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*260,y+(R()-.5)*18);g.stroke()}
  for(let i=0;i<300;i++){const x=R()*w,y=R()*h,r=60+R()*170,c=g.createRadialGradient(x,y,0,x,y,r),q=R()<.5?'#ffffff':k0?'#201000':'#001530';c.addColorStop(0,q+(k0?'10':'0a'));c.addColorStop(1,q+'00');g.fillStyle=c;g.fillRect(x-r,y-r,r*2,r*2)}
  if(k0===2)for(const z of[-12,12])for(let i=0;i<260;i++){const x=(R()+R()+R()-1.5)*4.5,y=z+(R()+R()-1)*1.3,r=8+R()*26;g.fillStyle='#8a7a3a'+(R()<.5?'1c':'12');g.beginPath();g.ellipse(X(x),Y(y),r,r*.6,0,0,7);g.fill()}
  for(let i=0;i<150;i++){const z=(R()<.5?-1:1)*(10.6+R()*2.4);g.strokeStyle=mark+(R()<.5?'14':'0c');g.lineWidth=1+R()*3;const x=(R()-.5)*7;g.beginPath();g.moveTo(X(x),Y(z));g.lineTo(X(x+(R()-.5)*1.3),Y(z+(R()-.5)*.5));g.stroke()}
  g.fillStyle='#ffffffd8';g.font=`700 ${1.25*k}px "Barlow Condensed","Arial Narrow",sans-serif`;g.textAlign='center';g.textBaseline='middle';if(k0!==1)g.fillText('TENNIS DAL VIVO',X(0),Y(15.4));
  g.fillStyle=k0===1?'#f3e9e0':'#f6f8fb';const L=(x,z,a,b)=>g.fillRect(X(x-a/2),Y(z+b/2),a*k,b*k);for(const x of[-5.485,-4.115,4.115,5.485])L(x,0,.075,23.84);L(0,0,.075,12.8);for(const z of[-6.4,6.4])L(0,z,8.23,.075);for(const z of[-11.885,11.885]){L(0,z,11.04,.12);L(0,z-Math.sign(z)*.12,.075,.28)}}
let sfN=0;const court=canvas(2048,2560,g=>paint(g.canvas,0));court.anisotropy=16;
const floor=flat(add(new T.PlaneGeometry(32,40),new T.MeshStandardMaterial({map:court,roughness:.78,bumpMap:speck,bumpScale:.3,envMapIntensity:.55}),0,0,0));floor.receiveShadow=true;
const ground=flat(add(new T.PlaneGeometry(80,80),M('#0c2440'),0,-.03,0));
flat(add(new T.PlaneGeometry(36,46),MB('#000',{transparent:true,depthWrite:false,map:canvas(256,320,(g,w,h)=>{g.scale(1,h/w);const c=g.createRadialGradient(w/2,w/2,w*.28,w/2,w/2,w*.62);c.addColorStop(0,'#fff0');c.addColorStop(1,'#ffffffb8');g.fillStyle=c;g.fillRect(0,0,w,w)})}),0,.006,0));
/* rete */
const netT=canvas(1024,96,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#0a0f18e6';g.lineWidth=1.5;g.beginPath();for(let x=0;x<=w;x+=8){g.moveTo(x,0);g.lineTo(x,h)}for(let y=0;y<=h;y+=8){g.moveTo(0,y);g.lineTo(w,y)}g.stroke()});
const nh=x=>.914+.155*Math.min(1,Math.abs(x)/5),ng=new T.PlaneGeometry(10.06,1,20,1),np=ng.attributes.position;for(let i=0;i<np.count;i++)np.setY(i,np.getY(i)>0?nh(np.getX(i))-.03:.01);
const net=add(ng,new T.MeshStandardMaterial({map:netT,transparent:true,side:T.DoubleSide,depthWrite:false}),0,0,0);
const tape=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([-5.03,-2.5,0,2.5,5.03].map(x=>V(x,nh(x)-.025,0))),30,.034,8),M('#ffffff',{roughness:.6}));tape.castShadow=true;sc.add(tape);add(box(.05,.9,.012),M('#fff'),0,.45,.006);
for(const x of[-5.03,5.03]){add(new T.CylinderGeometry(.045,.045,1.1,16),M('#11161f',{roughness:.3,metalness:.6}),x,.55,0,sc,1);add(new T.SphereGeometry(.05,12,8),M('#c9ced6',{metalness:.8,roughness:.25}),x,1.11,0)}
let netShake=0;
/* stadio */
const led=(t,w,h,c1='#0b2f66',c2='#1a5fc0')=>MB('#fff',{map:canvas(2048,Math.max(32,Math.round(2048*h/w)),(g,W,H)=>{const s=g.createLinearGradient(0,0,W,0);s.addColorStop(0,c1);s.addColorStop(.5,c2);s.addColorStop(1,c1);g.fillStyle=s;g.fillRect(0,0,W,H);g.fillStyle='#ffffff14';for(let y=0;y<H;y+=4)g.fillRect(0,y,W,1);g.fillStyle='#fff';g.font=`700 ${H*.56}px "Barlow Condensed","Arial Narrow",sans-serif`;g.textAlign='center';g.textBaseline='middle';t.forEach((s,i)=>g.fillText(s,W*(i+.5)/t.length,H*.54))}),toneMapped:false});
const boards=[];const wall=(w,x,z,ry,t)=>{const m=add(new T.PlaneGeometry(w,1.05),led(t,w,1.05),x,.62,z);m.rotation.y=ry;boards.push([m,t,w]);const b=add(box(w,1.7,.25),M('#0c1c33'),x,.85,z-.0);b.rotation.y=ry;b.position.x-=Math.sin(ry)*.16;b.position.z-=Math.cos(ry)*.16;m.position.x+=Math.sin(ry)*.01;m.position.z+=Math.cos(ry)*.01};
wall(28,0,-19.6,0,['','TENNIS DAL VIVO','','TENNIS DAL VIVO','']);for(const s of[-1,1])wall(44,s*13.6,0,-s*Math.PI/2,['TENNIS DAL VIVO','','TENNIS DAL VIVO','']);
const step=M('#1a2536'),step2=M('#141d2c'),all=[],row=(len,n,f)=>{for(let r=0;r<n;r++){const y=1.75+r*.56+(r>7?1.6:0),d=.5+r*.92+(r>7?.8:0);f(r,y,d);for(let i=0;i<len/.56;i++){const u=-len/2+i*.56;if(R()>.08&&Math.abs(((u+200)%9.2)-4.6)>.5)all.push([r,y,d,u+R()*.08])}}},pts=[];
row(34,17,(r,y,d)=>add(box(40,.56,.95),r%2?step:step2,0,y-.28,-19.9-d));for(const s of all.splice(0))pts.push([s[3],s[1],-19.9-s[2],0]);
for(const k of[-1,1]){row(44,15,(r,y,d)=>add(box(.95,.56,48),r%2?step:step2,k*(13.9+d),y-.28,0));for(const s of all.splice(0))pts.push([k*(13.9+s[2]),s[1],s[3],-k*Math.PI/2])}
{const l=add(new T.PlaneGeometry(44,.9),led(['','TENNIS DAL VIVO','','GRAN PREMIO','','TENNIS DAL VIVO',''],44,.9,'#5a0f1c','#c2283c'),0,6.95,-27.4);boards.push([l,['','TENNIS DAL VIVO','','GRAN PREMIO','','TENNIS DAL VIVO',''],44,.9,'#5a0f1c','#c2283c']);for(const k of[-1,1]){const q=add(new T.PlaneGeometry(50,.9),led(['','GRAN PREMIO','','TENNIS DAL VIVO','','GRAN PREMIO',''],50,.9,'#5a0f1c','#c2283c'),k*21.4,6.95,0);q.rotation.y=-k*Math.PI/2}}
// pubblico: busto, testa e capelli
const bodyG=new T.CapsuleGeometry(.19,.27,2,7),headG=new T.IcosahedronGeometry(.125,1),hairG=new T.SphereGeometry(.135,7,4,0,7,0,1.75),IM=g=>{const m=new T.InstancedMesh(g,M('#fff',{envMapIntensity:.4}),pts.length);sc.add(m);return m},cB=IM(bodyG),cH=IM(headG),cA=IM(hairG),m4=new T.Matrix4(),col=new T.Color();
const shirts=['#d9d6cf','#eceff2','#b9c2cc','#8c2f2b','#2a4d73','#c9a14a','#1b2738','#a05b3a','#5d7f92','#3b3f49','#6d3a5e'],skins=['#d9a684','#c08a66','#8f5d3c','#5a3a26','#cf9a78'];
pts.forEach((s,i)=>{const w=1-cl((s[1]-2)/22,0,.55);m4.makeTranslation(s[0],s[1]+.22,s[2]);cB.setMatrixAt(i,m4);cB.setColorAt(i,col.set(shirts[R()*11|0]).multiplyScalar((.38+R()*.3)*w));m4.makeTranslation(s[0],s[1]+.63,s[2]);cH.setMatrixAt(i,m4);cH.setColorAt(i,col.set(skins[R()*5|0]).multiplyScalar(.7*w));m4.makeTranslation(s[0]*1.0008,s[1]+.655,s[2]-(s[3]?0:.02));cA.setMatrixAt(i,m4);cA.setColorAt(i,col.set(['#1d120b','#3c2414','#0c0c0c','#80602f','#5d5d5d','#b9b6ac','#7b2a22'][R()*7|0]).multiplyScalar(.75*w))});
const dot=canvas(64,64,g=>{const c=g.createRadialGradient(32,32,1,32,32,31);c.addColorStop(0,'#fff');c.addColorStop(.25,'#ffffff90');c.addColorStop(1,'#fff0');g.fillStyle=c;g.fillRect(0,0,64,64)}),spr=(c,o=1)=>{const s=new T.Sprite(new T.SpriteMaterial({map:dot,color:c,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,fog:false}));sc.add(s);return s};
// tralicci con i riflettori
for(const[x,z,ry]of[[-15,-31,.35],[0,-34,0],[15,-31,-.35],[-27,-8,1.1],[27,-8,-1.1],[-27,12,1.3],[27,12,-1.3]]){const g=new T.Group();sc.add(g);g.position.set(x,17.5,z);g.rotation.y=ry;add(box(7.4,1.9,.3),M('#1a2130'),0,0,0,g);for(let i=0;i<7;i++)for(let j=0;j<2;j++)add(new T.CircleGeometry(.4,18),MB('#ffffff',{fog:false}),-3+i,-.44+j*.88,.17,g).material.color.multiplyScalar(2.2);const s=spr('#cfe2ff',.55);s.position.set(x,17.4,z+1);s.scale.set(17,9,1);const t=spr('#ffffff',.6);t.position.set(x,17.4,z+1);t.scale.set(9,4,1)}
add(box(60,.5,1),M('#101826'),0,18.9,-34.5);
const snaps=Array.from({length:7},()=>{const s=spr('#ffffff',0);s.t=R()*3;return s});
/* racchetta */
const seg=(p,r1,r2,mat)=>{const m=new T.Mesh(new T.CylinderGeometry(r2,r1,1,14),mat);m.castShadow=true;p.add(m);return(A,B)=>{m.position.copy(A).add(B).multiplyScalar(.5);const d=B.clone().sub(A),l=d.length();m.scale.y=l;m.quaternion.setFromUnitVectors(V(0,1,0),d.divideScalar(l))}};
function makeRacket(c1){
  const G=new T.Group(),fm=new T.MeshPhysicalMaterial({color:c1,roughness:.25,clearcoat:1,clearcoatRoughness:.1}),bk=M('#0d0f14',{roughness:.35});
  const ring=add(new T.TorusGeometry(.128,.0105,12,60),fm,0,.52,0,G,1);ring.scale.y=1.3;const a=add(new T.TorusGeometry(.128,.0112,12,30,1.5),bk,0,.52,0,G);a.scale.y=1.3;a.rotation.z=.82;
  const st=add(new T.CircleGeometry(.125,36),new T.MeshStandardMaterial({transparent:true,side:T.DoubleSide,roughness:.5,depthWrite:false,map:canvas(256,256,(g,w)=>{g.clearRect(0,0,w,w);g.strokeStyle='#ffffffd0';g.lineWidth=1.8;g.beginPath();for(let k=6;k<w;k+=13){g.moveTo(k,0);g.lineTo(k,w);g.moveTo(0,k);g.lineTo(w,k)}g.stroke()})}),0,.52,0,G);st.scale.y=1.3;
  seg(G,.0095,.0085,fm)(V(.004,.215,0),V(.078,.392,0));seg(G,.0095,.0085,fm)(V(-.004,.215,0),V(-.078,.392,0));seg(G,.0125,.0115,fm)(V(0,.13,0),V(0,.222,0));seg(G,.0165,.0155,bk)(V(0,-.085,0),V(0,.14,0));add(new T.CylinderGeometry(.0195,.0195,.014,14),bk,0,-.09,0,G);G.strings=st;return G;
}
const HL=.52;
/* giudice, raccattapalle, panchine */
const chair=new T.Group();sc.add(chair);chair.position.set(-6.9,0,0);{const w=M('#20324d',{roughness:.5});for(const x of[-.35,.35])for(const z of[-.35,.35])add(box(.05,1.8,.05),w,x,.9,z,chair,1);add(box(.8,.06,.8),w,0,1.8,0,chair,1);add(box(.06,.8,.8),w,-.38,2.2,0,chair,1)}
/* palla ed effetti */
const ballM=M('#ffffff',{roughness:.85,emissive:'#c8e000',emissiveIntensity:.45,map:canvas(256,128,(g,w,h)=>{g.fillStyle='#dcf02c';g.fillRect(0,0,w,h);for(let i=0;i<3500;i++){g.fillStyle=R()<.5?'#f2ff8455':'#9db81455';g.fillRect(R()*w,R()*h,2,1)}g.strokeStyle='#fff';g.lineWidth=6;g.beginPath();for(let x=0;x<=w;x+=2){const y=h/2+Math.sin(x/w*Math.PI*4)*h*.27;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()})});
const ball=add(new T.SphereGeometry(1,24,18),ballM,0,0,0,sc,1),blob=flat(add(new T.PlaneGeometry(1,1),MB('#000',{map:dot,transparent:true,depthWrite:false}),0,.02,0));
const TN=22,tg=new T.BufferGeometry(),tp=new Float32Array(TN*6),tc4=new Float32Array(TN*8);tg.setAttribute('position',new T.BufferAttribute(tp,3).setUsage(T.DynamicDrawUsage));tg.setAttribute('color',new T.BufferAttribute(tc4,4).setUsage(T.DynamicDrawUsage));{const ix=[];for(let i=0;i<TN-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);tg.setIndex(ix)}
const trail=new T.Mesh(tg,MB('#fff',{vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));trail.frustumCulled=false;sc.add(trail);
const dust=Array.from({length:30},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:dot,color:'#9fc0ea',transparent:true,opacity:0,depthWrite:false}));s.v=V(0,0,0);s.life=0;sc.add(s);return s});let di=0;
const target=flat(add(new T.PlaneGeometry(1.5,1.5),MB('#ffe95a',{map:canvas(128,128,g=>{g.strokeStyle='#fff';g.lineWidth=9;g.beginPath();g.arc(64,64,52,0,7);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(64,64,12,0,7);g.fill()}),transparent:true,depthWrite:false}),0,.03,0));
const wantR=flat(add(new T.PlaneGeometry(3,3),target.material.clone(),0,.028,0));wantR.visible=false;
const star=spr('#fff3b0');star.material.depthTest=false;
const conf=new T.InstancedMesh(new T.PlaneGeometry(.12,.07),MB('#fff',{side:T.DoubleSide}),160),cf=Array.from({length:160},(_,i)=>{conf.setColorAt(i,col.set(['#ff5a3c','#ffd23f','#3fa7ff','#ffffff','#c9d6e8'][i%5]));return{p:V(0,-9,0),v:V(0,0,0),r:0}});conf.frustumCulled=false;conf.visible=false;sc.add(conf);let cfT=0;const qq=new T.Quaternion(),ee=new T.Euler(),one=V(1,1,1);

/* ---------- animazione degli atleti ---------- */
const RS=1.22,Yax=V(0,1,0),A={};
const ikp=(a,b,l1,l2,pole)=>{const d=b.clone().sub(a);let L=d.length();const mx=(l1+l2)*.995;if(L>mx){d.multiplyScalar(mx/L);b.copy(a).add(d);L=mx}const k=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-k*k)),n=d.divideScalar(L),q=pole.clone().addScaledVector(n,-pole.dot(n));if(q.lengthSq()<1e-6)q.set(0,0,1);q.normalize();return a.clone().addScaledVector(n,k).addScaledVector(q,h)};
const basisQ=(y,z)=>{const Y=y.clone().normalize(),Z=z.clone().addScaledVector(Y,-z.dot(Y));if(Z.lengthSq()<1e-5)Z.set(Y.z+.1,Y.x,Y.y).addScaledVector(Y,-((Y.z+.1)*Y.x+Y.x*Y.y+Y.y*Y.z));Z.normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(Y,Z),Y,Z))};
let K=null; // misure prese dal corpo
function measure(){
  const h=n=>bone(n).h,p=palm(),w=h('handR'),kn=p[0].clone().add(p[1]).multiplyScalar(.5).sub(w),hv=p[0].clone().sub(p[1]).normalize(),pn=new T.Vector3().crossVectors(kn,hv).normalize();if(pn.y>0)pn.negate();
  K={th:len('thighR','shinR'),sh:len('shinR','footR'),ua:len('uarmR','farmR'),fa:len('farmR','handR'),grip:kn.clone().multiplyScalar(.92).addScaledVector(pn,.032),hb:basisQ(hv,kn).invert(),fd:s=>h('hand'+s).clone().sub(h('farm'+s)).normalize(),ud:s=>h('farm'+s).clone().sub(h('uarm'+s)).normalize()};
}
// Pose chiave (r = verso la mano della racchetta, y, z in avanti): impugnatura, direzione della racchetta, rotazione del busto.
const KP={ready:{g:[.06,1.03,.44],d:[-.42,.78,.3],y:0},
 F:{b:{g:[.56,1.2,-.34],d:[.3,.85,-.45],y:-1.05},c:{y:.12},f:{g:[-.3,1.5,.26],d:[-.55,.45,-.65],y:.85}},
 B:{b:{g:[-.46,1.08,-.2],d:[-.45,.65,-.6],y:1.15},c:{y:.2},f:{g:[.34,1.52,.26],d:[.5,.5,-.65],y:-.6}},
 S:{b:{g:[.4,1.66,-.2],d:[-.25,.75,-.6],y:-.75},c:{y:.1},f:{g:[-.32,.78,.42],d:[-.4,-.75,.45],y:.6}}};
const vv=(a)=>V(-a[0],a[1],a[2]);
function pose(G,o,s,sx,near,dt){
  if(!G)return;G.visible=true;G.position.set(o.x,0,-o.z);G.rotation.y=near?Math.PI:0;G.scale.set(RS*sx,RS,RS);G.sha.position.set(o.x,.016,-o.z);
  const loc=p=>near?V(-(p.x-o.x)*sx/RS,p.y/RS,(p.z-o.z)/RS):V((p.x-o.x)*sx/RS,p.y/RS,-(p.z-o.z)/RS),S=G.st,k14=Math.min(1,dt*14),k9=Math.min(1,dt*9);
  const run=o.run>0,ph=o.run||0,mv=V((near?-1:1)*(o.mx||0)*sx,0,(near?1:1)*(o.mz||0)),own=near||!!o.human,hh=(near?s.hand:o.hand)||{},pl=near?s.plan:o.plan,live=own&&hh.live&&hh.on;
  let tc=s.t-(o.tc??-99);if(own&&tc>.62&&pl&&pl.at-s.t<.5&&!o.toss)tc=Math.min(-.1,s.t-pl.at);
  const sv=own?(tc>=0?o.sv:!!pl?.smash):o.serving,cp=own&&tc<0?pl:o.cp,on=tc>-.5&&tc<.62&&!!cp,tos=near?!!s.ball?.toss:!!(o.human&&o.toss);
  let g=vv(KP.ready.g),d=vv(KP.ready.d),yaw=0,two=true,lean=.16,cr=run?.05:.10,jump=0,kind=null,off=null,hard=false;
  if(on){
    const c=loc(cp);kind=sv?'S':c.x<0?'F':'B';const q=KP[kind],cd=(sv?vv([.1,1,.12]):vv([kind==='F'?.9:-.9,cl((c.y-.95)*.9,-.55,.6),.36])).normalize(),cg=c.clone().addScaledVector(cd,-HL),bg=vv(q.b.g),bd=vv(q.b.d).normalize(),fg=vv(q.f.g),fd=vv(q.f.d).normalize();two=kind==='B';
    if(tc<0){const u=cl(1+tc/.26,0,1),e=u*u*(1.4-.4*u),pre=sm((tc+.5)/.24);g=bg.lerp(cg,e);d=bd.lerp(cd,e).normalize();yaw=mix(q.b.y,q.c.y,sm(u));if(tc<-.26){g=vv(KP.ready.g).lerp(g,pre);d=vv(KP.ready.d).lerp(d,pre).normalize();yaw*=pre}}
    else{const u=cl(tc/.34,0,1),e=1-(1-u)**2.2,w=1-e,mg=cg.clone().lerp(fg,.45).add(V(0,sv?-.05:.06,sv?.32:kind==='B'?.4:.22));g=cg.clone().multiplyScalar(w*w).addScaledVector(mg,2*w*e).addScaledVector(fg,e*e);const md=sv?V(0,-.1,1):V(cd.x*.2,.45,.9);d=cd.multiplyScalar(w*w).addScaledVector(md,2*w*e*.8).addScaledVector(fd,e*e).normalize();yaw=mix(q.c.y,q.f.y,sm(u));hard=tc<.05;
      if(tc>.4){const b=sm((tc-.4)/.22);g.lerp(vv(KP.ready.g),b);d.lerp(vv(KP.ready.d),b).normalize();yaw*=1-b}}
    const im=Math.max(0,1-Math.abs(tc)/.4);if(sv){lean=mix(-.12,.42,sm((tc+.25)/.45));jump=.16*Math.max(0,1-Math.abs(tc)/.22);cr=.1*(1-im);off=tc<-.02?V(.3,1.95-Math.max(0,(tc+.26)/.26)*.7,.3):V(.18,1.05,.2)}else{cr+=im*(.06+cl(1-c.y,0,.5)*.35);if(kind==='F')off=V(.42+im*.1,1.22,.28)}
  }
  if(tos&&!on){const u=s.t-(near?s.tossAt:o.tossAt);yaw=-.6;lean=-.05;off=V(.24,u<.55?1.0+u*1.9:1.95,.34);two=false;if(!live){g=vv(KP.S.b.g);d=vv(KP.S.b.d).normalize()}}
  if(live&&!(on&&tc>=0&&tc<.42)){ // tra un colpo e l'altro il braccio copia il tuo
    g=V(-(hh.x-o.x)*sx,cl(hh.y-.02,.55,2),cl(hh.z-o.z,.06,.5));if(hh.rd)d=V(-hh.rd[0]*sx,hh.rd[1],Math.abs(hh.rd[2])*.8+.1).normalize();else d=V(-(hh.dx||0)*sx,(hh.dy??1)+.3,.3).normalize();yaw=cl((g.x+.15)*1.1,-.9,.9)*.8;two=false;off??=V(.24,1.08,.3)}
  const kk=hard?1:k14*1.25;S.g.lerp(g,Math.min(1,kk));S.d.lerp(d,Math.min(1,kk)).normalize();S.yaw+=(yaw-S.yaw)*Math.min(1,dt*18);S.lean+=(lean-S.lean)*k9;S.cr+=(cr-S.cr)*k9;S.jump+=(jump-S.jump)*Math.min(1,dt*20);S.mv.lerp(run?mv:V(0,0,0),k9);S.run+=((run?1:0)-S.run)*Math.min(1,dt*10);
  // bacino e busto
  const bob=S.run*Math.abs(Math.sin(ph))*.045+(1-S.run)*Math.sin(s.t*3.2)*.008,hy=.955-S.cr+bob+S.jump,qh=new T.Quaternion().setFromEuler(new T.Euler(S.lean*.45+S.mv.z*.1,S.yaw*.45,-S.mv.x*.12,'YXZ')),qc=new T.Quaternion().setFromEuler(new T.Euler(S.lean+S.mv.z*.14,S.yaw,-S.mv.x*.1+(sv&&on?.22*Math.max(0,1-Math.abs(tc)/.3):0),'YXZ')),B=n=>bone(n).h;
  const P={hips:V(0,hy,-.058-S.lean*.12)};const from=(n,pn,q)=>P[n]=P[pn].clone().add(B(n).clone().sub(B(pn)).applyQuaternion(q));
  const qs=qh.clone().slerp(qc,.5);G.set('hips',P.hips,qh);from('spine','hips',qh);G.set('spine',P.spine,qs);from('chest','spine',qs);G.set('chest',P.chest,qc);
  // gambe
  for(const[n,sd]of[['R',-1],['L',1]]){
    const hp=from('thigh'+n,'hips',qh);let f;const front=kind==='B'?'R':'L',st=on&&!sv?V(sd*.34,0,n===front?.24:-.2):sv||tos?V(sd*.17,0,n==='L'?.24:-.2):V(sd*.27,0,n==='L'?.05:-.03);let lift=0,pit=0;
    {const u=ph+(sd>0?Math.PI:0),a=.40*Math.min(1,S.mv.length()),dr=S.mv.lengthSq()>1e-4?S.mv.clone().normalize():V(0,0,1),r=V(sd*.09,0,-.02).addScaledVector(dr,Math.cos(u)*a);lift=Math.max(0,-Math.sin(u))*.26*S.run;pit=(Math.cos(u)<-.3?.7:-.15)*S.run*Math.min(1,a*2.5);f=st.lerp(r,S.run)}
    const an=V(f.x,.073+lift+S.jump*(sv?1:.8)+Math.max(0,pit)*.05,f.z);S['f'+n].lerp(an,Math.min(1,dt*(run?30:12)));const t=S['f'+n].clone(),kn=ikp(hp,t,K.th,K.sh,V(sd*.28,.1,1));
    G.aim('thigh'+n,hp,kn,V(sd*.15,0,1),V(0,0,1));G.aim('shin'+n,kn,t,V(sd*.15,0,1),V(0,0,1));G.set('foot'+n,t,new T.Quaternion().setFromEuler(new T.Euler(pit+S.jump*2,sd*.28+S.yaw*.2,0,'YXZ')));
  }
  // braccia
  const arm=(n,w,pole,qHand)=>{const sd=n==='R'?-1:1,up=cl((w.y-1.45)*1.4,0,1);from('clav'+n,'chest',qc);const qcl=qc.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),sd*up*.38));G.set('clav'+n,P['clav'+n],qcl);const a=P['uarm'+n]=P['clav'+n].clone().add(B('uarm'+n).clone().sub(B('clav'+n)).applyQuaternion(qcl)),e=ikp(a,w,K.ua,K.fa,pole),fd=w.clone().sub(e).normalize(),ud=e.clone().sub(a).normalize();
    G.aim('uarm'+n,a,e,fd.clone().addScaledVector(pole,-.12),K.fd(n).add(V(0,0,.1)));const qf=G.aim('farm'+n,e,w,ud.clone().negate().addScaledVector(pole,-.12),K.ud(n).negate().add(V(0,0,.1)));const m=e.clone().lerp(w,.5);const qw=qHand||qf;G.set('fwst'+n,m,qf.clone().slerp(qw,qHand?.45:0));G.set('hand'+n,w,qw);return fd};
  const sh=P.chest.clone().add(B('uarmR').clone().sub(B('chest')).applyQuaternion(qc)),fz=S.g.clone().sub(sh).normalize();let qH,w;for(let i=0;i<2;i++){qH=basisQ(S.d,fz.clone().addScaledVector(S.d,.25)).multiply(K.hb);w=S.g.clone().sub(K.grip.clone().applyQuaternion(qH));fz.copy(w).sub(sh.clone().add(V(-.06,-.22,-.05))).normalize()}
  arm('R',w,sv&&on||w.y>1.5?V(-1,-.2,-.35):V(-.55,-1,-.35),qH);const gp=w.clone().add(K.grip.clone().applyQuaternion(qH));
  const lt=two?gp.clone().addScaledVector(S.d,on&&kind==='B'?.10:.27).addScaledVector(V(1,-.35,-.55).normalize(),.075):(off||V(.26,1.12,.3));S.l.lerp(lt,two&&on?Math.min(1,dt*40):Math.min(1,dt*15));arm('L',S.l.clone(),V(.6,-1,-.3),null);
  // racchetta: nell'impatto le corde guardano la rete
  let n=V(0,0,1);if(live&&hh.rn&&!hard)n=V(-hh.rn[0]*sx,hh.rn[1],Math.abs(hh.rn[2])+.15);else if(!on)n=V(.6,.1,.8);const Y=S.d.clone().normalize(),Z=n.addScaledVector(Y,-n.dot(Y));if(Z.lengthSq()<.02)Z.set(1,0,0).addScaledVector(Y,-Y.x);Z.normalize();const qr=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(Y,Z),Y,Z));S.q.slerp(qr,hard?1:Math.min(1,dt*18));G.rk.position.copy(gp);G.rk.quaternion.copy(S.q);
  // testa: segue la palla
  from('neck','chest',qc);const b=s.ball?loc(s.ball):V(0,1.2,6),eye=P.neck.clone().add(V(0,.17,.05)),l=b.sub(eye),hyw=cl(Math.atan2(l.x,Math.max(.25,l.z)),-1.15,1.15),hp2=cl(-Math.atan2(l.y,Math.hypot(l.x,l.z)),-.75,.5);S.hy+=(hyw-S.hy)*k9;S.hp+=(hp2-S.hp)*k9;const qhd=new T.Quaternion().setFromEuler(new T.Euler(S.hp,S.hy,0,'YXZ')),qn=qc.clone().slerp(qhd,.5);G.set('neck',P.neck,qn);from('head','neck',qn);G.set('head',P.head,qhd);
}
const mk=(o)=>{const G=new Athlete(o);sc.add(G);G.rk=makeRacket(o.racket);G.add(G.rk);G.st={g:vv(KP.ready.g),d:vv(KP.ready.d).normalize(),yaw:0,lean:.15,cr:.1,jump:0,run:0,mv:V(0,0,0),fR:V(-.27,.07,0),fL:V(.27,.07,0),l:V(.2,1.1,.4),q:new T.Quaternion(),hy:0,hp:0};G.sha=flat(add(new T.PlaneGeometry(1.7,1.1),MB('#000',{map:dot,transparent:true,opacity:.55,depthWrite:false}),0,.016,0));return G};
loadAthlete().then(()=>{measure();A.me=mk({skin:'#d8a27e',shirt:'#e6402a',trim:'#14264a',shorts:'#14264a',hair:'#2b1a10',band:'#ffffff',racket:'#e02d22',shoe:'#f4f6f8'});A.rival=mk({skin:'#a8704a',shirt:'#eef1f4',trim:'#1a8a5a',shorts:'#22262e',hair:'#120c08',band:'#1a8a5a',racket:'#1c6fd6',shoe:'#e9edf2'});
  const um=mk({skin:'#d0a080',shirt:'#1d2c48',trim:'#1d2c48',shorts:'#c9c2ae',hair:'#4a4a4a',racket:'#000'});um.rk.visible=false;um.sha.visible=false;A.kids=[];
  for(const[x,z,r]of[[5.9,.5,-Math.PI/2],[-9.6,-18.2,0],[9.6,-18.2,0]]){const g=mk({skin:'#d8a883',shirt:'#f2b52c',trim:'#14264a',shorts:'#14264a',hair:'#3a2416',racket:'#000'});g.rk.visible=false;A.kids.push([g,x,z,r])}
  const still=(g,x,y,z,r,sc2,sit)=>{const o={x:0,z:0,run:0},hand={};g.visible=true;const f={t:0,hand,ball:null};pose(g,o,f,1,false,1);for(let i=0;i<4;i++)pose(g,o,f,1,false,1);g.rotation.y=r;g.scale.setScalar(sc2);g.position.set(x,y,z);g.sha.position.set(x,.016,z);
    const arms=(n,s)=>{const a=g.bn[bone('uarm'+n).i].position,e=a.clone().add(V(s*.05,-K.ua,0)),w=e.clone().add(V(0,-K.fa,.06));g.aim('uarm'+n,a.clone(),e,V(0,0,1),V(0,0,1));const q=g.aim('farm'+n,e,w,V(0,0,1),V(0,0,1));g.set('fwst'+n,e.clone().lerp(w,.5),q);g.set('hand'+n,w,q)};arms('R',-1);arms('L',1);
    if(sit)for(const[n,s]of[['R',-1],['L',1]]){const h=g.bn[bone('thigh'+n).i].position.clone(),k=h.clone().add(V(s*.05,-.03,K.th)),t=k.clone().add(V(0,-K.sh,.03));g.aim('thigh'+n,h,k,V(0,1,0),V(0,0,1));g.aim('shin'+n,k,t,V(0,0,1),V(0,0,1));g.set('foot'+n,t,new T.Quaternion())}};
  still(um,-6.75,.95,0,Math.PI/2,1.05,1);for(const[g,x,z,r]of A.kids)still(g,x,0,z,r,.98);
  dispatchEvent(new Event('athletes-ready'))}).catch(e=>console.error(e));

let W=1,H=1,F=1,HY=0,q=2,clock=0,slowF=0,cheer=0;
const lens=()=>{cam.aspect=W/H;cam.fov=2*Math.atan(H/2/F)*180/Math.PI;cam.setViewOffset(W,H,0,H/2-HY,W,H);cam.updateProjectionMatrix()};
const api=window.Scene3D={A,
  surface(i){if(i===sfN||!SF[i])return;sfN=i;paint(court.image,i);court.needsUpdate=true;floor.material.roughness=SF[i][5];floor.material.bumpScale=i?1.1:.3;floor.material.envMapIntensity=i?.3:.55;ground.material.color.set(SF[i][4]);for(const d of dust)d.material.color.set(SF[i][3])},
  kit(shirt,trim,shorts){A.rival?.kit({shirt,trim,shorts})},
  size(w,h,f,hy){W=w;H=h;F=f;HY=hy;rd.setPixelRatio(Math.min(q,devicePixelRatio||1));rd.setSize(w,h,false);lens()},
  lens(f,hy){if(f===F&&hy===HY)return;F=f;HY=hy;lens()},
  puff(x,z,n=6,p=1){for(let i=0;i<Math.min(n,5);i++){const s=dust[di++%dust.length];s.position.set(x,.05,-z);s.v.set((R()-.5)*1.2*p,.3+R()*.6*p,(R()-.5)*1.2*p);s.life=1}},
  net(){netShake=1},cheer(){cheer=2.6},confetti(){cfT=6;conf.visible=true;for(const c of cf){c.p.set((R()-.5)*18,7+R()*6,(R()-.5)*18+3);c.v.set((R()-.5)*1.4,-1.1-R()*1.1,(R()-.5)*1.4);c.r=R()*6}},
  render(s,dt){
    clock+=dt;if(dt>.03)slowF+=dt;else slowF=Math.max(0,slowF-dt*.5);if(slowF>3&&q>1){q-=.4;slowF=0;rd.setPixelRatio(Math.max(1,Math.min(q,devicePixelRatio)));rd.setSize(W,H,false)}
    cam.position.set(s.cam.x,s.cam.y,-s.cam.z);const lk=s.cam.look;if(lk)cam.lookAt(lk[0],lk[1],-lk[2]);else cam.rotation.set(s.cam.pitch,-s.cam.yaw,0,'YXZ');const far=(x,y,z)=>lk?Math.hypot(x-s.cam.x,y-s.cam.y,z-s.cam.z):z-s.cam.z;
    if(cheer>0){cheer-=dt;for(let i=(clock*60|0)%3;i<pts.length;i+=3){const p=pts[i],y=p[1]+Math.max(0,Math.sin(clock*10+i*1.7))*.2*cl(cheer,0,1);m4.makeTranslation(p[0],y+.22,p[2]);cB.setMatrixAt(i,m4);m4.makeTranslation(p[0],y+.63,p[2]);cH.setMatrixAt(i,m4);m4.makeTranslation(p[0]*1.0008,y+.655,p[2]-(p[3]?0:.02));cA.setMatrixAt(i,m4)}for(const m of[cB,cH,cA])m.instanceMatrix.needsUpdate=true}
    for(const f of snaps){f.t-=dt*(cheer>0?4:1);if(f.t<0){f.t=.6+R()*3;const p=pts[R()*pts.length|0];f.position.set(p[0],p[1]+.6,p[2]+.2);f.life=.12}f.life=(f.life||0)-dt;f.material.opacity=f.life>0?.95:0;f.scale.setScalar(1.3)}
    if(netShake>0){netShake=Math.max(0,netShake-dt*1.6);net.position.z=Math.sin(clock*38)*.05*netShake;net.rotation.x=Math.sin(clock*30)*.05*netShake}
    pose(A.rival,s.O,s,s.O.human?s.O.hsx||1:1,false,dt);if(A.me){if(s.playing)pose(A.me,s.P,s,s.hs,true,dt);else A.me.visible=false;A.me.sha.visible=A.me.visible}
    wantR.visible=s.want!=null;if(wantR.visible){wantR.position.set(s.want,.028,-8.4);wantR.material.opacity=.55}target.visible=!!s.mark;if(s.mark){const a=s.t-s.mark.t;target.position.set(s.mark.x,.03,-s.mark.z);target.scale.setScalar(1.4-Math.min(1,a*4)*.55);target.material.opacity=cl(1.3-a,0,.9)}
    star.visible=!!s.hit&&s.hit.k<.4;if(star.visible){star.position.set(s.hit.x,s.hit.y,-s.hit.z);star.scale.setScalar((s.hit.smash?1.5:.7)*(.6+s.hit.k*1.5));star.material.opacity=(1-s.hit.k/.4)*.7}
    if(cfT>0){cfT-=dt;conf.visible=cfT>0;cf.forEach((c,i)=>{c.p.addScaledVector(c.v,dt);c.p.x+=Math.sin(clock*3+i)*dt*.6;if(c.p.y<.03)c.p.y=.03;qq.setFromEuler(ee.set(clock*5+c.r,clock*3+i,c.r));m4.compose(c.p,qq,one);conf.setMatrixAt(i,m4)});conf.instanceMatrix.needsUpdate=true}
    const b=s.ball;ball.visible=blob.visible=!!b;
    if(b){const d=Math.max(.5,far(b.x,b.y,b.z)),r=Math.max(.055,3.6*d/F);ball.position.set(b.x,Math.max(b.y,r*.9),-b.z);ball.scale.setScalar(r);ball.rotation.x+=dt*(s.back?16:-22);ball.rotation.z+=dt*3;blob.position.set(b.x,.022,-b.z);const u=r*4.2*(1+b.y*.12);blob.scale.set(u*1.25,u,1);blob.material.opacity=.95/(1+b.y*.2)}
    { // scia luminosa
      const t=s.trail,n=Math.min(TN,t.length);trail.visible=!!b&&n>2&&!s.calm;if(trail.visible){const sp=b.vx!=null?Math.hypot(b.vx,b.vz):0,al=cl((sp-9)/22,.08,.55);for(let i=0;i<TN;i++){const p=t[t.length-1-Math.min(i,n-1)],k=1-i/n,w=Math.max(.05,3*far(p[0],p[1],p[2])/F)*Math.max(0,k);tp.set([p[0],p[1]+w,-p[2],p[0],p[1]-w,-p[2]],i*6);const a=al*Math.max(0,k);tc4.set([.75,.95,.35,a,.75,.95,.35,a],i*8)}tg.attributes.position.needsUpdate=tg.attributes.color.needsUpdate=true}}
    for(const p of dust){if(p.life<=0){p.visible=false;continue}p.visible=true;p.life-=dt*2.2;p.v.y-=2*dt;p.position.addScaledVector(p.v,dt);p.scale.setScalar(.1+(1-p.life)*.3);p.material.opacity=Math.max(0,p.life)*(sfN===1?.5:.22)}
    rd.render(sc,cam);
  }
};
document.fonts?.load('700 40px "Barlow Condensed"').then(()=>{for(const[m,t,w,h=1.05,a,b]of boards){m.material.map.dispose();m.material=a?led(t,w,h,a,b):led(t,w,h)}paint(court.image,sfN);court.needsUpdate=true}).catch(()=>{});
dispatchEvent(new Event('scene-ready'));
