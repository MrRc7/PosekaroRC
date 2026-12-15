const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function navigation(){
 const item=(v,i,label=v)=>`<button data-a="tab:${v}" class="${tab===v?'selected':''}" ${tab===v?'aria-current="page"':''}>${icon(i)}${label}</button>`;
 return `<nav aria-label="Main">${item('Explore','layout-grid')}<button data-a="camera" class="snap" aria-label="Camera">${icon('camera')}<span>Camera</span></button>${item('Favorites','heart')}</nav>`
}
const $=q=>document.querySelector(q),app=$('#app'),sheet=$('#sheet');
const icon=name=>icons[name], find=id=>entries[+id];
// Reuse short image URLs across searches and the camera picker.
const guideURLs=new Map();
function photo(p){
 if(!guideURLs.has(p.id)){
  const bytes=Uint8Array.from(atob(images[p.id].split(',')[1]),c=>c.charCodeAt(0));
  guideURLs.set(p.id,URL.createObjectURL(new Blob([bytes],{type:'image/png'})))
 }
 return guideURLs.get(p.id)
}
let saved=[],tab='Explore',who='All poses',query='',search=false,filters={},draft={},scroll=0,mode='home',mirror=false,current=library[0],deck=library,timeout;
try{who=localStorage.getItem('posekaro.who')||localStorage.getItem('posefolk.who')||who;if(!['All poses','Women','Men','Kids','Pairs','Groups'].includes(who))who='All poses';saved=JSON.parse(localStorage.getItem('posekaro.saved')||localStorage.getItem('posefolk.saved')||'[]').filter(id=>Number.isSafeInteger(id)&&find(id))}catch{}
function notify(msg){clearTimeout(timeout);$('#toast').textContent=msg;$('#toast').className='shown';timeout=setTimeout(()=>$('#toast').className='',2200)}
function button(action,name,label,cls='round',extra=''){return `<button data-a="${action}" aria-label="${label}" title="${label}" class="${cls}" ${extra}>${icon(name)}</button>`}
function fav(p){let on=saved.includes(p.id);return button('fav:'+p.id,'heart',(on?'Remove from Favorites · ':'Add to Favorites · ')+escapeText(p.title),'fav'+(on?' liked':''),'aria-pressed="'+on+'"')}
const words=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const keywords=entries.map(p=>words([
 p.title,p.type,p.scene,p.style,p.position,p.alt,p.who,
 {Kids:'child children kid',Men:'male man',Women:'female woman',Pairs:'pair duo',Groups:'group trio'}[p.who],
 {Honeymoon:'couple vacation',Wedding:'couple bridal engagement',Work:'business professional corporate',Sports:'athletic fitness',Festive:'festival Indian',Dating:'profile portrait',Fitness:'workout active',Selfie:'phone'}[p.type],
 p.position==='Seated'?'sitting sit':'',
 ['Beach','Park','City','Garden','Mountains','Rooftop','Waterfront','Court'].includes(p.scene)?'outdoor':'indoor'
].join(' ')));
const matchesWords=(p,tokens)=>tokens.every(t=>keywords[p.id].some(word=>word.startsWith(t)));
function match(p,f=filters){
 return (who==='All poses'||who===p.who)&&Object.entries(f).every(([k,v])=>p[k]===v)&&matchesWords(p,words(query))
}
function results(f=filters){return (tab==='Favorites'?saved.map(find).filter(Boolean):library).filter(p=>match(p,f))}
function reset(){filters={};search=false;query='';who='All poses'}
function home(y=0){
 stop();custom='';mode='home';app.className='shell';
 app.innerHTML=`<div class="top"><div class="head">
 ${search?`<label class="search">${icon('search')}<input type="search" id="q" placeholder="Try beach, seated, candid…" aria-label="Search poses"></label><button data-a="search">Cancel</button>`:
 tab==='Explore'?`<div class="brand">${logo}PoseKaro</div>`:`<h1>Favorites</h1>`}
 <div class="tools">${!search?(shots.length?button('recent','images','Recent photos'):'')+button('search','search','Search'):''}<button class="round" aria-label="Filters" data-a="filters">${icon('sliders-horizontal')}${Object.keys(filters).length?'<i class="dot"></i>':''}</button></div></div>
 <div class="subjects chips">${['All poses','Women','Men','Kids','Pairs','Groups'].map(t=>`<button class="chip ${who===t?'on':''}" aria-pressed="${who===t}" data-a="who:${t}">${t}</button>`).join('')}</div>
 <div class="activeFilters">${Object.entries(filters).map(([k,v])=>`<button data-a="remove:${k}">${v} ${icon('x')}</button>`).join('')}</div>
 ${navigation()}</div><section id="results" aria-label="Poses"></section>`;
 if(search){$('#q').value=query;$('#q').oninput=e=>{query=e.target.value;grid();window.scrollTo(0,0)};$('#q').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}}
 grid();const active=$('.subjects .on');if(active)active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.clientWidth/2+active.clientWidth/2;window.scrollTo(0,y)
}
function grid(){
 const list=results(),empty=tab==='Favorites'&&!saved.length;
 const active=$('.subjects .on');
 if(active)active.innerHTML=who+' <span class="total">'+list.length+'</span>';
 if(!list.length){$('#results').innerHTML=`<div class="empty">${icon(empty?'heart':'search')}<h2>${empty?'No favorites yet':'No matching poses'}</h2><p>${empty?'Tap the heart on a pose to keep it here for your next shoot.':'Try another background or a broader search.'}</p><button class="primary" data-a="${empty?'tab:Explore':'reset'}">${empty?'Explore poses':'Clear all filters'}</button></div>`;return}
 const cards=list.map(p=>`<article class="card" style="--tone:${tone(p)}">
  <button class="open" data-a="open:${p.id}"><img loading="lazy" decoding="async" src="${photo(p)}" alt="${escapeText(p.alt)}"><span class="cap"><b>${escapeText(p.title)}</b><small>${p.scene} · ${p.style}</small></span></button>${fav(p)}</article>`);
 $('#results').innerHTML='<div class="grid">'+cards.join('')+'</div>'
}
const facets=[['type','Collection'],['scene','Background'],['style','Style'],['position','Position']].map(([key,name])=>[key,name,[...new Set(entries.map(p=>p[key]))].sort()]);
function filterSheet(){
 const count=results(draft).length;
 const expanded=sheet.open?$('#sheet details[open]')?.dataset.key:'type';
 const y=sheet.open?sheet.scrollTop:0;
 sheet.innerHTML=`<div class="between"><h2>Filters</h2>${button('close','x','Close filters')}</div>`+
 facets.map(([k,name,vals])=>{
  const rest={...draft};delete rest[k];
  const available=new Set(results(rest).map(p=>p[k]));
  return `<details name="filters" class="facet" data-key="${k}" ${expanded===k?'open':''}><summary>${name}<span>${draft[k]||'All'}</span>${icon('chevron-right')}</summary>
   <div class="chips">${vals.map(v=>`<button class="chip ${draft[k]===v?'on':''}" aria-pressed="${draft[k]===v}" ${available.has(v)||draft[k]===v?'':'disabled'} data-a="filter:${k}:${v}">${v}</button>`).join('')}</div></details>`
 }).join('')+
 `<div class="actions"><button class="pill" data-a="clear">Reset</button><button data-a="apply" class="primary" ${count?'':'disabled'}>${count?'Show '+count+(count===1?' pose':' poses'):'No matches'}</button></div>`;
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=y
}

