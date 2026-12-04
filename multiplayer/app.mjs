import {Peer,link,read} from './peer.mjs';
const $=id=>document.getElementById(id),base=new URL('./',location.href);
let peer=null,role='',pending=null,out='',busy=false,timer=0,bus=null,ping=0;
try{bus=new BroadcastChannel('obscura-p2p-v1');}catch{}
const status=x=>$('status').textContent=x;
function reset(){clearTimeout(timer);const old=peer;peer=null;old?.close();role='';pending=null;out='';$('out').hidden=$('incoming').hidden=$('test').hidden=true;$('game').disabled=$('invite').disabled=false;status('Pronto.');}
function wait(){clearTimeout(timer);timer=setTimeout(()=>{if(peer&&!peer.connected)status('Connessione non aperta: senza STUN/TURN alcune reti non sono raggiungibili.');},30000);}
function bind(p){peer=p;$('game').disabled=$('invite').disabled=true;p.addEventListener('state',e=>{if(peer!==p)return;$('test').hidden=!p.connected;if(p.connected){clearTimeout(timer);status('Connesso: canale dati aperto.');}else status('Rete: '+e.detail);});p.addEventListener('data',e=>{if(peer!==p||typeof e.detail!=='string'||e.detail.length>2048)return;if(e.detail.startsWith('PING:')){try{p.send('PONG:'+e.detail.slice(5));}catch{}}else if(e.detail.startsWith('PONG:')&&e.detail.slice(5)===String(ping))$('latency').textContent=Math.round(performance.now()-ping)+' ms';});}
function output(p){out=link(base,p);$('out').hidden=false;$('share').textContent=p.type==='offer'?'Condividi invito':'Condividi conferma';$('link').value=out;}
async function run(fn){if(busy)return;busy=true;try{await fn();}catch(e){status(e.message||String(e));}finally{busy=false;}}
async function confirm(p){if(!peer||role!=='host')throw Error('Incolla la conferma nella scheda che ha creato l’invito.');await peer.confirm(p);if(!peer.connected)status('Conferma ricevuta, collegamento in corso…');wait();}
async function receive(p){if(p.type==='answer'&&peer&&role==='host')return confirm(p);if(peer)throw Error('Chiudi la sessione corrente prima di accettare un nuovo invito.');pending=p;$('incoming').hidden=false;$('accept').textContent=p.type==='offer'?'Accetta invito':'Inoltra alla scheda host';status(p.type==='offer'?'Invito ricevuto per '+p.game:'Conferma ricevuta: lascia aperta la scheda host originale.');}
$('invite').onclick=()=>run(async()=>{if(peer)return;role='host';bind(new Peer($('game').value));try{status('Preparazione invito…');output(await peer.invite());status('Invia il link e lascia aperta questa scheda.');}catch(e){reset();throw e;}});
$('open').onclick=()=>run(()=>receive(read(base,$('paste').value)));
$('accept').onclick=()=>run(async()=>{if(!pending)return;if(pending.type==='answer'){if(!bus)throw Error('Incolla la conferma nella scheda host.');bus.postMessage(pending);status('Conferma inoltrata. Controlla la scheda host.');return;}const p=pending;role='guest';bind(new Peer(p.game));try{output(await peer.accept(p));$('incoming').hidden=true;status('Condividi la conferma e lascia aperta questa scheda.');wait();}catch(e){reset();throw e;}});
if(bus)bus.onmessage=e=>{if(role==='host'&&peer?.offer?.id===e.data?.id)void run(()=>confirm(e.data));};
$('share').onclick=()=>run(async()=>{if(navigator.share){try{await navigator.share({title:'Obscura P2P',url:out});return;}catch(e){if(e.name==='AbortError')return;}}try{await navigator.clipboard.writeText(out);status('Link copiato.');}catch{$('link').hidden=false;$('link').select();status('Copia il link selezionato.');}});
$('show').onclick=()=>{$('link').hidden=!$('link').hidden;};$('close').onclick=()=>{if(!busy)reset();};$('ping').onclick=()=>run(()=>{ping=performance.now();peer.send('PING:'+ping);$('latency').textContent='…';});
window.addEventListener('pagehide',()=>{peer?.close();bus?.close();});
if(location.hash)void run(()=>receive(read(base,location.href)));
