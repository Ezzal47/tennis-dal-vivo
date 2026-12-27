// Gioco: fisica in metri. Rete a z=0, tu dalla parte z<0, il rivale z>0, x verso la tua destra.
{
const $=i=>document.getElementById(i),cv=$('court'),g=cv.getContext('2d');
const HW=4.115,L=11.885,SV=6.4,REACH=.95,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const win=()=>G.warm>0?.5:[.3,.24,.19][+cfg.lev]; // finestra di contatto in secondi
const ST={in:0,hit:0,early:0,late:0,none:0,e:[]}; // conteggi mostrati in pausa
const LEV=[ // il livello cambia solo il rivale
 {v:12.6,serve:17,wide:1.25,run:3.5,err:.17},{v:17,serve:26,wide:2.7,run:4.7,err:.05},{v:20.5,serve:33,wide:3.5,run:5.8,err:.015}];
const cfg={vs:'ai',run:0,ctl:'cam',hand:'R',lev:0,len:2,snd:2,v:0,sens:1,lat:110,max:7};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('tennis-cfg')||'{}'))}catch(e){}
if(cfg.v<4){cfg.v=4;delete cfg.pre;delete cfg.fin;cfg.snd=+cfg.snd?2:0;cfg.max=7;delete cfg.aim4} // impostazioni di versioni precedenti
const save=()=>{try{localStorage.setItem('tennis-cfg',JSON.stringify(cfg))}catch(e){}};
let best=0;try{best=+localStorage.getItem('tennis-best')||0}catch(e){}

/* ---------- suoni: file in snd/, passati da un limitatore così non gracchiano mai ---------- */
let ac,bus,B={};
const SN=['colpo1','colpo2','colpo3','telaio','rimbalzo','rete','sventola','fallo','applauso','ovazione','punto','perso','gioco','tocco'];
function audioOn(){if(!+cfg.snd)return;try{
  if(navigator.audioSession)navigator.audioSession.type='playback';
  if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();const c=ac.createDynamicsCompressor();c.threshold.value=-12;c.ratio.value=8;c.attack.value=.002;c.release.value=.15;bus=ac.createGain();bus.gain.value=.8;bus.connect(c).connect(ac.destination);
    for(const n of SN)fetch('snd/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b,d=>B[n]=d,()=>{})).catch(()=>{})}
  ac.resume()}catch(e){}}
let cheer=null;
function play(n,vol=1,rate=1,pan=0){if(!ac||!+cfg.snd||!B[n])return null;try{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=B[n];s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=clamp(pan,-.7,.7);g.connect(p).connect(bus)}else g.connect(bus);s.start();return{s,g}}catch(e){return null}}
const sHit=(p,off=0,far=0)=>play(off>.75?'telaio':p>.7?'colpo3':p>.35?'colpo2':'colpo1',(.5+p*.4)*(far?.5:1),rnd(.96,1.04)),sBounce=(v=1,x=0)=>play('rimbalzo',clamp(v,.15,.7),rnd(.95,1.08),x/8),sNet=()=>play('rete',.7);
const clap=big=>{window.Scene3D?.cheer();if(cheer)try{cheer.g.gain.setTargetAtTime(0,ac.currentTime,.15)}catch(e){}cheer=play(big?'ovazione':'applauso',big?.8:.6)};
function say(t){if(+cfg.snd!==2||!window.speechSynthesis)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='it-IT';u.rate=1;u.volume=.8;speechSynthesis.speak(u)}catch(e){}}

/* ---------- stato ---------- */
const G={mode:'menu',phase:'',t:0};
const P={x:0,z:-12.8},O={x:0,z:12.6,tx:0,tz:12.6,sw:9,run:0,face:1};
let ball=null,plan=null,timers=[],trail=[],marks=[],score,cam={x:0,y:5.1,z:-21.4,yaw:0,pitch:-.2},PITCH=-.2,rally=0,hitFx=null,swing=null,flight=null,base=-12.8,wantNet=false;
const after=(s,f)=>timers.push({t:G.t+s,f});
const msg=(a,b='')=>{$('m1').textContent=a;$('m2').textContent=b};
let shotT=0;const shot=t=>{$('shot').textContent=t;shotT=G.t+2.4};
const duo=()=>cfg.vs==='net',LEN=()=>G.live?G.len:+cfg.len; // duo: contro un amico; G.live: partita in due iniziata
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
  return{x:p.x,y:p.y,z:p.z,vx:(tx-p.x)/T,vy,vz:(tz-p.z)/T,T,spin,b:0,live:true,v,net:false};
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
  const s=score,d=LEN()===0||duo()&&!G.live;$('board').hidden=G.mode!=='play'||d;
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
  if(LEN()===0){
    if(rally>best){best=rally;try{localStorage.setItem('tennis-best',best)}catch(e){}}
    msg(why,`Palleggio: ${rally} colpi. Record: ${best}`);if(rally>4)clap(0);rally=0;after(2,nextPoint);return;
  }
  const s=score;s.fault=0;s.p[w]++;let sp,over=false;
  play(w?'perso':'punto',w?.75:.6);const long=rally>7;if(w===0||long)after(.25,()=>clap(long));
  if(s.p[w]>=4&&s.p[w]-s.p[1-w]>=2){
    s.g[w]++;s.p=[0,0];s.srv=1-s.srv;over=s.g[w]>=LEN();
    sp=over?(w?'Partita al rivale':'Hai vinto la partita'):(w?'Gioco al rivale':'Gioco tuo');after(.5,()=>play(w?'perso':'gioco',.7));if(!w){after(.7,()=>clap(1));window.Scene3D?.confetti()}
  }else sp=callScore();
  board();msg('',sp[0].toUpperCase()+sp.slice(1));if(why==='Fuori')sp='Out! '+sp;say(sp);rally=0;
  after(over?1.6:2.3,over?()=>gameOver(w):nextPoint);
}
function nextPoint(){
  ball=null;trail=[];swing=flight=null;O.tx=0;O.tz=12.6;O.serving=false;O.goal=null;P.tz=-12.8;const s=score,d=(s.p[0]+s.p[1])%2;G.side=d?-1:1;
  if(G.warm>0&&(ST.e.length>=5||G.balls>=9)){G.warm=0;G.warmed=true;msg('Si gioca');after(1.6,nextPoint);G.phase='wait';return}
  if(G.warm>0){G.balls++;G.phase='wait';P.tx=0;msg('Riscaldamento','Colpisci quando arriva la palla');after(1.1,()=>{feedBall()});return}
  if(duo()&&!G.live){lobby();return}
  if(LEN()===0){G.phase='wait';msg('');P.tx=0;after(1.2,()=>{msg('');feedBall()});return}
  if(s.srv===0){G.phase='serve';P.tx=G.side*1.1;P.tz=-12.6;O.tx=-G.side*2.2;serveHint()}
  else{G.phase='wait';P.tx=G.side*2;O.tx=-G.side*1.1;O.tz=12;msg('',s.fault?'Seconda palla':'');if(G.live){O.toss=false;return}O.serving=true;O.side=1;O.tc=G.t+1.9;O.cp={x:-G.side*1.1+.25,y:3.1,z:11.55};after(1.9,()=>{msg('');rivalServe();O.serving=true})}
}
const serveHint=()=>msg('',(score.fault?'Seconda palla. ':'Al servizio. ')+(cfg.ctl==='cam'?'Alza la mano della racchetta':'Tocca per lanciare la palla'));