const tone=p=>['#f7dfd2','#e9e5f7','#f5e8c5','#e0eadf','#f4dbe0','#dcebf1'][(p.id+Math.floor(p.id/6))%6];
function choose(p){current=p;mirror=false}
function changePose(n){
 choose(deck[(deck.indexOf(current)+deck.length+n)%deck.length]);
 if(mode==='camera'){guideType='Pose';resetGuide();paint()}else if(mode==='present')present();else detail()
}
function poseNav(){return `<div class="pager between">${button('prev','chevron-left','Previous pose','round',deck.length<2?'disabled':'')}<span>${deck.indexOf(current)+1} / ${deck.length}</span>${button('next','chevron-right','Next pose','round',deck.length<2?'disabled':'')}</div>`}
function swipe(el){let start;el.ontouchstart=e=>{start=e.touches[0]};el.ontouchend=e=>{const d=e.changedTouches[0].clientX-start.clientX;if(Math.abs(d)>45&&Math.abs(d)>Math.abs(e.changedTouches[0].clientY-start.clientY))changePose(d>0?-1:1)}}
function detail(){
 stop();mode='detail';const p=current;app.className='detail';
 app.innerHTML=`<div class="bar between">${button('home','arrow-left','Back to gallery')}${poseNav()}${fav(p)}</div>
 <div class="picture" style="background:${tone(p)}"><img src="${photo(p)}" class="${mirror?'flip':''}" alt="${escapeText(p.alt)}">
 <div class="float row">${button('mirror','flip-horizontal-2','Mirror pose','round glass '+(mirror?'on':''))}</div></div>
 <section class="copy"><h1>${escapeText(p.title)}</h1><p class="meta">${p.scene+" · "+p.style+" · "+p.position}</p>
 <div class="actions"><button class="pill" data-a="present">${icon('expand')} Full screen</button><button class="primary" data-a="camera">${icon('camera')} Try pose</button></div></section>`;
 swipe($('.picture'));window.scrollTo(0,0)
}
function present(){
 mode='present';app.className='show';app.innerHTML=`<div class="between">${button('detail','x','Close full screen')}${poseNav()}${button('mirror','flip-horizontal-2','Mirror pose')}</div>
 <img class="${mirror?'flip':''}" src="${photo(current)}" alt="${current.alt}">`;swipe($('.show img'))
}
function back(){
 $('#toast').className='';
 if(sheet.open)sheet.close();else if(mode==='present')detail();else if(mode==='review')closeReview();else if(mode==='camera'&&aligning)endAlign();else if(mode==='camera'&&tuning)tune(false);else if(mode==='camera'&&originMode==='detail')detail();else if(mode!=='home')home(scroll);else if(search){search=false;query='';home()}else if(tab!=='Explore'){tab='Explore';reset();home()}else return false;return true
}
window.addEventListener('resize',()=>{if(mode==='camera'){endAlign();frameLens()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.open)back();if(!sheet.open&&['detail','present'].includes(mode)&&e.key.startsWith('Arrow'))changePose(e.key==='ArrowLeft'?-1:1)});
sheet.onclick=e=>{if(e.target===sheet&&e.clientY<sheet.getBoundingClientRect().top)sheet.close()};

