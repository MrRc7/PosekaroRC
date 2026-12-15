const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs');
const server=http.createServer((req,res)=>{
 const file=req.url==='/'?'index.html':req.url.slice(1);
 if(!/^[\w.-]+$/.test(file)||!fs.existsSync('web/'+file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',{'html':'text/html','js':'text/javascript','css':'text/css','png':'image/png','woff2':'font/woff2','webmanifest':'application/manifest+json','wasm':'application/wasm'}[file.split('.').pop()]||'application/octet-stream');res.end(fs.readFileSync('web/'+file))
});
server.listen(0,'127.0.0.1',async()=>{
 let b;
 try{
 b=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const pg=await ctx.newPage();pg.setDefaultTimeout(6000);const errs=[];
 pg.on('console',m=>{if(process.env.DEBUG_MODEL)console.log(m.text().slice(0,500))});pg.on('pageerror',e=>{errs.push(e);console.error(e)});
 const clk=a=>pg.locator('[data-a="'+a+'"]:visible').first().click(),snap=async name=>{if(process.env.SCREENSHOTS)await pg.screenshot({path:process.env.SCREENSHOTS+'/'+name+'.png'})};
 const upload=async f=>{const [fc]=await Promise.all([pg.waitForEvent('filechooser'),clk('newPose')]);await fc.setFiles(f);await pg.waitForSelector('#poseName,.progress button',{timeout:24000})};
 await pg.goto('http://127.0.0.1:'+server.address().port+'/');await pg.evaluate(()=>document.fonts.ready);await snap('gallery');
 assert.equal(await pg.locator('article').count(),63);
 await clk('fav:0');await clk('tab:Favorites');assert.equal(await pg.locator('article').count(),1);
 await clk('tab:Create');await snap('create');await upload('web/icon-192.png');
 const msg=await pg.locator('.progress p').textContent();assert.match(msg,/No person|too small/);
 console.log('Gallery, favorites and no-person handling passed');
 if(process.env.POSE_TEST_IMAGE){
  await upload(process.env.POSE_TEST_IMAGE);await snap('draft');
  if(!await pg.locator('#poseName').count())throw Error(await pg.locator('.progress p').textContent());
  const name='My <pose> & "friends"';
  await pg.fill('#poseName',name);await clk('savePose');await pg.waitForSelector('.detail');
  assert.equal(await pg.locator('.copy h1').textContent(),name);
  const id=await pg.evaluate(()=>current.id);await clk('fav:'+id);await clk('home');await snap('mine');
  await pg.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await ctx.setOffline(true);await pg.reload();await pg.waitForSelector('[data-a="open:'+id+'"]');
  await clk('tab:Favorites');assert.equal(await pg.locator('article').count(),2);await snap('favorites');
  await clk('open:'+id);await clk('camera');await pg.waitForSelector('.shutter:enabled');await snap('camera');
  await clk('picker');await clk('pickgroup:My poses');await clk('pick:'+id);await clk('take');await clk('recent');await clk('back');await clk('back');
  pg.once('dialog',d=>d.accept());await clk('deletePose');await pg.waitForSelector('.shell');
  assert.equal(await pg.locator('article').count(),1);await pg.reload();await pg.waitForSelector('article');
  assert.equal(await pg.evaluate(async()=>(await poseStore()).length),0);
  console.log('Photo to outline, safe titles, persistent favorites, offline restore, camera, capture and delete passed')
 }
 for(const [width,height] of [[320,568],[844,390],[768,1024],[1280,720]]){
  await pg.setViewportSize({width,height});await clk('tab:Create');await snap('create'+width);
  assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await clk('tab:Explore')
 }
 assert(!errs.length)
 }catch(error){console.error(error);process.exitCode=1}finally{if(b)await b.close();server.close()}
});

