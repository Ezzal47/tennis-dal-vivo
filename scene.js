// Scena 3D. Coordinate di gioco (x, y, z verso il rivale) -> three (x, y, -z).
import * as T from './lib/three.module.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,sm=k=>{k=cl(k,0,1);return k*k*(3-2*k)};
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const M=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.8,...o});
const rd=new T.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,powerPreference:'high-performance'});
rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=1.12;rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFShadowMap;
const sc=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.06,220);sc.fog=new T.Fog('#cfe2ea',45,150);
sc.add(new T.HemisphereLight('#dcefff','#7fae62',1.05));
const sun=new T.DirectionalLight('#ffe3b8',3.1);sun.position.set(-13,20,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-13,right:13,top:19,bottom:-19,near:1,far:60});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;sc.add(sun);
const add=(geo,mat,x,y,z,p=sc,sh=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);if(sh)m.castShadow=true;p.add(m);return m};
const box=(w,h,d)=>new T.BoxGeometry(w,h,d);

/* cielo */
add(new T.SphereGeometry(180,24,14),new T.MeshBasicMaterial({side:T.BackSide,fog:false,toneMapped:false,map:canvas(1024,512,(g,w,h)=>{
  const s=g.createLinearGradient(0,0,0,h*.52);s.addColorStop(0,'#2f79b8');s.addColorStop(.6,'#7fb9dc');s.addColorStop(1,'#f3dfc0');g.fillStyle=s;g.fillRect(0,0,w,h);
  for(let i=0;i<34;i++){const x=R()*w,y=h*(.2+R()*.24),r=14+R()*30;for(let k=0;k<9;k++){const X=x+(R()-.5)*r*4,Y=y+(R()-.5)*r*.5,q=r*(.4+R()*.6),c=g.createRadialGradient(X,Y,0,X,Y,q);c.addColorStop(0,'#ffffff40');c.addColorStop(1,'#ffffff00');g.fillStyle=c;g.fillRect(X-q,Y-q,q*2,q*2)}}
})}),0,0,0);

{const p=new T.PMREMGenerator(rd),k=new T.Scene();const sk=sc.children.at(-1).clone();k.add(sk);const gr=new T.Mesh(new T.CircleGeometry(170,24),new T.MeshBasicMaterial({color:'#4f8f3c'}));gr.rotation.x=-Math.PI/2;gr.position.y=-8;k.add(gr);sc.environment=p.fromScene(k,.03,.1,400).texture;sc.environmentIntensity=.6}
/* prato */
const clay=canvas(1024,1024,(g,w,h)=>{g.fillStyle='#5aa83f';g.fillRect(0,0,w,h);
  for(let i=0;i<240;i++){const x=R()*w,y=R()*h,r=40+R()*120,c=g.createRadialGradient(x,y,0,x,y,r),k=R()<.5?'#8fd06018':'#2f7a2a18';c.addColorStop(0,k);c.addColorStop(1,k.slice(0,7)+'00');g.fillStyle=c;for(const dx of[-w,0,w])for(const dy of[-h,0,h]){g.setTransform(1,0,0,1,dx,dy);g.fillRect(x-r,y-r,r*2,r*2)}}g.setTransform(1,0,0,1,0,0);
  const d=g.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4){const n=(R()-.5)*20;d.data[i]+=n;d.data[i+1]+=n*.8;d.data[i+2]+=n*.6}g.putImageData(d,0,0);
  for(let i=0;i<26000;i++){const x=R()*w,y=R()*h,l=4+R()*9;g.strokeStyle=['#79c25226','#2f7a2a26','#a6dd6a1c'][R()*3|0];g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*4,y-l);g.stroke()}});
clay.wrapS=clay.wrapT=T.RepeatWrapping;clay.repeat.set(4,8);
const floor=add(new T.PlaneGeometry(30,46),M('#ffffff',{map:clay,roughness:.95}),0,0,0);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
for(let i=0;i<10;i++){const m=add(new T.PlaneGeometry(30,2.377),new T.MeshStandardMaterial({color:i%2?'#0d5a1c':'#c6f08a',transparent:true,opacity:i%2?.2:.12,depthWrite:false,roughness:1}),0,.003,-10.7+i*2.377);m.rotation.x=-Math.PI/2;m.receiveShadow=true}
const inn=add(new T.PlaneGeometry(10.97,23.77),new T.MeshStandardMaterial({color:'#8fdc5a',transparent:true,opacity:.2,roughness:1,depthWrite:false}),0,.004,0);inn.rotation.x=-Math.PI/2;inn.receiveShadow=true;
const wear=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(256,128,(g,w,h)=>{g.scale(1,.5);const c=g.createRadialGradient(128,128,10,128,128,126);c.addColorStop(0,'#cdbb7a66');c.addColorStop(1,'#cdbb7a00');g.fillStyle=c;g.fillRect(0,0,256,256)})});
for(const z of[-12.3,12.3]){const m=add(new T.PlaneGeometry(9,3.4),wear,0,.007,z);m.rotation.x=-Math.PI/2}
const chalk=M('#ffffff',{roughness:.9,emissive:'#ffffff',emissiveIntensity:.12});
const ln=(x,z,w,d)=>{const m=add(new T.PlaneGeometry(w,d),chalk,x,.012,z);m.rotation.x=-Math.PI/2;m.receiveShadow=true};
for(const x of[-5.485,-4.115,4.115,5.485])ln(x,0,.09,23.83);ln(0,0,.09,12.8);for(const z of[-6.4,6.4])ln(0,z,8.23,.09);for(const z of[-11.885,11.885]){ln(0,z,11.03,.11);ln(0,z-Math.sign(z)*.1,.06,.25)}