document.addEventListener('click',e=>{
 const btn=e.target.closest('button[data-a]');if(!btn)return;
 const [a,v,z]=btn.dataset.a.split(':');
 switch(a){
 case 'tab':tab=v;reset();home();break;
 case 'search':search=!search;query='';home();$('#q')?.focus();break;
 case 'who':who=v;try{localStorage.setItem('posekaro.who',who)}catch{}home();break;
 case 'filters':draft={...filters};filterSheet();break;
 case 'filter':if(draft[v]===z)delete draft[v];else draft[v]=z;filterSheet();break;
 case 'clear':draft={};filterSheet();break;
 case 'apply':filters={...draft};sheet.close();home();break;
 case 'close':sheet.close();break;
 case 'reset':reset();try{localStorage.setItem('posekaro.who','All poses')}catch{}home();break;
 case 'remove':delete filters[v];home();break;
 case 'fav':{
 const id=+v,on=saved.includes(id);saved=on?saved.filter(n=>n!==id):[id,...saved];
 try{localStorage.setItem('posekaro.saved',JSON.stringify(saved));notify(on?'Removed from Favorites':'Added to Favorites')}catch{notify('Changes last for this session only')}
 if(mode==='home'&&tab==='Favorites')grid();else btn.outerHTML=fav(find(id));break}
 case 'open':scroll=window.scrollY;deck=results();choose(find(v));detail();break;
 case 'home':home(scroll);break;
 
 
case 'prev':case 'next':changePose(a==='prev'?-1:1);break;
 case 'mirror':mirror=!mirror;if(mode==='camera'){pin=null;paint();if(sheet.open)settings()}else if(mode==='present')present();else detail();break;
 case 'present':present();break;
 case 'detail':detail();break;
 case 'camera':originMode=mode;custom='';guideType=mode==='home'?'Normal':'Pose';if(mode==='home'){scroll=window.scrollY;deck=results();if(!deck.length)deck=library;choose(deck[0])}resetGuide();camera();break;
 case 'back':back();break;
 case 'flip':front=!front;endAlign();start();break;
 case 'retry':start();break;
 case 'take':if(aligning)endAlign();else take();break;

 case 'settings':settings();break;
 case 'timer':timer=+v;settings();break;
 case 'ratio':aspect=+v;frameLens();settings();break;
 case 'grid':gridOn=!gridOn;paint();settings();break;
 case 'resetGuide':resetGuide();mirror=false;sheet.close();paint();break;
 case 'lock':locked=!locked;sheet.close();paint();break;
 case 'tune':sheet.close();tune(!tuning);break;
 case 'track':adjust=v;updateRange();break;
 case 'fit':if(aligning)endAlign();else fit();break;
 case 'manual':sheet.close();manual();break;
 case 'normal':sheet.close();guideType='Normal';resetGuide();paint();break;
 case 'import':sheet.close();pickFile();break;
 case 'picker':chooseSheet();break;
 case 'pick':deck=sheet.activeList;choose(find(v));guideType='Pose';sheet.close();resetGuide();paint();break;
 case 'pickgroup':chooseSheet(v);break;
 case 'recent':$('#toast').className='';review(0);break;
 case 'switchShot':review(+v);break;
 case 'save':savePhoto(shots[shotIndex]);break;
 case 'deleteShot':if(confirm('Remove this shot from the session?')){shots.splice(shotIndex,1);if(shots.length)review(Math.min(shotIndex,shots.length-1));else closeReview()}break;
 }
});
let stream=null,epoch=0,originMode='home',front=false,custom='',timer=0,clockId=0;
let guideType='Pose',aspect=0,adjust='Size',dx=0,dy=0,zoom=1,angle=0,alpha=.85;
let gridOn=false,locked=false,tuning=false,aligning=false,serial=0,shotIndex=0,returnTo='camera',pin=null;
const ratios=[['Full',0],['9:16',9/16],['4:5',.8],['1:1',1]],shots=[];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function stop(){cancelTimer();serial++;epoch++;stream?.getTracks().forEach(t=>t.stop());stream=null}
function resetGuide(){dx=dy=angle=0;zoom=1;alpha=guideType==='Overlay'?.45:.85;adjust='Size';locked=false;tuning=false;pin=null}
function camera(){
 mode='camera';aligning=tuning=false;app.className='cam';
 app.innerHTML=`<div class="stage"><div class="lens"><video autoplay playsinline muted></video><canvas hidden id="freeze"></canvas><img class="guide" draggable="false" alt=""><span id="countdown"></span><span class="point" hidden></span><div class="msg" hidden role="status"></div></div></div>
 <div class="camtop between">${button('back','x','Close camera')}<button class="fit" data-a="fit"></button>${button('settings','sliders-horizontal','Camera settings')}</div>
 <div class="statusLine" role="status" hidden></div>
 <div class="toolbar"><button data-a="picker" aria-label="Choose a pose or photo overlay" class="picker">${icon('person-standing')}<span>Poses</span></button><button disabled class="shutter" aria-label="Take photo" data-a="take"></button>${button('flip','switch-camera','Switch camera')}</div>
 <button id="latest" hidden data-a="recent"></button>
 <div class="tuning" hidden><div class="row">${['Size','Opacity'].map(v=>`<button data-a="track:${v}">${v}</button>`).join('')}<output></output>${button('tune','check','Done')}</div>
 <input type="range" id="guideRange"></div>`;
 $('#guideRange').oninput=e=>{const value=+e.target.value/100;if(adjust==='Size')scaleAround(value,pin?.x??dx,pin?.y??dy);else alpha=value;transformGuide()};
 thumb();paint();gesture($('.lens'));start();
}
function thumb(){
 const b=$('#latest');b.hidden=!shots.length;
 if(shots.length){b.innerHTML=`<img src="${shots[0]}" alt="">`;b.setAttribute('aria-label','Review '+shots.length+' photos')}
}
function review(i){
 if(mode!=='review'){returnTo=mode;if(mode==='home')scroll=window.scrollY}
 stop();shotIndex=i;mode='review';app.className='review';app.innerHTML=`<div class="between">${button('back','x','Close photo review')}<span>${i+1} / ${shots.length}</span>${button('deleteShot','trash-2','Remove shot')}</div>
 <img src="${shots[i]}" alt="Photo ${i+1}"><div class="filmstrip">${shots.map((s,j)=>`<button data-a="switchShot:${j}" aria-pressed="${i===j}"><img src="${s}" alt="Photo ${j+1}"></button>`).join('')}</div>
 <button class="primary" data-a="save">${icon('download')} Save photo</button>`;
 $('.filmstrip [aria-pressed=true]').scrollIntoView({block:'nearest',inline:'center'})
}
function closeReview(){if(returnTo==='camera')camera();else home(scroll)}
function settings(){
 $('#toast').className='';
 endAlign();tune(false);cancelTimer();
 const chip=(a,title,on)=>`<button class="chip ${on?'on':''}" aria-pressed="${on}" data-a="${a}">${title}</button>`;
 sheet.innerHTML=`<div class="between"><h2>Camera</h2>${button('close','x','Close settings')}</div>
 ${guideType==='Normal'?'':`<section class="optionGroup"><b>Guide</b><div class="chips">${chip('tune','Size & opacity',false)}${chip('mirror','Mirror',mirror)}${chip('lock',locked?'Unlock':'Lock',locked)}${chip('manual','Fit manually',false)}${chip('resetGuide','Reset',false)}</div></section>`}
 <section class="optionGroup"><b>Frame</b><div class="chips">${ratios.map(([label],i)=>chip('ratio:'+i,label,aspect===i)).join('')}</div></section>
 <section class="optionGroup"><b>Timer</b><div class="chips">${[0,3,10].map(t=>chip('timer:'+t,t?t+' sec':'Off',t===timer)).join('')}${chip('grid',icon('grid-3x3')+' Grid',gridOn)}</div></section>
 <button class="primary wide" data-a="close">Done</button>`;
 if(!sheet.open)sheet.showModal()
}
function tune(on){
 tuning=on;$('.tuning').hidden=!on;if(on){locked=false;adjust='Size';updateRange()}paint()
}
function updateRange(){
 let size=adjust==='Size',el=$('#guideRange');if(!el)return;
 el.min=size?8:0;el.max=size?500:100;el.setAttribute('aria-label',adjust);
 el.value=Math.round((size?zoom:alpha)*100);$('.tuning output').textContent=el.value+'%';
 document.querySelectorAll('[data-a^="track:"]').forEach(b=>b.setAttribute('aria-pressed',b.textContent===adjust))
}
function frameLens(){
 const s=$('.stage'),box=$('.lens');if(!s)return;
 let r=ratios[aspect][1],w=s.clientWidth,h=s.clientHeight;
 if(w>h&&r)r=1/r;
 const bw=box.clientWidth,bh=box.clientHeight;
 box.style.width=(r?Math.min(w,h*r):w)+'px';box.style.height=(r?Math.min(h,w/r):h)+'px';
 if(bw&&bh&&(bw!==box.clientWidth||bh!==box.clientHeight)){dx*=box.clientWidth/bw;dy*=box.clientHeight/bh;pin=null}
 transformGuide()
}
function paint(){
 if(mode!=='camera')return;
 const imp=guideType==='Overlay',off=guideType==='Normal',im=$('.guide');
 im.hidden=off||aligning;
 const url=imp?custom:photo(current);
 if(im.getAttribute('src')!==url){im.onload=()=>{if(mode==='camera')transformGuide()};im.src=url}
 im.className='guide'+(imp?' imported':'');
 $('.lens').classList.toggle('lines',gridOn&&!aligning);
 const fit=$('.fit');fit.hidden=off&&!timer;
 fit.dataset.a=off?'settings':locked?'lock':'fit';
 fit.innerHTML=aligning?'Cancel':off?icon('timer')+' '+timer+'s':locked?icon('lock')+' Locked':icon('scan')+' Fit guide';
 const s=$('.statusLine');s.hidden=!(timer&&!off&&!aligning);s.textContent=timer+'s timer';
 $('#latest').hidden=aligning||!shots.length||tuning;
 frameLens()
}
function bounds(){
 const im=$('.guide'),l=$('.lens'),w=l.clientWidth,h=l.clientHeight,iw=im.naturalWidth||1,ih=im.naturalHeight||1;
 const k=guideType==='Overlay'?Math.min(w/iw,h/ih):Math.min(w*.9/iw,Math.max(1,h-20)*.91/ih);
 return {w,h,gw:k*iw,gh:k*ih,cy:guideType==='Overlay'?0:-5}
}
function transformGuide(){
 const el=$('.guide');if(!el||!el.naturalWidth)return;
 const {w,h,gw,gh,cy}=bounds();
 const xlim=w*.49+Math.max(0,gw*zoom-w)*.44,ylim=h*.49+Math.max(0,gh*zoom-h)*.44;
 dx=clamp(dx,-xlim,xlim);dy=clamp(dy,-ylim-cy,ylim-cy);
 el.style.width=gw+'px';el.style.height=gh+'px';
 el.style.transform=`translate(-50%,-50%) translate(${dx}px,${dy+cy}px) rotate(${angle}deg) scale(${mirror?-zoom:zoom},${zoom})`;
 el.style.opacity=alpha;if(tuning)updateRange()
}
function scaleAround(value,x,y){const next=clamp(value,.08,5),factor=next/zoom;dx=x+(dx-x)*factor;dy=y+(dy-y)*factor;zoom=next}
function gesture(l){
 const pts=new Map();let initial;
 const measure=()=>{const [a,b=a]=Array.from(pts.values()),rect=l.getBoundingClientRect();return {x:(a.x+b.x)/2-rect.left-rect.width/2,y:(a.y+b.y)/2-rect.top-rect.height/2-bounds().cy,d:Math.hypot(a.x-b.x,a.y-b.y),r:Math.atan2(b.y-a.y,b.x-a.x)}};
 const seed=()=>{initial=pts.size?{...measure(),dx,dy,zoom,angle,turn:false}:null};
 l.onpointerdown=e=>{
 if(e.target.closest('.msg')||guideType==='Normal'||locked||pts.size>=2)return;
 if(aligning){if(aligning==='manual')markPoint(e);return}
 l.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});seed()
 };
 l.onpointermove=e=>{
 if(!pts.has(e.pointerId)||locked||aligning)return;
 pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 let a=initial,b=measure(),delta=0;
 if(a.d>8&&b.d>8){zoom=clamp(a.zoom*b.d/a.d,.08,5);delta=((b.r-a.r)*180/Math.PI+540)%360-180;
 if(!a.turn&&Math.abs(delta)>5)a.turn=Math.sign(delta)*5;delta=a.turn?delta-a.turn:0;angle=(a.angle+delta+540)%360-180}
 const k=zoom/a.zoom,t=delta*Math.PI/180;
 const x=a.dx-a.x,y=a.dy-a.y;dx=b.x+k*(x*Math.cos(t)-y*Math.sin(t));dy=b.y+k*(x*Math.sin(t)+y*Math.cos(t));pin=null;transformGuide()
 };
 l.onpointerup=l.onpointercancel=l.onlostpointercapture=e=>{if(!pts.delete(e.pointerId))return;seed();if(pts.size)return;if(Math.abs(dx)<5)dx=0;if(Math.abs(dy)<5)dy=0;if(Math.abs(angle)<4)angle=0;transformGuide()};
 l.onwheel=e=>{if(guideType==='Normal'||locked||aligning)return;e.preventDefault();scaleAround(zoom*Math.exp(-e.deltaY*.002),0,0);transformGuide()}
}
function pickFile(){
 cancelTimer();const pick=document.createElement('input');pick.type='file';pick.accept='image/*';
 pick.onchange=async()=>{
 const f=pick.files[0];if(!f)return;const url=URL.createObjectURL(f);
 try{
 const im=new Image();im.src=url;await im.decode();if(mode!=='camera')return;
 const c=document.createElement('canvas'),s=Math.min(1,2048/Math.max(im.width,im.height));c.width=im.width*s;c.height=im.height*s;
 c.getContext('2d').drawImage(im,0,0,c.width,c.height);custom=c.toDataURL('image/jpeg',.92);guideType='Overlay';mirror=false;resetGuide();paint()
 }catch{notify('Choose a JPEG or PNG image.')}finally{URL.revokeObjectURL(url)}
 };pick.click()
}

