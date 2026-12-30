(() => {
'use strict';
const $ = (id) => document.getElementById(id);
const CH={HOME:0,WISHES:1,PHOTO_GALLERY:2,MEMORIES:3,WORLDS:4,CAKE:5,LETTER:6,CAPSULE:7,FINALE:8};
const chapters = ['The beginning','The constellation','Floating photographs','Moments in orbit','Alternate realities','Make a wish','The letter','A time capsule','Happy birthday'];
const scenes = [...document.querySelectorAll('.scene')];
let chapter = 0;
const visited = new Set([0]);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nav = $('nav');
const flight = new window.StarFlight($('space-warp'),reduced);
const photoFlight = new window.PhotoFlight($('photo-flight'),reduced);
const planetFlight = new window.PlanetFlight($('planet-flight'),reduced);
const capsuleLaunch = new window.CapsuleLaunch($('capsule-launch'),reduced);
chapters.forEach((name,i)=>{
  const btn=document.createElement('button');btn.className='nav-dot';btn.setAttribute('aria-label',name);btn.title=name;btn.onclick=()=>navigate(i);nav.append(btn);
});
function go(index, focus=true){
  index=Math.max(0,Math.min(scenes.length-1,index));if(chapter===CH.CAKE&&index!==CH.CAKE) stopMicrophone();if(chapter===CH.PHOTO_GALLERY&&index!==CH.PHOTO_GALLERY)gallery.leave();chapter=index;visited.add(index);
  scenes.forEach((s,i)=>{s.hidden=i!==index;s.classList.toggle('active',i===index);});
  [...nav.children].forEach((b,i)=>{b.classList.toggle('active',i===index);b.classList.toggle('visited',visited.has(i));if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
  window.scrollTo({top:0,behavior:'instant'});
  if(index===CH.WISHES) requestAnimationFrame(drawLines);
  if(index===CH.PHOTO_GALLERY)gallery.enter();
  if(index===CH.FINALE) setTimeout(()=>burst(32),350);
  if(focus) scenes[index].querySelector('h1,h2')?.focus({preventScroll:true});
}
function navigate(index){
  index=Math.max(0,Math.min(scenes.length-1,index));
  if(index===chapter||flight.busy||photoFlight.busy||planetFlight.busy||capsuleLaunch.busy||$('wish-dialog').open||$('memory-dialog').open||$('photo-gallery-dialog').open)return;
  if(chapter===CH.CAKE)stopMicrophone();
  if(index===CH.PHOTO_GALLERY){go(index);return;}
  if(index===CH.MEMORIES&&chapter===CH.PHOTO_GALLERY){go(index);return;}
  if(index===CH.WORLDS){planetFlight.run(()=>go(index),{duration:4250});return;}
  const entering=chapter===CH.HOME&&index===CH.WISHES;
  flight.run(()=>go(index),{duration:entering?4400:1550,kind:entering?'enter':'chapter',from:{x:.5,y:.5},to:{x:.5,y:.5}});
}
document.querySelectorAll('[data-next]').forEach(b=>b.addEventListener('click',()=>navigate(chapter+1)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>navigate(Number(b.dataset.go))));
$('restart').onclick=()=>{if(flight.busy)return;found.clear();selectedWish=-1;renderWishes();$('wish-title').textContent='Choose a star';$('wish-text').textContent='Little wishes are waiting to be found.';resetCake();$('envelope').hidden=false;$('letter').hidden=true;$('letter-prompt').hidden=false;$('letter-next').disabled=true;navigate(0);};
$('celebrate').onclick=()=>burst(100);
go(0,false);
const music=$('music'), soundButton=$('sound');
music.volume=.65;
function syncSound(){const playing=!music.paused;soundButton.setAttribute('aria-pressed',String(playing));soundButton.setAttribute('aria-label',playing?'Pause ambient music':'Play ambient music');$('sound-icon').textContent=playing?'♫':'♩';$('sound-label').textContent=playing?'Sound on':'Sound off';}
soundButton.onclick=async()=>{if(music.paused){try{await music.play();}catch{$('sound-label').textContent='Sound unavailable';return;}}else music.pause();syncSound();};
music.addEventListener('play',syncSound);music.addEventListener('pause',syncSound);

const sky=$('sky'),ctx=sky.getContext('2d');
let sw,sh,particles=[];
function resizeSky(){
  const d=Math.min(devicePixelRatio||1,2);sw=window.innerWidth;sh=window.innerHeight;sky.width=sw*d;sky.height=sh*d;ctx.setTransform(d,0,0,d,0,0);
  const n=Math.min(250,Math.round(sw*sh/4300));particles=Array.from({length:n},()=>({x:Math.random()*sw,y:Math.random()*sh,r:Math.random()*.9+.25,a:Math.random()*.5+.15,p:Math.random()*Math.PI*2,s:Math.random()*.8+.3}));drawLines();
}
function animate(t=0){ctx.clearRect(0,0,sw,sh);particles.forEach(p=>{ctx.globalAlpha=p.a*(.75+.25*Math.sin(t*.0006*p.s+p.p));ctx.fillStyle=p.r>.9?'#e2c8c5':'#d1c9f9';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();});ctx.globalAlpha=1;if(!reduced)requestAnimationFrame(animate);}
const wishes=[
 ['Peace','May your mind find rest, even when the world feels too loud.',11,27],
 ['Courage','May you take the steps you have been afraid to take, at your own pace.',27,20],
 ['Joy','May a thousand ordinary moments make you smile for no particular reason.',63,27],
 ['Growth','May every new chapter bring you a little closer to the person you want to become.',86,19],
 ['Love','May you be surrounded by kindness, care, and the people who choose you.',77,53],
 ['Hope','May you remember that even the darkest skies still hold stars.',44,77],
 ['Freedom','May you feel free to follow whatever life is calling you toward.',25,60]
];
let selectedWish=-1;const found=new Set();const starNodes=[];
const wishDialog=$('wish-dialog');
const starPalettes=[0,1,2,3,0,1,2];
$('wish-return').onclick=()=>wishDialog.close();
$('wish-onward').onclick=()=>{wishDialog.close('onward');};
wishDialog.addEventListener('close',()=>{
  flight.release();
  const onward=wishDialog.returnValue==='onward';
  wishDialog.returnValue='';
  if(onward)navigate(CH.PHOTO_GALLERY);
  else if(chapter===CH.WISHES)starNodes[selectedWish]?.focus({preventScroll:true});
});
function showWish(i){
  const w=wishes[i],firstVisit=!found.has(i);
  selectedWish=i;found.add(i);
  $('wish-title').textContent=w[0];
  $('wish-text').textContent=w[1];
  $('wish-onward').hidden=found.size!==wishes.length;
  $('wish-return').firstChild.textContent=found.size===wishes.length?'Explore the stars again ':'Explore another star ';
  renderWishes();drawLines();
  wishDialog.returnValue='';
  wishDialog.showModal();
  $('wish-return').focus({preventScroll:true});
  if(firstVisit&&found.size===wishes.length)burst(20);
}
wishes.forEach((w,i)=>{
  const b=document.createElement('button');
  b.className='star';b.style.left=w[2]+'%';b.style.top=w[3]+'%';
  b.style.setProperty('--delay',(-i*.35)+'s');b.dataset.palette=String(starPalettes[i]);
  b.innerHTML='<span class="star-object" aria-hidden="true"></span>';
  b.setAttribute('aria-label','Explore star '+(i+1));
  b.setAttribute('aria-pressed','false');
  b.onclick=()=>{
    if(flight.busy||photoFlight.busy||planetFlight.busy||capsuleLaunch.busy||wishDialog.open)return;
    const to=window.starFlightPoint(b);
    flight.visit(()=>showWish(i),{to,palette:starPalettes[i],seed:8217+i*1937});
  };
  $('stars').append(b);starNodes.push(b);
});
function renderWishes(){
  starNodes.forEach((b,i)=>{
    b.classList.toggle('found',found.has(i));
    b.setAttribute('aria-pressed',String(i===selectedWish));
    b.setAttribute('aria-label',found.has(i)?'Revisit '+wishes[i][0]+' star':'Explore star '+(i+1));
  });
  $('wish-count').textContent=found.size+' of '+wishes.length+' wishes discovered';
}
function drawLines(){const map=$('star-map'),c=$('star-lines');if(!map||!c||!map.clientWidth)return;const w=map.clientWidth,h=map.clientHeight,d=Math.min(devicePixelRatio||1,2);c.width=w*d;c.height=h*d;const g=c.getContext('2d');g.scale(d,d);g.clearRect(0,0,w,h);const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0],[2,4]];edges.forEach(([a,b])=>{g.beginPath();g.moveTo(wishes[a][2]*w/100,wishes[a][3]*h/100);g.lineTo(wishes[b][2]*w/100,wishes[b][3]*h/100);g.lineWidth=1;g.strokeStyle=found.has(a)&&found.has(b)?'#cfb8eea8':'#a994d343';g.stroke();});}
window.addEventListener('resize',()=>{resizeSky();if(reduced)animate();});resizeSky();animate();
const memoryText=[
 'Good things don’t lose their value simply because time has passed.',
 'Some chapters teach us something we carry forward long after they end.',
 'Even from a distance, it is possible to wish someone well.'
];
const memoryTitles=['Light','Time','Distance'];
const personalPhotos=window.JensPhotos;
const gallery=new window.FloatingPhotoGallery($('scene-photo-gallery'),$('photo-gallery-viewport'),$('photo-gallery-field'),$('photo-gallery-dialog'),personalPhotos,reduced);
document.querySelectorAll('[data-photo]').forEach(el=>personalPhotos.setTile(el,el.dataset.photo));
const warmPhoto=id=>{const img=new Image();img.decoding='async';img.src=personalPhotos.url(id);};
// Warm a small number of nearby flight photos ahead of the first memory transition.
const warmMemories=()=>personalPhotos.front.forEach(warmPhoto);
if('requestIdleCallback' in window)window.requestIdleCallback(warmMemories,{timeout:1500});else setTimeout(warmMemories,650);
const memoryStage=$('memory-stage'),memoryPlane=$('memory-plane'),memoryDialog=$('memory-dialog'),memoryPanel=$('memory-dialog-panel');
const memoryButtons=[...document.querySelectorAll('[data-memory]')];
let memoryOpener=null,memoryOpenAnimation=null,memoryCollection=0,memoryPhotoIndex=0;
function renderMemoryPhoto(){
 const c=personalPhotos.collections[memoryCollection];
 const id=c.ids[memoryPhotoIndex];
 const img=$('memory-dialog-photo');personalPhotos.setImage(img,id);
 img.alt='Photograph of Jens, '+c.title+' collection, '+(memoryPhotoIndex+1)+' of '+c.ids.length;
 $('memory-gallery-count').textContent=(memoryPhotoIndex+1)+' / '+c.ids.length;
 $('memory-previous').disabled=c.ids.length<2;$('memory-next').disabled=c.ids.length<2;
 warmPhoto(c.ids[(memoryPhotoIndex+1)%c.ids.length]);
}
function advanceMemory(delta){
 if(!memoryDialog.open)return;
 const c=personalPhotos.collections[memoryCollection];
 memoryPhotoIndex=(memoryPhotoIndex+delta+c.ids.length)%c.ids.length;
 renderMemoryPhoto();
}
$('memory-previous').onclick=()=>advanceMemory(-1);
$('memory-next').onclick=()=>advanceMemory(1);
memoryDialog.addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advanceMemory(e.key==='ArrowLeft'?-1:1);}
});
function showMemory(button){
  if(flight.busy||photoFlight.busy||planetFlight.busy||capsuleLaunch.busy||memoryDialog.open)return;
  const i=Number(button.dataset.memory);if(!Number.isInteger(i)||i<0||i>=memoryText.length)return;
  const start=button.getBoundingClientRect();memoryOpener=button;
  memoryButtons.forEach(b=>{b.classList.toggle('remembered',b===button||b.classList.contains('remembered'));});
  $('memory-dialog-title').textContent=memoryTitles[i];$('memory-dialog-caption').textContent=memoryTitles[i];
  $('memory-dialog-text').textContent=memoryText[i];memoryCollection=i;memoryPhotoIndex=0;renderMemoryPhoto();
  memoryDialog.showModal();$('memory-return').focus({preventScroll:true});
  if(!reduced&&memoryPanel.animate){
    const end=memoryPanel.getBoundingClientRect(),dx=(start.left+start.width/2)-(end.left+end.width/2),dy=(start.top+start.height/2)-(end.top+end.height/2);
    const scale=Math.max(.17,Math.min(.68,start.width/Math.max(1,end.width)));
    memoryOpenAnimation=memoryPanel.animate([
      {transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+scale+') rotate(-6deg)',opacity:.55},
      {transform:'translate3d(0,0,0) scale(1) rotate(0deg)',opacity:1}
    ],{duration:620,easing:'cubic-bezier(.19,1,.22,1)'});
  }
}
memoryButtons.forEach(b=>b.onclick=()=>showMemory(b));
$('memory-return').onclick=()=>memoryDialog.close();
memoryDialog.addEventListener('click',e=>{if(e.target===memoryDialog)memoryDialog.close();});
memoryDialog.addEventListener('close',()=>{
  if(memoryOpenAnimation){memoryOpenAnimation.cancel();memoryOpenAnimation=null;}
  if(chapter===CH.MEMORIES)memoryOpener?.focus({preventScroll:true});
  memoryOpener=null;
});
if(!reduced){
  memoryStage.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return;
    const r=memoryStage.getBoundingClientRect();
    if(!r.width||!r.height)return;
    const x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width/2))),y=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/(r.height/2)));
    memoryPlane.style.setProperty('--pan-x',(x*6)+'deg');memoryPlane.style.setProperty('--pan-y',(-y*4)+'deg');
  });
  memoryStage.addEventListener('pointerleave',()=>{memoryPlane.style.setProperty('--pan-x','0deg');memoryPlane.style.setProperty('--pan-y','0deg');});
}
for(let i=0;i<34;i++){
  const s=document.createElement('span'),x=((i*37.83+4)%100),y=((i*71.21+11)%100),size=(i%5===0?5:2+i%3);
  s.style.setProperty('--sx',x+'%');s.style.setProperty('--sy',y+'%');s.style.setProperty('--spark-size',size+'px');
  s.style.setProperty('--sd',(-i*.37)+'s');s.style.setProperty('--st',(3.8+i%5*.83)+'s');$('memory-sparkles').append(s);
}
const worlds=[
 ['A WORLD OF PEACE','In this universe, life is a little gentler with you. May you find quiet mornings, lighter days, and a place where you can simply be.'],
 ['A WORLD OF WONDER','In this universe, the familiar becomes extraordinary. May you discover unexpected places, new dreams, and reasons to look forward to tomorrow.'],
 ['A WORLD OF COURAGE','In this universe, you trust yourself a little more. May you choose what feels right for you and find the courage to begin again whenever you need to.']
];
const worldPhoto=$('world-photo');personalPhotos.setImage(worldPhoto,personalPhotos.worldIds[0]);
document.querySelectorAll('[data-world]').forEach(b=>b.onclick=()=>{
 document.querySelectorAll('[data-world]').forEach(x=>x.classList.toggle('selected',x===b));
 const i=Number(b.dataset.world),[label,msg]=worlds[i];$('world-label').textContent=label;$('world-text').textContent=msg;
 personalPhotos.setImage(worldPhoto,personalPhotos.worldIds[i]);
 if(!reduced&&worldPhoto.animate)worldPhoto.animate([{opacity:.25,transform:'scale(1.06)'},{opacity:1,transform:'scale(1)'}],{duration:580,easing:'ease-out'});
});
let remaining=5;
const candleNodes=[];
for(let i=0;i<5;i++){const btn=document.createElement('button');btn.className='candle';btn.setAttribute('aria-label','Extinguish candle '+(i+1));btn.innerHTML='<span class="flame"></span><span class="wick"></span><span class="wax"></span>';btn.onclick=()=>blow(btn);$('candles').append(btn);candleNodes.push(btn);}
function blow(b){if(b.classList.contains('out'))return;b.classList.add('out');b.disabled=true;remaining--;updateCake();}
function updateCake(){$('cake-status').textContent=remaining>0?remaining+' candle'+(remaining===1?'':'s')+' waiting for your wish.':'May your wish find its way to you.';$('cake-next').disabled=remaining!==0;$('blow-all').disabled=remaining===0;if(remaining===0){stopMicrophone('Your wish is in the stars.');$('mic-toggle').disabled=true;burst(58);}}
function resetCake(){stopMicrophone();remaining=5;$('mic-toggle').disabled=false;$('mic-status').textContent='Your microphone is used only here on your device.';candleNodes.forEach(b=>{b.classList.remove('out');b.disabled=false});updateCake();}
$('blow-all').onclick=()=>candleNodes.forEach(blow);

