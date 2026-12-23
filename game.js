// Gioco: fisica in metri. Rete a z=0, tu dalla parte z<0, il rivale z>0, x verso la tua destra.
{
const $=i=>document.getElementById(i),cv=$('court'),g=cv.getContext('2d');
const HW=4.115,L=11.885,SV=6.4,REACH=.74,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const win=()=>G.warm>0?.5:[.3,.24,.19][+cfg.lev]; // finestra di contatto in secondi
const ST={in:0,hit:0,early:0,late:0,none:0,e:[]}; // conteggi mostrati in pausa
const LEV=[ // il livello cambia solo il rivale
 {v:12.6,serve:17,wide:1.25,run:3.5,err:.17},{v:17,serve:26,wide:2.7,run:4.7,err:.05},{v:20.5,serve:33,wide:3.5,run:5.8,err:.015}];
const cfg={run:0,ctl:'cam',hand:'R',lev:0,len:2,snd:1,sens:1,lat:110,max:7};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('tennis-cfg')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('tennis-cfg',JSON.stringify(cfg))}catch(e){}};
let best=0;try{best=+localStorage.getItem('tennis-best')||0}catch(e){}

/* ---------- suoni ---------- */
let ac,noise;
function audioOn(){if(!+cfg.snd)return;try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume();
  if(!noise){noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const m=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();m.buffer=noise;m.loop=true;f.type='bandpass';f.frequency.value=420;f.Q.value=.6;a.gain.value=.012;m.connect(f).connect(a).connect(ac.destination);m.start()}}catch(e){}}
function burst(f,q,dur,vol,when=0){if(!ac||!+cfg.snd)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain(),t=ac.currentTime+when;s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(b).connect(a).connect(ac.destination);s.start(t,Math.random());s.stop(t+dur)}
function thump(f,dur,vol){if(!ac||!+cfg.snd)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.4,t+dur);a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+dur)}
const sHit=(p,off=0)=>{if(off>.75){burst(500,3,.05,.6);thump(150,.06,.5);return}burst(1000+900*p,1.1,.07,.5+p*.8);burst(2600,.8,.025,.3+p*.3);thump(230+130*p,.09,.5)},sStep=()=>burst(rnd(350,600),.7,.11,.1),sBounce=()=>thump(130,.08,.35),sNet=()=>burst(320,.8,.2,.5);
const clap=n=>{window.Scene3D?.cheer();for(let i=0;i<n;i++)burst(rnd(900,2200),1.5,.05,rnd(.04,.14),Math.random()*Math.min(1.8,n/40)*(.3+Math.random()))};
function say(t){if(!+cfg.snd||!window.speechSynthesis)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='it-IT';u.rate=1.05;speechSynthesis.speak(u)}catch(e){}}

/* ---------- stato ---------- */
const G={mode:'menu',phase:'',t:0};
const P={x:0,z:-12.8},O={x:0,z:12.6,tx:0,tz:12.6,sw:9,run:0,face:1};
let ball=null,plan=null,timers=[],trail=[],marks=[],score,cam={x:0,y:1.9,z:-13,yaw:0,pitch:0},rally=0,hitFx=null,swing=null,flight=null,base=-12.8,wantNet=false;
const after=(s,f)=>timers.push({t:G.t+s,f});
const msg=(a,b='')=>{$('m1').textContent=a;$('m2').textContent=b};
let shotT=0;const shot=t=>{$('shot').textContent=t;shotT=G.t+2.4};
const hs=()=>cfg.hand==='R'?1:-1;

/* ---------- fisica ---------- */
const SP={flat:{g:9.8,e:.68,f:.72},top:{g:12.5,e:.54,f:.8},slice:{g:7.8,e:.56,f:.66},lob:{g:9.8,e:.58,f:.7}};
const netH=x=>.914+.155*Math.min(1,Math.abs(x)/5);
function aim(p,tx,tz,v,spin,assist){
  const s=SP[spin];let T,vy;
  for(let i=0;;i++){
    T=Math.hypot(tx-p.x,tz-p.z)/v;vy=(-p.y+.5*s.g*T*T)/T;
    const f=p.z/(p.z-tz),tn=T*f,y=p.y+vy*tn-.5*s.g*tn*tn;
    if(i>=assist||y>netH(p.x+(tx-p.x)*f)+.2)break;v*=.95;
  }
  return{x:p.x,y:p.y,z:p.z,vx:(tx-p.x)/T,vy,vz:(tz-p.z)/T,spin,b:0,live:true,v,net:false};
}
function stepBall(b,dt){
  const s=SP[b.spin],z0=b.z;b.vy-=s.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;let ev=null;
  if(z0*b.z<0&&Math.abs(b.x)<5.03&&b.y<netH(b.x)){b.z=z0>0?.06:-.06;b.vz*=-.08;b.vx*=.2;b.vy=Math.min(b.vy,.3);b.net=true;ev='net'}
  if(b.y<.033&&b.vy<0){b.y=.033;b.vy*=-s.e;if(b.vy<.5)b.vy=0;b.vx*=s.f;b.vz*=s.f;b.b++;ev='bounce'}
  return ev;
}
// Dove e quando chi riceve incontra la palla: dopo il primo rimbalzo, sulla linea di fondo o prima se è corta.
function meet(b,side){
  const c={...b},path=[];let t=0;const zh=side*11.6,vz=side<0&&base>-9&&!b.serve&&b.b===0?base+.35:null;
  if(vz!=null&&b.z>vz){const v={...b};for(let q=0;q<3;q+=1/120){if(stepBall(v,1/120))break;if(v.z<=vz){if(v.y<2.75)return{t:q+1/120,x:v.x,y:v.y,z:v.z,volley:true};break}}}
  while(t<6){const e=stepBall(c,1/120);t+=1/120;
    if(c.b===1&&c.z*side>0&&(side>0||c.z<Math.max(-11.6,base+.35)||c.z<-3)){path.push({t,x:c.x,y:c.y,z:c.z});if(c.z*side>=(side<0?Math.max(2.5,Math.min(11.6,-base-.35)):11.6)&&c.y<1.5)return path.at(-1);if(c.z*side>16.5)return path.at(-1)}
    if(c.b>1||e==='net')break}
  return path.length?path[Math.floor(path.length*.72)]:null;
}