function chooseSheet(group='Current'){
 const groups=deck.length===library.length?['All','Favorites','Women','Men','Kids','Pairs','Groups']:['Current','All','Favorites','Women','Men','Kids','Pairs','Groups'];if(!groups.includes(group))group='All';
 const list=group==='Current'?deck:group==='Favorites'?saved.map(find).filter(Boolean):group==='All'?library:library.filter(p=>p.who===group);
 endAlign();tune(false);cancelTimer();
 sheet.innerHTML=`<div class="between"><h2>Guides</h2>${button('close','x','Close')}</div><div class="types"><button data-a="normal">${icon("camera")} Normal</button><button data-a="import">${icon("image-plus")} Photo overlay</button></div><div class="rail">${groups.map(k=>`<button class="chip ${k===group?'on':''}" data-a="pickgroup:${k}">${k}</button>`).join('')}</div>
 <label class="search guideSearch">${icon('search')}<input type="search" aria-label="Search guides" placeholder="Search ${list.length} guides"></label><div class="picks"></div>`;
 const render=()=>{
  const terms=words($('.guideSearch input').value);
  sheet.activeList=list.filter(p=>matchesWords(p,terms));
  $('.picks').innerHTML=sheet.activeList.map(p=>`<button aria-pressed="${current===p&&guideType==='Pose'}" data-a="pick:${p.id}" style="background:${tone(p)}"><img loading="lazy" decoding="async" src="${photo(p)}" alt="">${escapeText(p.title)}</button>`).join('')||'<p>No matching poses.</p>'
 };
 $('.guideSearch input').oninput=render;
 render();if(!sheet.open)sheet.showModal();sheet.scrollTop=0;$('.rail .on')?.scrollIntoView({block:'nearest',inline:'nearest'})
}

