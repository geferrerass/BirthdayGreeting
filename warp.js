/* A dimensional star voyage. Extruded star meshes, perspective projection,
   depth-sorted surfaces, camera motion and parallax; no external 3D runtime. */
(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const tau=Math.PI*2;
function project(x,y,z,cx,cy,focal){const scale=focal/Math.max(.08,z);return {x:cx+x*scale,y:cy+y*scale};}
function point(el){if(!el)return {x:.5,y:.5};const r=el.getBoundingClientRect();return {x:clamp((r.left+r.width/2)/Math.max(1,innerWidth)),y:clamp((r.top+r.height/2)/Math.max(1,innerHeight))};}
function mesh(points=5){
 const v=[[0,0,-.29],[0,0,.23]],faces=[],n=points*2;
 for(let i=0;i<n;i++){const a=-Math.PI/2+i*Math.PI/points,r=i%2?.46:1;v.push([Math.cos(a)*r,Math.sin(a)*r,-.035]);}
 for(let i=0;i<n;i++){const a=-Math.PI/2+i*Math.PI/points,r=i%2?.46:1;v.push([Math.cos(a)*r,Math.sin(a)*r,.075]);}
 for(let i=0;i<n;i++){
  const a=2+i,b=2+(i+1)%n,c=a+n,d=b+n;
  faces.push([0,b,a],[1,c,d],[a,b,d,c]);
 }
 return {v,faces};
}
const mesh5=mesh(5),mesh4=mesh(4);
const palettes=[
 {base:[231,169,90],edge:[255,225,172],glow:'255,184,112'},
 {base:[198,168,229],edge:[252,226,255],glow:'197,153,255'},
 {base:[158,190,236],edge:[216,239,255],glow:'147,194,255'},
 {base:[238,181,165],edge:[255,233,209],glow:'255,180,162'}
];
function transform(v,ax,ay,az){
 const [x,y,z]=v,cx=Math.cos(ax),sx=Math.sin(ax),cy=Math.cos(ay),sy=Math.sin(ay),cz=Math.cos(az),sz=Math.sin(az);
 const x1=x,y1=y*cx-z*sx,z1=y*sx+z*cx;
 const x2=x1*cy+z1*sy,y2=y1,z2=-x1*sy+z1*cy;
 return [x2*cz-y2*sz,x2*sz+y2*cz,z2];
}
function rgbShade(rgb,l){return 'rgb('+rgb.map(c=>Math.round(clamp(c*l+Math.max(0,l-1)*33,0,255))).join(',')+')';}
function cross(a,b,c){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];}
function randomGenerator(seed=7321){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};}
function createField(w,h,distance,seed){
 const rand=randomGenerator(seed),stars=[],dust=[],aspect=clamp(w/h,.54,1.8),xs=Math.sqrt(aspect),ys=1/xs;
 function add(x,y,z,size,palette,points=5){
  stars.push({x:x*xs,y:y*ys,z,size,palette:palettes[palette%palettes.length],shape:points===4?mesh4:mesh5,rx:(rand()-.5)*.8,ry:(rand()-.5)*1.3,rz:(rand()-.5)*1.1,spin:(rand()-.5)*.63,phase:rand()*tau});
 }
 // A few clearly readable stars at the very front, like hanging objects in a film.
 add(-.98,-.66,2.7,.55,0);add(.95,-.42,2.6,.49,1);add(-.57,.82,2.8,.45,2);add(.85,.91,3.4,.57,0);add(.19,-.88,4.6,.42,3,4);
 const rows=Math.ceil((distance+23)/2.5);
 for(let i=0;i<rows;i++){
  const z=3.7+i*2.5;
  const n=i<3?4:5;
  for(let j=0;j<n;j++){
   const a=(j/n)*tau+rand()*.72+i*.54,r=.68+rand()*3.65;
   const x=Math.cos(a)*r,y=Math.sin(a)*r;
   add(x,y,z+rand()*1.5,.30+rand()*.53,Math.floor(rand()*4),rand()<.21?4:5);
  }
 }
 // A very distant central light serves as a destination, framed by the orbiting stars.
 add(.04,-.05,distance+3.5,.60,1,4);
 for(let i=0;i<150;i++){
  const z=1.6+rand()*(distance+27),a=rand()*tau,r=.12+Math.pow(rand(),.65)*6.1;
  dust.push({x:Math.cos(a)*r*xs,y:Math.sin(a)*r*ys,z,size:.013+rand()*.031,phase:rand()*tau,palette:rand()<.58?'255,213,157':'202,180,255'});
 }
 return {stars,dust};
}
function glow(ctx,x,y,r,color,alpha){
 if(r<2)return;
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'rgba('+color+','+alpha+')');g.addColorStop(.25,'rgba('+color+','+(alpha*.40)+')');g.addColorStop(1,'rgba('+color+',0)');
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function drawStar(ctx,obj,camera,cx,cy,focal,w,h,time){
 const xx=obj.x-camera.x+(obj.stationary?0:.065*Math.sin(time*.8+obj.phase)), yy=obj.y-camera.y+(obj.stationary?0:.085*Math.cos(time*.6+obj.phase)),zz=obj.z-camera.z;
 if(zz<obj.size*.76+.12)return false;
 const center=project(xx,yy,zz,cx,cy,focal),radius=focal*obj.size/zz;
 if(center.x+radius*1.6<0||center.x-radius*1.6>w||center.y+radius*1.6<0||center.y-radius*1.6>h)return false;
 const depthAlpha=clamp((zz-.42)/.82)*clamp(1-(zz-22)/28,.36,1);
 const alpha=depthAlpha;
 if(radius<1.8){ctx.globalAlpha=alpha;ctx.fillStyle='rgb('+obj.palette.edge.join(',')+')';ctx.beginPath();ctx.arc(center.x,center.y,Math.max(.5,radius*.55),0,tau);ctx.fill();ctx.globalAlpha=1;return true;}
 ctx.globalAlpha=alpha;
 glow(ctx,center.x,center.y,Math.min(290,radius*1.78),obj.palette.glow,clamp(.20+radius*.0012,.18,.39));
 const ax=obj.rx+Math.sin(time*.65+obj.phase)*.25;
 const ay=obj.ry+Math.sin(time*.42+obj.phase)*.37;
 const az=obj.rz+time*obj.spin;
 const verts=obj.shape.v.map(v=>{const q=transform(v,ax,ay,az);return [q[0]*obj.size+xx,q[1]*obj.size+yy,q[2]*obj.size+zz]});
 if(verts.some(v=>v[2]<.09)){ctx.globalAlpha=1;return false;}
 const projected=verts.map(v=>project(v[0],v[1],v[2],cx,cy,focal));
 const faces=[];
 for(const face of obj.shape.faces){
  const a=verts[face[0]],b=verts[face[1]],c=verts[face[2]],n=cross(a,b,c);
  const length=Math.hypot(...n)||1;
  const normal=n.map(v=>v/length);
  // Cull faces turned away from the camera, retaining visible bevels.
  if(normal[0]*-a[0]+normal[1]*-a[1]+normal[2]*-a[2]<=0)continue;
  const light=clamp(.68+.55*(-.44*normal[0]-.56*normal[1]-.69*normal[2]),.45,1.24);
  faces.push({face,z:face.reduce((sum,j)=>sum+verts[j][2],0)/face.length,light});
 }
 faces.sort((a,b)=>b.z-a.z);
 for(const f of faces){
  ctx.beginPath();f.face.forEach((i,j)=>{const p=projected[i];if(j)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y)});ctx.closePath();
  ctx.fillStyle=rgbShade(obj.palette.base,f.light);ctx.fill();
  ctx.lineWidth=clamp(radius*.005,.35,1.1);ctx.strokeStyle='rgba('+obj.palette.edge.join(',')+',.56)';ctx.stroke();
 }
 // A tiny soft highlight along the facets gives a glasslike finish, rather than a flat icon.
 if(radius>17){ctx.globalAlpha=alpha*.5;glow(ctx,center.x-radius*.13,center.y-radius*.15,radius*.44,obj.palette.edge.join(','),.24);}
 ctx.globalAlpha=1;
 return true;
}
function drawDust(ctx,p,camera,cx,cy,focal,w,h,time){
 const z=p.z-camera.z;if(z<.18)return;
 const q=project(p.x-camera.x,p.y-camera.y,z,cx,cy,focal),r=clamp(focal*p.size/z,.45,10);
 if(q.x<-20||q.x>w+20||q.y<-20||q.y>h+20)return;
 let a=clamp(z/.65)*(.4+.33*Math.sin(p.phase+time*1.25)**2);
 ctx.globalAlpha=a;
 if(r>1.6)glow(ctx,q.x,q.y,r*3.1,p.palette,.47);
 ctx.fillStyle='rgba('+p.palette+',.92)';ctx.beginPath();ctx.arc(q.x,q.y,r,0,tau);ctx.fill();ctx.globalAlpha=1;
}
class StarFlight{
 constructor(overlay,reduced=false){this.overlay=overlay;this.canvas=overlay?.querySelector('canvas');this.backdrop=overlay?.querySelector('.voyage-backdrop');this.skip=overlay?.querySelector('button');this.ctx=this.canvas?.getContext('2d');this.reduced=reduced;this.busy=false;}
 release(){
  if(!this.overlay||this.busy)return;
  this.overlay.hidden=true;this.overlay.style.opacity='0';
  this.overlay.classList.remove('arrived');
  if(this.skip){this.skip.hidden=true;this.skip.onclick=null;}
  if(this.ctx&&this.canvas)this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
 }
 visit(arrive,{to={x:.5,y:.5},palette=0,seed=4217,duration=1700}={}){
  if(this.busy)return false;
  if(this.reduced||!this.ctx){arrive();return true;}
  this.busy=true;
  const overlay=this.overlay,canvas=this.canvas,ctx=this.ctx,backdrop=this.backdrop,skip=this.skip;
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),dpr=Math.min(devicePixelRatio||1,1.5);
  const focal=Math.min(w,h)*1.04,cx=w/2,cy=h/2;
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  overlay.hidden=false;overlay.classList.remove('arrived');overlay.style.opacity='0';skip.hidden=true;
  const z=14.5,size=.97,landingY=h*(h<550?.23:.30);
  const target={
    x:(to.x*w-cx)*z/focal,y:(to.y*h-cy)*z/focal,z,size,
    palette:palettes[palette%palettes.length],shape:mesh5,
    rx:.13,ry:-.43,rz:-.14,spin:.24,phase:.42,stationary:true
  };
  const endRadius=Math.min(w*.23,h*.18,155),endDepth=focal*size/endRadius;
  const finishZ=z-endDepth;
  const endX=target.x,endY=target.y-(landingY-cy)*endDepth/focal;
  const {stars,dust}=createField(w,h,finishZ,seed);
  let start=null,raf=0,finished=false;
  const draw=p=>{
    const time=duration*p/1000;
    const travel=smooth(p),fast=.11*p+.89*travel;
    // The clicked object is a fixed point in 3D space; the camera flies to it.
    const camera={x:endX*travel+.27*Math.sin(Math.PI*p)*Math.sin(6*p),y:endY*travel+.16*Math.sin(Math.PI*p),z:finishZ*fast};
    overlay.style.opacity=String(smooth(p/.15));
    backdrop.style.transform='scale('+(1.03+.16*travel)+') translate('+(-camera.x*.46)+'%, '+(-camera.y*.46)+'%)';
    ctx.clearRect(0,0,w,h);
    const layers=stars.map(s=>({obj:s,z:s.z-camera.z,star:true})).concat(dust.map(s=>({obj:s,z:s.z-camera.z,star:false}))).filter(s=>s.z>.16).sort((a,b)=>b.z-a.z);
    for(const layer of layers){
      // Keep space around the chosen star clear as we arrive.
      if(layer.star&&p>.68&&layer.z<endDepth*1.4)continue;
      if(layer.star)drawStar(ctx,layer.obj,camera,cx,cy,focal,w,h,time);else drawDust(ctx,layer.obj,camera,cx,cy,focal,w,h,time);
    }
    drawStar(ctx,target,camera,cx,cy,focal,w,h,time);
  };
  const finish=()=>{
    if(finished)return;finished=true;cancelAnimationFrame(raf);
    this.busy=false;overlay.style.opacity='1';overlay.classList.add('arrived');
    arrive();
  };
  const frame=now=>{
    if(finished)return;
    if(start===null)start=now;
    const p=clamp((now-start)/duration);
    try{draw(p);}catch(error){this.busy=false;this.release();finished=true;arrive();return;}
    if(p<1)raf=requestAnimationFrame(frame);else finish();
  };
  raf=requestAnimationFrame(frame);return true;
 }
 run(change,{duration=1550,from={x:.5,y:.5},to={x:.5,y:.5},kind='chapter'}={}){
  if(this.busy)return false;
  if(this.reduced||!this.ctx){change();return true;}
  this.busy=true;
  const overlay=this.overlay,canvas=this.canvas,ctx=this.ctx,backdrop=this.backdrop,skip=this.skip;
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),dpr=Math.min(devicePixelRatio||1,1.5);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  overlay.hidden=false;overlay.style.opacity='0';skip.hidden=duration<2300;
  const focal=Math.min(w,h)*1.04;
  const distance=kind==='enter'?20.7:kind==='star'?4.1:8.8;
  const {stars,dust}=createField(w,h,distance,kind==='enter'?90127:Math.round(Math.random()*200000));
  let start=null,swapped=false,finished=false,raf=0;
  function swap(){if(!swapped){swapped=true;change();}}
  const finish=()=>{
   if(finished)return;finished=true;cancelAnimationFrame(raf);
   try{swap();}finally{overlay.hidden=true;overlay.style.opacity='0';skip.onclick=null;ctx.clearRect(0,0,w,h);this.busy=false;}
  };
  skip.onclick=finish;
  const frame=now=>{
   if(finished)return;
   if(start===null)start=now;
   const p=clamp((now-start)/duration),time=(now-start)/1000;
   try{
    const fadeIn=smooth(p/(kind==='enter'?.075:.15)),fadeOut=smooth((1-p)/.18);
    overlay.style.opacity=String(fadeIn*fadeOut);
    const travel=.18*p+.82*smooth(p);
    const camera={x:.34*Math.sin(p*tau-.7)+.10*Math.sin(p*4),y:.16*Math.sin(p*Math.PI*1.8+.3),z:distance*travel};
    const cx=w*(.5+.27*((from.x+(to.x-from.x)*smooth(p))-.5))+.022*w*Math.sin(p*tau);
    const cy=h*(.5+.25*((from.y+(to.y-from.y)*smooth(p))-.5))+.014*h*Math.cos(p*tau);
    backdrop.style.transform='scale('+(1.07+.11*travel)+') translate('+(-camera.x*1.6)+'%, '+(-camera.y*1.3)+'%)';
    ctx.clearRect(0,0,w,h);
    // Back-to-front painter's ordering produces natural overlaps and parallax.
    const items=stars.map(s=>({obj:s,z:s.z-camera.z,star:true})).concat(dust.map(s=>({obj:s,z:s.z-camera.z,star:false}))).filter(s=>s.z>.16).sort((a,b)=>b.z-a.z);
    for(const layer of items){if(layer.star)drawStar(ctx,layer.obj,camera,cx,cy,focal,w,h,time);else drawDust(ctx,layer.obj,camera,cx,cy,focal,w,h,time);}
    // Let the voyage occupy most of the entrance before the final reveal.
    if(p>=.82)swap();
    if(p<1)raf=requestAnimationFrame(frame);else finish();
   }catch(error){finish();console.warn('Dimensional star voyage unavailable.',error);}
  };
  raf=requestAnimationFrame(frame);return true;
 }
}
root.StarFlight=StarFlight;root.starFlightPoint=point;
if(typeof module!=='undefined'&&module.exports)module.exports={StarFlight,project,smooth,mesh,createField,transform,drawStar};
})(typeof window!=='undefined'?window:globalThis);