/* ---------- punteggio ---------- */
function newScore(){return{p:[0,0],g:[0,0],srv:0,fault:0}}
const PN=['0','15','30','40'],PV=['zero','quindici','trenta','quaranta'];
function board(){
  const s=score,d=+cfg.len===0;$('board').hidden=G.mode!=='play'||d;
  for(const i of[0,1]){const a=s.p[i],b=s.p[1-i];$('p'+i).textContent=a>=3&&b>=3?(a>b?'V':'40'):PN[a]??'40';$('g'+i).textContent=s.g[i];$('s'+i).className=s.srv===i?'on':''}
}
function callScore(){
  const s=score,a=s.p[s.srv],b=s.p[1-s.srv];
  if(a>=3&&b>=3)return a===b?'Parità':(a>b?s.srv:1-s.srv)===0?'Vantaggio tuo':'Vantaggio rivale';
  return a===b?PV[a]+' pari':PV[a]+' '+PV[b];
}
function endPoint(w,why){
  if(G.phase==='end')return;if(ball?.who===1&&w===1&&P.tried!=='hit')ST[P.tried]=(ST[P.tried]||0)+1;
  if(G.warm>0){G.phase='end';plan=null;swing=null;rally=0;after(.9,nextPoint);return}
G.phase='end';plan=null;swing=null;
  if(+cfg.len===0){
    if(rally>best){best=rally;try{localStorage.setItem('tennis-best',best)}catch(e){}}
    msg(why,`Palleggio: ${rally} colpi. Record: ${best}`);if(rally>4)clap(40);rally=0;after(2,nextPoint);return;
  }
  const s=score;s.fault=0;s.p[w]++;let sp,over=false;
  if(w===0)clap(rally>5?130:70);
  if(s.p[w]>=4&&s.p[w]-s.p[1-w]>=2){
    s.g[w]++;s.p=[0,0];s.srv=1-s.srv;over=s.g[w]>=+cfg.len;
    sp=over?(w?'Partita al rivale':'Hai vinto la partita'):(w?'Gioco al rivale':'Gioco tuo');clap(120);
  }else sp=callScore();
  board();msg('',sp[0].toUpperCase()+sp.slice(1));if(why==='Fuori')sp='Out! '+sp;say(sp);rally=0;
  after(over?1.6:2.3,over?()=>gameOver(w):nextPoint);
}
function nextPoint(){
  ball=null;trail=[];swing=flight=null;O.tx=0;O.tz=12.6;O.serving=false;O.goal=null;P.tz=-12.8;const s=score,d=(s.p[0]+s.p[1])%2;G.side=d?-1:1;
  if(G.warm>0&&(ST.e.length>=5||G.balls>=9)){G.warm=0;G.warmed=true;msg('Si gioca');after(1.6,nextPoint);G.phase='wait';return}
  if(G.warm>0){G.balls++;G.phase='wait';P.tx=0;msg('Riscaldamento','Colpisci quando arriva la palla');after(1.1,()=>{feedBall()});return}
  if(+cfg.len===0){G.phase='wait';msg('');P.tx=0;after(1.2,()=>{msg('');feedBall()});return}
  if(s.srv===0){G.phase='serve';P.tx=G.side*1.1;P.tz=-12.6;O.tx=-G.side*2.2;serveHint()}
  else{G.phase='wait';P.tx=G.side*2;O.tx=-G.side*1.1;O.tz=12;msg('',s.fault?'Seconda palla':'');O.serving=true;O.side=1;O.tc=G.t+1.9;O.cp={x:-G.side*1.1+.25,y:2.95,z:11.55};after(1.9,()=>{msg('');rivalServe();O.serving=true})}
}
const serveHint=()=>msg('',(score.fault?'Seconda palla. ':'Al servizio. ')+(cfg.ctl==='cam'?'Alza la mano della racchetta':'Tocca per lanciare la palla'));

