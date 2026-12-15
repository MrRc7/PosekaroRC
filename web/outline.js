// One image in memory, one transparent guide out. The detector is shared with Fit.
async function outlineFromFile(file){
 const url=URL.createObjectURL(file), image=new Image();
 try {
  image.src=url;
  try{await image.decode()}catch{throw Error('This photo could not be opened. Try a JPEG or PNG.')}
  const scale=Math.min(1,896/Math.max(image.naturalWidth,image.naturalHeight));
  const frame=document.createElement('canvas');
  // The segmentation runtime requires aligned rows. Preserve the photo's aspect ratio.
  const w=frame.width=Math.round(image.naturalWidth*scale/16)*16;
  const h=frame.height=Math.round(image.naturalHeight*w/image.naturalWidth);
  if(Math.min(w,h)<72)throw Error('Choose a larger photo with the person in view.');
  const ctx=frame.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0,w,h);
  let result;
  try {
   const model=await detector();
   result=model.detect(frame);
  }catch{detectorPromise=null;throw Error('The pose model could not start. Reopen the app online and try again.')}
  try {
   if(!result.landmarks.length||!result.segmentationMasks?.length)
    throw Error('No person found. Try a brighter photo with one person clearly visible.');
   return drawOutline(ctx,result.segmentationMasks[0],result.landmarks[0]);
  }finally{result.close();frame.width=frame.height=1}
 }finally{URL.revokeObjectURL(url)}
}

function drawOutline(ctx,mask,points){
 const w=ctx.canvas.width,h=ctx.canvas.height,n=w*h;
 const f=mask.getAsFloat32Array(),mw=mask.width,mh=mask.height;
 const rgba=ctx.getImageData(0,0,w,h).data;
 const luma=new Float32Array(n),area=new Float32Array(n);
 let left=w,right=0,top=h,bottom=0,count=0;
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  luma[i]=.299*rgba[i*4]+.587*rgba[i*4+1]+.114*rgba[i*4+2];
  area[i]=f[Math.floor(y*mh/h)*mw+Math.floor(x*mw/w)]>.52?1:0;
  if(area[i]){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);count++}
 }
 const height=bottom-top+1,width=right-left+1;
 if(count<n*.018||height<h*.2||width<16)throw Error('The person is too small. Try a closer photo.');
 // Smooth the body mask and suppress fine textures inside the silhouette.
 function smooth(a,passes){
  const t=new Float32Array(n);
  while(passes--){
   for(let i=0;i<n;i++)t[i]=(a[i]*2+(i%w?a[i-1]:a[i])+((i+1)%w?a[i+1]:a[i]))*.25;
   for(let i=0;i<n;i++)a[i]=(t[i]*2+(i>=w?t[i-w]:t[i])+(i<n-w?t[i+w]:t[i]))*.25
  }
 }
 smooth(area,5);smooth(luma,6);
 const strength=new Float32Array(n),step=new Int32Array(n),lines=new Uint8Array(n);
 const face=points[0],eyes=Math.hypot((points[2].x-points[5].x)*w,(points[2].y-points[5].y)*h);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x;
  if(area[i]<.97)continue;
  if(Math.hypot(x-face.x*w,y-face.y*h)<eyes*1.08)continue;
  const dx=luma[i+1]-luma[i-1],dy=luma[i+w]-luma[i-w];
  strength[i]=Math.hypot(dx,dy);
  step[i]=Math.abs(dx)>2.4*Math.abs(dy)?1:Math.abs(dy)>2.4*Math.abs(dx)?w:dx*dy>0?w+1:w-1
 }
 for(let i=w+1;i<n-w-1;i++){
  const a=strength[i],s=step[i];
  if(a>7&&a>strength[i-s]&&a>=strength[i+s])lines[i]=1
 }
 // Keep connected, high-contrast garment and limb edges only.
 const offsets=[-1,1,-w,w,-w-1,-w+1,w-1,w+1];
 for(let i=0;i<n;i++)if(lines[i]===1){
  const path=[i];lines[i]=2;let peak=0;
  for(let j=0;j<path.length;j++){
   const k=path[j];peak=Math.max(peak,strength[k]);
   for(const d of offsets)if(lines[k+d]===1){lines[k+d]=2;path.push(k+d)}
  }
  if(path.length>Math.max(9,height*.032)&&peak>15)for(const k of path)lines[k]=3
 }
 const out=document.createElement('canvas'),pad=5;
 out.width=width+pad*2;out.height=height+pad*2;
 const g=out.getContext('2d'),pen=Math.max(1.6,Math.max(height,width)/224);
 g.fillStyle='#201e1d';
 for(const inner of [true,false]){
  g.beginPath();
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const i=y*w+x;
   if(inner?lines[i]!==3:area[i]<.5|| (x&&x<w-1&&y&&y<h-1&&area[i-1]>=.5&&area[i+1]>=.5&&area[i-w]>=.5&&area[i+w]>=.5))continue;
   const radius=pen*(inner?.32:.56),px=x-left+pad,py=y-top+pad;
   g.moveTo(px+radius,py);g.arc(px,py,radius,0,Math.PI*2)
  }
  g.fill()
 }
 const sy=(points[11].y+points[12].y)*.5;
 const anchors=[(face.x*w-left+pad)/out.width,(face.y*h-top+pad)/out.height,(sy*h-top+pad)/out.height];
 const valid=anchors.every(v=>v>0&&v<1)&&anchors[2]-anchors[1]>.035&&face.visibility>.45;
 const full=points.slice(27,33).filter(p=>p.visibility>.45&&p.y>0&&p.y<=1).length>=2;
 return {image:out.toDataURL('image/png'),anchor:valid?anchors:null,type:full?'Everyday':'Portrait'}
}


