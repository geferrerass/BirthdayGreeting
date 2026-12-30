/* The memory entrance is a separate 3D space of tactile photograph objects.
   Native CSS perspective gives the moving camera real parallax and depth. */
(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
function randomGenerator(seed){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};}
function createPhotoField(w,h){
 const m=Math.min(w,h),aspect=clamp(w/h,.54,1.9),xs=Math.sqrt(aspect),ys=1/xs,rand=randomGenerator(78419);
 const lens=1.42*m,travel=5.65*m,photos=[],dust=[],ids=root.JensPhotos?.flightIds||[],front=ids.slice(0,6),pool=ids.slice(6);
 // Vary photos in depth without relying on a repeated stock image atlas.
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 let order=0;
 function add(x,y,depth,size,photo) {
   photos.push({x:x*m*xs,y:y*m*ys,z:-depth*m,size:size*m,photo,rx:(rand()-.5)*34,ry:(rand()-.5)*52,rz:(rand()-.5)*43,phase:-rand()*6});
 }
 // Distinct nearby photographs frame the opening like a hanging memory installation.
 add(-.62,-.60,.19,.31,front[0]);add(.64,-.67,.39,.34,front[1]);add(.05,-.87,.72,.25,front[2]);
 add(-.81,.50,.63,.34,front[3]);add(.83,.36,.18,.34,front[4]);add(.13,.73,.77,.27,front[5]);
 // Farther objects surround a clear passage, revealing new photographs as the camera advances.
 for(let row=0;row<13;row++){
   const d=1.1+row*.70,n=row<3?4:5;
   for(let j=0;j<n;j++){
     const a=(j/n)*Math.PI*2+row*.55+rand()*.61;
     const radius=.45+rand()*1.78;
     add(Math.cos(a)*radius,Math.sin(a)*radius,d+rand()*.55,.19+rand()*.18,pool[order++ % Math.max(1,pool.length)]);
   }
 }
 for(let i=0;i<94;i++){
   const a=rand()*Math.PI*2,r=.15+rand()*2.65;
   dust.push({x:Math.cos(a)*r*m*xs,y:Math.sin(a)*r*m*ys,z:-(.12+rand()*10.6)*m,size:1.2+rand()*3.9,phase:-rand()*5});
 }
 return {photos,dust,lens,travel,m};
}
// Fade an object as it passes the lens to avoid the perspective singularity.
function depthOpacity(z,lens){return 1-smooth((z-lens*.56)/(lens*.38));}
class PhotoFlight{
 constructor(overlay,reduced=false){
  this.overlay=overlay;this.world=overlay?.querySelector('.photo-voyage-world');this.viewport=overlay?.querySelector('.photo-voyage-viewport');this.backdrop=overlay?.querySelector('.photo-voyage-backdrop');this.skip=overlay?.querySelector('button');this.reduced=reduced;this.busy=false;
 }
 run(change,{duration=4050}={}){
  if(this.busy)return false;
  if(this.reduced||!this.overlay||!this.world||!this.viewport||!this.skip){change();return true;}
  this.busy=true;
  const {overlay,world,viewport,backdrop,skip}=this,w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
  const {photos,dust,lens,travel,m}=createPhotoField(w,h);
  viewport.style.perspective=lens+'px';
  const fragment=document.createDocumentFragment(),nodes=[];
  for(const p of photos){
    const el=document.createElement('div');el.className='photo-voyage-frame';el.setAttribute('aria-hidden','true');
    el.style.width=p.size+'px';el.style.marginLeft=(-p.size/2)+'px';el.style.marginTop=(-p.size*.60)+'px';
    el.style.setProperty('--photo-phase',p.phase+'s');el.style.transform='translate3d('+p.x+'px,'+p.y+'px,'+p.z+'px) rotateX('+p.rx+'deg) rotateY('+p.ry+'deg) rotateZ('+p.rz+'deg)';
    const paper=document.createElement('div');paper.className='photo-voyage-paper';
    const image=document.createElement('img');image.className='flight-photo';image.alt='';image.decoding='async';
    const item={el,z:p.z,alpha:-1,ready:false,visible:false};
    el.style.visibility='hidden';
    image.addEventListener('load',()=>{item.ready=true;},{once:true});
    root.JensPhotos?.setImage(image,p.photo);
    if(image.complete&&image.naturalWidth>0)item.ready=true;
    paper.append(image);el.append(paper);fragment.append(el);nodes.push(item);
  }
  for(const p of dust){
    const el=document.createElement('i');el.className='photo-voyage-dust';el.setAttribute('aria-hidden','true');
    el.style.width=p.size+'px';el.style.height=p.size+'px';el.style.setProperty('--dust-phase',p.phase+'s');
    el.style.transform='translate3d('+p.x+'px,'+p.y+'px,'+p.z+'px)';
    fragment.append(el);nodes.push({el,z:p.z,alpha:-1});
  }
  world.replaceChildren(fragment);world.style.transform='translate3d(0,0,0)';
  backdrop.style.transform='scale(1.05)';
  overlay.hidden=false;overlay.style.opacity='0';
  const muted=[...document.querySelectorAll('#experience,.topbar,.constellation-nav')].map(el=>({el,inert:el.inert}));
  muted.forEach(({el})=>{el.inert=true;});
  skip.focus({preventScroll:true});
  let start=null,raf=0,swapped=false,finished=false;
  const swap=()=>{if(!swapped){swapped=true;change();}};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();finish();}};
  const finish=()=>{
    if(finished)return;finished=true;cancelAnimationFrame(raf);
    try{swap();}finally{
      overlay.hidden=true;overlay.style.opacity='0';skip.onclick=null;document.removeEventListener('keydown',key);
      world.replaceChildren();world.style.transform='translate3d(0,0,0)';this.busy=false;
      muted.forEach(({el,inert})=>{el.inert=inert;});
      document.querySelector('#experience .scene.active h1,#experience .scene.active h2')?.focus({preventScroll:true});
    }
  };
  skip.onclick=finish;document.addEventListener('keydown',key);
  const frame=now=>{
    if(finished)return;if(start===null)start=now;
    const p=clamp((now-start)/duration),eased=.15*p+.85*smooth(p),z=travel*eased;
    const camX=m*.17*Math.sin(p*Math.PI*2.0-.2),camY=m*.10*Math.sin(p*Math.PI*1.6+.2);
    overlay.style.opacity=String(smooth(p/.085)*smooth((1-p)/.20));
    world.style.transform='translate3d('+(-camX)+'px,'+(-camY)+'px,'+z+'px)';
    backdrop.style.transform='scale('+(1.05+.115*eased)+') translate('+(-camX/m*3.2)+'%, '+(-camY/m*3.0)+'%)';
    for(const o of nodes){
      const depth=o.z+z,alpha=depthOpacity(depth,lens),rounded=Math.round(alpha*100)/100;
      if(rounded!==o.alpha){o.el.style.opacity=String(rounded);o.alpha=rounded;}
      const visible=rounded>0&&o.ready!==false;if(o.visible!==visible){o.el.style.visibility=visible?'visible':'hidden';o.visible=visible;}
    }
    // Crossfade into the gallery without another star transition.
    if(p>=.81)swap();
    if(p<1)raf=requestAnimationFrame(frame);else finish();
  };
  raf=requestAnimationFrame(frame);return true;
 }
}
root.PhotoFlight=PhotoFlight;
if(typeof module!=='undefined'&&module.exports)module.exports={PhotoFlight,createPhotoField,depthOpacity,smooth};
})(typeof window!=='undefined'?window:globalThis);