/* ---------- colpi ---------- */
function planPlayer(){plan=meet(ball,-1);if(!plan)return;plan.at=G.t+plan.t;P.side=plan.x>=P.x?1:-1;P.tx=clamp(plan.x-P.side*REACH,-6,6);P.tz=Math.min(-2.2,plan.z-.35);P.pb=base}
const lv=()=>LEV[+cfg.lev];
function launch(b,who,serve){ball=b;ball.who=who;ball.serve=serve||0;trail=[];G.phase='rally';plan=null;O.serving=false;
  if(who===1){P.side=0;flight=null;swing=null;P.tried='none';ST.in++;planPlayer()}
  else{plan=meet(b,1);O.react=G.t+.22;if(plan){plan.at=G.t+plan.t;O.side=plan.x>=O.x?1:-1;O.goal=[plan.x-O.side*1.15,Math.max(3,plan.z+.35)];O.cp=plan;O.tc=plan.at}else O.goal=null}
}
function feedBall(){O.cp={x:O.x+.9,y:1.1,z:O.z-.5};O.side=1;O.tc=G.t;sHit(.3);launch(aim({x:O.x+.9,y:1.1,z:O.z-.5},rnd(-1,1)*(G.warm>0?1.2:lv().wide),rnd(-9,-7.5),G.warm>0?12.5:lv().v*.9,'top',40),1)}
function rivalServe(){const l=lv(),bad=Math.random()<(score.fault?.03:.16),sd=G.side; // il rivale serve dal suo lato, sull'incrocio
  sHit(.7);launch(aim({x:O.x+.25,y:2.95,z:O.z-.45},sd*rnd(.8,3.6)+(bad?sd*1.8:0),-rnd(4.4,5.8)-(bad?1:0),l.serve*(score.fault?.8:1),'flat',30),1,sd)}