/* ---------- colpi ---------- */
// Palla alta: si può schiacciare al volo, nel punto in cui scende all'altezza della racchetta alzata.
function high(b){if(b.spin!=='lob'||b.b)return null;const c={...b};for(let t=0;t<4;t+=1/120){if(stepBall(c,1/120))return null;if(c.vy<0&&c.y<3.05)return c.z<-1.6?{t:t+1/120,x:c.x,y:c.y,z:c.z,volley:true,smash:true}:null}return null}
function planPlayer(low){const sm=low?null:high(ball);if(sm){plan=sm;plan.at=G.t+sm.t;P.side=hs();P.tx=clamp(sm.x-.25*hs(),-6,6);P.tz=Math.min(-1.8,sm.z-.3);P.pb=base;return}
  plan=meet(ball,-1);if(!plan)return;plan.at=G.t+plan.t;P.side=plan.x>=P.x?1:-1;P.tx=clamp(plan.x-P.side*REACH,-6,6);P.tz=Math.min(-2.2,plan.z-.35);P.pb=base}
const lv=()=>LEV[+cfg.lev];
function launch(b,who,serve){O.toss=false;ball=b;ball.who=who;ball.serve=serve||0;trail=[];G.phase='rally';plan=null;O.serving=false;
  if(who===1){P.side=0;flight=null;swing=null;P.tried='none';ST.in++;planPlayer()}
  else{plan=meet(b,1);O.react=G.t+.22;O.plan=null;if(G.live){if(plan)plan.at=G.t+plan.t;O.plan=plan;O.goal=null}else if(plan){plan.at=G.t+plan.t;O.side=plan.x>=O.x?1:-1;O.goal=[plan.x-O.side*.95,Math.max(3,plan.z+.45)];O.cp=plan;O.tc=plan.at}else O.goal=null}
}
function feedBall(){O.cp={x:O.x+.9,y:1.1,z:O.z-.5};O.side=1;O.tc=G.t;sHit(.3,0,1);launch(aim({x:O.x+.9,y:1.1,z:O.z-.5},rnd(-1,1)*(G.warm>0?1.2:lv().wide),rnd(-9,-7.5),G.warm>0?12.5:lv().v*.9,'top',40),1)}
function rivalServe(){const l=lv(),bad=Math.random()<(score.fault?.03:.16),sd=G.side; // il rivale serve dal suo lato, sull'incrocio
  sHit(.7,0,1);launch(aim({x:O.x+.25,y:3.1,z:O.z-.45},sd*rnd(.8,3.6)+(bad?sd*1.8:0),-rnd(4.4,5.8)-(bad?1:0),l.serve*(score.fault?.8:1),'flat',30),1,sd)}