const mic = {phase:'off', epoch:0, stream:null, context:null, frame:0, resumeMusic:false};
const micButton=$('mic-toggle'), micLabel=$('mic-button-label'), micStatus=$('mic-status'), micFeedback=$('mic-feedback'), micLevel=$('mic-level'), cakeSpace=document.querySelector('.cake-space');
function setMicPhase(phase){
  mic.phase=phase;
  micButton.setAttribute('aria-pressed',String(phase!=='off'));
  micLabel.textContent=phase==='requesting'?'Cancel microphone':phase==='listening'?'Stop listening':'Enable microphone';
  micButton.classList.toggle('listening',phase==='listening');
  micFeedback.hidden=phase!=='listening';
  if(phase==='off'){micLevel.style.width='0%';cakeSpace.classList.remove('wind');cakeSpace.style.removeProperty('--wind');}
}
function stopMicrophone(message,restore=true){
  if(mic.phase==='off'){if(message)micStatus.textContent=message;return;}
  mic.epoch++;
  cancelAnimationFrame(mic.frame);mic.frame=0;
  if(mic.stream){mic.stream.getTracks().forEach(t=>t.stop());mic.stream=null;}
  if(mic.context){const ctx=mic.context;mic.context=null;if(ctx.state!=='closed')ctx.close().catch(()=>{});}
  const wasPlaying=mic.resumeMusic;mic.resumeMusic=false;
  setMicPhase('off');soundButton.disabled=false;soundButton.removeAttribute('title');
  micStatus.textContent=message||'Microphone off. Enable it when you are ready to blow.';
  if(wasPlaying&&restore)music.play().catch(()=>{});
}
async function startMicrophone(){
  if(remaining===0||mic.phase!=='off')return;
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||!AudioContextClass){
    micStatus.textContent='Microphone access is unavailable in this browser. Open the site in Chrome or Safari, or use the manual option.';return;
  }
  const myEpoch=++mic.epoch;setMicPhase('requesting');
  micStatus.textContent='Allow microphone access when your browser asks.';
  mic.resumeMusic=!music.paused;if(mic.resumeMusic)music.pause();soundButton.disabled=true;soundButton.title='Sound is paused while the microphone listens';
  let stream;
  try{
    const ctx=new AudioContextClass();mic.context=ctx;
    const resumed=ctx.resume().catch(()=>{});
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
    if(myEpoch!==mic.epoch){stream.getTracks().forEach(t=>t.stop());return;}
    mic.stream=stream;
    await resumed;
    if(myEpoch!==mic.epoch){stream.getTracks().forEach(t=>t.stop());return;}
    if(ctx.state!=='running')await ctx.resume();
    if(myEpoch!==mic.epoch){stream.getTracks().forEach(t=>t.stop());return;}
    const source=ctx.createMediaStreamSource(stream), analyser=ctx.createAnalyser();
    analyser.fftSize=1024;analyser.smoothingTimeConstant=.25;source.connect(analyser);
    const samples=new Float32Array(analyser.fftSize), frequencies=new Uint8Array(analyser.frequencyBinCount);
    const detector=new window.BreathDetector();let lastTime=performance.now(), announced=false;
    // Do not connect the microphone to a speaker or record a stream.
    setMicPhase('listening');micStatus.textContent='Listening… stay quiet for a moment.';
    stream.getAudioTracks().forEach(t=>t.addEventListener('ended',()=>{if(myEpoch===mic.epoch)stopMicrophone('The microphone disconnected. You can try again or tap the candles.');},{once:true}));
    function frame(now){
      if(myEpoch!==mic.epoch||mic.phase!=='listening'||chapter!==CH.CAKE)return;
      const dt=now-lastTime;lastTime=now;
      analyser.getFloatTimeDomainData(samples);analyser.getByteFrequencyData(frequencies);
      let squares=0,total=0,air=0;
      for(const sample of samples)squares+=sample*sample;
      const hzPerBin=ctx.sampleRate/analyser.fftSize;
      for(let i=1;i<frequencies.length;i++){const freq=i*hzPerBin;if(freq>7000)break;if(freq<100)continue;const energy=frequencies[i]*frequencies[i];total+=energy;if(freq>=900)air+=energy;}
      const result=detector.step(Math.sqrt(squares/samples.length),total?air/total:0,dt);
      if(result.ready&&!announced){announced=true;micStatus.textContent='Ready! Gently blow toward your microphone.';}
      micLevel.style.width=Math.round(result.level*100)+'%';
      cakeSpace.style.setProperty('--wind',String(result.level));
      cakeSpace.classList.toggle('wind',result.blowing);
      if(result.extinguish){const candle=candleNodes.find(c=>!c.classList.contains('out'));if(candle)blow(candle);}
      if(myEpoch===mic.epoch&&mic.phase==='listening')mic.frame=requestAnimationFrame(frame);
    }
    mic.frame=requestAnimationFrame(frame);
  }catch(error){
    if(myEpoch!==mic.epoch){if(stream)stream.getTracks().forEach(t=>t.stop());return;}
    const denied=error?.name==='NotAllowedError'||error?.name==='PermissionDeniedError';
    stopMicrophone(denied?'Microphone permission was not granted. Allow it in your browser settings or use the manual option.':'The microphone is unavailable. You can still tap the candles or use the manual option.');
  }
}
micButton.onclick=()=>mic.phase==='off'?startMicrophone():stopMicrophone();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mic.phase!=='off')stopMicrophone('Microphone paused for your privacy. Enable it again when ready.',false);});
window.addEventListener('pagehide',()=>stopMicrophone(undefined,false));