function rivalHit(){
  if(G.warm>0){plan=null;ball.live=false;G.phase='end';rally=0;after(.5,nextPoint);return}
  const l=lv(),v=Math.hypot(ball.vx,ball.vz),far=Math.abs(O.x-O.goal[0]);
  if(far>1.1)return void(plan=null);
  const atNet=P.z>-8.5,e=l.err+Math.max(0,v-11)*[.018,.011,.007][cfg.lev]+far*.1,bad=Math.random()<e;sHit(.45);rally++;
  const away=Math.random()<.35+.2*cfg.lev?-Math.sign(P.x||1):Math.sign(rnd(-1,1));
  let tx=away*rnd(.3,1)*l.wide,tz=-rnd(7.2,10.6),as=40;if(bad){if(Math.random()<.4)tz=-13.2;else if(Math.random()<.5)tx=away*4.9;else{as=0;tz=-5}}
  if(atNet&&!bad&&Math.random()<.3){launch(aim({x:ball.x,y:Math.max(.5,ball.y),z:ball.z},rnd(-2.4,2.4),rnd(-10.6,-9),9,'lob',0),1);return}
  const sp=Math.random()<.2?'slice':'top';
  launch(aim({x:ball.x,y:Math.max(.5,ball.y),z:ball.z},tx,tz,(bad&&!as?30:l.v*rnd(.88,1.12)),sp,as),1);
}
const manual=()=>cfg.ctl==='cam'&&+cfg.run===1;
const model=side=>cfg.aim4?.[cfg.hand+(side===hs()?'F':'B')]||Aim.std(side);
const aimDir=(s,side)=>s.dir!=null?s.dir:clamp(Aim.dir(model(side),s.f),-1.5,1.5);
// Dal gesto alla palla: nessuna correzione, se colpisci troppo forte o male va fuori o in rete.
function strokeParams(p,s,fl){
  const pw=s.power,up=s.vy/s.speed,k=fl.side,late=G.warm>0?0:Math.abs(fl.dt)/win();
  const dy=s.dir!=null?0:clamp((Math.abs(1.36+s.hy*.95-fl.y)-.35)/.7,0,1),off=clamp(Math.max(dy*.8,late*late*.65),0,1),n=fl.n;
  let dir=aimDir(s,k)-k*clamp(-fl.dt/win(),-1,1)*.15,v,tz,spin,as=2;
  if(fl.serve){dir=s.dir!=null?s.dir:clamp((s.f[0]*.2-.05*hs())*1.6,-1.2,1.2);
    return{tx:-fl.sd*(2.05-fl.sd*dir*1.75)+n[0]*off*1.2,tz:4.2+2.4*pw+n[1]*off*2,v:23+27*pw,spin:'flat',as:3,off}}
  const smash=s.over&&fl.y>1.7;
  if(smash){spin='flat';v=24+18*pw;tz=5.5+5.5*pw}
  else if(up>.85&&pw<.45){spin='lob';v=8.6;tz=8+6*pw}
  else if(fl.vol){spin='flat';v=11+16*pw;tz=3.5+7.5*pw}
  else if(up>.28){spin='top';v=13+18*pw;tz=6+5.2*pw}
  else if(up<-.3){spin='slice';v=11+11*pw;tz=5+6*pw}
  else{spin='flat';v=13+21*pw;tz=5.6+6.2*pw}
  return{tx:dir*3.8+n[0]*off*1.8,tz:tz+(n[1]*2.6-.8)*off,v:v*(1-.4*off),spin,as:spin==='lob'?0:as,off};
}
function fly(p,s,fl){
  const q=strokeParams(p,s,fl),o=aim(p,q.tx,Math.max(2,q.tz),q.v,q.spin,q.as);fl.off=q.off;
  if(q.off>.8&&!fl.serve){o.vy+=2.2*Math.abs(fl.n[2]);o.vx+=fl.n[0]*3} // presa di telaio
  launch(o,0,fl.serve?-fl.sd:0);P.tx=fl.serve?0:clamp(P.x*.3,-1.5,1.5);P.tz=base;return q;
}
function contact(){
  const s=swing.s,dt=swing.dt,b=ball,srv=G.phase==='toss',k=srv?hs():P.side||1;swing.done=true;
  if(!srv&&(Math.abs(b.x-P.x)>1.9||+cfg.lev===2&&s.dir==null&&!s.over&&s.side!==k)){window.__w?.push([s.side!==k?'lato':'lontana',+(b.x-P.x).toFixed(1)]);return} // liscio
  b.z=clamp(b.z,P.z+.18,P.z+.45);b.x=P.x+(srv?.22*hs():k*clamp(Math.abs(b.x-P.x),.5,.86)); // punto raggiungibile dal braccio
  const fl={serve:srv,sd:G.side,side:k,dt,y:b.y,vol:!srv&&b.b===0,n:[rnd(-1,1),rnd(-1,1),rnd(.3,1)],t:G.t};
  if(srv){b.y=clamp(b.y,2.4,2.56);msg('')}else rally++;
  if(!srv)ST.hit++,P.tried='hit';
  hitFx={k:0,hold:.05,x:b.x,y:b.y,z:b.z,side:k,over:srv||s.over,dx:srv||s.over?-hs()*.4:-k*Math.max(.5,Math.abs(s.vx/s.speed)),dy:clamp(s.vy/s.speed,-.8,1)};
  const part=s.start&&s.dir==null,q=fly({x:b.x,y:Math.max(.3,b.y),z:b.z},part?{...s,power:Math.min(1,s.power+.3)}:s,fl);
  sHit(s.power*.8+.1,q.off);if(part)flight=fl;
}
function toss(){G.phase='toss';G.tossAt=G.t;msg('');ball={x:P.x+.22*hs(),y:1.6,z:P.z+.95,vx:0,vy:5.5,vz:0,spin:'flat',b:0,toss:true};trail=[]}
function fault(why){
  if(G.phase==='end')return;const s=score,who=s.srv;
  if(s.fault){endPoint(1-who,'Doppio fallo');return}
  s.fault=1;G.phase='end';plan=null;msg(why,'Seconda palla');say('Fallo');after(1.5,nextPoint);
}
function onSwing(s){
  if(G.mode==='calib'){if(s.fin)calibSwing(s);return}
  if(G.mode!=='play'||G.paused)return;
  const touch=s.dir!=null,lag=Math.max(0,performance.now()/1000-(s.start?s.t0:s.t))+(touch?0:cfg.lat/1000);
  if(s.start||touch){
    if(swing&&!swing.done)return;
    const at=G.phase==='toss'?G.tossAt+.85:G.phase==='rally'&&ball?.who===1&&plan?plan.at:null;if(at==null)return;
    if(G.phase==='toss'&&G.t-G.tossAt<.4)return;
    const Tc=G.t-lag+(touch?0:.08),dt=Tc-at;if(Math.abs(dt)>(G.phase==='toss'?.35:win())){swing={at,done:true,miss:true};if(G.phase==='rally'&&Math.abs(dt)<.9){P.tried=dt<0?'early':'late'}window.__w?.push(['tempo',+dt.toFixed(2)]);return}
    swing={s,dt,at,Tc:Math.max(Tc,G.t),done:false};return;
  }
  if(s.fin){ // il finale del gesto decide la direzione
    if(flight&&ball?.who===0&&ball.live&&ball.b===0&&ball.z<-1&&G.t-flight.t<.6)refine(s);
    flight=null;swing=null;return;
  }
  if(!swing)return;
  const e=G.t-lag-swing.at; // scarto medio = ritardo della videocamera: si corregge da solo
  if(s.end&&s.dir==null&&Math.abs(e)<.6&&s.speed>cfg.max*.5)sync(e); // solo colpi decisi, non la preparazione
  if(!swing.done){swing.s=s;return}
  if(flight&&ball?.who===0&&ball.live&&ball.z<-1.5&&G.t-flight.t<.4)refine(s);
}
// Ritardo residuo: mediana degli ultimi colpi, così un gesto sbagliato non lo sposta. Nel riscaldamento si adegua subito.
function sync(e){
  const L=ST.e;L.push(cfg.lat/1000+e);if(L.length>7)L.shift();
  const m=[...L].sort((a,b)=>a-b)[L.length>>1]*1000;if(L.length>=3){cfg.lat=clamp(cfg.lat+(m-cfg.lat)*(G.warm>0?1:.3),-60,380);save()}
}
function newSession(exact){ST.e=[];G.warmed=false;cfg.lat=exact?40:cfg.lat>20&&cfg.lat<250?cfg.lat:110}
function refine(s){const b=ball,f=flight,old=trail;fly({x:b.x,y:Math.max(.3,b.y),z:b.z},s,f);trail=old;flight=f}