function rivalHit(){
  if(G.warm>0){plan=null;ball.live=false;G.phase='end';rally=0;after(.5,nextPoint);return}
  const l=lv(),v=Math.hypot(ball.vx,ball.vz),far=Math.abs(O.x-O.goal[0]);
  if(far>1.25)return void(plan=null);
  const atNet=P.z>-8.5,e=l.err+Math.max(0,v-11)*[.018,.011,.007][cfg.lev]+far*.1,bad=Math.random()<e;sHit(.45,0,1);rally++;
  const away=Math.random()<.35+.2*cfg.lev?-Math.sign(P.x||1):Math.sign(rnd(-1,1));
  let tx=away*rnd(.3,1)*l.wide,tz=-rnd(7.2,10.6),as=40;if(bad){if(Math.random()<.4)tz=-13.2;else if(Math.random()<.5)tx=away*4.9;else{as=0;tz=-5}}
  if(!bad&&rally>1&&Math.random()<(atNet?.5:.2)){launch(aim({x:ball.x,y:Math.max(.5,ball.y),z:ball.z},rnd(-2.2,2.2),atNet?rnd(-9.5,-7.5):rnd(-8,-6),8.6,'lob',0),1);if(plan?.smash){msg('','Palla alta: schiaccia!');after(1.5,()=>{if(G.phase==='rally')msg('')})}return}
  const sp=Math.random()<.2?'slice':'top';
  launch(aim({x:ball.x,y:Math.max(.5,ball.y),z:ball.z},tx,tz,(bad&&!as?30:l.v*rnd(.88,1.12)),sp,as),1);
}
const manual=()=>cfg.ctl==='cam'&&+cfg.run===1;
const model=side=>cfg.aim4?.[cfg.hand+(side===hs()?'F':'B')]||Aim.std(side);
// Senza taratura il gioco impara da solo qual è il tuo colpo normale e lo considera il centro.
const ckey=side=>cfg.hand+(side===hs()?'F':'B'),med=a=>[...a].sort((x,y)=>x-y)[a.length>>1]||0;
// Direzione: dove porti la mano (e il peso del corpo) alla fine del gesto. Niente anticipo, niente caso.
// Il centro è a metà tra i tuoi finali più a sinistra e più a destra, non il tuo colpo più frequente.
const PRI={F:s=>-.12*s,B:s=>-.12*s,S:()=>-.12*hs()},rawDir=s=>s.f[0]*.2+clamp(s.f[5]*.08,-.2,.2)*.8;
function span(key,side){const c=PRI[key](side),h=[...(cfg.fin?.[cfg.hand+key]||[]),c-.24,c+.24].sort((a,b)=>a-b),q=p=>h[Math.round((h.length-1)*p)];const a=q(.12),b=q(.88);return{m:(a+b)/2,w:clamp((b-a)/2,.15,.34)}}
function aimDir(s,side,key){
  if(s.dir!=null)return s.dir;if(s.blind)return 0;key??=side===hs()?'F':'B';
  const d=key!=='S'&&cfg.aim4?.[ckey(side)]?Aim.dir(cfg.aim4[ckey(side)],s.f)/.85:(z=>(rawDir(s)+(s.pred||0)-z.m)/z.w)(span(key,side));
  return .95*Math.tanh(1.7*d*Math.abs(d)**.35); // tre zone nette: sinistra, centro, destra
}
function learn(s,side,key){
  key??=side===hs()?'F':'B';const c=cfg.fin??={},k=cfg.hand+key;(c[k]??=[]).push(rawDir(s));if(c[k].length>20)c[k].shift();
  const v=cfg.spd??=[];v.push(s.speed);if(v.length>12)v.shift();if(v.length>=4){const q=[...v].sort((a,b)=>a-b)[v.length*.7|0];cfg.max+=(clamp(q*1.25,4,18)-cfg.max)*.35;Body.det.max=cfg.max}save();
}
function strokeParams(p,s,fl){
  const pw=s.power,up=s.vy/s.speed,k=fl.side,late=G.warm>0?0:Math.abs(fl.dt)/win();
  const off=clamp((late-.45)*.9,0,.6),n=fl.n;
  let dir=aimDir(s,k,fl.serve?'S':null),v,tz,spin,as=2;
  if(fl.serve){
    return{tx:-fl.sd*2.05+dir*1.55+n[0]*off*.9,tz:4.7+1.1*Math.min(1,pw)+Math.max(0,pw-1.02)*9+n[1]*off*1.4,v:22+26*pw,spin:'flat',as:14,off}}
  const smash=fl.smash;
  if(smash){spin='flat';v=25+15*pw;tz=6.5+3.8*Math.min(1,pw);as=8}
  else if(up>.85&&pw<.45){spin='lob';v=8.6;tz=8+6*pw}
  else if(fl.vol){spin='flat';v=11+16*pw;tz=3.5+7.5*pw}
  else if(up>.28){spin='top';v=13+18*pw;tz=6+5.2*pw}
  else if(up<-.3){spin='slice';v=11+11*pw;tz=5+6*pw}
  else{spin='flat';v=13+21*pw;tz=5.6+6.2*pw}
  return{tx:dir*3.7+n[0]*off*1.5,tz:tz+(n[1]*2-.6)*off,v:v*(1-.4*off),spin,as:spin==='lob'?0:as,off};
}
function fly(p,s,fl){
  const q=strokeParams(p,s,fl),o=aim(p,q.tx,Math.max(2,q.tz),q.v,q.spin,q.as);fl.off=q.off;
  if(q.off>.8&&!fl.serve){o.vy+=2.2*Math.abs(fl.n[2]);o.vx+=fl.n[0]*3} // presa di telaio
  launch(o,0,fl.serve?-fl.sd:0);if(G.live)sendShot(s,fl);P.tx=fl.serve?0:clamp(P.x*.3,-1.5,1.5);P.tz=base;P.mark={x:o.x+o.vx*(o.T||0),z:Math.max(2,q.tz),t:G.t};return q;
}
function contact(){
  const s=swing.s,dt=swing.dt,b=ball,srv=G.phase==='toss',k=srv?hs():P.side||1;swing.done=true;
  if(!srv&&(Math.abs(b.x-P.x)>2.4)){window.__w?.push([s.side!==k?'lato':'lontana',+(b.x-P.x).toFixed(1)]);return} // liscio
  b.z=clamp(b.z,P.z+.25,P.z+.65);b.x=P.x+(srv?.25*hs():k*clamp(Math.abs(b.x-P.x),.7,1.15)); // punto raggiungibile dal braccio
  const fl={serve:srv,sd:G.side,side:k,dt,y:b.y,vol:!srv&&b.b===0,n:[rnd(-1,1),rnd(-1,1),rnd(.3,1)],t:G.t};
  if(fl.smash=!srv&&!!plan?.smash){b.y=clamp(b.y,2.75,3.15);b.x=P.x+.25*hs()}
  if(srv){b.y=clamp(b.y,2.95,3.2);msg('')}else rally++;
  if(!srv)ST.hit++,P.tried='hit';
  P.tc=G.t;P.cp={x:b.x,y:b.y,z:b.z};P.hs=k;P.sv=srv||fl.smash;
  hitFx={k:0,hold:.05,x:b.x,y:b.y,z:b.z,side:k,smash:fl.smash,over:srv||fl.smash,dx:srv||fl.smash?-hs()*.4:-k*Math.max(.5,Math.abs(s.vx/s.speed)),dy:clamp(s.vy/s.speed,-.8,1)};
  const part=s.start&&s.dir==null,q=fly({x:b.x,y:Math.max(.3,b.y),z:b.z},part?{...s,blind:true,power:Math.min(1,s.power+.3)}:s,fl);
  sHit(fl.smash?1:s.power*.8+.1,q.off);if(fl.smash)msg('','Schiacciata!');if(part)flight=fl;
}
const TOSS=1.07; // la palla è al punto più alto raggiungibile dalla racchetta
function toss(){if(G.live)Net.send({k:'toss'});G.phase='toss';G.tossAt=G.t;msg('');ball={x:P.x+.22*hs(),y:1.75,z:P.z+.5,vx:0,vy:6.5,vz:0,spin:'flat',b:0,toss:true};trail=[]}
function fault(why){
  if(G.phase==='end')return;const s=score,who=s.srv;
  if(s.fault){endPoint(1-who,'Doppio fallo');return}play('fallo',.6);
  s.fault=1;G.phase='end';plan=null;msg(why,'Seconda palla');say('Fallo');after(1.5,nextPoint);
}
function onSwing(s){
  if(G.mode==='calib'){if(s.fin)calibSwing(s);return}
  if(G.mode!=='play'||G.paused)return;
  const touch=s.dir!=null,lag=Math.max(0,performance.now()/1000-(s.start?s.t0:s.t))+(touch?0:cfg.lat/1000);
  if(s.start||touch){
    if(swing&&!swing.done)return;if(s.start||touch)play('sventola',.55,rnd(.95,1.1));
    const at=G.phase==='toss'?G.tossAt+TOSS:G.phase==='rally'&&ball?.who===1&&plan?plan.at:null;if(at==null)return;
    if(G.phase==='toss'&&G.t-G.tossAt<.55)return;
    const Tc=G.t-lag+(touch?0:.08),dt=Tc-at;if(Math.abs(dt)>(G.phase==='toss'?.38:win())){swing={at,done:true,miss:true};if(G.phase==='rally'&&Math.abs(dt)<.9){P.tried=dt<0?'early':'late'}window.__w?.push(['tempo',+dt.toFixed(2)]);return}
    swing={s,dt,at,Tc:Math.max(Tc,G.t),done:false};return;
  }
  if(s.fin){ // il finale del gesto decide la direzione
    if(flight){learn(s,flight.side,flight.serve?'S':null);if(flight.raw!=null){const b=cfg.pre??={},k=pkey(flight);(b[k]??=[]).push(rawDir(s)-flight.raw);if(b[k].length>9)b[k].shift()}}
    if(flight&&ball?.who===0&&ball.live&&ball.b===0&&ball.z<5&&G.t-flight.t<.8)refine(s);
    flight=null;swing=null;return;
  }
  if(!swing)return;
  const e=G.t-lag-swing.at; // scarto medio = ritardo della videocamera: si corregge da solo
  if(s.end&&s.dir==null&&Math.abs(e)<.6&&s.speed>cfg.max*.5)sync(e); // solo colpi decisi, non la preparazione
  if(!swing.done){swing.s=s;return}
  if(flight&&ball?.who===0&&ball.live&&ball.z<2&&G.t-flight.t<.5){flight.raw=rawDir(s);refine({...s,pred:med(cfg.pre?.[pkey(flight)]||[-.18*flight.side*(flight.serve?0:1)])})}
}
// Ritardo residuo: mediana degli ultimi colpi, così un gesto sbagliato non lo sposta. Nel riscaldamento si adegua subito.
function sync(e){
  const L=ST.e;L.push(cfg.lat/1000+e);if(L.length>7)L.shift();
  const m=[...L].sort((a,b)=>a-b)[L.length>>1]*1000;if(L.length>=3){cfg.lat=clamp(cfg.lat+(m-cfg.lat)*(G.warm>0?1:.3),-60,380);save()}
}
function newSession(exact){ST.e=[];G.warmed=false;cfg.lat=exact?40:cfg.lat>20&&cfg.lat<250?cfg.lat:110}
// A metà gesto stima già dove finirà la mano, da quanto di solito manca alla fine: così la palla parte giusta da subito.
const pkey=f=>cfg.hand+(f.serve?'S':f.side===hs()?'F':'B');
function refine(s){const b=ball,f=flight,old=trail;fly({x:b.x,y:Math.max(.3,b.y),z:b.z},s,f);trail=old;flight=f}

