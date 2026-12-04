import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const script=await readFile(new URL('../assets/embed-bridge.js',import.meta.url),'utf8');

test('embedded project navigation preserves the document, query, revision and back history',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();
  const origin='https://holocube999.github.io';
  const base=origin+'/Obscura07-Site/viewer/';
  // Serve both documents locally while retaining the two deployment origins.
  await page.route('https://nullgod.tech/**',route=>route.fulfill({contentType:'text/html',body:
   '<script>window.routes=[];addEventListener("message",e=>{if(e.origin===new URL(document.querySelector("iframe").src).origin&&e.source===frames[0])routes.push(e.data.route)})</script>'+
   '<iframe src="'+base+'?repo=RoboCop3-JS"></iframe>'}));
  await page.route(origin+'/**',route=>route.fulfill({contentType:'text/html',body:'<script>'+script+'</script>'}));
  await page.goto('https://nullgod.tech/');
  await page.waitForFunction(()=>window.routes.length===1);
  const frame=page.frames().find(f=>f.url().startsWith(base));
  await frame.evaluate(()=>{
   window.documentMarker=42;
   history.replaceState({view:1},'');
   history.pushState({view:2},'','?repo=RoboCop3-JS&path=app%2Findex.html');
   history.replaceState({view:3},'','?repo=RoboCop3-JS&path=app%2Findex.html#controls');
   try{history.pushState({},'','https://example.org/');throw Error('cross-origin push accepted')}
   catch(error){if(error.name!=='SecurityError')throw error}
   history.back();
  });
  await page.waitForFunction(()=>window.routes.length>=4);
  assert.deepEqual(await page.evaluate(()=>window.routes),[
   'viewer/?repo=RoboCop3-JS',
   'viewer/?repo=RoboCop3-JS&path=app%2Findex.html',
   'viewer/?repo=RoboCop3-JS&path=app%2Findex.html#controls',
   'viewer/?repo=RoboCop3-JS'
  ]);
  assert.equal(await frame.evaluate(()=>window.documentMarker),42);
 }finally{await browser.close()}
});