/* ---------- aggiornamento ---------- */
const go=(o,k,t,v,dt)=>{const d=t-o[k];o[k]+=clamp(d,-v*dt,v*dt);return Math.abs(d)>.04};
function update(dt){
  G.t+=dt;for(const t of timers.splice(0))t.t<=G.t?t.f():timers.push(t);
  if(cfg.ctl==='cam'){const S=Body.scale;if(Body.pose&&S){G.ref=G.ref?Math.min(G.ref+(S<G.ref?(S-G.ref)*Math.min(1,dt*.25):0),G.ref):S;const k=clamp((S/G.ref-1.1)/.22,0,1);base+=(-12.8+k*9.6-base)*Math.min(1,dt*5)}}
  else base+=((wantNet?-3.4:-12.8)-base)*Math.min(1,dt*6);
  if(G.phase==='rally'){if(ball?.who===1&&plan&&Math.abs(base-(P.pb??base))>.5&&plan.at-G.t>.4&&!swing)planPlayer();else if(ball?.who===0)P.tz=base}
  const l=lv();if(manual()){
    if(Body.pose&&Body.hx!=null){ // corri tu: i passi di lato spostano il giocatore, amplificati
      if(P.ref==null||G.phase!=='rally'){P.ref=Body.hx;P.bx=P.x;go(P,'x',P.tx??0,3.5,dt)}
      else{const x=clamp(P.bx+(Body.hx-P.ref)*2.6,-5.5,5.5);P.x+=(x-P.x)*Math.min(1,dt*9)}
      if(plan&&ball?.who===1&&G.phase==='rally'&&!swing)P.side=plan.x>=P.x?1:-1}
  }else{ // corsa automatica, con partenza e arresto morbidi
    const d=(P.tx??0)-P.x,want=clamp(d*5,-6.6,6.6);P.v=(P.v||0)+clamp(want-(P.v||0),-26*dt,26*dt);P.x+=P.v*dt};if(P.tz!=null)go(P,'z',P.tz,7.5,dt);
  if(ball?.who===0&&G.phase==='rally'&&O.goal&&G.t>O.react){const a=go(O,'x',O.goal[0],l.run,dt),b=go(O,'z',O.goal[1],l.run,dt);O.run=a||b?(O.run||.01)+dt*12:0;O.mx=a?Math.sign(O.goal[0]-O.x):0;O.mz=b?-Math.sign(O.goal[1]-O.z):0}
  else{const a=go(O,'x',O.tx,3.2,dt),b=go(O,'z',O.tz,3.2,dt);O.run=a||b?(O.run||.01)+dt*9:0;O.mx=a?Math.sign(O.tx-O.x):0;O.mz=b?-Math.sign(O.tz-O.z):0}
  if(G.phase==='serve'&&cfg.ctl==='cam'){if(Body.raised){G.up=(G.up||0)+dt;if(G.up>.25&&Math.abs(P.x-P.tx)<.1){G.up=0;toss()}}else G.up=0}
  if(ball){
    if(ball.toss){ball.vy-=9.8*dt;ball.y+=ball.vy*dt;if(ball.y<1.2&&ball.vy<0){ball=null;G.phase='serve';serveHint();$('m2').textContent=cfg.ctl==='cam'?'Lancio ripetuto: abbassa e rialza la mano':'Tocca per rilanciare';G.up=-1}}
    else{
      const n=Math.max(1,Math.ceil(dt*240));for(let i=0;i<n;i++){const e=stepBall(ball,dt/n);if(e)event(e);if(!ball)break}
      if(ball){trail.push([ball.x,ball.y,ball.z]);if(trail.length>14)trail.shift()}
    }
  }
  if(swing&&!swing.done&&ball&&G.t>=swing.Tc&&(ball.toss||ball.who===1)){if(ball.toss||ball.b>0||plan?.volley)contact();else if(G.t>swing.Tc+.12)swing.done=true}
  // Scegli tu dritto o rovescio: chi gioca si sistema dal lato in cui prepari il colpo.
  if(!manual()&&cfg.ctl==='cam'&&G.phase==='rally'&&ball?.who===1&&plan&&!swing&&Body.pose){const x=Body.pose.x,s=x>.4?1:x<-.22?-1:0,left=plan.at-G.t;if(s&&s!==P.side&&left>.3){const nx=clamp(plan.x-s*REACH,-6,6);if(Math.abs(nx-P.x)<6.6*(left-.12)){P.side=s;P.tx=nx}}}
  if(Math.abs(P.x-(P.lx??P.x))>1e-4||0){P.st=(P.st||0)+Math.abs(P.x-P.lx);if(P.st>.75){P.st=0;sStep()}}P.lx=P.x;
  if(ball&&G.phase==='rally'&&ball.who===0&&plan&&ball.live&&G.t>=plan.at){if(ball.b===1)rivalHit();else plan=null}
  if(ball&&G.phase==='rally'&&ball.live&&(Math.abs(ball.z)>24||Math.abs(ball.x)>16)&&ball.b===1)endPoint(ball.who,ball.who?'Non ci sei arrivato':'Punto tuo');
  cam.x+=(P.x*.85-cam.x)*Math.min(1,dt*6);cam.z+=(P.z-2-cam.z)*Math.min(1,dt*6);cam.y+=((W>H?1.95:2.15)-cam.y)*Math.min(1,dt*4);
  { // lo sguardo segue la palla
    // La palla resta sempre in vista: lo sguardo la accompagna poco e solo se sta per uscire dallo schermo.
    let yw=0,pt=0;const d=ball?ball.z-cam.z:0;setF(0);window.Scene3D?.lens(F,HY);
    if(ball&&d>1){const a=Math.atan2(ball.x-cam.x,d),e=Math.atan2(ball.y-cam.y,d),hf=Math.atan(W/2/F)*.62,up=Math.atan(HY/F)*.8,dn=Math.atan((H-HY)/F)*.8;
      yw=clamp(a>hf?a-hf:a<-hf?a+hf:0,-.35,.35);pt=clamp(e>up?e-up:e<-dn?e+dn:0,-.15,.5)}
    else if(ball){yw=cam.yaw;pt=cam.pitch}
    const k=Math.min(1,dt*7);cam.yaw+=(yw-cam.yaw)*k;cam.pitch+=(pt-cam.pitch)*k}
  if(shotT&&G.t>shotT){$('shot').textContent='';shotT=0}
}
function event(e){
  const b=ball;if(e==='net'){sNet();window.Scene3D?.net();return}
  sBounce();if(Math.abs(b.vy)>1)window.Scene3D?.puff(b.x,b.z,8,Math.min(1.4,Math.abs(b.vy)/4));if(b.y<.1)marks.push([b.x,b.z,G.t]);if(marks.length>24)marks.shift();
  if(!b.live||G.phase!=='rally')return;
  const w=b.who,side=w===0?1:-1;
  if(b.b===1){
    const on=b.z*side>0,inX=Math.abs(b.x)<=HW+.05;let good=on&&inX&&Math.abs(b.z)<=L+.05;
    if(b.serve)good=on&&Math.abs(b.z)<=SV+.05&&inX&&b.x*b.serve>=-.05;
    if(!good){b.live=false;const why=b.net||!on?'Rete':'Fuori';b.serve?fault(w?'Fallo del rivale':why):endPoint(1-w,why)}
  }else if(b.b===2){b.live=false;endPoint(w,w===0?(rally<2&&b.serve?'Ace':'Punto tuo'):'Punto del rivale')}
}