/* ---------- partita in due: ogni telefono simula il proprio giocatore, all'altro arrivano solo i colpi ---------- */
const r3=v=>Math.round(v*1000)/1000,num=v=>Number.isFinite(v)?v:0;
function lobby(){G.phase='wait';ball=plan=null;P.tx=0;O.tx=0;O.tz=12.6;msg('Sei pronto','Aspetto l’altro giocatore');G.ready=true;Net.send({k:'ready'});if(G.peer)begin()}
function begin(){if(!Net.host||!G.ready||!G.peer)return;const srv=Math.random()<.5?0:1,len=+cfg.len||2;Net.send({k:'start',srv:1-srv,len});goLive(srv,len)}
function goLive(srv,len){
  G.live=true;G.len=len;G.ready=G.peer=false;Net.idle=false;timers=[];ball=plan=swing=flight=null;hitFx=null;O.toss=false;O.tc=P.tc=-99;O.human=true;O.tg=null;O.plan=null;rally=0;score=newScore();score.srv=srv;G.mode='play';G.paused=false;$('pause').hidden=true;$('tools').hidden=false;board();
  Net.send({k:'who',h:hs()});msg('Si gioca',srv?'Serve l’altro giocatore':'Servi tu');say('Si gioca');G.phase='wait';after(1.8,()=>{msg('');nextPoint()});
}
function sendShot(s,fl){
  const b=ball,first=!fl.sent,T=plan?plan.t:0;fl.sent=true;
  // la palla in uscita viaggia appena più lenta: arriva quando arriva davvero sull'altro telefono, risposta compresa
  if(first)G.gap=clamp(Net.rtt,0,.45);else G.gap=Math.max(0,G.gap-(G.t-G.gapAt)*(1-(G.ts||1)));G.gapAt=G.t;G.ts=b.ts=T>.3?T/(T+G.gap):1;if(plan)plan.at=G.t+T/b.ts;
  Net.send({k:first?'hit':'upd',b:[b.x,b.y,b.z,b.vx,b.vy,b.vz].map(r3),b0:b.b,sp:b.spin,sv:b.serve,sm:!!fl.smash,cp:[P.cp.x,P.cp.y,P.cp.z].map(r3),pw:r3(s.power),off:r3(fl.off||0)});
}
function remote(m){
  if(m.k==='open'){G.peer=false;Net.idle=true;if(G.mode==='menu')play('tocco',.8);return}
  if(m.k==='lost'||m.k==='bye'){const on=G.live||G.ready||G.mode==='over';endDuo();if(m.k==='bye'){Net.close();Net.say('L’altro giocatore ha lasciato la partita.',1)}if(on&&G.mode!=='menu'){menu();$('err').textContent=m.k==='bye'?'L’altro giocatore ha lasciato la partita.':'Il collegamento si è interrotto.';$('err').hidden=false}return}
  if(m.k==='ready'){G.peer=true;begin();if(G.mode==='over')$('pd').textContent+=' L’altro vuole rigiocare.';return}
  if(m.k==='start'){if(G.ready)goLive(m.srv?1:0,+m.len===4?4:2);return}
  if(m.k==='who'){O.hsx=m.h===-1?-1:1;return}
  if(!G.live)return;
  if(m.k==='p'){O.tg={x:clamp(-num(m.x),-7,7),z:clamp(-num(m.z),1,18)};O.h=m.h;return}
  if(m.k==='pause'){if(!G.paused){pause('Pausa','L’altro giocatore ha messo in pausa.',null,true)}return}
  if(m.k==='resume'){if(G.held){G.held=false;G.paused=false;$('pause').hidden=true;$('bres').hidden=false}return}
  if(m.k==='toss'){if(G.phase!=='wait'||ball){timers=[];nextPoint()}msg('');O.toss=true;O.tossAt=G.t;return}
  if(m.k==='end'){endPoint(m.w?1:0,m.why==='Fuori'||m.why==='Rete'?m.why:'');return}
  if(m.k==='fault'){fault(m.why==='Fuori'?'Fuori':'Rete');return}
  if((m.k==='hit'||m.k==='upd')&&Array.isArray(m.b)&&SP[m.sp]){
    const q=m.b.map(num),b={x:-q[0],y:q[1],z:-q[2],vx:-q[3],vy:q[4],vz:-q[5],spin:m.sp,b:m.b0?1:0,live:true,net:false,T:0};
    if(m.k==='hit'){
      if(G.phase==='end'||ball?.who===1&&ball.live)return;const c=(m.cp||[0,1,-12]).map(num);O.cp={x:-c[0],y:c[1],z:-c[2]};O.tc=G.t;O.sv=!!m.sv||!!m.sm;O.side=O.cp.x>=O.x?1:-1;O.plan=null;msg('');
      sHit(m.sm?1:clamp(num(m.pw),0,1)*.8+.1,num(m.off),1);if(!m.sv)rally++;launch(b,1,-Math.sign(num(m.sv)));if(plan?.smash){msg('','Palla alta: schiaccia!');after(1.5,()=>{if(G.phase==='rally')msg('')})}
    }else if(G.phase==='rally'&&ball?.who===1&&ball.live&&!(swing&&!swing.done)&&P.tried!=='hit'){b.who=1;b.serve=ball.serve;b.b=ball.b;if(ball.b)return;ball=b;planPlayer()}
  }
}
Net.on=remote;
function endDuo(){G.live=G.ready=G.peer=G.held=false;O.human=false;O.h=O.tg=O.plan=null;O.toss=false;O.hsx=1;O.sv=false;Net.idle=true}
let pAt=0;
function follow(dt){ // posizione e braccio dell'altro giocatore
  const x0=O.x,z0=O.z,t=O.tg;if(t){const k=Math.min(1,dt*11);O.x+=(t.x-O.x)*k;O.z+=(t.z-O.z)*k}
  const vx=(O.x-x0)/dt,vz=(O.z-z0)/dt,v=Math.hypot(vx,vz);O.run=v>.6?(O.run||.01)+dt*(5+v*1.6):0;O.mx=clamp(vx/3,-1,1);O.mz=clamp(-vz/3,-1,1);
  const h=O.h;O.hand=h&&typeof h==='object'?{x:O.x+num(h.x),y:num(h.y),z:O.z+num(h.z),dx:num(h.dx),dy:num(h.dy),rd:Array.isArray(h.rd)&&h.rd.length===3?h.rd.map(num):null,rn:Array.isArray(h.rn)&&h.rn.length===3?h.rn.map(num):null,live:!!h.l,on:h.on?1:0}:{on:0};
  if(G.t-pAt>.065||G.t<pAt){pAt=G.t;handState();const q=a=>a?a.map(v=>Math.round(v*100)/100):null;Net.send({k:'p',x:r3(P.x),z:r3(P.z),h:{x:r3(hand.x-P.x),y:r3(hand.y),z:r3(hand.z-P.z),dx:r3(hand.dx),dy:r3(hand.dy),rd:q(hand.rd),rn:q(hand.rn),l:hand.live?1:0,on:hand.on}})}
}

