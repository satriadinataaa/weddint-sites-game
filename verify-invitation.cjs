// Run against the local app with Chrome in an isolated headless profile.
const {spawn} = require('node:child_process');
const {mkdtempSync} = require('node:fs');
const {join} = require('node:path');
const {tmpdir} = require('node:os');
const assert = require('node:assert/strict');
const profile=mkdtempSync(join(tmpdir(),'album-check-'));
const browser = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new','--disable-gpu','--no-first-run','--disable-background-networking',
  '--remote-debugging-port=0','--user-data-dir='+profile
], {stdio:'ignore',windowsHide:true});
const pending=new Map();
let socket,seq=0,session;
async function connect() {
  const fs=require('node:fs');
  const file=join(profile,'DevToolsActivePort');
  for(let i=0;i<120 && !fs.existsSync(file);i++) await new Promise(r=>setTimeout(r,100));
  const [port,path]=fs.readFileSync(file,'utf8').trim().split(/\r?\n/);
  socket=new WebSocket('ws://127.0.0.1:'+port+path);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject});
  socket.onmessage=event=>{
    const msg=JSON.parse(event.data);
    pending.get(msg.id)?.(msg);
    pending.delete(msg.id);
  };
}
function call(method,params={},sessionId) {
  const id=++seq;
  return new Promise((resolve,reject)=>{
    pending.set(id,msg=>msg.error ? reject(Error(msg.error.message)) : resolve(msg.result));
    if(method !== "Runtime.evaluate") console.log(method); socket.send(JSON.stringify({id,method,params,sessionId}));
  });
}
async function evaluate(expression) {
  const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},session);
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception.description);
  return result.result.value;
}
async function until(expression) {
  for (let i=0;i<100;i++) {
    if (await evaluate(expression)) return;
    await new Promise(r=>setTimeout(r,50));
  }
  throw Error('Timed out: '+expression);
}
async function verify() {
  const {targetId}=await call('Target.createTarget',{url:'about:blank'});
  session=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true},session);
  await call('Network.enable',{},session); await call('Network.setBlockedURLs',{urls:['https://images.unsplash.com/*']},session); await call('Page.navigate',{url:'http://localhost:3000'},session);
  await until("document.querySelector('#openInvitation')?.disabled === false");
  await until("document.querySelector('#welcomeFilm').currentTime > .2");
  assert.deepEqual(await evaluate("[welcomeFilm.videoWidth,welcomeFilm.videoHeight]"),[1080,1920]);
  assert.ok(await evaluate("document.querySelector('#welcomeFilm').currentSrc.includes('welcome-portrait.mp4')"));
  assert.ok(await evaluate("document.querySelector('#welcomeFilm').clientHeight === innerHeight && document.querySelector('#welcomeFilm').clientWidth === innerWidth"));
  assert.ok(await evaluate("document.querySelector('#albumShell').hidden"));
  await evaluate("document.querySelector('#enterAlbum').click()");
  assert.ok(await evaluate("document.querySelector('#welcome').getAnimations().length > 0 && document.querySelector('#albumShell').inert"));
  await until("document.querySelector('#welcome').hidden");
  assert.ok(await evaluate("document.querySelector('#welcomeFilm').paused && document.querySelector('#welcome').hidden"));
  const headerGeometry = () => evaluate(`['.plate','.plate-frame','.plate-caption','.sun','.palace','.couple','.woven'].map(selector => {
    const {x,y,width,height} = document.querySelector(selector).getBoundingClientRect();
    return [x + scrollX,y + scrollY,width,height].map(Math.round);
  })`);
  const coverHeader = await headerGeometry();
  await evaluate("document.querySelector('#openInvitation').click()");
  await until("!document.querySelector('#letter').hidden");
  if (await evaluate("document.querySelector('#next').hash === '#story'")) {
    await evaluate("document.querySelector('#next').click()");
    await until("!document.querySelector('#story').hidden");
    assert.equal(await evaluate("document.querySelector('#next').hash"), '#songket');
    assert.ok(await evaluate("document.querySelector('.paper').getAnimations().some(a=>a.effect.getKeyframes().some(k=>k.transform?.includes('rotateY')))"));
    await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]},session);
    await evaluate("document.querySelector('#prev').click()");
    await until("!document.querySelector('#letter').hidden");
    assert.equal(await evaluate("document.querySelector('.paper').getAnimations().length"),0);
    await call('Emulation.setEmulatedMedia',{features:[]},session);
  }
  let pages=0;
  while (!await evaluate("!document.querySelector('#collection').hidden")) {
    assert.deepEqual(await headerGeometry(),coverHeader);
    assert.equal(await evaluate("document.querySelectorAll('.leaf:not([hidden])').length"),1);
    assert.ok(await evaluate("document.documentElement.scrollWidth<=window.innerWidth"));
    if (await evaluate("!document.querySelector('#songket').hidden")) {
      const tiles=()=>evaluate("Array.from(document.querySelectorAll('#tiles button')).map(b=>b.textContent)");
      const flip=i=>evaluate("document.querySelectorAll('#tiles button')["+i+"].click()");
      const pairs=new Map();
      for(let i=0;i<6;i+=2) {
        await flip(i); await flip(i+1);
        const values=await tiles();
        for(const j of [i,i+1]) pairs.set(values[j],[...(pairs.get(values[j])||[]),j]);
        await new Promise(r=>setTimeout(r,950));
      }
      for(const pair of pairs.values()) for(const index of pair) await flip(index);
      assert.equal(await evaluate("document.querySelectorAll('#tiles .matched').length"),6);
      assert.ok(await evaluate("document.querySelector('#motifAward').open"));
      await evaluate("document.querySelector('#motifAward button').click()");
      assert.equal(await evaluate("document.querySelector('#motifAward').open"),false);
    }
    if (await evaluate("!document.querySelector('#jalinan').hidden")) {
      const visited = () => evaluate("document.querySelectorAll('#pathCells .used').length");
      const select = id => evaluate("document.querySelectorAll('#pathCells button')["+id+"].click()");
      await select(0);
      assert.equal(await visited(),1);
      await select(19);
      await evaluate("document.querySelector('#undoPath').click()");
      assert.equal(await visited(),1);
      for (const id of [19,14,9,4,3,2,1,0,5,10,15,20,21,22,23,18,13,8,7,6,11,16,17,12]) await select(id);
      assert.equal(await visited(),25);
      assert.ok(await evaluate("document.querySelector('#pathBoard').classList.contains('reunited') && memory.stamps.includes('jalinan')"));
      await until("document.querySelector('#pathAward').open");
      assert.ok(await evaluate("document.querySelector('.reunion-portrait img').naturalWidth > 0"));
      assert.equal(await evaluate("document.querySelector('#pathAwardTitle').textContent"),'Selamat!');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.reunion-heart')).animationName"),'heart-bloom');
      await evaluate("document.querySelector('#pathAward button').click()");
      await until("!document.querySelector('#pathAward').open");
      await evaluate("document.querySelector('#resetPath').click()");
      assert.equal(await visited(),1);
    }
    if (await evaluate("!document.querySelector('#gallery').hidden && !!document.querySelector('#photos button')")) {
      await evaluate("document.querySelector('#photos button').click()");
      assert.equal(await evaluate("document.querySelector('#preview').open"),true);
      await evaluate("document.querySelector('#closePhoto').click()");
    }
    console.log("Checking",await evaluate("location.hash")); const before=await evaluate('location.hash');
    await evaluate("document.querySelector('#next').click()");
    await until('location.hash!=='+JSON.stringify(before)+' && document.querySelector(".leaf:not([hidden])").id===location.hash.slice(1)');
    assert.ok(++pages<100);
  }
  assert.deepEqual(await headerGeometry(),coverHeader);
  const count=await evaluate("document.querySelector('#stampCount').textContent");
  await call('Page.reload',{},session);
  await until("document.querySelector('#openInvitation')?.disabled === false && document.querySelector('#albumShell').hidden");
  await evaluate("document.querySelector('#enterAlbum').click()");
  await until("!document.querySelector('#collection')?.hidden && !!document.querySelector('#stampCount')?.textContent");
  assert.equal(await evaluate("document.querySelector('#stampCount').textContent"),count);
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false},session);
  await call('Page.reload',{},session);
  await until("document.querySelector('#welcomeFilm')?.currentTime > .2");
  assert.ok(await evaluate("document.querySelector('#welcomeFilm').currentSrc.endsWith('/welcome.mp4') && document.querySelector('#welcomeFilm').clientWidth === innerWidth"));
  assert.deepEqual(await evaluate("[welcomeFilm.videoWidth,welcomeFilm.videoHeight]"),[1920,1080]);
  console.log('PASS: one visible leaf, forward navigation, narrow layout, motif matching, photo viewer, persisted stamps.');
}
const timeout=setTimeout(()=>{browser.kill();console.error('Browser verification timed out');process.exit(1)},35000);
connect().then(verify).catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{clearTimeout(timeout);socket?.close();browser.kill()});