/* ---------- disegno: la scena è in scene.js, qui solo le indicazioni sopra ---------- */
let W=0,H=0,F=1,HY=0,D=1;
let near=0;const setF=n=>{F=Math.min(W*1.3,H*1.02);HY=H*(W>H?.33:.36)};
function size(){D=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;setF(0);window.Scene3D?.size(W,H,F,HY)}
addEventListener('scene-ready',()=>window.Scene3D.size(W,H,F,HY));
const pr=(x,y,z)=>{const d=Math.max(.35,z-cam.z);return[W/2+(x-cam.x)*F/d,HY+(cam.y-y)*F/d,F/d]};
const hand={x:0,y:1,z:0,dx:0,dy:1,on:0};
function handState(){
  const p=Body.pose;hand.on=1;hand.rd=hand.rn=null;hand.z=P.z+.22;hand.live=cfg.ctl==='cam';
  if(cfg.ctl==='cam'){if(!p){hand.on=0;return}hand.x=P.x+p.x;hand.y=1.44+p.y;hand.ex=P.x+p.ex;hand.ey=1.44+p.ey;hand.z=P.z+clamp((p.wz??.2)*.6,-.05,.26);const n=Math.hypot(p.x-p.ex,p.y-p.ey)||1;hand.dx=(p.x-p.ex)/n;hand.dy=(p.y-p.ey)/n;hand.rd=p.rd;hand.rn=p.rn}
  else if(tp){const d=hand.z-cam.z,X=(tp.x-W/2)/F,Y=(HY-tp.y)/F+cam.pitch;hand.dx=clamp((tp.x-W/2)/W*2,-.9,.9);hand.dy=.6;hand.x=cam.x+(X+cam.yaw)*d-hand.dx*.4;hand.y=cam.y+Y*d-.35;hand.ex=null}
  else{hand.x=P.x+hs()*.27;hand.y=.86;hand.dx=-hs()*.15;hand.dy=.85;hand.ex=null}
}
let rt=0;
function draw(dt=.016){
  if(hitFx){if(hitFx.hold>0)hitFx.hold-=dt;else hitFx.k+=dt/.42;if(hitFx.k>1.7)hitFx=null}
  if(window.Scene3D){
    handState();let aim=null;if(swing&&!swing.done&&ball)aim={x:ball.x,y:ball.y,z:ball.z,side:P.side||hs(),over:!!ball.toss,w:clamp(1-(swing.Tc-G.t)/.09,.35,1)};
    let b=ball;if(!b&&O.serving&&O.tc>G.t){const k=G.t-(O.tc-.75);b={x:O.x+(k<0?-.35:mixn(-.35,.25,k/.75)),y:k<0?1.5:1.5+6*k-4.9*k*k*1.0,z:O.z-.45}}
    window.Scene3D.render({t:G.t,cam,P,O,ball:b,trail,marks,calm,hand,hs:hs(),aim,hit:hitFx&&hitFx.k<1?hitFx:null,back:ball?.spin==='slice',playing:G.mode==='play'},dt);
  }
  g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
}
const mixn=(a,b,k)=>a+(b-a)*clamp(k,0,1);