function problem(msg){
 if(!$('.msg'))return;$('.msg').hidden=false;$('.msg').innerHTML='<p>'+msg+'</p><button class="pill" data-a="retry">Try again</button>';$('.shutter').disabled=true
}
async function start(){
 endAlign();stop();const ticket=epoch;const video=$('video');$('.shutter').disabled=true;$('.msg').hidden=true;
 if(!navigator.mediaDevices?.getUserMedia){problem('Camera access needs the Android app or a secure HTTPS page. You can still explore the poses.');return}
 try{
 const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:front?'user':'environment'},width:{ideal:1920},height:{ideal:1920}},audio:false});
 if(ticket!==epoch){s.getTracks().forEach(t=>t.stop());return}
 stream=s;video.srcObject=s;await video.play();if(ticket!==epoch)return;
 const facing=s.getVideoTracks()[0].getSettings().facingMode;
 video.classList.toggle('flip',facing?facing==='user':front);$('.shutter').disabled=false;paint()
 }catch(e){if(ticket===epoch){stop();problem(e.name==='NotAllowedError'?'Camera access is off. Allow it in your device or browser settings, then try again.':'Camera unavailable. Close other camera apps or try a device with a camera.')}}
}
function cancelTimer(){clearInterval(clockId);clockId=0;if($('#countdown'))$('#countdown').textContent=''}
function take(){
 if(clockId){cancelTimer();return}
 if(!timer){capture();return}
 let left=timer;$('#countdown').textContent=left;
 clockId=setInterval(()=>{left--;if(left)$('#countdown').textContent=left;else{cancelTimer();capture()}},1000)
}