/* ---------- aggiornamento ---------- */
const go=(o,k,t,v,dt)=>{const d=t-o[k];o[k]+=clamp(d,-v*dt,v*dt);return Math.abs(d)>.04};
function update(dt){
  G.t+=dt;for(const t of timers.splice(0))t.t<=G.t?t.f():timers.push(t);
  if(cfg.ctl==='cam'){const S=Body.scale;if(Body.pose&&S){G.ref=G.ref?Math.min(G.ref+(S<G.ref?(S-G.ref)*Math.min(1,dt*.25):0),G.ref):S;const k=clamp((S/G.ref-1.1)/.22,0,1);base+=(-12.8+k*9.6-base)*Math.min(1,dt*5)}}
  else base+=((wantNet?-3.4:-12.8)-base)*Math.min(1,dt*6);
  if(G.phase==='rally'){if(ball?.who===1&&plan&&Math.abs(base-(P.pb??base))>.5&&plan.at-G.t>.4&&!swing&&!plan.smash)planPlayer();else if(ball?.who===1&&plan?.smash&&ball.b===0&&G.t>plan.at+win()&&(!swing||swing.done)){planPlayer(true);swing=null}else if(ball?.who===0)P.tz=base}
  const l=lv();if(manual()){
    if(Body.pose&&Body.hx!=null){ // corri tu: i passi di lato spostano il giocatore, amplificati
      if(P.ref==null||G.phase!=='rally'){P.ref=Body.hx;P.bx=P.x;go(P,'x',P.tx??0,3.5,dt)}
      else{const x=clamp(P.bx+(Body.hx-P.ref)*2.6,-5.5,5.5);P.x+=(x-P.x)*Math.min(1,dt*9)}
      if(plan&&ball?.who===1&&G.phase==='rally'&&!swing)P.side=plan.x>=P.x?1:-1}
  }else{ // corsa automatica, con partenza e arresto morbidi
    const d=(P.tx??0)-P.x,want=clamp(d*5,-6.6,6.6);P.v=(P.v||0)+clamp(want-(P.v||0),-26*dt,26*dt);P.x+=P.v*dt};const pz=P.z;if(P.tz!=null)go(P,'z',P.tz,7.5,dt);
  {const vx=(P.x-(P.lx??P.x))/dt,vz=(P.z-pz)/dt,v=Math.hypot(vx,vz);P.run=v>.5?(P.run||.01)+dt*(5+v*1.6):0;P.mx=clamp(vx/3,-1,1);P.mz=clamp(vz/3,-1,1)}
  if(G.live)follow(dt);else if(ball?.who===0&&G.phase==='rally'&&O.goal&&G.t>O.react){const a=go(O,'x',O.goal[0],l.run,dt),b=go(O,'z',O.goal[1],l.run,dt);O.run=a||b?(O.run||.01)+dt*12:0;O.mx=a?Math.sign(O.goal[0]-O.x):0;O.mz=b?-Math.sign(O.goal[1]-O.z):0}
  else{const a=go(O,'x',O.tx,3.2,dt),b=go(O,'z',O.tz,3.2,dt);O.run=a||b?(O.run||.01)+dt*9:0;O.mx=a?Math.sign(O.tx-O.x):0;O.mz=b?-Math.sign(O.tz-O.z):0}
  if(G.phase==='serve'&&cfg.ctl==='cam'){if(Body.raised){G.up=(G.up||0)+dt;if(G.up>.25&&Math.abs(P.x-P.tx)<.1){G.up=0;toss()}}else G.up=0}
  if(ball){
    if(ball.toss){ball.vy-=9.8*dt;ball.y+=ball.vy*dt;if(ball.y<1.2&&ball.vy<0){ball=null;G.phase='serve';serveHint();$('m2').textContent=cfg.ctl==='cam'?'Lancio ripetuto: abbassa e rialza la mano':'Tocca per rilanciare';G.up=-1}}
    else{
      const bt=dt*(ball.ts||1),n=Math.max(1,Math.ceil(bt*240));for(let i=0;i<n;i++){const e=stepBall(ball,bt/n);if(e)event(e);if(!ball)break}
      if(ball){trail.push([ball.x,ball.y,ball.z]);if(trail.length>22)trail.shift()}
    }
  }
  if(swing&&!swing.done&&ball&&G.t>=swing.Tc&&(ball.toss||ball.who===1)){if(ball.toss||ball.b>0||plan?.volley)contact();else if(G.t>swing.Tc+.12)swing.done=true}
  if(Math.abs(P.x-(P.lx??P.x))>1e-4||0){P.st=(P.st||0)+Math.abs(P.x-P.lx);if(P.st>.75){P.st=0;window.Scene3D?.puff(P.x,P.z,2,.5)}}P.lx=P.x;
  if(ball&&G.phase==='rally'&&!G.live&&ball.who===0&&plan&&ball.live&&G.t>=plan.at){if(ball.b===1)rivalHit();else plan=null}
  if(ball&&G.phase==='rally'&&ball.live&&(Math.abs(ball.z)>24||Math.abs(ball.x)>16)&&ball.b===1&&!(G.live&&ball.who===0)){if(G.live)Net.send({k:'end',w:1-ball.who,why:''});endPoint(ball.who,ball.who?'Non ci sei arrivato':'Punto tuo')}
  { // visuale da dietro e dall'alto: tutto il campo sempre in vista
    const tall=H>W,k=Math.min(1,dt*4),cx=P.x*(tall?.62:.45),cz=(tall?-23.4:-21.4)+(P.z+12.8)*.72,cy=(tall?6.4:5.1)-(P.z+12.8)*.1;
    cam.x+=(cx-cam.x)*k;cam.z+=(cz-cam.z)*k;cam.y+=(cy-cam.y)*k;setF(0);window.Scene3D?.lens(F,HY);
    let e=0;if(ball){const a=Math.atan2(ball.y-cam.y,Math.max(1,ball.z-cam.z))-PITCH,u=Math.atan(HY/F)*.86;if(a>u)e=a-u}
    cam.yaw=0;cam.pitch+=(PITCH+e-cam.pitch)*Math.min(1,dt*6)}
  if(shotT&&G.t>shotT){$('shot').textContent='';shotT=0}
}
function event(e){
  const b=ball;if(e==='net'){sNet();window.Scene3D?.net();return}
  sBounce(Math.abs(b.vy)/8,b.x);if(Math.abs(b.vy)>1)window.Scene3D?.puff(b.x,b.z,8,Math.min(1.4,Math.abs(b.vy)/4));if(b.y<.1)marks.push([b.x,b.z,G.t]);if(marks.length>24)marks.shift();
  if(!b.live||G.phase!=='rally'||G.live&&b.who===0)return; // in due, decide il telefono di chi riceve
  const w=b.who,side=w===0?1:-1;
  if(b.b===1){
    const on=b.z*side>0,inX=Math.abs(b.x)<=HW+.05;let good=on&&inX&&Math.abs(b.z)<=L+.05;
    if(b.serve)good=on&&Math.abs(b.z)<=SV+.05&&inX&&b.x*b.serve>=-.05;
    if(!good){b.live=false;const why=b.net||!on?'Rete':'Fuori';if(G.live)Net.send(b.serve?{k:'fault',why}:{k:'end',w,why});b.serve?fault(w?'Fallo del rivale':why):endPoint(1-w,why)}
  }else if(b.b===2){b.live=false;if(G.live)Net.send({k:'end',w:1-w,why:''});endPoint(w,w===0?(rally<2&&b.serve?'Ace':'Punto tuo'):'Punto del rivale')}
}