/* ---------- comandi col dito ---------- */
let tp=null;
cv.addEventListener('pointerdown',e=>{if(G.mode!=='play'||G.paused||cfg.ctl!=='touch')return;try{cv.setPointerCapture(e.pointerId)}catch(_){}tp={x:e.clientX,y:e.clientY,h:[[performance.now(),e.clientX,e.clientY]]};if(G.phase==='serve'){toss();tp.used=true}});
cv.addEventListener('pointermove',e=>{if(!tp)return;tp.x=e.clientX;tp.y=e.clientY;const n=performance.now(),h=tp.h;h.push([n,tp.x,tp.y]);while(n-h[0][0]>120&&h.length>2)h.shift();
  if(tp.used)return;const dx=tp.x-h[0][1],dy=tp.y-h[0][2],d=Math.hypot(dx,dy),m=Math.min(W,H);if(d<m*.13)return;tp.used=true;
  const sp=d/Math.max(20,n-h[0][0])*1000/m;onSwing({t:n/1000,speed:1,vx:dx/d,vy:dy>0?-.6:.5,hy:0,end:true,power:clamp((sp-1)/5,.1,1),dir:clamp(dx/d*1.35,-1.1,1.1),horiz:.6,side:1,over:false})});
for(const t of['pointerup','pointercancel'])cv.addEventListener(t,()=>tp=null);

/* ---------- prova iniziale ---------- */
let cal=null;
const STEPS=[['F',0],['F',0],['F',-1],['F',-1],['F',1],['F',1],['B',0],['B',0],['B',-1],['B',-1],['B',1],['B',1]];
function calib(){G.mode='calib';cal={t:0,step:0,i:0,S:{F:[],B:[]},sp:[],note:''};$('cam').hidden=false;$('cam').className='full';$('calib').hidden=false;$('menu').hidden=true}
const ctext=(a,b,p)=>{$('c1').textContent=a;$('c2').textContent=b;$('cb').style.width=p*100+'%'};
function calibTick(){
  if(cal.step===0){
    if(!Body.net)return;
    const held=Body.ok?performance.now()/1000-Body.okSince:0;
    ctext(Body.ok?'Perfetto, resta così':Body.pose?'Fai un passo indietro':'Mettiti davanti allo schermo','Appoggia il telefono all’altezza del petto (in orizzontale se usi la TV). Devono vedersi testa, braccia e fianchi.',Math.min(1,held/1.5));
    if(held>1.5){if(cfg.aim4?.[cfg.hand+'F']&&!G.redo){startMatch();return}cal.step=1;Body.det.max=7;Body.det.reset()}
  }else if(cal.step===1){const[k,d]=STEPS[cal.i];ctext((k==='F'?'Dritto ':'Rovescio ')+(d<0?'verso sinistra':d>0?'verso destra':'al centro'),(performance.now()-cal.t<1100?'Preso!':'')||(d<0?'Finisci con la mano a sinistra del corpo.':d>0?'Finisci con la mano a destra del corpo.':'Finisci con la mano davanti al petto.'),cal.i/STEPS.length);$('live').textContent=!Body.pose?'Non ti vedo':`Velocità della mano ${(Body.speed||0).toFixed(1)} m/s · ${Math.round(Body.fps)} immagini al secondo`;$('arrow').textContent=d<0?'\u2190':d>0?'\u2192':'\u2191'}
  else if(performance.now()>cal.until)startMatch();
}
function calibSwing(s){
  if(cal?.step!==1)return;const now=performance.now();if(now-(cal.t||0)<1100)return;const[k,d]=STEPS[cal.i],want=k==='F'?hs():-hs();
  if(s.side!==want||s.speed<2.2)return; // apertura e ritorno della mano: si ignorano, senza bloccare il colpo vero
  cal.t=now;
  sHit(.6);cal.note='';{const n=$('needle'),p=clamp(Aim.dir(Aim.std(want),s.f),-1.2,1.2);n.style.left=50+p*38+'%';$('gauge').classList.add('on')}cal.S[k].push({f:s.f,y:d*.85});cal.sp.push(s.speed);if(++cal.i<STEPS.length)return;
  const a=cal.sp.sort((x,y)=>x-y);cfg.max=clamp(a[6]*1.25,4,18);cfg.aim4={...cfg.aim4,[cfg.hand+'F']:Aim.fit(cal.S.F),[cfg.hand+'B']:Aim.fit(cal.S.B)};G.redo=false;save();
  const q=Aim.hits(cal.S.F)+Aim.hits(cal.S.B),ok=q>=9;cal.step=2;cal.until=performance.now()+4500;$('arrow').textContent='';
  ctext('Mira riconosciuta: '+q+' su 12',ok?'Si gioca.':'Le tre direzioni si somigliano ancora: fai finire la mano più a sinistra o più a destra. Puoi rifare la taratura dalle Regolazioni.',1);
}

