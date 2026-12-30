/* Fold the private letter, send it symbolically toward the galaxy, and chime. */
(function(root){
'use strict';
class CapsuleLaunch{
 constructor(overlay,reduced=false){
  this.overlay=overlay;this.reduced=reduced;this.busy=false;
  this.skip=overlay?.querySelector('button');this.note=overlay?.querySelector('.launch-note-text');
  this.audioData=null;
 }
 prepareSound(){
  // Resume within the actual save-button gesture; the chime is played at the sparkle.
  const AudioContextClass=root.AudioContext||root.webkitAudioContext;
  if(!AudioContextClass)return null;
  try{
   const ctx=new AudioContextClass();ctx.resume().catch(()=>{});
   if(!this.audioData)this.audioData=fetch('assets/capsule-chime.mp3').then(r=>{if(!r.ok)throw new Error('Chime unavailable');return r.arrayBuffer();}).catch(()=>null);
   const decoded=this.audioData.then(data=>data?ctx.decodeAudioData(data.slice(0)).catch(()=>null):null);
   return {ctx,decoded};
  }catch{return null;}
 }
 async chime(prepared){
  if(prepared){
   try{const buffer=await prepared.decoded;if(buffer&&prepared.ctx.state==='running'){const source=prepared.ctx.createBufferSource(),gain=prepared.ctx.createGain();gain.gain.value=.68;source.buffer=buffer;source.connect(gain);gain.connect(prepared.ctx.destination);source.start();source.onended=()=>prepared.ctx.close().catch(()=>{});return;}}catch{}
   prepared.ctx.close().catch(()=>{});
  }
  const audio=document.getElementById('capsule-chime');if(audio){audio.currentTime=0;audio.volume=.68;audio.play().catch(()=>{});}
 }
 run(note,complete){
  if(this.busy)return false;
  const prepared=this.prepareSound();
  if(this.reduced||!this.overlay||!this.skip){complete();this.chime(prepared);return true;}
  this.busy=true;
  const overlay=this.overlay,skip=this.skip;
  this.note.textContent=note;
  overlay.hidden=false;overlay.classList.remove('launching');void overlay.offsetWidth;overlay.classList.add('launching');
  const muted=[...document.querySelectorAll('#experience,.topbar,.constellation-nav')].map(el=>({el,inert:el.inert}));
  muted.forEach(({el})=>{el.inert=true;});skip.focus({preventScroll:true});
  let completeCalled=false,chimed=false,finished=false;
  function callComplete(){if(!completeCalled){completeCalled=true;complete();}}
  const sparkle=()=>{if(chimed)return;chimed=true;this.chime(prepared);};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();finish(true);}};
  const finish=(skipped=false)=>{
   if(finished)return;finished=true;clearTimeout(chimeTimer);clearTimeout(endTimer);
   try{if(!chimed&&!skipped)sparkle();else if(!chimed&&prepared)prepared.ctx.close().catch(()=>{});callComplete();}finally{
    overlay.classList.remove('launching');overlay.hidden=true;skip.onclick=null;document.removeEventListener('keydown',key);
    muted.forEach(({el,inert})=>{el.inert=inert;});this.busy=false;document.getElementById('download-note')?.focus({preventScroll:true});
   }
  };
  const chimeTimer=setTimeout(sparkle,3050),endTimer=setTimeout(()=>finish(false),4450);
  skip.onclick=()=>finish(true);document.addEventListener('keydown',key);
  return true;
 }
}
root.CapsuleLaunch=CapsuleLaunch;
if(typeof module!=='undefined'&&module.exports)module.exports={CapsuleLaunch};
})(typeof window!=='undefined'?window:globalThis);