/* ---------- disegno: la scena è in scene.js, qui solo le indicazioni sopra ---------- */
let W=0,H=0,F=1,HY=0,D=1;
let near=0;const setF=n=>{F=Math.min(W*1.42,H*1.36);HY=H*(W>H?.44:.5)};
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
    let b=ball;if(!b&&O.toss){const k=G.t-O.tossAt,y=1.75+6.5*k-4.9*k*k;if(y<1.1&&k>.6)O.toss=false;else b={x:O.x-.22*(O.hsx||1),y,z:O.z-.5}}else if(!b&&O.serving&&O.tc>G.t){const k=G.t-(O.tc-1.1);b={x:O.x+(k<0?-.35:mixn(-.35,.25,k/1.1)),y:k<0?1.8:1.6+6.75*k-4.9*k*k,z:O.z-.45}}
    window.Scene3D.render({t:G.t,cam,P,O,ball:b,trail,marks,calm,hand,hs:hs(),tossAt:G.tossAt,aim,hit:hitFx&&hitFx.k<1?hitFx:null,back:ball?.spin==='slice',plan:ball?.who===1&&G.phase==='rally'?plan:null,mark:P.mark&&G.t-P.mark.t<1.3&&G.phase!=='serve'?P.mark:null,playing:G.mode==='play'},dt);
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
    if(held>1.5){if(!G.redo){startMatch();return}cal.step=1;Body.det.max=7;Body.det.reset()}
  }else if(cal.step===1){const[k,d]=STEPS[cal.i];ctext((k==='F'?'Dritto ':'Rovescio ')+(d<0?'verso sinistra':d>0?'verso destra':'al centro'),(performance.now()-cal.t<1100?'Preso!':'')||(d<0?'Finisci con la mano a sinistra del corpo.':d>0?'Finisci con la mano a destra del corpo.':'Finisci con la mano davanti al petto.'),cal.i/STEPS.length);$('live').textContent=!Body.pose?'Non ti vedo':`Velocità della mano ${(Body.speed||0).toFixed(1)} m/s · ${Math.round(Body.fps)} immagini al secondo`;$('arrow').textContent=d<0?'\u2190':d>0?'\u2192':'\u2191'}
  else if(performance.now()>cal.until)startMatch();
}
function calibSwing(s){
  if(cal?.step!==1)return;const now=performance.now();if(now-(cal.t||0)<1100)return;const[k,d]=STEPS[cal.i],want=k==='F'?hs():-hs();
  if(s.side!==want||s.speed<2.2)return; // apertura e ritorno della mano: si ignorano, senza bloccare il colpo vero
  cal.t=now;
  play('tocco',.8);cal.note='';{const n=$('needle'),p=clamp(Aim.dir(Aim.std(want),s.f),-1.2,1.2);n.style.left=50+p*38+'%';$('gauge').classList.add('on')}cal.S[k].push({f:s.f,y:d*.85});cal.sp.push(s.speed);if(++cal.i<STEPS.length)return;
  const a=cal.sp.sort((x,y)=>x-y);cfg.max=clamp(a[6]*1.25,4,18);cfg.aim4={...cfg.aim4,[cfg.hand+'F']:Aim.fit(cal.S.F),[cfg.hand+'B']:Aim.fit(cal.S.B)};G.redo=false;save();
  const q=Aim.hits(cal.S.F)+Aim.hits(cal.S.B),ok=q>=9;cal.step=2;cal.until=performance.now()+4500;$('arrow').textContent='';
  ctext('Mira riconosciuta: '+q+' su 12',ok?'Si gioca.':'Le tre direzioni si somigliano ancora: fai finire la mano più a sinistra o più a destra. Puoi rifare la taratura dalle Regolazioni.',1);
}