/* ---------- navigazione ---------- */
function startMatch(){
  G.ref=0;hitFx=null;wantNet=false;base=-12.8;P.z=-12.8;Body.det.max=cfg.max;G.warm=cfg.ctl==='cam'&&!G.warmed?1:0;G.balls=0;Object.assign(ST,{in:0,hit:0,early:0,late:0,none:0});Body.det.sens=+cfg.sens;timers=[];ball=plan=null;marks=[];rally=0;swing=flight=null;score=newScore();if(Math.random()<.5&&+cfg.len)score.srv=1;
  G.mode='play';G.paused=false;$('menu').hidden=$('calib').hidden=$('pause').hidden=true;$('tools').hidden=false;$('cam').className='under';$('cam').hidden=cfg.ctl!=='cam';P.x=P.tx=0;P.v=0;P.ref=null;O.x=0;board();$('shot').textContent='';nextPoint();
}
function menu(){G.mode='menu';G.paused=false;timers=[];ball=null;Body.stop();msg('');$('shot').textContent='';$('cam').hidden=$('calib').hidden=$('pause').hidden=$('tools').hidden=$('board').hidden=true;$('menu').hidden=false;try{lock?.release()}catch(e){}}
function pause(t,d,b){G.paused=true;G.auto=false;$('pt').textContent=t;$('pd').textContent=d;$('bres').textContent=b||'Riprendi';$('pause').hidden=false}
function gameOver(w){G.mode='over';G.up=0;msg('');$('tools').hidden=true;pause(w?'Ha vinto il rivale':'Hai vinto!',`Risultato: ${score.g[0]} a ${score.g[1]}.`+(cfg.ctl==='cam'?' Tieni la mano della racchetta in alto per rigiocare.':''),'Rigioca')}
const diag=()=>`Palle arrivate ${ST.in}: prese ${ST.hit}, in anticipo ${ST.early}, in ritardo ${ST.late}, gesto non visto ${ST.none}. Ritardo ${Math.round(cfg.lat+(Body.exact?Body.age:0))} ms, ${Math.round(Body.fps)} immagini al secondo.`;
let lock=null;const awake=async()=>{try{lock=await navigator.wakeLock?.request('screen')}catch(e){}};
const fail=t=>{menu();$('err').textContent=t;$('err').hidden=false;$('err').scrollIntoView({block:'center'})};
let busy=false;
$('bgo').onclick=async()=>{
  if(busy)return;audioOn();$('err').hidden=true;save();awake();Body.hand=cfg.hand;Body.det.sens=+cfg.sens;Body.onSwing=onSwing;
  if(cfg.ctl==='touch'){startMatch();return}
  busy=true;
  try{await Body.open($('video'),$('skel'))}catch(e){busy=false;console.error(e);
    fail(e.name==='NotFoundError'?'Non trovo una videocamera su questo dispositivo. Puoi giocare con il dito.':'La videocamera qui non è disponibile o non è autorizzata. Apri questa pagina in Safari (non nell’app di Claude) e consenti la videocamera, oppure scegli Dito.');return}
  calib();ctext('Un attimo','',0);$('arrow').textContent='';
  try{await Body.load((t,p)=>{if(G.mode==='calib')ctext(t,'Solo la prima volta: circa 20 MB.',p)});if(G.mode==='calib'){Body.start();setTimeout(()=>newSession(Body.exact),1500)}}
  catch(e){console.error(e);fail('Non riesco a caricare il riconoscimento del corpo. Controlla la connessione e riprova, oppure scegli Dito.')}
  busy=false;
};
$('cskip').onclick=()=>{if(Body.net&&Body.run)startMatch()};$('cback').onclick=menu;$('bmenu').onclick=menu;
$('bredo').onclick=()=>{G.redo=true;cfg.ctl='cam';save();document.querySelector('[data-k=ctl] [data-v=cam]').click();$('bgo').click()};$('bnet').onclick=()=>{wantNet=!wantNet};$('bpause').onclick=()=>pause('Pausa',cfg.ctl==='cam'?diag():'');
$('bres').onclick=()=>{if(G.mode==='over')startMatch();else{G.paused=false;$('pause').hidden=true}};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.mode==='play'&&!G.paused)pause('Pausa','')}else if(G.mode==='play')awake()});
for(const s of document.querySelectorAll('.seg')){const k=s.dataset.k,sync=()=>s.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==cfg[k]));s.onclick=e=>{const b=e.target.closest('button');if(!b)return;cfg[k]=b.dataset.v;save();sync()};sync()}
for(const k of['sens','lat']){const e=$(k),f=()=>{$('latv').textContent=Math.round(cfg.lat)+' ms'};e.value=cfg[k];e.oninput=()=>{cfg[k]=+e.value;save();f()};f()}

let last=0,upT=0;
function frame(n){
  requestAnimationFrame(frame);const dt=Math.min(.05,(n-last)/1000||0);last=n;
  if(G.mode==='calib')calibTick();
  if(cfg.ctl==='cam'&&(G.mode==='play'||G.mode==='over')){
    const lost=performance.now()-Body.seen>2500;
    if(G.mode==='play'&&!G.paused&&lost){pause('Non ti vedo','Torna davanti alla videocamera: si riparte da soli.');G.auto=true}
    else if(G.paused&&G.auto&&!lost&&Body.pose){G.paused=false;$('pause').hidden=true}
    if(G.mode==='over'){upT=Body.raised&&Body.pose?upT+dt:0;if(upT>1.2){upT=0;startMatch()}}
  }
  if(!G.paused&&G.mode==='play'){
    if(!(hitFx?.hold>0))update(dt)}else if(G.mode==='menu')G.t+=dt;
  if(G.mode!=='calib')draw(G.paused?0:dt);
  const nb=$('bnet');nb.hidden=!(G.mode==='play'&&cfg.ctl==='touch');nb.textContent=wantNet?'Torna a fondo':'Vai a rete';
}
addEventListener('resize',size);size();score=newScore();requestAnimationFrame(frame);
window.Game={G,P,O,cfg,LEV,onSwing,startMatch,update,draw,get ball(){return ball},get plan(){return plan},get score(){return score},get rally(){return rally},set net(v){wantNet=v},get base(){return base},cam,get hitFx(){return hitFx},get flight(){return flight},get swing(){return swing},strokeParams,newSession,ST,calibSwing,get cal(){return cal},calib};
}
