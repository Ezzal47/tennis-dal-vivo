// Partita in due: collegamento diretto tra i telefoni (WebRTC, libreria PeerJS). Il servizio pubblico PeerJS serve solo a farli incontrare con un codice.
{
const V=1,ID='tdv-ez47-',CH='23456789';
const Net=window.Net={ok:false,host:false,rtt:.06,code:'',on:null,onState:()=>{},state:'',
  // dentro Claude i collegamenti diretti sono bloccati
  usable:()=>!!window.RTCPeerConnection&&!window.claude&&(()=>{try{return self===top}catch(e){return false}})(),
  say(t,err){this.state=t;this.err=!!err;this.onState()},
  async lib(){if(window.Peer)return;await new Promise((r,j)=>{const s=document.createElement('script');s.src='lib/peerjs.min.js';s.onload=r;s.onerror=()=>j(new Error('peerjs'));document.head.append(s)})},
  async create(){
    this.close();const me=this.gen=(this.gen||0)+1;this.host=true;this.say('Creo la partita');try{await this.lib()}catch(e){return this.say('Non riesco a caricare il collegamento. Controlla la connessione.',1)}if(me!==this.gen)return;
    const code=Array.from(crypto.getRandomValues(new Uint32Array(5)),n=>CH[n%8]).join(''),p=this.peer=new Peer(ID+code,window.PEER_OPTS||{});
    p.on('open',()=>{if(this.peer!==p)return;this.code=code;this.say('Dai questo codice all’altro giocatore')});
    p.on('connection',c=>{if(this.peer!==p)return;if(this.conn){c.on('open',()=>{c.send({k:'full'});setTimeout(()=>c.close(),300)});return}this.wire(c)});this.errs(p);
  },
  async join(code){
    code=(code||'').replace(/\D/g,'');if(code.length!==5)return this.say('Il codice ha 5 cifre.',1);
    this.close();const me=this.gen=(this.gen||0)+1;this.host=false;this.say('Mi collego');try{await this.lib()}catch(e){return this.say('Non riesco a caricare il collegamento. Controlla la connessione.',1)}if(me!==this.gen)return;
    const p=this.peer=new Peer(window.PEER_OPTS||{});this.errs(p);
    p.on('open',()=>{if(this.peer!==p)return;this.wire(p.connect(ID+code,{reliable:true}));this.wait=setTimeout(()=>{if(!this.ok&&this.peer===p){this.close();this.say('I due telefoni non riescono a collegarsi. Mettete entrambi sullo stesso Wi-Fi e riprovate.',1)}},20000)});
  },
  errs(p){
    p.on('error',e=>{if(this.peer!==p||this.ok)return;const t=e.type;if(t==='unavailable-id')return this.create();this.close();this.say(t==='peer-unavailable'?'Non trovo questa partita. Controlla il codice e che l’altro abbia il gioco aperto.':t==='browser-incompatible'?'Questo browser non permette il collegamento diretto.':'Il servizio di collegamento non risponde. Riprova tra poco.',1)});
    p.on('disconnected',()=>{if(this.peer===p&&!p.destroyed&&!this.ok)setTimeout(()=>{try{if(this.peer===p&&p.disconnected&&!p.destroyed)p.reconnect()}catch(e){}},800)});
  },
  wire(c){
    this.conn=c;const up=()=>{if(this.conn!==c)return;this.seen=performance.now();c.send({k:'hi',v:V})};c.open?up():c.on('open',up);
    c.on('data',m=>{if(this.conn!==c||!m||typeof m!=='object')return;this.seen=performance.now();
      if(m.k==='hi'){if(m.v!==V){this.close();return this.say('Le due versioni del gioco sono diverse: ricaricate la pagina su entrambi i telefoni.',1)}clearTimeout(this.wait);this.ok=true;this.say('Collegati!');this.beat=setInterval(()=>this.tick(),1000);this.tick();this.on?.({k:'open'})}
      else if(m.k==='full'){this.close();this.say('La partita è già completa.',1)}
      else if(m.k==='ping')this.send({k:'pong',t:m.t});
      else if(m.k==='pong'){const r=(performance.now()-m.t)/1000;if(r>=0&&r<3){this.rs=(this.rs||[]).slice(-6).concat(r);this.rtt=[...this.rs].sort((a,b)=>a-b)[this.rs.length>>1];this.onState()}}
      else if(this.ok)this.on?.(m)});
    const lost=()=>{if(this.conn===c)this.drop()};c.on('close',lost);c.on('error',lost);
  },
  tick(){this.send({k:'ping',t:performance.now()});const q=performance.now()-this.seen;if(q>(this.idle?90000:9000))this.drop()},
  drop(){const was=this.ok;this.close();this.say('Collegamento interrotto. Create una nuova partita.',1);if(was)this.on?.({k:'lost'})},
  send(m){try{if(this.conn?.open)this.conn.send(m)}catch(e){}},
  close(){clearInterval(this.beat);clearTimeout(this.wait);const p=this.peer,c=this.conn;this.peer=this.conn=null;this.ok=false;this.code='';this.rs=[];try{c?.close()}catch(e){}try{p?.destroy()}catch(e){}}
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden){Net.seen=performance.now();const p=Net.peer;if(p&&!Net.ok&&p.disconnected&&!p.destroyed)try{p.reconnect()}catch(e){}}});
}