/* ---------- navigazione ---------- */
function startMatch(){
  if(duo()&&!Net.ok){menu();$('err').textContent='Prima collega i due telefoni.';$('err').hidden=false;return}
  const pr=G.peer;endDuo();G.peer=pr&&duo();
  G.ref=0;hitFx=null;wantNet=false;base=-12.8;P.z=-12.8;Body.det.max=cfg.max;G.warm=cfg.ctl==='cam'&&!G.warmed?1:0;G.balls=0;Object.assign(ST,{in:0,hit:0,early:0,late:0,none:0});Body.det.sens=+cfg.sens;timers=[];ball=plan=null;marks=[];rally=0;swing=flight=null;score=newScore();if(Math.random()<.5&&LEN())score.srv=1;
  G.mode='play';G.paused=false;$('menu').hidden=$('calib').hidden=$('pause').hidden=true;$('tools').hidden=false;$('cam').className='under';$('cam').hidden=cfg.ctl!=='cam';P.x=P.tx=0;P.v=0;P.ref=null;O.x=0;board();$('shot').textContent='';nextPoint();
}
function menu(){if(G.live||G.ready){Net.send({k:'bye'});endDuo();setTimeout(()=>{Net.close();Net.say('')},250)}$('bres').hidden=false;G.mode='menu';G.paused=false;timers=[];ball=null;Body.stop();msg('');$('shot').textContent='';$('cam').hidden=$('calib').hidden=$('pause').hidden=$('tools').hidden=$('board').hidden=true;$('menu').hidden=false;try{lock?.release()}catch(e){}}
function resume(){if(G.live&&!G.held)Net.send({k:'resume'});G.held=false;G.paused=false;$('pause').hidden=true;$('bres').hidden=false}
function pause(t,d,b,far){G.held=!!far;if(!far&&G.live&&G.mode==='play')Net.send({k:'pause'});$('bres').hidden=!!far;G.paused=true;G.auto=false;$('pt').textContent=t;$('pd').textContent=d;$('bres').textContent=b||'Riprendi';$('pause').hidden=false}
function gameOver(w){const two=G.live;if(two){G.live=G.ready=G.peer=false;Net.idle=true}G.mode='over';G.up=0;msg('');$('tools').hidden=true;pause(w?'Ha vinto il rivale':'Hai vinto!',`Risultato: ${score.g[0]} a ${score.g[1]}.`+(cfg.ctl==='cam'?' Tieni la mano della racchetta in alto per rigiocare.':''),'Rigioca')}
const diag=()=>`Palle arrivate ${ST.in}: prese ${ST.hit}, in anticipo ${ST.early}, in ritardo ${ST.late}, gesto non visto ${ST.none}. Ritardo ${Math.round(cfg.lat+(Body.exact?Body.age:0))} ms, ${Math.round(Body.fps)} immagini al secondo.`;
let lock=null;const awake=async()=>{try{lock=await navigator.wakeLock?.request('screen')}catch(e){}};
const fail=t=>{menu();$('err').textContent=t;$('err').hidden=false;$('err').scrollIntoView({block:'center'})};
let busy=false;
$('bgo').onclick=async()=>{
  if(duo()&&!Net.ok){$('err').textContent=Net.usable()?'Prima collega i due telefoni: uno crea la partita, l’altro inserisce il codice.':'In due si gioca solo dalla pagina GitHub.';$('err').hidden=false;return}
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
$('bres').onclick=()=>{if(G.mode==='over')startMatch();else resume()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.mode==='play'&&!G.paused)pause('Pausa','')}else if(G.mode==='play')awake()});
for(const s of document.querySelectorAll('.seg')){const k=s.dataset.k,sync=()=>s.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==cfg[k]));s.onclick=e=>{const b=e.target.closest('button');if(!b)return;cfg[k]=b.dataset.v;save();sync();if(k==='vs')duoUI()};sync()}
/* collegamento */
function duoUI(){
  const d=duo(),ok=Net.usable();$('duo').hidden=!d;if(!d)return;$('duoNo').hidden=ok;$('duoYes').hidden=!ok;
  $('dst').textContent=Net.ok?`Collegati${Net.direct?' direttamente':' tramite ponte'}, ritardo ${Math.round(Net.rtt*500)} ms. Ora toccate entrambi «Entra in campo».`:Net.state||'Uno crea la partita, l’altro inserisce il codice.';$('dst').className=Net.ok?'good':Net.err?'bad':'';
  $('dcode').textContent=Net.code;$('dcode').hidden=$('dshare').hidden=!Net.code||Net.ok;$('dforms').hidden=Net.ok||!!Net.code||Net.busy;$('dstop').hidden=!(Net.ok||Net.busy);
}
Net.onState=duoUI;$('dnew').onclick=()=>{$('err').hidden=true;Net.create()};const joinNow=()=>{$('err').hidden=true;$('din').blur();Net.join($('din').value)};$('djoin').onclick=joinNow;$('din').onkeydown=e=>{if(e.key==='Enter')joinNow()};$('dstop').onclick=()=>{if(Net.ok)Net.send({k:'bye'});endDuo();setTimeout(()=>{Net.close();Net.say('')},200)};
$('dshare').onclick=async()=>{const u=location.origin+location.pathname+'?codice='+Net.code;try{if(navigator.share)await navigator.share({title:'Tennis dal vivo',text:'Sfidami a tennis! Codice '+Net.code,url:u});else{await navigator.clipboard.writeText(u);$('dshare').textContent='Link copiato'}}catch(e){}};
{const c=(new URLSearchParams(location.search).get('codice')||'').replace(/\D/g,'').slice(0,5);if(c.length===5){cfg.vs='net';document.querySelectorAll('[data-k=vs] button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==='net'));$('din').value=c;history.replaceState(null,'',location.pathname);if(Net.usable())Net.join(c)}else if(duo())cfg.vs='ai',document.querySelectorAll('[data-k=vs] button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==='ai'));duoUI()}
for(const k of['sens','lat']){const e=$(k),f=()=>{$('latv').textContent=Math.round(cfg.lat)+' ms'};e.value=cfg[k];e.oninput=()=>{cfg[k]=+e.value;save();f()};f()}

