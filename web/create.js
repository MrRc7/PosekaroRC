const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mine=()=>library.filter(p=>p.created);
let creation=0, candidate=null,dbReady;
function poseStore(action){
 if(!dbReady)dbReady=new Promise((resolve,reject)=>{
  const request=indexedDB.open('posekaro',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('poses',{keyPath:'id'});
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>resolve(request.result)
 }).catch(e=>{dbReady=null;throw e});
 return dbReady.then(db=>new Promise((resolve,reject)=>{
  const tx=db.transaction('poses',action?'readwrite':'readonly'),store=tx.objectStore('poses');
  const request=action?action(store):store.getAll();
  tx.oncomplete=()=>resolve(request.result);
  tx.onabort=()=>reject(tx.error)
 }))
}
function registerPose(p){
 library.unshift(p);
 images[p.id]=p.image;
 if(p.anchor)marks[p.id]=p.anchor
}
async function restorePoses(){
 try{
  const rows=await poseStore();
  for(const p of rows)if(p.created&&Number.isSafeInteger(p.id)&&p.id>=1000&&p.image.startsWith('data:image/png;base64,')&&!find(p.id))registerPose(p);
  saved=saved.filter(find);
  if(mode==='home'&&rows.length)home(window.scrollY)
 }catch{notify('Personal poses are unavailable in this browser.')}
}
function navigation(){
 const item=(v,i,label=v)=>`<button data-a="tab:${v}" class="${tab===v?'selected':''}" ${tab===v?'aria-current="page"':''}>${icon(i)}${label}</button>`;
 return `<nav aria-label="Main">${item('Explore','layout-grid')}${item('Create','square-plus')}<button data-a="camera" class="snap" aria-label="Camera">${icon('camera')}<span>Camera</span></button>${item('Favorites','heart')}</nav>`
}
function studio(){
 app.innerHTML=`<div class="head"><h1>Create</h1>${shots.length?button('recent','images','Recent photos'):''}</div>
 <section class="upload"><div><h2>Photo to pose</h2><p>Turn one person in a photo into a reusable outline.</p>
 <button class="primary" data-a="newPose">${icon('image-plus')} Choose photo</button></div>
 <img src="${photo(find(18))}" alt=""></section>
 <p class="privacy">${icon('lock')}Only the outline is saved on this device.</p>
 <div class="mine between"><h2>My poses</h2><span>${mine().length}</span></div>
 <section id="results" aria-label="My poses"></section>${navigation()}`;
 grid()
}
function uploadPhoto(){
 $('#toast').className='';
 const input=document.createElement('input');input.type='file';input.accept='image/*';
 input.onchange=async()=>{
  if(!input.files[0])return;
  const ticket=++creation;
  mode='creating';candidate=null;window.scrollTo(0,0);app.className='createDetail';
  app.innerHTML=`<div class="between">${button('back','x','Cancel')}<strong>Create pose</strong><span></span></div>
  <section id="draft" aria-live="polite"><div class="progress">${logo}<h2>Drawing your pose…</h2><p>The first photo may take a moment.</p></div></section>`;
  try{
   const pose=await outlineFromFile(input.files[0]);
   if(ticket!==creation||mode!=='creating')return;
   candidate=pose;
   $('#draft').innerHTML=`<div class="draftImage"><img alt="Generated pose outline" src="${pose.image}"></div>
    <label for="poseName">Pose name</label><input id="poseName" maxlength="40" autocomplete="off" placeholder="My pose ${mine().length+1}">
    <div class="actions"><button class="pill" data-a="newPose">Try another</button><button class="primary" data-a="savePose">Save pose</button></div>`;
   $('#poseName').onkeydown=e=>{if(e.key==='Enter')savePose()}
  }catch(e){
   if(ticket!==creation||mode!=='creating')return;
   $('#draft').innerHTML=`<div class="progress"><h2>Try another photo</h2><p></p><button class="primary" data-a="newPose">Choose photo</button></div>`;
   $('#draft p').textContent=e.message
  }
 };input.click()
}
async function savePose(){
 if(!candidate||$('[data-a="savePose"]').disabled)return;
 const submit=$('[data-a="savePose"]');submit.disabled=true;
 const title=$('#poseName').value.trim()||$('#poseName').placeholder;
 const p={...candidate,id:Date.now(),title,created:true,alt:'Personal pose outline',scene:'My poses',style:'Custom',position:'',who:'Mine'};
 try{await poseStore(s=>s.add(p))}
 catch{notify('Could not save. Check device storage and try again.');submit.disabled=false;return}
 registerPose(p);candidate=null;
 if(mode!=='creating'){if(mode==='home')grid();return}
 deck=mine();choose(p);scroll=0;detail();notify('Saved to My poses')
}
async function deletePose(){
 const p=current;
 if(!p.created||!confirm('Delete this pose from this device and Favorites?'))return;
 try{await poseStore(s=>s.delete(p.id))}catch{notify('Unable to remove this pose.');return}
 library.splice(library.indexOf(p),1);delete images[p.id];delete marks[p.id];
 saved=saved.filter(id=>id!==p.id);
 try{localStorage.setItem('posekaro.saved',JSON.stringify(saved))}catch{}
 current=library[0];deck=library;home();notify('Pose deleted')
}