function capture(){
 const video=$('video');if(!video.videoWidth)return;
 const w=video.videoWidth,h=video.videoHeight,ratio=video.clientWidth/video.clientHeight;
 const canvas=document.createElement('canvas');const cw=canvas.width=Math.round(Math.min(w,h*ratio)),ch=canvas.height=Math.round(Math.min(h,w/ratio));const ctx=canvas.getContext('2d');
 if(video.classList.contains('flip')){ctx.translate(cw,0);ctx.scale(-1,1)}
 ctx.drawImage(video,(w-cw)/2,(h-ch)/2,cw,ch,0,0,cw,ch);
 
 const shot=canvas.toDataURL('image/jpeg',.96);shots.unshift(shot);thumb();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('.lens').animate([{opacity:.38},{opacity:1}],{duration:180});if(shots.length===1)notify('Tap the thumbnail to save')
}

// Center of face and shoulder line in each solo drawing, normalized to the ink bounds.
const marks=[
[.62,.078,.17],[.52,.11,.25],[.42,.085,.19],[.62,.12,.26],[.48,.072,.17],[.49,.135,.32],
[.48,.075,.18],[.50,.10,.23],[.48,.075,.18],[.50,.073,.18],[.49,.13,.24],[.49,.078,.19],
[.51,.13,.23],[.50,.21,.39],[.58,.20,.38],[.71,.21,.39],[.51,.19,.39],[.49,.12,.25],
[.55,.082,.20],[.26,.18,.26],[.51,.08,.17],[.50,.07,.17],[.57,.081,.18],[.44,.17,.31],
[.52,.14,.24],[.50,.11,.24],[.49,.22,.34],[.44,.34,.52],[.56,.23,.48],[.55,.31,.52],
[.50,.27,.52],[.49,.27,.52],[.50,.25,.50],[.53,.28,.48],[.48,.24,.48],[.53,.25,.51],
null,null,null,null,null,null,null,null,null,
[.58,.18,.28],[.5,.075,.19],[.59,.08,.18],[.63,.075,.18],[.46,.075,.18],[.51,.087,.22],[.63,.25,.33],[.39,.13,.28],[.51,.13,.22]];
for(const pose of entries)if(pose.anchor)marks[pose.id]=pose.anchor;
const isCloseUp=()=>['Portrait','Selfie','Dating'].includes(current.type);
let detectorPromise;
async function detector(){
 if(!detectorPromise)detectorPromise=(async()=>{
 const {PoseLandmarker}=await import('./vision.js');
 const path=f=>new URL(f,location.href).href;
 return PoseLandmarker.createFromOptions({wasmLoaderPath:path('vision_wasm_internal.js'),wasmBinaryPath:path('vision_wasm_internal.wasm')},{baseOptions:{modelAssetPath:path('pose.task'),delegate:'CPU'},runningMode:'IMAGE',numPoses:1,minPoseDetectionConfidence:.44,minPosePresenceConfidence:.44})
 })().catch(e=>{detectorPromise=null;throw e});
 return detectorPromise
}
function freeze(){
 const v=$('video'),c=$('#freeze');if(!v.videoWidth||v.readyState<2||$('.shutter').disabled)return false;
 const {w,h}=bounds(),r=w/h,sw=Math.min(v.videoWidth,v.videoHeight*r),sh=sw/r;
 c.width=Math.max(16,Math.round(48*Math.min(r,1))*16);c.height=Math.round(c.width/r);
 const g=c.getContext('2d');if(v.classList.contains('flip')){g.translate(c.width,0);g.scale(-1,1)}
 g.drawImage(v,(v.videoWidth-sw)/2,(v.videoHeight-sh)/2,sw,sh,0,0,c.width,c.height);c.hidden=false;
 return true
}
function endAlign(){
 if(!aligning)return;
 serial++;aligning=false;pin=null;
 if(mode!=='camera')return;
 const c=$('#freeze');c.hidden=true;c.width=c.height=1;$('.point').hidden=true;
 app.classList.remove('mapping');paint()
}
function frontNote(s){$('.statusLine').hidden=false;$('.statusLine').textContent=s}
function startAlignment(kind){
 $('#toast').className='';
 cancelTimer();locked=false;tune(false);aligning=kind;app.classList.add('mapping');paint();
 if(!freeze()){endAlign();notify('Camera unavailable. Drag or pinch the guide.');return false}
 return true
}
function place(x,y,ratioX,ratioY,scale){
 const {gw,gh,w,h,cy}=bounds();
 angle=0;zoom=clamp(scale,.08,5);if(alpha===0)alpha=guideType==='Pose'?.85:.45;
 const ax=x-w/2,ay=y-h/2-cy;
 dx=ax-(ratioX-.5)*gw*zoom*(mirror?-1:1);dy=ay-(ratioY-.5)*gh*zoom;
 endAlign();pin={x:ax,y:ay};transformGuide()
}
async function fit(){
 const m=marks[current.id];
 if(!m||guideType==='Overlay'||location.protocol==='file:'){manual();return}
 if(!startAlignment('auto'))return;
 const ticket=++serial;frontNote('Fitting guide…');
 try{
 const model=await Promise.race([detector(),new Promise((_,rej)=>setTimeout(()=>rej(Error('timeout')),10500))]);
 if(serial!==ticket)return;
 const result=model.detect($('#freeze'));const points=result.landmarks[0];result.close();
 const ok=p=>p&&p.visibility>.45&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
 if(!points||!ok(points[0]))throw Error('Face outside frame');
 const {w,h,gh}=bounds();
 const face=points[0],x=face.x*w,y=face.y*h,shoulders=[points[11],points[12]].filter(ok);
 const feet=points.slice(27,33).filter(ok);
 let height;
 if(feet.length>=2&&!isCloseUp()&&Math.max(...feet.map(p=>p.y))-face.y>.18){
 height=(Math.max(...feet.map(p=>p.y))*h-y)/(.986-m[1])
 }else if(shoulders.length){
 const rise=shoulders.reduce((a,b)=>a+b.y,0)*h/shoulders.length-y;
 if(rise<h*.035)throw Error('Uncertain height');
 height=rise/(m[2]-m[1])
 }else throw Error('No shoulders');
 if(!Number.isFinite(height)||height<gh*.10||height>gh*4.8)throw Error('Uncertain scale');
 place(x,y,m[0],m[1],height/gh);
 const btn=$('.fit');btn.innerHTML=icon('check')+' Fitted';
 setTimeout(()=>{if(btn.isConnected&&!aligning&&!locked&&guideType!=='Normal')btn.innerHTML=icon('scan')+' Fit guide'},1250)
 }catch(e){if(e instanceof WebAssembly.RuntimeError)detectorPromise=null;if(serial===ticket){aligning='manual';manual(true)}}
}
function manual(reuse=false){
 if(!reuse&&!startAlignment('manual'))return;
 pin=null;aligning='manual';
 const solo=guideType==='Pose'&&marks[current.id];
 frontNote(solo?'Tap the center of the face':'Tap the top center of the subject')
}
function markPoint(e){
 const rect=$('.lens').getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
 const m=guideType==='Pose'&&marks[current.id];
 if(!pin){
 pin={x,y};const p=$('.point');p.style.left=x+'px';p.style.top=y+'px';p.hidden=false;
 frontNote(m?(isCloseUp()?'Tap at the shoulder line':'Tap the lowest point of the pose'):'Tap the bottom center of the subject');return
 }
 const {gh}=bounds(),range=y-pin.y;
 if(range<18){frontNote('Tap lower, or cancel to start over');return}
 const near=isCloseUp();
 if(m)place(pin.x,pin.y,m[0],m[1],range/((near?m[2]-m[1]:1-m[1])*gh));
 else place((pin.x+x)/2,pin.y,.5,0,range/gh)
}

