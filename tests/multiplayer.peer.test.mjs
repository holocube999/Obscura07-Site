import test from 'node:test';import assert from 'node:assert/strict';import {validate,matches,link,read} from '../multiplayer/peer.mjs';
const a={v:1,id:'a'.repeat(32),game:'jswarmup',type:'offer',sdp:'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n'};
test('round trip and same session',()=>{const base='https://example.org/multiplayer/';assert.deepEqual(read(base,link(base,a)),a);assert(matches(a,{...a,type:'answer'}));assert(!matches(a,{...a,type:'answer',game:'generic'}));});
test('reject malformed and foreign',()=>{assert.throws(()=>validate({...a,id:'bad'}));assert.throws(()=>validate({...a,sdp:'v=0\r\n'}));assert.throws(()=>read('https://example.org/multiplayer/','https://evil.example/multiplayer/#p2p=x'));});