/* rete */
const netT=canvas(1024,96,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#10201dd8';g.lineWidth=1.6;g.beginPath();for(let x=0;x<=w;x+=8){g.moveTo(x,0);g.lineTo(x,h)}for(let y=0;y<=h;y+=8){g.moveTo(0,y);g.lineTo(w,y)}g.stroke()});
const nh=x=>.914+.155*Math.min(1,Math.abs(x)/5),ng=new T.PlaneGeometry(10.06,1,20,1),np=ng.attributes.position;for(let i=0;i<np.count;i++)np.setY(i,np.getY(i)>0?nh(np.getX(i))-.03:.01);
const net=add(ng,new T.MeshStandardMaterial({map:netT,transparent:true,side:T.DoubleSide,depthWrite:false}),0,0,0);
const tape=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([-5.03,-2.5,0,2.5,5.03].map(x=>V(x,nh(x)-.025,0))),30,.036,8),M('#ffffff'));tape.castShadow=true;sc.add(tape);add(box(.05,.9,.012),M('#ffffff'),0,.45,.006);
for(const x of[-5.03,5.03]){add(new T.CylinderGeometry(.05,.05,1.12,14),M('#12382f',{roughness:.4}),x,.56,0,sc,1);add(new T.SphereGeometry(.06,12,8),M('#d9b45a',{metalness:.7,roughness:.3}),x,1.13,0)}
let netShake=0;

/* stadio */
const green=M('#0f4a3d'),conc=M('#b9b3a6'),dark=M('#0b332a');
const ban=(t,w)=>new T.MeshStandardMaterial({roughness:.7,map:canvas(2048,Math.round(2048*2.4/w),(g,W,H)=>{g.fillStyle='#0f4a3d';g.fillRect(0,0,W,H);g.fillStyle='#ffffff18';g.fillRect(0,H*.9,W,H*.1);g.fillStyle='#f5f1e6';g.font=`700 ${H*.42}px "Barlow Condensed","Arial Narrow",sans-serif`;g.textAlign='center';g.textBaseline='middle';const n=t.length;t.forEach((s,i)=>g.fillText(s,W*(i+.5)/n,H*.5))})});
let bans=[];const wall=(w,x,z,ry,t)=>{const m=add(new T.PlaneGeometry(w,2.4),ban(t,w),x,1.2,z);m.rotation.y=ry;m.receiveShadow=true;bans.push([m,t,w])};
wall(30,0,-20,0,['','TENNIS DAL VIVO','','TENNIS DAL VIVO','']);for(const s of[-1,1])wall(46,s*13.5,0,-s*Math.PI/2,['TENNIS DAL VIVO','','TENNIS DAL VIVO','']);
const seats=[];const stand=(len,rows,place)=>{for(let r=0;r<rows;r++){const y=2.3+r*.62,d=.5+r*1;place(r,y,d);for(let i=0;i<len/.58;i++)if(R()>.09&&Math.abs((i*.58)%9-4.5)>.55)seats.push([r,y,d,-len/2+i*.58+R()*.08])}};
const all=[];
stand(33,13,(r,y,d)=>{add(box(36,.62,1),r%2?dark:green,0,y-.31,-20-d)});for(const s of seats.splice(0))all.push([s[3],s[1],-20-s[2],0]);
for(const k of[-1,1]){stand(44,10,(r,y,d)=>{add(box(1,.62,46),r%2?dark:green,k*(13.5+d),y-.31,0)});for(const s of seats.splice(0))all.push([k*(13.5+s[2]),s[1],s[3],-k*Math.PI/2])}
const bodyG=new T.CapsuleGeometry(.2,.26,3,9),headG=new T.IcosahedronGeometry(.155,2),hairG=new T.SphereGeometry(.166,9,6,0,7,0,1.7),cB=new T.InstancedMesh(bodyG,M('#fff'),all.length),cH=new T.InstancedMesh(headG,M('#fff'),all.length),cA=new T.InstancedMesh(hairG,M('#fff'),all.length),m4=new T.Matrix4(),col=new T.Color();
const shirts=['#f4efe2','#ffffff','#e7dcc4','#cf4a34','#2f6d94','#efc34b','#1f3b52','#d98f5b','#8fb7c9','#e9e9ee'],skins=['#f1c9a5','#d9a077','#a56d45','#6e4529','#e8b48e'];
all.forEach((s,i)=>{m4.makeTranslation(s[0],s[1]+.2,s[2]);cB.setMatrixAt(i,m4);cB.setColorAt(i,col.set(shirts[R()*10|0]).multiplyScalar(.75+R()*.3));m4.makeTranslation(s[0],s[1]+.57,s[2]);cH.setMatrixAt(i,m4);cH.setColorAt(i,col.set(R()<.2?'#f3ead2':skins[R()*5|0]))});sc.add(cB,cH,cA);all.forEach((s,i)=>{m4.makeTranslation(s[0]*1.001,s[1]+.6,s[2]-(s[3]?0:.02));cA.setMatrixAt(i,m4);cA.setColorAt(i,col.set(['#2a1a10','#5b371c','#111111','#c79a4b','#8c8c8c','#f4f0e2','#d5432f'][R()*7|0]))});
// copertura e pilastri della tribuna di fondo
const roof=add(box(40,.35,9),new T.MeshBasicMaterial({color:'#c4ccc8'}),0,14,-29.5);roof.rotation.x=.09;add(box(40,.9,.3),green,0,13.7,-25);for(let x=-18;x<=18;x+=9)add(new T.CylinderGeometry(.16,.2,13,10),M('#e9e4d8'),x,7.5,-32);
for(const x of[-25.5,25.5])for(const z of[-22,4]){add(new T.CylinderGeometry(.18,.3,19,10),M('#8d979c',{metalness:.5}),x,9.5,z);add(box(3,1.7,.4),M('#f8f8f0',{emissive:'#fff6d8',emissiveIntensity:.8}),x,19,z).rotation.y=-Math.sign(x)*.8}
for(let i=0;i<46;i++){const a=i/46*Math.PI-.0,r=48+R()*14,m=add(new T.IcosahedronGeometry(4+R()*3,1),M(['#3d6b3a','#4c7c42','#2f5a36'][i%3]),Math.cos(a)*r,5+R()*3,-Math.sin(a)*r);m.scale.y=1.3}

