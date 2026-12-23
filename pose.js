// Videocamera + riconoscimento del corpo. Espone window.Body.
{
const LM={nose:0,sL:11,sR:12,eL:13,eR:14,wL:15,wR:16,hL:23,hR:24};
const LINKS=[[11,12],[11,23],[12,24],[23,24],[11,13],[13,15],[12,14],[14,16]];

// Riconosce il colpo dalla traiettoria del polso. x verso la destra di chi gioca, y in alto, wz in avanti (verso lo schermo), yaw = rotazione delle spalle.
// push() restituisce {start:true,...} appena parte il gesto in avanti e poi {end:true,...} a gesto concluso.
class SwingDetector{
  constructor(){this.sens=1;this.hand=1;this.max=7;this.reset()}
  reset(){this.h=[];this.act=null;this.tail=null;this.armed=true;this.last=-1}
  get th(){return Math.max(1.9,this.max*.25)/this.sens}
  // Dove la mano ha iniziato: il punto più lontano dal lato opposto al movimento, negli ultimi 0,4 s.
  from(s,vx){let e=s;for(const q of this.h)if(s.t-q.t<.4&&(vx>0?q.x<e.x:q.x>e.x))e=q;return e}
  // In avanti = la mano parte da un lato del corpo e va verso l'altro (o scende dall'alto, o sale). L'apertura va verso l'esterno e non conta.
  forward(s,vx,vy,sp){
    const hz=Math.abs(vx)/sp,old=this.h.find(q=>s.t-q.t<=.16)||s;
    if(hz>.4){const st=this.from(s,vx),own=st.x*this.hand>0;if(st.x*vx<0&&Math.abs(st.x)>(own?.15:.05))return{st,high:hz<.7&&vy<0&&st.y>st.head}}
    if(vy<0&&hz<.7&&(old.y>old.head-.08||s.y>s.head))return{st:old,high:true};
    if(hz>.4)return null;
    return vy>0&&sp>this.th*1.3?{st:old,high:false}:null;
  }
  push(s){
    const h=this.h;h.push(s);while(h.length&&s.t-h[0].t>.7)h.shift();
    let a=null;for(let i=h.length-2;i>=0;i--){a=h[i];if(s.t-a.t>=.045)break}
    if(!a||s.t-a.t<.012||s.t-a.t>.3)return null;
    const dt=s.t-a.t,vx=(s.x-a.x)/dt,vy=(s.y-a.y)/dt,sp=Math.hypot(vx,vy),c=this.act||this.tail;
    if(c){
      if(s.y<c.lo)c.lo=s.y;
      // La mano inverte la direzione con decisione: il movimento di prima era la preparazione, questo è il colpo vero.
      if(Math.abs(vx)>this.th&&vx*c.vx<0&&s.t-c.t0>.06){this.act=this.tail=null;this.last=-1;return{fin:true,...this.info(c,s,c.ex??c.x)}}
      if(this.tail){ // finale del gesto
        const g=Math.sign(c.vx)||1;if(s.x*g>c.ex*g){c.ex=s.x;c.ey=s.y}
        if(s.t-c.t0>.5||sp<c.sp*.22||vx*g<-.4){this.tail=null;this.last=s.t;return{fin:true,...this.info(c,s,c.ex)}}
        return null;
      }
      if(sp>c.sp)Object.assign(c,{sp,vx,vy,t:s.t-dt/2,x:s.x,y:s.y,pa:s.pa});
      if(s.t-c.t0>.08&&sp<c.sp*.55||s.t-c.t0>.3){this.act=null;this.tail=Object.assign(c,{ex:s.x,ey:s.y});return{end:true,...this.info(c,s,s.x+vx*.07)}}
      return null;
    }
    if(sp<this.th||s.t-this.last<.12)return null;
    const f=this.forward(s,vx,vy,sp);return f?this.begin(s,f,vx,vy,sp,dt):null;
  }
  begin(s,f,vx,vy,sp,dt){this.act={lo:s.y,pa:s.pa,t0:s.t,st:f.st,high:f.high,sp,vx,vy,t:s.t-dt/2,x:s.x,y:s.y};return{start:true,...this.info(this.act,s)}}
  // f: misure del gesto, tutte viste di fronte (la profondità pesa poco), riportate a scale simili.
  info(c,s,fx=s.x){
    const side=Math.abs(c.vx)<c.sp*.25?(Math.sign(c.st.x)||1):-Math.sign(c.vx);
    // apertura alta: la mano scende e poi risale verso la palla, conta la risalita
    const rise=s.y-c.lo,loop=c.vy<0&&rise>.13,vy=loop?c.sp*Math.min(.7,rise*1.6):c.vy;
    return{t:c.t,t0:c.t0,speed:c.sp,power:Math.max(0,Math.min(1.15,(c.sp-this.th)/(this.max-this.th))),vx:c.vx,vy,hy:loop?c.lo:c.y,side,over:!loop&&c.high&&c.vy<0&&Math.abs(c.vx)<c.sp*.75,
      f:[fx/.2,(fx-c.st.x)/.35,(s.nx||0)/.06,((s.sw??1)-.85)/.15,(s.yaw||0)/.3,((s.bx||0)-(c.st.bx||0))/.08,s.y/.25,(c.pa||0)/.4]};
  }
}

/* Mira: dalle misure del gesto a una direzione (-1 sinistra, 0 centro, 1 destra). Conta soprattutto dove finisce la mano. */
const NF=8,PRIOR=[.3,.1,.08,0,.08,.06,0,.09];
const Aim={
  std(side){return{mu:[-.15*side/.2,-.8*side/.35,0,0,-.2*side/.3,0,0,0],w:PRIOR,g:1.3}},
  dir(m,f){let d=0;for(let i=0;i<NF;i++)d+=m.w[i]*(f[i]-m.mu[i]);return d*m.g},
  solve(S,lam){
    const n=S.length,I=[...Array(NF).keys()],mu=I.map(i=>S.reduce((a,s)=>a+s.f[i],0)/n),my=S.reduce((a,s)=>a+s.y,0)/n;
    const A=I.map(i=>[...I.map(j=>S.reduce((a,s)=>a+(s.f[i]-mu[i])*(s.f[j]-mu[j]),0)+(i===j?lam:0)),S.reduce((a,s)=>a+(s.f[i]-mu[i])*(s.y-my),0)+lam*PRIOR[i]]);
    for(let i=0;i<NF;i++){let p=i;for(let r=i+1;r<NF;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];for(let r=0;r<NF;r++)if(r!==i){const k=A[r][i]/A[i][i];for(let c=i;c<=NF;c++)A[r][c]-=k*A[i][c]}}
    const m={mu,w:I.map(i=>A[i][NF]/A[i][i]),g:1};let a=0,b=0;for(const s of S){const p=this.dir(m,s.f);a+=p*(s.y-my);b+=p*p}m.g=b>1e-6?Math.max(.6,Math.min(2.2,a/b)):1;
    // centro della scala: con my=0 il centro resta zero
    return m},
  miss(S,lam){return S.map((s,i)=>this.dir(this.solve(S.filter((_,k)=>k!==i),lam),s.f)-s.y)}, // errore su colpi non usati per la taratura
  best(S){let b=null;for(const l of[1,3,8,20]){const e=this.miss(S,l).reduce((a,x)=>a+x*x,0);if(!b||e<b.e)b={e,l}}return b.l},
  fit(S){return this.solve(S,this.best(S))},
  hits(S){return this.miss(S,this.best(S)).filter(e=>Math.abs(e)<.5).length}
};
window.Aim=Aim;

const Body={SwingDetector,det:new SwingDetector(),hand:'R',stream:null,lm:null,ok:false,okSince:0,seen:0,pose:null,onSwing:null,ready:false,fps:0,
  async load(progress){
    if(this.net)return;
    progress('Scarico il riconoscimento del corpo',0);
    const base=new URL('lib/',document.baseURI).href;
    const get=async(u,total,a,b)=>{const r=await fetch(base+u);if(!r.ok)throw new Error('File mancante: '+u);
      if(!r.body)return new Uint8Array(await r.arrayBuffer());
      const rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;progress('Scarico il riconoscimento del corpo',a+(b-a)*Math.min(1,n/total))}
      const o=new Uint8Array(n);let k=0;for(const p of parts){o.set(p,k);k+=p.length}return o};
    const V=await import(base+'vision_bundle.mjs');
    const model=await get('pose_landmarker_full.task',9398198,0,.45);
    await get('vision_wasm_internal.wasm',9574032,.45,.95); // resta nella cache del browser
    progress('Preparo il riconoscimento',.97);
    const files={wasmLoaderPath:base+'vision_wasm_internal.js',wasmBinaryPath:base+'vision_wasm_internal.wasm'};
    const make=(d,m=model)=>V.PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetBuffer:m.slice(),delegate:d},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minTrackingConfidence:.4});
    try{this.net=await make('GPU')}catch(e){this.net=await make('CPU')}
    // dispositivo lento: passa al modello leggero
    this.lighter=async()=>{this.lighter=null;try{const l=await get('pose_landmarker_lite.task',5777746,0,1),n=await make('GPU',l).catch(()=>make('CPU',l)),o=this.net;this.net=n;o.close()}catch(e){console.error(e)}};
    progress('Pronto',1);
  },
  async open(video,skel){
    if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(new Error(),{name:'NoCamera'});
    this.video=video;this.skel=skel;
    this.stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:60,min:15}}})
      .catch(e=>e.name==='OverconstrainedError'?navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user'}}):Promise.reject(e));
    video.srcObject=this.stream;await video.play();
  },
  start(){this.run=true;this.shot=0;this.exact=false;this.det.reset();this.lastT=0;this.seen=performance.now();this.loop()},
  stop(){this.run=false;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;if(this.video)this.video.srcObject=null;this.lm=null;this.pose=null},
  loop(){
    if(!this.run)return;const v=this.video,tick=(n,m)=>{if(!this.run)return;this.frame(m);this.loop()};clearTimeout(this.dog);this.dog=setTimeout(()=>{if(this.run){v.play().catch(()=>{});this.loop()}},700); // se il video si ferma, riparte
    if(this.rv&&v.cancelVideoFrameCallback)v.cancelVideoFrameCallback(this.rv);
    v.requestVideoFrameCallback?this.rv=v.requestVideoFrameCallback(tick):requestAnimationFrame(tick);
  },
  frame(m){
    const v=this.video,now=performance.now();if(!this.net||v.readyState<2||v.currentTime===this.lastV)return;this.lastV=v.currentTime;
    const ts=Math.max(now,(this.lastT||0)+1);
    let r;const c0=performance.now();try{r=this.net.detectForVideo(v,ts)}catch(e){console.error(e);return}
    this.nf=(this.nf||0)+1;if(this.nf>10){this.cost=(this.cost||20)+((performance.now()-c0)-(this.cost||20))*.05;if(this.nf>60&&this.cost>32&&this.lighter&&window.Game?.G.mode!=='play')this.lighter()}
    this.fps+=((1000/(ts-(this.lastT||ts-33)))-this.fps)*.1;this.lastT=ts;
    // istante vero dello scatto, quando il browser lo comunica
    let shot=now;const ct=m?.captureTime;const real=now-(this.now0||now-33),step=ct-(this.ct0||0);this.now0=now;
    // se l'orologio della videocamera non scorre come quello vero, non lo usa più
    if(ct&&this.ct0&&real<200&&(step<real*.3||step>real*2.5+30))this.bad=(this.bad||0)+1;else if(this.bad)this.bad-=.25;this.ct0=ct;if(this.bad>6){this.noClock=true;this.exact=false}
    if(ct&&!this.noClock&&now-ct>3&&now-ct<500){shot=ct;this.exact=true;this.age=(this.age||now-ct)*.9+(now-ct)*.1}else if(this.exact)shot=now-(this.age||60);
    if(shot<=(this.shot||0))shot=this.shot+Math.min(16,Math.max(4,real*.5));this.shot=shot;
    this.feed(r.landmarks[0]||null,shot/1000,v.videoWidth/v.videoHeight,r.worldLandmarks?.[0]);
    this.draw();
  },
  feed(l,t,asp,wl){
    this.lm=l;const vis=i=>l[i].visibility??1,R=this.hand==='R';
    const inside=i=>l[i].x>-.03&&l[i].x<1.03&&l[i].y>-.03&&l[i].y<1.03;
    if(!l||vis(11)<.5||vis(12)<.5||!inside(11)||!inside(12)){this.ok=false;this.pose=null;return}
    this.seen=performance.now();
    const X=i=>(1-l[i].x)*asp,Y=i=>-l[i].y,w=R?LM.wR:LM.wL,e=R?LM.eR:LM.eL;
    const sx=(X(11)+X(12))/2,sy=(Y(11)+Y(12))/2;
    const hips=vis(23)>.5&&vis(24)>.5&&l[23].y<1.05&&l[24].y<1.05;
    const m=hips?Math.hypot(sx-(X(23)+X(24))/2,sy-(Y(23)+Y(24))/2)/.5:Math.hypot(X(11)-X(12),Y(11)-Y(12))/.36;
    this.scale=this.scale&&Math.abs(m/this.scale-1)<.5?this.scale+(m-this.scale)*.08:m;
    const S=this.scale,rel=i=>[(X(i)-sx)/S,(Y(i)-sy)/S];
    let[wx,wy]=rel(w);const[ex,ey]=rel(e);
    if(vis(w)<.25){const[qx,qy]=rel(R?12:11);wx=ex+(ex-qx)*.9;wy=ey+(ey-qy)*.9} // polso coperto: prolunga il gomito
    const head=rel(0)[1];
    this.pose={t,x:wx,y:wy,ex,ey,head,body:sx/asp-.5};
    {const h=(hips?(X(23)+X(24))/2:sx)/S;this.hx=this.hx==null||Math.abs(h-this.hx)>1?h:this.hx+(h-this.hx)*.45}
    this.raised=wy>head+.08;
    let q={};if(wl){const a=wl[11],b=wl[12],k=wl[w],dx=-(b.x-a.x),dz=-(b.z-a.z);q={wx:-(k.x-(a.x+b.x)/2),wz:-(k.z-(a.z+b.z)/2),yaw:Math.atan2(-dz,dx)};
      const o=this.sm;if(o&&t-o.t<.2){q.wz=o.wz+(q.wz-o.wz)*.6;q.yaw=o.yaw+(q.yaw-o.yaw)*.5}this.sm={...q,t};this.pose.yaw=q.yaw}
    const good=hips&&inside(w)&&vis(w)>.4;if(good&&!this.ok)this.okSince=t;this.ok=good;
    this.pose.wz=q.wz;
    if(wl){ // la mano aperta è la racchetta: le dita indicano la testa, il palmo è il piatto delle corde. Assi: destra, alto, avanti
      const c=i=>[-wl[i].x,-wl[i].y,-wl[i].z],sub=(a,b)=>a.map((v,i)=>v-b[i]),nr=a=>{const n=Math.hypot(...a);return n>1e-4?a.map(v=>v/n):null},I=R?20:19,K=R?18:17;
      const fd=nr(sub(c(w),c(e))),ac=nr(sub(c(I),c(K))),ha=nr(sub(c(I).map((v,i)=>(v+c(K)[i])/2),c(w))),sure=Math.min(1,Math.max(0,(Math.min(vis(I),vis(K),vis(w))-.3)/.4)),o=this.rk&&t-this.rk.t<.25?this.rk:null;
      if(fd){const d=nr(fd.map((v,i)=>v*(1-.65*sure)+(ha?ha[i]*.8*sure:0)))||fd;let n=o?.n||[0,0,1];
        const x=ac&&ha&&nr([ac[1]*ha[2]-ac[2]*ha[1],ac[2]*ha[0]-ac[0]*ha[2],ac[0]*ha[1]-ac[1]*ha[0]]);
        if(x&&sure>.15){const f=x[2]<0?-1:1;q.pa=Math.atan2(x[0]*f,Math.max(.25,x[2]*f))*sure;const g=x[0]*n[0]+x[1]*n[1]+x[2]*n[2]<0?-1:1;n=x.map(v=>v*g)}
        const m=(a,b,k)=>nr(b?a.map((v,i)=>b[i]+(v-b[i])*k):a)||a;
        this.rk={t,d:m(d,o?.d,.5),n:m(n,o?.n,.45)};Object.assign(this.pose,{rd:this.rk.d,rn:this.rk.n})}
    }
    Object.assign(q,{nx:rel(0)[0],sw:(X(12)-X(11))/S/.36,bx:sx/S});
    this.det.hand=R?1:-1;const pv=this.pv;this.pv={t,x:wx,y:wy};if(pv&&t>pv.t)this.speed=(this.speed||0)*.6+Math.hypot(wx-pv.x,wy-pv.y)/Math.max(.015,t-pv.t)*.4;
    const s=this.det.push({t,x:wx,y:wy,head,...q});if(s&&this.onSwing)this.onSwing(s);
  },
  draw(){
    const c=this.skel,v=this.video,g=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight;if(!w)return;
    if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.clearRect(0,0,w,h);const l=this.lm;if(!l)return;
    const k=Math.max(w/v.videoWidth,h/v.videoHeight),dw=v.videoWidth*k,dh=v.videoHeight*k,P=i=>[l[i].x*dw+(w-dw)/2,l[i].y*dh+(h-dh)/2];
    g.lineWidth=Math.max(2,w/110);g.lineCap='round';g.strokeStyle='#fff';g.beginPath();for(const[a,b]of LINKS){g.moveTo(...P(a));g.lineTo(...P(b))}g.stroke();
    g.fillStyle='#dff23c';g.beginPath();g.arc(...P(this.hand==='R'?16:15),Math.max(5,w/45),0,7);g.fill();
  }
};
window.Body=Body;
}
