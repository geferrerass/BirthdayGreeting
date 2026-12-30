/* Three-dimensional planetary flyby into the alternate realities. */
(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
function rng(seed){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};}
function createPlanetField(w,h){
  const m=Math.min(w,h),aspect=clamp(w/h,.54,1.9),xs=Math.sqrt(aspect),ys=1/xs,rand=rng(39761);
  const lens=1.5*m,travel=5.55*m,planets=[],dust=[];
  function add(x,y,depth,size,tile,roll=0){
    planets.push({x:x*m*xs,y:y*m*ys,z:-depth*m,size:size*m,tile,roll,phase:-rand()*9});
  }
  // The prominent worlds are staggered down the flight path, rather than all
  // moving together. The camera passes their limbs as it enters the next world.
  add(-.80,-.14,.26,1.62,0,-11);
  add(.89,.10,1.54,1.77,1,6);
  add(-.60,.38,3.16,1.43,2,9);
  add(.52,-.42,4.48,.96,3,-8);
  add(.03,.00,6.45,1.38,0,3);
  // A handful of smaller moons at different depths underline the scale.
  add(.25,-.76,.85,.27,3,10);
  add(-.49,.73,1.74,.34,3,-6);
  add(.72,-.41,2.64,.26,0,7);
  add(-.83,-.43,4.22,.45,1,-15);
  add(.82,.65,5.25,.38,2,4);
  add(-.51,-.59,6.35,.29,3,0);
  add(.72,-.33,7.45,.48,1,7);
  add(-.92,.60,8.3,.43,2,-5);
  for(let i=0;i<96;i++){
    const a=rand()*Math.PI*2,r=.14+rand()*3.05;
    dust.push({x:Math.cos(a)*r*m*xs,y:Math.sin(a)*r*m*ys,z:-(.18+rand()*11.1)*m,size:1+rand()*2.8,phase:-rand()*5,tint:i%3});
  }
  return {planets,dust,lens,travel,m};
}
function planetOpacity(z,lens){return 1-smooth((z-lens*.48)/(lens*.44));}
class PlanetFlight{
 constructor(overlay,reduced=false){this.overlay=overlay;this.world=overlay?.querySelector('.planet-voyage-world');this.viewport=overlay?.querySelector('.planet-voyage-viewport');this.backdrop=overlay?.querySelector('.planet-voyage-backdrop');this.skip=overlay?.querySelector('button');this.reduced=reduced;this.busy=false;}
 run(change,{duration=4250}={}){
  if(this.busy)return false;
  if(this.reduced||!this.overlay||!this.world||!this.viewport||!this.skip){change();return true;}
  this.busy=true;
  const {overlay,world,viewport,backdrop,skip}=this,w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
  const {planets,dust,lens,travel,m}=createPlanetField(w,h);
  viewport.style.perspective=lens+'px';
  const fragment=document.createDocumentFragment(),nodes=[];
  for(const p of planets){
    const el=document.createElement('div');el.className='planet-voyage-frame';el.setAttribute('aria-hidden','true');
    el.style.width=p.size+'px';el.style.height=p.size+'px';el.style.marginLeft=(-p.size/2)+'px';el.style.marginTop=(-p.size/2)+'px';
    el.style.setProperty('--planet-phase',p.phase+'s');
    el.style.transform='translate3d('+p.x+'px,'+p.y+'px,'+p.z+'px) rotateZ('+p.roll+'deg)';
    const sprite=document.createElement('span');sprite.className='planet-voyage-sprite planet-sprite-'+p.tile;el.append(sprite);fragment.append(el);nodes.push({el,z:p.z,alpha:-1});
  }
  for(const p of dust){
    const el=document.createElement('i');el.className='planet-voyage-dust planet-dust-'+p.tint;el.setAttribute('aria-hidden','true');
    el.style.width=p.size+'px';el.style.height=p.size+'px';el.style.setProperty('--planet-dust-phase',p.phase+'s');
    el.style.transform='translate3d('+p.x+'px,'+p.y+'px,'+p.z+'px)';
    fragment.append(el);nodes.push({el,z:p.z,alpha:-1});
  }
  world.replaceChildren(fragment);world.style.transform='translate3d(0,0,0)';
  backdrop.style.transform='scale(1.06)';overlay.hidden=false;overlay.style.opacity='0';
  const muted=[...document.querySelectorAll('#experience,.topbar,.constellation-nav')].map(el=>({el,inert:el.inert}));
  muted.forEach(({el})=>el.inert=true);skip.focus({preventScroll:true});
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
    const p=clamp((now-start)/duration),eased=.13*p+.87*smooth(p),z=travel*eased;
    const camX=m*.23*Math.sin(p*Math.PI*2.0-.25),camY=m*.10*Math.sin(p*Math.PI*1.75+.5);
    overlay.style.opacity=String(smooth(p/.08)*smooth((1-p)/.20));
    world.style.transform='translate3d('+(-camX)+'px,'+(-camY)+'px,'+z+'px)';
    backdrop.style.transform='scale('+(1.06+.18*eased)+') translate('+(-camX/m*3.0)+'%, '+(-camY/m*3.4)+'%)';
    for(const o of nodes){
      const alpha=planetOpacity(o.z+z,lens),rounded=Math.round(alpha*100)/100;
      if(rounded!==o.alpha){o.el.style.opacity=String(rounded);o.el.style.visibility=rounded===0?'hidden':'visible';o.alpha=rounded;}
    }
    if(p>=.81)swap();
    if(p<1)raf=requestAnimationFrame(frame);else finish();
  };
  raf=requestAnimationFrame(frame);return true;
 }
}
root.PlanetFlight=PlanetFlight;
if(typeof module!=='undefined'&&module.exports)module.exports={PlanetFlight,createPlanetField,planetOpacity,smooth};
})(typeof window!=='undefined'?window:globalThis);