/* persone: segmenti tra due punti */
const UP=V(0,1,0),tmp=V(0,0,0);
const seg=(p,r1,r2,mat,sh=1)=>{const g=new T.CylinderGeometry(r2,r1,1,14,1),m=new T.Mesh(g,mat);m.castShadow=!!sh;const a=new T.Mesh(new T.SphereGeometry(r1,14,10),mat),b=new T.Mesh(new T.SphereGeometry(r2,14,10),mat);a.castShadow=b.castShadow=!!sh;p.add(m,a,b);return(A,B)=>{m.position.copy(A).add(B).multiplyScalar(.5);tmp.copy(B).sub(A);const l=tmp.length()||.001;m.scale.y=l;m.quaternion.setFromUnitVectors(UP,tmp.divideScalar(l));a.position.copy(A);b.position.copy(B)}};
const ik=(a,b,l1,l2,pole)=>{const d=b.clone().sub(a);let L=d.length();if(L>l1+l2-.001){d.multiplyScalar((l1+l2-.001)/L);b.copy(a).add(d);L=l1+l2-.001}const k=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-k*k)),n=d.normalize(),q=pole.clone().addScaledVector(n,-pole.dot(n)).normalize();return a.clone().addScaledVector(n,k).addScaledVector(q,h)};
function makeRacket(frame,s=1){
  const G=new T.Group(),i=new T.Group();G.add(i);i.scale.setScalar(s);const fm=M(frame,{roughness:.25,metalness:.25});
  const ring=add(new T.TorusGeometry(.14,.0102,10,56),fm,0,.53,0,i,1);ring.scale.y=1.27;
  const st=add(new T.CircleGeometry(.137,36),new T.MeshStandardMaterial({transparent:true,side:T.DoubleSide,roughness:.5,map:canvas(256,256,(g,w)=>{g.clearRect(0,0,w,w);g.fillStyle='#ffffff16';g.fillRect(0,0,w,w);g.strokeStyle='#fffdf0';g.lineWidth=2.4;g.beginPath();for(let k=8;k<w;k+=15){g.moveTo(k,0);g.lineTo(k,w);g.moveTo(0,k);g.lineTo(w,k)}g.stroke()})}),0,.53,0,i);st.scale.y=1.27;
  const s1=seg(i,.0095,.0088,fm),s2=seg(i,.0095,.0088,fm),s3=seg(i,.0155,.0145,M('#17171c',{roughness:.9})),s4=seg(i,.013,.013,fm);s1(V(0,.2,0),V(-.085,.392,0));s2(V(0,.2,0),V(.085,.392,0));s3(V(0,-.06,0),V(0,.16,0));s4(V(0,.16,0),V(0,.2,0));
  G.strings=st;return G;
}
const shirtMap=o=>canvas(256,256,(g,w)=>{g.fillStyle=o.shirt;g.fillRect(0,0,w,w);g.fillStyle=o.trim;g.fillRect(0,w*.34,w,w*.09);g.fillStyle='#ffffffb0';g.fillRect(0,w*.455,w,w*.02);for(let i=0;i<10;i++){const c=g.createLinearGradient(i*26,0,i*26+16,0);c.addColorStop(0,'#00000000');c.addColorStop(.5,'#0000000e');c.addColorStop(1,'#00000000');g.fillStyle=c;g.fillRect(i*26,0,16,w)}});
// busto unico, senza giunture
const torso=(p,mat)=>{const m=new T.Mesh(new T.LatheGeometry(new T.SplineCurve([[0,.02],[0,.15],[.12,.158],[.36,.143],[.66,.172],[.84,.168],[.95,.11],[1,.055],[1.01,.01]].map(q=>new T.Vector2(q[1],q[0]))).getPoints(30),30),mat);m.castShadow=true;p.add(m);const y=new T.Quaternion();return(A,B,r)=>{tmp.copy(B).sub(A);const l=tmp.length();m.position.copy(A);m.scale.set(1.08,l,.8);m.quaternion.setFromUnitVectors(UP,tmp.divideScalar(l)).multiply(y.setFromAxisAngle(UP,r))}};
function makePlayer(o){
  const G=new T.Group();sc.add(G);const sk=M(o.skin,{roughness:.6}),sh=M(o.shirt),so=M(o.shorts),wh=M('#fbfbfb',{roughness:.5}),so2=M('#f3f3f3');
  const S={pel:seg(G,.135,.14,so),tor:torso(G,new T.MeshStandardMaterial({map:shirtMap(o),roughness:.75})),sho:seg(G,.088,.088,sh),neck:seg(G,.052,.05,sk)};
  for(const k of['L','R']){S['th'+k]=seg(G,.088,.062,sk);S['sh'+k]=seg(G,.115,.105,so);S['ca'+k]=seg(G,.06,.038,sk);S['soc'+k]=seg(G,.045,.047,so2);S['ft'+k]=seg(G,.05,.042,wh);S['sl'+k]=seg(G,.072,.062,sh);S['ua'+k]=seg(G,.046,.04,sk);S['fa'+k]=seg(G,.04,.028,sk);S['wb'+k]=seg(G,.036,.036,wh);S['ha'+k]=seg(G,.036,.03,sk)}
  const H=new T.Group();G.add(H);const hd=add(new T.SphereGeometry(.105,24,18),sk,0,0,0,H,1);hd.scale.set(.92,1.18,1);
  const hair=add(new T.SphereGeometry(.11,24,14,0,7,0,1.75),M(o.hair||'#2a1a10'),0,.012,-.012,H);hair.scale.set(.96,1.12,1.02);hair.rotation.x=-.35;
  if(o.cap){const c=M(o.cap,{roughness:.7}),k=add(new T.SphereGeometry(.116,28,14,0,7,0,1.5),c,0,.03,-.004,H,1);k.scale.set(.98,1.02,1.04);const v=add(new T.CylinderGeometry(.075,.085,.012,24,1,false,-1.35,2.7),c,0,.05,.085,H,1);v.scale.set(1,1,1.25);v.rotation.x=.14;add(new T.SphereGeometry(.013,8,8),c,0,.148,0,H);add(box(.07,.022,.012),M('#fff'),0,.045,-.121,H)}
  else{const b=add(new T.TorusGeometry(.1,.013,10,34),M(o.band),0,.05,-.004,H);b.rotation.x=Math.PI/2-.06;b.scale.set(.98,1.06,1.7)}
  for(const k of[-1,1]){add(new T.SphereGeometry(.015,10,8),M('#fff',{roughness:.2}),k*.036,.012,.091,H);add(new T.SphereGeometry(.009,8,6),M('#20130a',{roughness:.2}),k*.036,.012,.103,H);const b=add(box(.036,.008,.01),M('#2a1a10'),k*.037,.038,.099,H);b.rotation.z=-k*.12;add(new T.SphereGeometry(.022,8,8),sk,k*.098,0,0,H)}
  const no=add(new T.ConeGeometry(.014,.04,8),sk,0,-.012,.108,H);no.rotation.x=-.25;add(box(.04,.007,.008),M('#8d4a3b'),0,-.052,.093,H);
  const rk=makeRacket(o.racket,1.1);G.add(rk);G.rk=rk;G.S=S;G.H=H;return G;
}
const rival=makePlayer({skin:'#c98d62',shirt:'#f7f7f2',trim:'#2a6fd0',shorts:'#17355f',band:'#e8432f',racket:'#1f7fd0'});const RS=1.5;rival.scale.setScalar(RS);
const me=makePlayer({skin:'#e6b48c',shirt:'#ff7a1f',trim:'#23407a',shorts:'#23407a',cap:'#f6f6f2',racket:'#e8392b',hair:'#6b3a1c'});for(const q of[rival,me]){q.sha=add(new T.PlaneGeometry(1.5,.9),new T.MeshBasicMaterial({map:canvas(64,64,g=>{const c=g.createRadialGradient(32,32,2,32,32,31);c.addColorStop(0,'#04200c90');c.addColorStop(1,'#04200c00');g.fillStyle=c;g.fillRect(0,0,64,64)}),transparent:true,depthWrite:false}),0,.014,0);q.sha.rotation.x=-Math.PI/2;q.H.scale.setScalar(1.42);q.rk.scale.setScalar(1.12);q.ph=V(.24,.92,.34);q.pq=new T.Quaternion();q.back=0}
// giudice di sedia e raccattapalle
const chair=new T.Group();sc.add(chair);chair.position.set(-6.7,0,0);for(const x of[-.35,.35])for(const z of[-.35,.35])add(box(.06,1.9,.06),green,x,.95,z,chair,1);add(box(.8,.08,.8),green,0,1.9,0,chair,1);add(box(.08,.9,.8),green,-.38,2.35,0,chair,1);for(let y=.4;y<1.8;y+=.4)add(box(.05,.05,.7),conc,.35,y,0,chair);
const fig=(x,y,z,c,ry,sit)=>{const q=new T.Group();sc.add(q);q.position.set(x,y,z);q.rotation.y=ry;const b=M(c),s=M('#d9a077'),d=M('#17355f');seg(q,.14,.17,b)(V(0,.85,0),V(0,1.25,0));for(const k of[-1,1]){if(sit){seg(q,.07,.06,d)(V(k*.09,.82,0),V(k*.1,.82,.42));seg(q,.055,.04,d)(V(k*.1,.82,.42),V(k*.1,.4,.45))}else{seg(q,.075,.06,d)(V(k*.09,.82,0),V(k*.1,.45,.03));seg(q,.055,.04,s)(V(k*.1,.45,.03),V(k*.1,.06,0));add(box(.09,.07,.22),M('#fff'),k*.1,.035,.05,q)}seg(q,.045,.03,s)(V(k*.2,1.25,0),V(k*.2,.9,.12))}add(new T.SphereGeometry(.11,16,12),s,0,1.53,0,q,1);add(new T.SphereGeometry(.118,16,8,0,7,0,1.4),b,0,1.55,0,q)};
fig(-6.7,1.12,0,'#1d5f4d',Math.PI/2,1);fig(5.9,0,-.5,'#f0b52e',-Math.PI/2);fig(-9.5,0,-18.6,'#f0b52e',0);fig(9.5,0,-18.6,'#f0b52e',0);