async function savePhoto(captured){
 const name='PoseKaro-'+Date.now()+'.jpg';
 try{
 if(window.PoseKaroAndroid){if(!PoseKaroAndroid.save(captured))throw Error();notify('Saved to Pictures');return}
 if(window.Capacitor?.getPlatform?.()==='ios'){
  try{await window.Capacitor.Plugins.PosePhotos.save({jpeg:captured.split(',')[1]});notify('Saved to Photos')}
  catch{notify('Unable to save. Check Photos access and storage.')}
  return
 }
 const blob=await (await fetch(captured)).blob(),file=new File([blob],name,{type:'image/jpeg'});
 if(navigator.canShare?.({files:[file]})&&/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)){await navigator.share({files:[file]});return}
 const link=document.createElement('a');link.href=captured;link.download=name;link.click()
 }catch(e){if(e.name!=='AbortError')notify('Unable to save. Try again.')}
}

document.addEventListener('visibilitychange',()=>{if(mode==='camera'){if(document.hidden)stop();else start()}});
window.addEventListener('pagehide',stop);
window.addEventListener('pageshow',e=>{if(e.persisted&&mode==='camera')start()});
home();
if(!window.Capacitor?.isNativePlatform?.()&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&!window.PoseKaroAndroid)navigator.serviceWorker.register('./sw.js').catch(()=>{});
