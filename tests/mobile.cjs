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
 await pg.goto('http://127.0.0.1:'+server.address().port+'/');await pg.evaluate(()=>document.fonts.ready);await snap('gallery');
 assert.equal(await pg.locator('article').count(),367);
 assert.deepEqual(await pg.evaluate(()=>[
  new Set(library.map(p=>p.id)).size,new Set(library.map(p=>p.title)).size,
  new Set(images).size,new Set(library.map(p=>p.type)).size,new Set(library.map(p=>p.scene)).size,new Set(library.map(p=>p.style)).size
 ]),[367,367,367,18,16,9]);
 assert(await pg.evaluate(async()=>{
  for(const pose of library){
   const img=new Image();img.src=photo(pose);await img.decode();
   if(!img.naturalWidth||!img.naturalHeight||find(pose.id)!==pose)return false;
   if(pose.anchor&&!(pose.anchor[2]>pose.anchor[1]&&pose.anchor.every(x=>x>0&&x<1)))return false
  }
  return true
 }));
 await clk('filters');await snap('filters');await clk('filter:type:Wedding');
 await pg.locator('[data-key="scene"] summary').click();await clk('filter:scene:Garden');
 await pg.locator('[data-key="style"] summary').click();await clk('filter:style:Romantic');
 await clk('apply');assert(await pg.locator('article').count()>0);
 assert(await pg.evaluate(()=>results().every(p=>p.scene==='Garden'&&p.type==='Wedding'&&p.style==='Romantic')));
 await snap('wedding');await clk('tab:Explore');await clk('search');
 await pg.fill('#q','sari');assert(await pg.locator('article').count()>=1);
 await clk('search');await clk('open:63');await clk('camera');await pg.waitForSelector('.shutter:enabled');
 await clk('picker');await pg.fill('.guideSearch input','Disco step');await snap('search');
 assert.equal(await pg.locator('.picks button').count(),1);
 await clk('pick:366');await pg.waitForSelector('.guide:visible');
 assert(await pg.evaluate(()=>current.id===366&&$('.guide').src===photo(current)));
 await clk('back');await clk('home');
 console.log('All guides decoded, combinations filtered and camera search passed');
 await clk('fav:0');await clk('tab:Favorites');assert.equal(await pg.locator('article').count(),1);
 assert.deepEqual((await pg.locator('nav button').allTextContents()).map(t=>t.trim()),['Explore','Camera','Favorites']);
 await pg.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await pg.evaluate(()=>localStorage.setItem('posekaro.saved','[0,366,1700000000000]'));
 await ctx.setOffline(true);await pg.reload();await clk('tab:Favorites');
 assert.equal(await pg.locator('article').count(),2);
 await clk('fav:366');
 await clk('open:0');await clk('camera');await pg.waitForSelector('.shutter:enabled');
 await clk('picker');assert.equal(await pg.locator('[data-a="pickgroup:My poses"]').count(),0);
 await clk('pickgroup:Favorites');await clk('pick:0');await clk('take');await clk('recent');
 await clk('back');await clk('picker');
 const [chooser]=await Promise.all([pg.waitForEvent('filechooser'),clk('import')]);
 await chooser.setFiles('web/icon-192.png');await pg.waitForSelector('.guide.imported:visible');
 await clk('back');await clk('home');await clk('fav:0');await pg.waitForSelector('.empty');
 console.log('Built-in library, offline Favorites, camera, capture and temporary overlay passed');
 for(const [width,height] of [[320,568],[844,390],[768,1024],[1280,720]]){
  await pg.setViewportSize({width,height});await clk('tab:Favorites');await snap('favorites'+width);
  assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await clk('tab:Explore')
 }
 assert(!errs.length)
 }catch(error){console.error(error);process.exitCode=1}finally{if(b)await b.close();server.close()}
});