$('envelope').onclick=()=>{$('envelope').hidden=true;$('letter-prompt').hidden=true;$('letter').hidden=false;$('letter-next').disabled=false;};
let savedNote='',sealedAt='',persisted=false;
const download=$('download-note'),capsuleEditor=$('capsule-editor'),capsuleSealed=$('capsule-sealed'),noteInput=$('future-note'),capsuleStatus=$('capsule-status');
function showSealed(message){
 capsuleEditor.hidden=true;capsuleSealed.hidden=false;capsuleStatus.textContent=message;
}
function showEditor(){
 capsuleSealed.hidden=true;capsuleEditor.hidden=false;noteInput.value=savedNote;capsuleStatus.textContent='';noteInput.focus({preventScroll:true});
}
try{
 savedNote=localStorage.getItem('jens-future-note')||'';sealedAt=localStorage.getItem('jens-future-note-date')||'';
 if(savedNote){persisted=true;noteInput.value=savedNote;showSealed('Your previous letter is saved in this browser.');}
}catch{}
$('edit-note').onclick=()=>showEditor();
$('seal-note').onclick=()=>{
 if(capsuleLaunch.busy)return;
 const note=noteInput.value.trim();
 if(!note){capsuleStatus.textContent='Write a little something first.';noteInput.focus();return;}
 savedNote=note;sealedAt=new Date().toISOString();persisted=false;
 try{localStorage.setItem('jens-future-note',note);localStorage.setItem('jens-future-note-date',sealedAt);persisted=true;}catch{}
 capsuleLaunch.run(note,()=>showSealed(persisted?'Saved in this browser only. Keep a copy of your letter as a PDF.':'Your browser could not save the letter. Download a PDF copy to keep it.'));
};
download.onclick=()=>{
 if(!savedNote)return;
 download.disabled=true;
 try{
  const blob=window.CapsuleKeepsake.createKeepsake(savedNote,sealedAt),url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='Jens-Time-Capsule.pdf';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  capsuleStatus.textContent='Your PDF keepsake is ready. Check your downloads.';
 }catch(error){capsuleStatus.textContent='The PDF could not be created in this browser. Please try again.';console.warn('Capsule PDF unavailable',error);}
 finally{download.disabled=false;}
};
function burst(count){if(reduced)return;const layer=$('celebration');for(let i=0;i<count;i++){const b=document.createElement('span');b.className='spark';b.textContent=i%3===0?'✦':'·';const a=Math.random()*Math.PI*2,dist=80+Math.random()*Math.max(window.innerWidth,window.innerHeight)*.43;b.style.setProperty('--x',(45+Math.random()*10)+'%');b.style.setProperty('--y',(43+Math.random()*13)+'%');b.style.setProperty('--dx',Math.cos(a)*dist+'px');b.style.setProperty('--dy',Math.sin(a)*dist+'px');b.style.setProperty('--size',(9+Math.random()*18)+'px');b.style.setProperty('--duration',(1.1+Math.random()*1.6)+'s');b.style.color=['#e9c6ae','#d0bbef','#fff5db'][i%3];layer.append(b);b.addEventListener('animationend',()=>b.remove(),{once:true});}}
})();
