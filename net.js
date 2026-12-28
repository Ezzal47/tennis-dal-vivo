// Partita in due. Tre strade in parallelo: due ponti pubblici MQTT (EMQX e HiveMQ), che passano da quasi ogni rete,
// e il collegamento diretto WebRTC (PeerJS), più rapido, usato quando riesce. I messaggi sono numerati: nessun colpo si perde o si ripete.
{
const V=3,ID='tdv-ez47-',CH='23456789',TOP='tdv-ez47/v3/',BR=window.NET_BROKERS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const enc=new TextEncoder(),dec=new TextDecoder(),str=s=>{const b=enc.encode(s);return[b.length>>8,b.length&255,...b]};
// Client MQTT 3.1.1 minimo, solo ciò che serve: iscrizione e invio.
class Bridge{
  constructor(url,sub,pub,on,onState){Object.assign(this,{url,sub,pub,on,onState,up:false,dead:false,buf:new Uint8Array(0)});this.open()}
  frame(t,body){let n=body.length;const h=[t];do{let d=n%128;n=n>>7;if(n)d|=128;h.push(d)}while(n);const o=new Uint8Array(h.length+body.length);o.set(h);o.set(body,h.length);return o}
  open(){
    if(this.dead)return;clearTimeout(this.re);let w;const again=()=>{if(this.ws!==w)return;this.up=false;clearInterval(this.ka);clearTimeout(this.to);this.ws=null;this.onState();if(!this.dead)this.re=setTimeout(()=>this.open(),1500)};
    try{w=this.ws=new WebSocket(this.url,'mqtt')}catch(e){this.re=setTimeout(()=>this.open(),4000);return}
    w.binaryType='arraybuffer';this.buf=new Uint8Array(0);this.to=setTimeout(()=>{if(!this.up){try{w.close()}catch(e){}again()}},9000);
    w.onopen=()=>w.send(this.frame(0x10,[...str('MQTT'),4,2,0,30,...str('tdv'+Math.random().toString(36).slice(2,14))]));
    w.onmessage=e=>{const a=new Uint8Array(e.data),b=new Uint8Array(this.buf.length+a.length);b.set(this.buf);b.set(a,this.buf.length);this.buf=b;this.read(w)};
    w.onclose=w.onerror=again;
  }
  read(w){for(;;){const b=this.buf;if(b.length<2)return;let n=0,m=1,i=1,d;do{if(i>=b.length)return;d=b[i++];n+=(d&127)*m;m*=128}while(d&128&&i<5);if(b.length<i+n)return;const t=b[0]>>4,p=b.subarray(i,i+n);this.buf=b.slice(i+n);
    if(t===2){if(p[1]){try{w.close()}catch(e){}return}w.send(this.frame(0x82,[0,1,...str(this.sub),0]));this.ka=setInterval(()=>{try{w.send(new Uint8Array([0xC0,0]))}catch(e){}},15000)}
    else if(t===9){this.up=true;clearTimeout(this.to);this.onState()}
    else if(t===3){const l=p[0]<<8|p[1];let j;try{j=JSON.parse(dec.decode(p.subarray(2+l)))}catch(e){continue}this.on(j)}}}
  send(o){if(!this.up)return;try{this.ws.send(this.frame(0x30,[...str(this.pub),...enc.encode(JSON.stringify(o))]))}catch(e){}}
  close(){this.dead=true;this.up=false;clearTimeout(this.re);clearTimeout(this.to);clearInterval(this.ka);const w=this.ws;this.ws=null;try{w?.close()}catch(e){}}
}
const FAST={p:1,ping:1,pong:1,hi:1}; // questi si possono perdere: ne arriva subito un altro
const Net=window.Net={ok:false,busy:false,host:false,rtt:.1,code:'',on:null,onState:()=>{},state:'',br:[],
  usable:()=>!window.claude&&(()=>{try{return self===top}catch(e){return false}})(), // dentro Claude i collegamenti esterni sono bloccati
  say(t,err){this.state=t;this.err=!!err;this.onState()},
  get direct(){return!!this.conn?.open&&this.p2p&&performance.now()-this.p2pAt<2600},
  start(host,code){
    this.close();this.host=host;this.code=host?code:'';this.key=code;this.busy=true;this.me=Math.random().toString(36).slice(2,12);this.t0=performance.now();this.remote=null;this.rtt=.1;this.rs=[];
    const a=TOP+code+'/h',b=TOP+code+'/g';this.br=BR.map(u=>new Bridge(u,host?a:b,host?b:a,e=>this.recv(e),()=>this.status()));this.status();this.webrtc();
    this.beat=setInterval(()=>this.tick(),250);
  },
  create(){this.start(true,Array.from(crypto.getRandomValues(new Uint32Array(5)),n=>CH[n%8]).join(''))},
  join(code){code=(code||'').replace(/\D/g,'');if(code.length!==5)return this.say('Il codice ha 5 cifre.',1);this.start(false,code)},
  status(){
    if(!this.busy||this.ok)return;const n=this.br.filter(b=>b.up).length,w=(performance.now()-this.t0)/1000,any=n||this.sig;
    if(this.host)this.say(any?'Dai questo codice all’altro giocatore':w<9?'Preparo la partita':'Non riesco a collegarmi a Internet. Continuo a provare.',!any&&w>=9);
    else this.say(any?(w<12?'Cerco la partita':'Non trovo ancora la partita. Controlla il codice; chi l’ha creata deve tenere il gioco aperto.'):w<9?'Mi collego':'Non riesco a collegarmi a Internet. Continuo a provare.',w>=12);
  },
  /* strada diretta */
  async webrtc(){
    const me=this.me;if(!window.RTCPeerConnection)return;
    try{if(!window.Peer)await new Promise((r,j)=>{const s=document.createElement('script');s.src='lib/peerjs.min.js';s.onload=r;s.onerror=j;document.head.append(s)})}catch(e){return}
    if(me!==this.me||!this.busy)return;let p;try{p=this.peer=this.host?new Peer(ID+this.key,window.PEER_OPTS||{}):new Peer(window.PEER_OPTS||{})}catch(e){return}
    const mine=()=>this.peer===p&&me===this.me,dial=()=>{if(!mine()||this.host||this.direct||p.destroyed)return;if(p.disconnected){try{p.reconnect()}catch(e){}return}try{this.wire(p.connect(ID+this.key,{reliable:true}))}catch(e){}};
    p.on('open',()=>{if(!mine())return;this.sig=true;this.status();dial()});p.on('connection',c=>{if(mine())this.wire(c)});
    p.on('error',e=>{if(!mine())return;if(e.type==='browser-incompatible'){try{p.destroy()}catch(x){}return}if(!this.host&&(this.tries=(this.tries||0)+1)<8)setTimeout(dial,4000)});
    p.on('disconnected',()=>{this.sig=false;if(mine()&&!p.destroyed&&!this.direct)setTimeout(()=>{try{if(mine()&&p.disconnected&&!p.destroyed)p.reconnect()}catch(e){}},2500)});
  },
  wire(c){c.on('open',()=>{if(!this.busy)return c.close();if(!this.conn?.open){this.conn=c;this.p2p=false}});c.on('data',e=>{if(e&&typeof e==='object'&&this.busy){if(e.s===this.remote||!this.remote){this.conn=c;this.p2p=true;this.p2pAt=performance.now()}this.recv(e)}});const x=()=>{if(this.conn===c){this.conn=null;this.p2p=false}};c.on('close',x);c.on('error',x)},
  /* messaggi */
  emit(e){e.s=this.me;if(this.conn?.open)try{this.conn.send(e)}catch(x){}if(!this.direct||e.m?.k==='hi')for(const b of this.br)b.send(e)},
  send(m){if(!this.busy)return;if(FAST[m.k])return this.emit({q:++this.qo,m});const n=++this.no;this.pend.set(n,{m,t:performance.now()});this.emit({n,m})},
  attach(s){this.remote=s;this.no=this.qo=this.ni=0;this.qi=0;this.pend=new Map();this.hold=new Map();this.seen=performance.now();this.ok=true;this.idle=true;this.say('Collegati!');this.emit({m:{k:'hi',v:V,to:s}});this.on?.({k:'open'})},
  recv(e){
    if(!this.busy||!e||typeof e.s!=='string'||e.s===this.me)return;const m=e.m;
    if(m?.k==='full'&&m.to===this.me&&!this.ok){this.close();return this.say('La partita è già completa.',1)}
    if(m?.k==='hi'){
      if(m.v!==V){this.close();return this.say('Le due versioni del gioco sono diverse: chiudete e riaprite il gioco su entrambi i telefoni.',1)}
      if(e.s===this.remote){this.seen=performance.now();if(this.host&&!m.to)this.emit({m:{k:'hi',v:V,to:e.s}});return}
      if(this.host?!this.remote||this.idle&&performance.now()-this.seen>4000:m.to===this.me&&!this.remote)this.attach(e.s);else if(this.host)this.emit({m:{k:'full',to:e.s}});return;
    }
    if(e.s!==this.remote||!this.ok)return;this.seen=performance.now();
    if(e.a){this.pend.delete(e.a);return}if(!m||typeof m!=='object')return;
    if(e.q){if(e.q<=this.qi&&m.k==='p')return;this.qi=Math.max(this.qi,e.q);
      if(m.k==='ping')this.emit({q:++this.qo,m:{k:'pong',t:m.t}});else if(m.k==='pong'){const r=(performance.now()-m.t)/1000;if(r>=0&&r<4){this.rs=this.rs.slice(-6).concat(r);this.rtt=[...this.rs].sort((a,b)=>a-b)[this.rs.length>>1];if(this.idle)this.onState()}}else this.on?.(m);return}
    if(!(e.n>0))return;this.emit({a:e.n});if(e.n<=this.ni)return;this.hold.set(e.n,m);
    while(this.hold.has(this.ni+1)){const x=this.hold.get(++this.ni);this.hold.delete(this.ni);this.on?.(x);if(!this.ok)return}
  },
  tick(){
    const now=performance.now();this.k=(this.k||0)+1;
    if(!this.ok){if(this.k%4===0){if(!this.host)this.emit({m:{k:'hi',v:V}});this.status()}return}
    const wait=Math.max(280,this.rtt*1600);for(const[n,x]of this.pend)if(now-x.t>wait){x.t=now;this.emit({n,m:x.m})}
    if(this.k%4===0)this.send({k:'ping',t:now});if(now-this.seen>(this.idle?90000:14000))this.drop();
  },
  drop(){const was=this.ok;this.close();this.say('Collegamento interrotto. Create una nuova partita.',1);if(was)this.on?.({k:'lost'})},
  close(){clearInterval(this.beat);for(const b of this.br)b.close();this.br=[];const p=this.peer,c=this.conn;this.peer=this.conn=null;this.p2p=this.sig=this.ok=this.busy=false;this.code='';this.tries=0;this.remote=null;try{c?.close()}catch(e){}try{p?.destroy()}catch(e){}}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden||!Net.busy)return;Net.seen=performance.now();for(const b of Net.br)if(!b.up||b.ws?.readyState!==1){const w=b.ws;b.ws=null;b.up=false;clearInterval(b.ka);clearTimeout(b.to);try{w?.close()}catch(e){}b.open()}});
}