let last=0,upT=0;
function frame(n){
  requestAnimationFrame(frame);const dt=Math.min(G.live?.3:.05,(n-last)/1000||0);last=n;
  if(G.mode==='calib')calibTick();
  if(cfg.ctl==='cam'&&(G.mode==='play'||G.mode==='over')){
    const lost=performance.now()-Body.seen>2500;
    if(G.mode==='play'&&!G.paused&&lost){pause('Non ti vedo','Torna davanti alla videocamera: si riparte da soli.');G.auto=true}
    else if(G.paused&&G.auto&&!lost&&Body.pose)resume()
    if(G.mode==='over'){upT=Body.raised&&Body.pose?upT+dt:0;if(upT>1.2){upT=0;startMatch()}}
  }
  if(!G.paused&&G.mode==='play'){
    if(G.live)for(let r=dt;r>1e-4&&G.mode==='play'&&!G.paused;r-=.04)update(Math.min(.04,r)); // in due il tempo non si ferma mai
    else if(!(hitFx?.hold>0))update(dt)}else if(G.mode==='menu')G.t+=dt;
  if(G.mode!=='calib')draw(G.paused?0:dt);
  const nb=$('bnet');nb.hidden=!(G.mode==='play'&&cfg.ctl==='touch');nb.textContent=wantNet?'Torna a fondo':'Vai a rete';
}
addEventListener('resize',size);size();score=newScore();requestAnimationFrame(frame);
window.Game={G,P,O,cfg,LEV,onSwing,startMatch,update,draw,get ball(){return ball},get plan(){return plan},get score(){return score},get rally(){return rally},set net(v){wantNet=v},get base(){return base},toss,cam,get hitFx(){return hitFx},get flight(){return flight},get swing(){return swing},strokeParams,newSession,remote,hand,resume,pause,gameOver,ST,calibSwing,get cal(){return cal},calib};
}
