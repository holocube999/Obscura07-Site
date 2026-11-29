// Static WebRTC transport; no backend, external ICE server or telemetry.
export function validate(p){
 if(!p||p.v!==1||typeof p.id!=='string'||!/^[a-f0-9]{32}$/.test(p.id)||typeof p.game!=='string'||!/^[a-z0-9][a-z0-9-]{0,47}$/.test(p.game)||!['offer','answer'].includes(p.type)||typeof p.sdp!=='string'||p.sdp.length>40000||!/^v=0\r?\n/.test(p.sdp)||!/^m=application\s/m.test(p.sdp))throw Error('Invito non valido');
 return {v:1,id:p.id,game:p.game,type:p.type,sdp:p.sdp};
}
export const matches=(a,b)=>a.type==='offer'&&b.type==='answer'&&a.id===b.id&&a.game===b.game;
export function link(base,p){const u=new URL(base);u.search='';u.hash='p2p='+encodeURIComponent(JSON.stringify(validate(p)));return u.href;}
export function read(base,s){if(typeof s!=='string'||s.length>200000)throw Error('Link non valido');const b=new URL(base),u=new URL(s,b);if(u.origin!==b.origin||u.pathname!==b.pathname||!u.hash.startsWith('#p2p='))throw Error('Link Obscura non valido');return validate(JSON.parse(decodeURIComponent(u.hash.slice(5))));}
function gather(pc){return new Promise((resolve,reject)=>{let timer;const clean=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);};const check=()=>{if(pc.iceGatheringState!=='complete')return;clean();const d=pc.localDescription;if(!d||!/^a=candidate:/m.test(d.sdp))reject(Error('Nessun candidato ICE'));else resolve({type:d.type,sdp:d.sdp});};pc.addEventListener('icegatheringstatechange',check);timer=setTimeout(()=>{clean();reject(Error('Raccolta ICE scaduta'));},15000);check();});}
export class Peer extends EventTarget{
 constructor(game){super();if(!/^[a-z0-9][a-z0-9-]{0,47}$/.test(game))throw Error('Gioco non valido');this.game=game;this.pc=new RTCPeerConnection({iceServers:[]});this.pc.onconnectionstatechange=()=>this.emit('state',this.pc.connectionState);this.pc.ondatachannel=e=>{if(this.channel||e.channel.label!=='obscura-v1')e.channel.close();else this.bind(e.channel);};}
 emit(n,d){this.dispatchEvent(new CustomEvent(n,{detail:d}));}
 bind(c){this.channel=c;c.binaryType='arraybuffer';c.onopen=()=>this.emit('state','open');c.onclose=()=>this.emit('state','closed');c.onerror=()=>this.emit('state','failed');c.onmessage=e=>this.emit('data',e.data);}
 async invite(){if(this.offer||this.channel)throw Error('Sessione già avviata');this.bind(this.pc.createDataChannel('obscura-v1'));await this.pc.setLocalDescription(await this.pc.createOffer());this.offer=validate({v:1,id:Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join(''),game:this.game,...await gather(this.pc)});return this.offer;}
 async accept(p){p=validate(p);if(this.offer||this.channel||p.type!=='offer'||p.game!==this.game)throw Error('Invito incompatibile');this.offer=p;await this.pc.setRemoteDescription({type:'offer',sdp:p.sdp});await this.pc.setLocalDescription(await this.pc.createAnswer());return validate({v:1,id:p.id,game:p.game,...await gather(this.pc)});}
 async confirm(p){p=validate(p);if(!this.offer||!matches(this.offer,p)||this.pc.signalingState!=='have-local-offer')throw Error('Conferma non appartenente alla sessione');await this.pc.setRemoteDescription({type:'answer',sdp:p.sdp});}
 get connected(){return this.channel?.readyState==='open';}
 send(data){if(!this.connected||this.channel.bufferedAmount>262144)throw Error('Canale non disponibile');this.channel.send(data);}
 close(){this.channel?.close();this.pc.close();}
}
