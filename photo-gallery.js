/* One persistent 3D memory world: the opening camera and scrolling use the exact same photo objects. */
(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
function seeded(seed){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};}
function galleryLayout(all,front,width=1280,height=800){
 const rand=seeded(58213),tail=all.filter(id=>!front.includes(id));
 for(let i=tail.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[tail[i],tail[j]]=[tail[j],tail[i]];}
 const ids=[...front.filter(id=>all.includes(id)),...tail],mobile=width/height<.82,m=Math.min(width,height),lens=1.45*m;
 const desktop=[[-.36,-.25,.29],[.33,-.28,.28],[-.09,-.35,.15],[.37,.17,.22],[-.32,.23,.32],[.10,.29,.25],[-.13,-.01,.17],[.18,.02,.16]];
 const handset=[[-.22,-.30,.32],[.22,-.23,.31],[-.23,-.015,.31],[.23,.055,.28],[-.22,.26,.34],[.22,.33,.28]];
 const pattern=mobile?handset:desktop,spacing=1.21*m;
 const entries=ids.map((id,index)=>{
  const layer=Math.floor(index/pattern.length),slot=pattern[index%pattern.length];
  // Each layer has a safe, staggered photograph position when it reaches eye level.
  const x=(slot[0]+(rand()-.5)*.062)*width;
  const y=(slot[1]+(rand()-.5)*.062)*height;
  return {id,index,x,y,z:-(.22*m+layer*spacing+rand()*.46*m),size:Math.max(64,slot[2]*m*(.78+rand()*.29)),tilt:(rand()-.5)*37,rx:(rand()-.5)*23,ry:(rand()-.5)*32,bob:-rand()*7};
 });
 const farthest=Math.max(...entries.map(p=>-p.z));
 return {entries,m,lens,travel:farthest+.13*m,scrollLength:Math.max(height*3.2,farthest*1.20)};
}
function depthOpacity(depth,lens){
 return (1-ease((depth-lens*.34)/(lens*.47)))*ease((depth+lens*7)/(lens*1.9));
}
class FloatingPhotoGallery{
 constructor(scene,viewport,field,dialog,photos,reduced=false){
  this.scene=scene;this.viewport=viewport;this.field=field;this.dialog=dialog;this.photos=photos;this.reduced=reduced;
  this.active=false;this.mobile=false;this.frame=0;this.resizeFrame=0;this.intro=0;this.introStart=null;this.introOffset=0;this.current=0;this.opener=null;this.nodes=[];
  this.image=dialog.querySelector('#photo-viewer-image');this.count=dialog.querySelector('#photo-viewer-count');
  this.scrollSpace=scene.querySelector('.photo-gallery-scroll-space');this.close=dialog.querySelector('#photo-viewer-close');this.previous=dialog.querySelector('#photo-viewer-previous');this.next=dialog.querySelector('#photo-viewer-next');
  // Build immediately, so the same elements can preload and then remain for every scroll position.
  this.layout=galleryLayout(photos.all,photos.front,innerWidth,innerHeight);this.entries=this.layout.entries;this.build();
  this.close.onclick=()=>dialog.close();this.previous.onclick=()=>this.move(-1);this.next.onclick=()=>this.move(1);
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();this.move(e.key==='ArrowLeft'?-1:1);}});
  dialog.addEventListener('close',()=>{this.opener?.focus({preventScroll:true});this.opener=null;});
  let start=null;
  this.image.addEventListener('touchstart',e=>{start=e.changedTouches[0]?.clientX??null;},{passive:true});
  this.image.addEventListener('touchend',e=>{if(start===null)return;const d=(e.changedTouches[0]?.clientX??start)-start;start=null;if(Math.abs(d)>50)this.move(d<0?1:-1);},{passive:true});
  this.image.addEventListener('touchcancel',()=>{start=null;},{passive:true});
  const onScroll=()=>{if(!this.active)return;if(this.intro&&this.scrollPosition()>2)this.stopIntro();this.queue();};
  root.addEventListener('scroll',()=>{if(!this.mobile)onScroll();},{passive:true});
  this.scene.addEventListener('scroll',()=>{if(this.mobile)onScroll();},{passive:true});
  const onResize=()=>{
   if(!this.active||this.resizeFrame)return;
   this.resizeFrame=requestAnimationFrame(()=>{this.resizeFrame=0;if(!this.active)return;this.setLayout(true);this.draw();});
  };
  root.addEventListener('resize',onResize,{passive:true});
  root.visualViewport?.addEventListener('resize',onResize,{passive:true});
 }
 build(){
  const fragment=document.createDocumentFragment();
  this.entries.forEach(p=>{
   const slot=document.createElement('div');slot.className='photo-gallery-frame';
   const button=document.createElement('button');button.type='button';button.className='floating-gallery-photo';button.setAttribute('aria-label','Open photograph '+(p.index+1)+' of '+this.entries.length);
   const img=document.createElement('img');img.alt='';img.decoding='async';img.loading='eager';
   const node={slot,button,img,ready:false,visible:false,opacity:-1};this.nodes.push(node);
   img.addEventListener('load',()=>{node.ready=true;if(this.active)this.queue();},{once:true});
   img.addEventListener('error',()=>{node.ready=false;slot.style.visibility='hidden';},{once:true});
   this.photos.setImage(img,p.id);if(img.complete&&img.naturalWidth>0)node.ready=true;
   button.append(img);slot.append(button);fragment.append(slot);
   slot.style.visibility='hidden';button.tabIndex=-1;button.onclick=()=>this.open(p.index,button);
  });
  this.field.replaceChildren(fragment);
 }
 scrollPosition(){return this.mobile?this.scene.scrollTop:root.scrollY;}
 useFlatProjection(){return root.matchMedia('(max-width: 760px), (pointer: coarse) and (hover: none)').matches;}
 setLayout(preserve=false){
  const previousMobile=this.mobile,previousLength=this.layout.scrollLength;
  const oldProgress=preserve?clamp(this.scrollPosition()/previousLength):0;
  this.mobile=this.useFlatProjection();
  this.scene.classList.toggle('is-mobile-gallery',this.mobile);
  document.documentElement.classList.toggle('mobile-photo-gallery',this.mobile);
  this.w=Math.max(1,this.mobile?this.scene.clientWidth:innerWidth);
  this.h=Math.max(1,this.mobile?this.scene.clientHeight:innerHeight);
  this.layout=galleryLayout(this.photos.all,this.photos.front,this.w,this.h);this.entries=this.layout.entries;
  if(this.mobile){
   // The phone scrolls inside one stable, viewport-sized stage. The background
   // and every photograph share its clip; the document and URL bar stay put.
   this.scene.style.height='';
   this.scrollSpace.style.height=Math.ceil(this.layout.scrollLength)+'px';
   this.viewport.style.perspective='none';this.field.style.transform='none';
  }else{
   this.scene.style.height=Math.ceil(this.h+this.layout.scrollLength)+'px';
   this.scrollSpace.style.height='0px';this.viewport.style.perspective=this.layout.lens+'px';
  }
  this.nodes.forEach((node,i)=>{
   const p=this.entries[i];node.slot.style.width=p.size+'px';
   node.slot.style.marginLeft=(-p.size/2)+'px';node.slot.style.marginTop=(-p.size*.60)+'px';
   if(!this.mobile)node.slot.style.transform='translate3d('+p.x+'px,'+p.y+'px,'+p.z+'px) rotateX('+p.rx+'deg) rotateY('+p.ry+'deg) rotateZ('+p.tilt+'deg)';
   node.slot.style.zIndex=this.mobile?String(Math.round(10000+p.z/10)):'';
   node.button.style.setProperty('--bob',p.bob+'s');
  });
  if(preserve&&(previousMobile!==this.mobile||Math.abs(previousLength-this.layout.scrollLength)>1)){
   const position=oldProgress*this.layout.scrollLength;
   if(this.mobile)this.scene.scrollTop=position;else root.scrollTo({top:position,behavior:'instant'});
  }
 }
 enter(){
  this.active=true;this.stopIntro();this.setLayout();if(this.mobile)this.scene.scrollTop=0;
  this.introOffset=this.reduced?0:-2.75*this.layout.m;this.introStart=null;
  this.draw();
  if(!this.reduced)this.intro=requestAnimationFrame(t=>this.animate(t));
 }
 animate(now){
  if(!this.active)return;if(this.introStart===null)this.introStart=now;
  const t=clamp((now-this.introStart)/2500);
  this.introOffset=-2.75*this.layout.m*(1-ease(t));this.draw();
  if(t<1)this.intro=requestAnimationFrame(n=>this.animate(n));
  else{this.intro=0;this.introOffset=0;this.draw();}
 }
 stopIntro(){
  if(this.intro)cancelAnimationFrame(this.intro);this.intro=0;this.introOffset=0;this.introStart=null;
 }
 leave(){
  this.active=false;this.stopIntro();if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;
  if(this.resizeFrame)cancelAnimationFrame(this.resizeFrame);this.resizeFrame=0;
  if(this.mobile)this.scene.scrollTop=0;
  this.scene.classList.remove('is-mobile-gallery');document.documentElement.classList.remove('mobile-photo-gallery');this.mobile=false;
 }
 queue(){if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;if(this.active)this.draw();});}
 draw(){
  if(!this.active)return;
  const {m,lens,travel,scrollLength}=this.layout,progress=clamp(this.scrollPosition()/scrollLength),camera=travel*progress+this.introOffset;
  const panX=m*.065*Math.sin(progress*Math.PI*3),panY=m*.035*Math.sin(progress*Math.PI*2);
  if(!this.mobile)this.field.style.transform='translate3d('+(-panX)+'px,'+(-panY)+'px,'+camera+'px)';
  this.nodes.forEach((node,i)=>{
   const p=this.entries[i],depth=p.z+camera,alpha=Math.round(depthOpacity(depth,lens)*100)/100;
   const scale=lens/Math.max(lens*.17,lens-depth),x=this.w*.5+(p.x-panX)*scale,y=this.h*.5+(p.y-panY)*scale,size=p.size*scale;
   if(this.mobile){
    // Simulate the perspective in 2D, without preserve-3d or a large moving
    // GPU world. This prevents Chromium's clipped/torn tiles on reverse scroll.
    const sx=scale*Math.cos(p.ry*Math.PI/180),sy=scale*Math.cos(p.rx*Math.PI/180);
    node.slot.style.transform='translate('+((p.x-panX)*scale).toFixed(2)+'px,'+((p.y-panY)*scale).toFixed(2)+'px) rotate('+p.tilt.toFixed(2)+'deg) scale('+sx.toFixed(4)+','+sy.toFixed(4)+')';
   }
   const visible=node.ready&&alpha>.035&&depth<lens*.86&&x+size*.85>0&&x-size*.85<this.w&&y+size*.85>0&&y-size*.85<this.h;
   if(node.visible!==visible){node.slot.style.visibility=visible?'visible':'hidden';node.visible=visible;}
   if(node.opacity!==alpha){node.slot.style.opacity=String(alpha);node.opacity=alpha;}
   const tappable=visible&&size>32&&alpha>.20;
   node.slot.style.pointerEvents=tappable?'auto':'none';node.button.tabIndex=tappable?0:-1;
  });
 }
 render(){
  const selected=this.entries[this.current];this.photos.setImage(this.image,selected.id);
  this.image.alt='Photograph of Jens, '+(this.current+1)+' of '+this.entries.length;
  this.count.textContent=(this.current+1)+' / '+this.entries.length;
  const next=new Image();next.decoding='async';next.src=this.photos.url(this.entries[(this.current+1)%this.entries.length].id);
 }
 open(index,opener){
  if(this.dialog.open)return;
  this.stopIntro();this.draw();this.current=index;this.opener=opener;this.render();this.dialog.showModal();this.close.focus({preventScroll:true});
  if(!this.reduced&&this.image.animate)this.image.animate([{opacity:.3,transform:'scale(.97)'},{opacity:1,transform:'scale(1)'}],{duration:290,easing:'ease-out'});
 }
 move(delta){if(!this.dialog.open)return;this.current=(this.current+delta+this.entries.length)%this.entries.length;this.render();}
}
root.FloatingPhotoGallery=FloatingPhotoGallery;
if(typeof module!=='undefined'&&module.exports)module.exports={FloatingPhotoGallery,galleryLayout,depthOpacity};
})(typeof window!=='undefined'?window:globalThis);