/* palla, scia, segni, polvere */
const ballM=M('#ffffff',{roughness:.85,emissive:'#b9d400',emissiveIntensity:.35,map:canvas(256,128,(g,w,h)=>{g.fillStyle='#d8f02e';g.fillRect(0,0,w,h);for(let i=0;i<3000;i++){g.fillStyle=R()<.5?'#f0ff7a55':'#9db81455';g.fillRect(R()*w,R()*h,2,1)}g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();for(let x=0;x<=w;x+=2){const y=h/2+Math.sin(x/w*Math.PI*4)*h*.27;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()})});
const ball=add(new T.SphereGeometry(1,24,18),ballM,0,0,0,sc,1),dot=canvas(64,64,g=>{const c=g.createRadialGradient(32,32,2,32,32,31);c.addColorStop(0,'#fff');c.addColorStop(1,'#fff0');g.fillStyle=c;g.fillRect(0,0,64,64)});
const rim=add(new T.SphereGeometry(1.2,20,14),new T.MeshBasicMaterial({color:'#12331a',side:T.BackSide}),0,0,0,ball);
const blob=add(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:dot,color:'#04140a',transparent:true,opacity:.8,depthWrite:false}),0,.02,0);blob.rotation.x=-Math.PI/2;
const trail=Array.from({length:12},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:dot,color:'#ffffff',transparent:true,depthWrite:false}));sc.add(s);return s});
const marks=Array.from({length:24},()=>{const m=add(new T.PlaneGeometry(.2,.36),new T.MeshBasicMaterial({map:dot,color:'#6f2408',transparent:true,opacity:.75,depthWrite:false}),0,.016,0);m.rotation.x=-Math.PI/2;m.visible=false;return m});
const dust=Array.from({length:36},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:dot,color:'#e6f2c8',transparent:true,opacity:0,depthWrite:false}));s.v=V(0,0,0);s.life=0;sc.add(s);return s});let di=0;
const ringT=canvas(128,128,g=>{g.strokeStyle='#fff';g.lineWidth=12;g.beginPath();g.arc(64,64,50,0,7);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(64,64,14,0,7);g.fill()}),target=add(new T.PlaneGeometry(1.5,1.5),new T.MeshBasicMaterial({map:ringT,color:'#fff27a',transparent:true,depthWrite:false}),0,.03,0);target.rotation.x=-Math.PI/2;
const star=new T.Sprite(new T.SpriteMaterial({map:canvas(128,128,g=>{g.translate(64,64);g.fillStyle='#fff';g.beginPath();for(let i=0;i<20;i++){const r=i%2?24:i%4?46:62,a=i*Math.PI/10;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill()}),color:'#fff6a8',transparent:true,depthTest:false,depthWrite:false}));sc.add(star);
const conf=new T.InstancedMesh(new T.PlaneGeometry(.16,.1),new T.MeshBasicMaterial({side:T.DoubleSide}),140),cf=Array.from({length:140},(_,i)=>{conf.setColorAt(i,col.set(['#ff5a3c','#ffd23f','#3fa7ff','#59d36b','#ffffff','#ff7ad1'][i%6]));return{p:V(0,-9,0),v:V(0,0,0),r:0}});conf.frustumCulled=false;conf.visible=false;sc.add(conf);let cfT=0;const qq=new T.Quaternion(),ee=new T.Euler(),one=V(1,1,1);
const flash=new T.Sprite(new T.SpriteMaterial({map:dot,color:'#fffbe0',transparent:true,opacity:0,depthTest:false,depthWrite:false}));sc.add(flash);

let W=1,H=1,F=1,HY=0,q=2,clock=0,slowF=0,cheer=0;
const api=window.Scene3D={
  size(w,h,f,hy){W=w;H=h;F=f;HY=hy;rd.setPixelRatio(Math.min(q,devicePixelRatio||1));rd.setSize(w,h,false);cam.aspect=w/h;cam.fov=2*Math.atan(h/2/f)*180/Math.PI;cam.setViewOffset(w,h,0,h/2-hy,w,h);cam.updateProjectionMatrix()},
  lens(f,hy){if(f===F&&hy===HY)return;F=f;HY=hy;cam.fov=2*Math.atan(H/2/F)*180/Math.PI;cam.setViewOffset(W,H,0,H/2-HY,W,H);cam.updateProjectionMatrix()},
  puff(x,z,n=9,p=1){for(let i=0;i<n;i++){const s=dust[di++%dust.length];s.position.set(x,.05,-z);s.v.set((R()-.5)*1.6*p,.5+R()*1.1*p,(R()-.5)*1.6*p);s.life=1}},
  net(){netShake=1},confetti(){cfT=5;conf.visible=true;for(const c of cf){c.p.set((R()-.5)*16,6+R()*5,(R()-.5)*16+4);c.v.set((R()-.5)*1.4,-1.2-R()*1.2,(R()-.5)*1.4);c.r=R()*6}},cheer(){cheer=2.2},
  render(s,dt){
    clock+=dt;
    if(dt>.03)slowF+=dt;else slowF=Math.max(0,slowF-dt*.5);if(slowF>3&&q>1){q-=.4;slowF=0;rd.setPixelRatio(Math.max(1,Math.min(q,devicePixelRatio)));rd.setSize(W,H,false)}
    cam.position.set(s.cam.x,s.cam.y,-s.cam.z);cam.rotation.set(s.cam.pitch,-s.cam.yaw,0,'YXZ');
    if(cheer>0){cheer-=dt;for(let i=(clock*60|0)%2;i<all.length;i+=2){const p=all[i],y=p[1]+Math.max(0,Math.sin(clock*11+i*1.7))*.22*Math.min(1,Math.max(0,cheer));m4.makeTranslation(p[0],y+.2,p[2]);cB.setMatrixAt(i,m4);m4.makeTranslation(p[0],y+.57,p[2]);cH.setMatrixAt(i,m4);m4.makeTranslation(p[0],y+.6,p[2]);cA.setMatrixAt(i,m4)}cA.instanceMatrix.needsUpdate=true;cB.instanceMatrix.needsUpdate=cH.instanceMatrix.needsUpdate=true}
    if(netShake>0){netShake=Math.max(0,netShake-dt*1.6);net.position.z=Math.sin(clock*38)*.05*netShake;net.rotation.x=Math.sin(clock*30)*.05*netShake}
    this.person(rival,s.O,s,1,false,dt);if(s.playing){me.visible=true;this.person(me,s.P,s,s.hs,true,dt)}else me.visible=false;
    target.visible=!!s.mark;if(s.mark){const a=s.t-s.mark.t;target.position.set(s.mark.x,.03,-s.mark.z);target.scale.setScalar(1.5-Math.min(1,a*4)*.5);target.material.opacity=cl(1.3-a,0,.85)}
    star.visible=!!s.hit&&s.hit.k<.4;if(star.visible){star.position.set(s.hit.x,s.hit.y,-s.hit.z);star.scale.setScalar((s.hit.smash?2.2:1.15)*(.5+s.hit.k*2));star.material.opacity=1-s.hit.k/.4;star.material.rotation=s.hit.x*7}
    if(cfT>0){cfT-=dt;conf.visible=cfT>0;cf.forEach((c,i)=>{c.p.addScaledVector(c.v,dt);c.p.x+=Math.sin(clock*3+i)*dt*.6;if(c.p.y<.05)c.p.y=.05;qq.setFromEuler(ee.set(clock*5+c.r,clock*3+i,c.r));m4.compose(c.p,qq,one);conf.setMatrixAt(i,m4)});conf.instanceMatrix.needsUpdate=true}
    // palla
    const b=s.ball;ball.visible=blob.visible=!!b;
    if(b){const d=Math.max(.5,b.z-s.cam.z),r=Math.max(.1,5.4*d/F);ball.position.set(b.x,Math.max(b.y,r*.9),-b.z);ball.scale.setScalar(r);;ball.rotation.x+=dt*(s.back?16:-22);ball.rotation.z+=dt*3;blob.position.set(b.x,.02,-b.z);const u=r*(2.8+b.y*.5);blob.scale.set(u*1.2,u,1);blob.material.opacity=.9/(1+b.y*.18)}
    trail.forEach((t,i)=>{const p=s.trail[s.trail.length-1-i];t.visible=!!p&&!!b&&!s.calm&&p[2]>s.cam.z+1;if(t.visible){const k=1-i/12,d=p[2]-s.cam.z;t.position.set(p[0],p[1],-p[2]);t.scale.setScalar(Math.max(.1,6.5*d/F)*k);t.material.opacity=.5*k}});
    marks.forEach((m,i)=>{const p=s.marks[i];m.visible=false;if(p)m.position.set(p[0],.016,-p[1])});
    for(const p of dust){if(p.life<=0){p.visible=false;continue}p.visible=true;p.life-=dt*1.7;p.v.y-=2.2*dt;p.position.addScaledVector(p.v,dt);p.scale.setScalar(.12+(1-p.life)*.4);p.material.opacity=Math.max(0,p.life)*.5}
    rd.render(sc,cam);
  },
  // near: chi gioca, visto di spalle; il suo braccio copia il tuo tra un colpo e l'altro. sx: verso della mano che impugna.
  person(G,o,s,sx,near,dt){
    const S=G.S;G.position.set(o.x,0,-o.z);G.sha.position.set(o.x,.014,-o.z);if(near){G.rotation.y=Math.PI;G.scale.set(-RS*sx,RS,RS)}
    const run=o.run,mv=run>0,ph=run,tc=s.t-(o.tc??-99),sv=near?!!o.sv:o.serving,f=((near?o.hs||o.side:o.side)||1)*sx; // tc<0: prima dell'impatto
    const hip=V(0,.9-(mv?.03:.05)+(mv?Math.abs(Math.sin(ph))*.045:Math.sin(s.t*4)*.012),0),st=(o.mx||0)*sx,sz=o.mz||0;
    const load=(near?tc>=0:tc>-.55)&&tc<.45,turn=load?mix(-f*.75,f*.6,sm((tc+.3)/.5)):0;
    const low=load&&!sv&&o.cp?cl(.85-o.cp.y/RS,0,.5):0;hip.y-=low*.45*Math.max(0,1-Math.abs(tc)/.45);
    const foot=k=>{if(mv){const u=ph+(k>0?0:Math.PI);return V(k*.1+Math.cos(u)*.34*st,.05+Math.max(0,Math.sin(u))*.2,Math.cos(u)*.34*sz)}return V(k*(load?.3:.23),.05,load?-k*f*.12:0)};
    const chest=V(st*.05*(mv?1:0),hip.y+.42,.07+(sv&&tc<0?-.06:0)),rot=(x,y,z)=>V(chest.x+x*Math.cos(turn)+z*Math.sin(turn),chest.y+y,chest.z-x*Math.sin(turn)+z*Math.cos(turn));
    S.pel(V(-.05,hip.y,0),V(.05,hip.y,0));S.tor(V(0,hip.y-.02,0),V(chest.x,chest.y+.12,chest.z),turn);const shL=rot(-.17,.02,0),shR=rot(.17,.02,0);S.sho(shL,shR);
    for(const[k,n]of[[-1,'L'],[1,'R']]){const h=V(k*.09,hip.y-.03,0),ft=foot(k),an=ft.clone().add(V(0,.05,-.04)),kn=ik(h,an,.42,.42,V(k*.12,0,1));S['th'+n](h,kn);S['sh'+n](h,h.clone().lerp(kn,.52));S['ca'+n](kn,an);S['soc'+n](an.clone().lerp(kn,.02),an.clone().lerp(kn,.3));S['ft'+n](ft.clone().add(V(0,0,-.05)),ft.clone().add(V(0,-.01,.13)))}
    // braccio e racchetta: nell'istante dell'impatto le corde sono sulla palla
    const loc=p=>V((p.x-o.x)*sx/RS,p.y/RS,(near?p.z-o.z:o.z-p.z)/RS);let hand,ang,off,tilt=0;const rest=V(.24,.92,.34),RL=.53*1.1;
    if(load&&o.cp){const c=loc(o.cp);
      if(sv){const a0=V(.36,1.45,-.25),a1=c.clone().add(V(0,-RL,0)),a2=V(-.3,.85,.4);hand=tc<0?a0.clone().lerp(a1,sm((tc+.25)/.25)):a1.clone().lerp(a2,sm(tc/.35));ang=tc<0?mix(.9,0,sm((tc+.25)/.25)):mix(0,-2.4,sm(tc/.35));tilt=tc<0?mix(-.8,0,sm((tc+.25)/.25)):sm(tc/.35)*1.2;off=tc<.0?V(-.3,1.75-(tc>-.25?sm((tc+.25)/.25)*.6:0),.25):V(-.22,1,.2)}
      else{const cA=f*(1.25+low*1.9),a1=c.clone().add(V(-Math.sin(cA)*RL,-Math.cos(cA)*RL,0)),a0=V(f*.62,1.15,-.3),a2=V(-f*.3,1.5,.35),k0=sm((tc+.3)/.3),k1=sm(tc/.32);hand=tc<0?a0.clone().lerp(a1,k0):a1.clone().lerp(a2,k1);ang=tc<0?mix(f*.7,cA,k0):mix(cA,-f*1.3,k1);off=f<0?hand.clone().add(V(-.05,.04,0)):V(-.35,1.2,.3)}
      if(tc>.32){const k=sm((tc-.32)/.13);hand.lerp(rest,k);ang=mix(ang,-1.0,k);tilt*=1-k;off.lerp(V(-.08,1.04,.38),k)}
    }else if(near&&s.ball?.toss){hand=rest.clone();ang=-1;off=V(-.3,s.t-(s.tossAt||0)<.75?1.85:1.3,.3);
    }else{hand=rest.clone();ang=-1.0;off=V(-.08,1.04,.38);if(mv){hand.x+=Math.sin(ph)*.05;off.y+=Math.cos(ph)*.05}}
    const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,0,-ang)),hh=s.hand;
    if(near&&hh.live&&hh.on&&!(load&&tc<.3)){ // braccio e racchetta seguono il corpo di chi gioca
      hand=V((hh.x-o.x)*sx,hh.y-.12,Math.max(.12,hh.z-o.z));if(!s.ball?.toss)off=V(-.22,1.02,.3);
      if(hh.rd){const y=V(hh.rd[0]*sx,hh.rd[1],hh.rd[2]).normalize(),n=V((hh.rn?.[0]||0)*sx,hh.rn?.[1]||0,hh.rn?.[2]??1);n.addScaledVector(y,-n.dot(y));if(n.length()<.1)n.set(0,0,1).addScaledVector(y,-y.z);n.normalize();q.setFromRotationMatrix(m4.makeBasis(new T.Vector3().crossVectors(y,n),y,n))}
    }
    {const k=load&&(near?tc<.3:true)?1:Math.min(1,dt*16);G.ph.lerp(hand,k);G.pq.slerp(q,k);hand=G.ph.clone()}
    const arm=(sh,h,n,p)=>{const e=ik(sh,h,.3,.28,p);S['sl'+n](sh,sh.clone().lerp(e,.5));S['ua'+n](sh,e);S['fa'+n](e,h);S['wb'+n](h.clone().lerp(e,.12),h.clone().lerp(e,.28));S['ha'+n](h,h.clone().lerp(e,-.12))};
    arm(shR,hand,'R',V(.5,-1,-.4));arm(shL,off,'L',V(-.5,-1,-.3));
    G.rk.position.copy(hand);G.rk.quaternion.copy(G.pq);
    const hp=V(chest.x,chest.y+.31,chest.z+.03);S.neck(V(chest.x,chest.y+.04,chest.z),hp.clone().add(V(0,-.08,0)));G.H.position.copy(hp.clone().add(V(0,.035,0)));
    if(s.ball){const l=loc(s.ball);G.H.rotation.set(cl(-(l.y-hp.y)/Math.max(1,Math.hypot(l.x,l.z)),-.7,.4),cl(Math.atan2(l.x,Math.max(.4,l.z)),-.9,.9),0,'YXZ')}
  },
};
document.fonts?.load('700 40px "Barlow Condensed"').then(()=>{for(const[m,t,w]of bans){m.material.map.dispose();m.material=ban(t,w)}}).catch(()=>{});
dispatchEvent(new Event('scene-ready'));
