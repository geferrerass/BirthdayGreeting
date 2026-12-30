/* A fully local, paginated designed keepsake PDF. No text is sent over a network. */
(function(root){
'use strict';
const W=1240,H=1754,PDF_W=595.28,PDF_H=841.89;
const enc=new TextEncoder();
const bytes=s=>enc.encode(s);
function packPdf(images,width=W,height=H){
  if(!images.length)throw new Error('No PDF pages');
  const chunks=[],offsets=[0];let length=0;
  const write=v=>{const b=typeof v==='string'?bytes(v):v;chunks.push(b);length+=b.length;};
  function obj(id,...parts){offsets[id]=length;write(id+' 0 obj\n');parts.forEach(write);write('\nendobj\n');}
  write('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  const kids=images.map((_,i)=>(3+i*3)+' 0 R').join(' ');
  obj(2,'<< /Type /Pages /Kids [ '+kids+' ] /Count '+images.length+' >>');
  images.forEach((image,i)=>{
    const page=3+i*3,img=page+1,stream=page+2;
    const content=bytes('q\n'+PDF_W+' 0 0 '+PDF_H+' 0 0 cm\n/Art Do\nQ\n');
    obj(page,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PDF_W+' '+PDF_H+'] /Resources << /XObject << /Art '+img+' 0 R >> >> /Contents '+stream+' 0 R >>');
    obj(img,'<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>\nstream\n',image,'\nendstream');
    obj(stream,'<< /Length '+content.length+' >>\nstream\n',content,'endstream');
  });
  const xref=length,count=2+images.length*3;
  write('xref\n0 '+(count+1)+'\n0000000000 65535 f \n');
  for(let i=1;i<=count;i++)write(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
  write('trailer\n<< /Size '+(count+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  const out=new Uint8Array(length);let position=0;chunks.forEach(b=>{out.set(b,position);position+=b.length;});return out;
}
function splitText(text,measure,maxWidth){
 const lines=[];const measureText=typeof measure==='function'?measure:s=>measure.measureText(s).width;
 const segment=s=>typeof Intl!=='undefined'&&Intl.Segmenter?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s),x=>x.segment):Array.from(s);
 function splitWord(word){let chunk='';const result=[];for(const char of segment(word)){if(chunk&&measureText(chunk+char)>maxWidth){result.push(chunk);chunk=char;}else chunk+=char;}if(chunk)result.push(chunk);return result;}
 for(const raw of text.replace(/\r\n?/g,'\n').split('\n')){
  if(!raw.trim()){lines.push('');continue;}
  let line='';
  for(const word of raw.trim().split(/\s+/u)){
   const pieces=measureText(word)>maxWidth?splitWord(word):[word];
   for(let j=0;j<pieces.length;j++){
    const part=pieces[j],candidate=line+(line&&j===0?' ':'')+part;
    if(line&&measureText(candidate)>maxWidth){lines.push(line);line=part;}
    else line=candidate;
    if(j!==pieces.length-1){lines.push(line);line='';}
   }
  }
  lines.push(line);
 }
 return lines.length?lines:[''];
}
function pathRound(ctx,x,y,w,h,r){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function star(ctx,x,y,r,color){
 ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.18,y-r*.18,x+r,y);ctx.quadraticCurveTo(x+r*.18,y+r*.18,x,y+r);ctx.quadraticCurveTo(x-r*.18,y+r*.18,x-r,y);ctx.quadraticCurveTo(x-r*.18,y-r*.18,x,y-r);ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function spacedText(ctx,str,x,y,spacing,center=true){
 const chars=Array.from(str),total=chars.reduce((a,c)=>a+ctx.measureText(c).width,0)+Math.max(0,chars.length-1)*spacing;
 let left=center?x-total/2:x;for(const c of chars){ctx.fillText(c,left,y);left+=ctx.measureText(c).width+spacing;}
}
function displayDate(value){
 if(!value)return '';
 const date=new Date(value);if(Number.isNaN(date.getTime()))return '';
 return new Intl.DateTimeFormat('en-US',{year:'numeric',month:'long',day:'numeric'}).format(date);
}
function drawPage(canvas,lines,index,total,sealedAt){
 const ctx=canvas.getContext('2d'),date=displayDate(sealedAt);
 ctx.clearRect(0,0,W,H);ctx.textBaseline='alphabetic';
 const sky=ctx.createLinearGradient(0,0,W,H);sky.addColorStop(0,'#17182e');sky.addColorStop(.54,'#111527');sky.addColorStop(1,'#2b203c');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 const glow=ctx.createRadialGradient(W*.78,H*.1,20,W*.74,H*.15,W*.76);glow.addColorStop(0,'rgba(154,115,186,.36)');glow.addColorStop(1,'rgba(154,115,186,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
 let seed=4842;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<160;i++){const x=rand()*W,y=rand()*H,r=.65+rand()*2.3;ctx.globalAlpha=.16+rand()*.48;ctx.fillStyle=i%3?'#ccc1ef':'#f6d3a5';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
 ctx.strokeStyle='#bb9dbb77';ctx.lineWidth=2;ctx.strokeRect(46,46,W-92,H-92);
 ctx.strokeStyle='#e1c29873';ctx.lineWidth=1;ctx.strokeRect(57,57,W-114,H-114);
 // Delicate engraved orbit and corner marks.
 ctx.save();ctx.translate(1098,181);ctx.rotate(-.53);ctx.strokeStyle='#d9b6db52';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,92,28,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.ellipse(0,0,110,42,0,0,Math.PI*2);ctx.stroke();ctx.restore();star(ctx,1098,181,22,'#eed6ab');
 star(ctx,142,181,18,'#e8c69b');star(ctx,620,98,19,'#e8c69b');
 ctx.font='600 23px Arial, sans-serif';ctx.fillStyle='#e6c79e';spacedText(ctx,'FOR JENS  ·  A TIME CAPSULE',W/2,151,4);
 ctx.textAlign='center';ctx.fillStyle='#f3e5e1';ctx.font='italic 70px Georgia, "Times New Roman", serif';ctx.fillText('A letter to the future',W/2,244);
 ctx.font='26px Georgia, serif';ctx.fillStyle='#d7c9e4';ctx.fillText(date?'Sealed '+date:'A hope for the year ahead',W/2,293);ctx.textAlign='left';
 // Paper inside the celestial frame.
 const x=100,y=350,pw=W-200,ph=1235;
 ctx.save();ctx.shadowColor='rgba(0,0,0,.44)';ctx.shadowBlur=35;ctx.shadowOffsetY=14;pathRound(ctx,x,y,pw,ph,14);ctx.fillStyle='#f2e9e3';ctx.fill();ctx.restore();
 const paper=ctx.createLinearGradient(x,y,x+pw,y+ph);paper.addColorStop(0,'#f9f0e7');paper.addColorStop(.55,'#f2e6e5');paper.addColorStop(1,'#e5d9e8');pathRound(ctx,x,y,pw,ph,14);ctx.fillStyle=paper;ctx.fill();
 ctx.strokeStyle='#bea2af';ctx.lineWidth=2;ctx.stroke();
 ctx.strokeStyle='#ba9aa75e';ctx.lineWidth=1;ctx.strokeRect(x+22,y+22,pw-44,ph-44);
 ctx.font='600 19px Arial, sans-serif';ctx.fillStyle='#8f658b';spacedText(ctx,index===0?'A MESSAGE TO MY FUTURE SELF':'A MESSAGE TO MY FUTURE SELF · CONTINUED',W/2,414,2.3);
 ctx.fillStyle='#43334f';ctx.font='italic 49px Georgia, "Times New Roman", serif';ctx.fillText(index===0?'Dear future Jens,':'Dear future Jens, continued…',166,491);
 ctx.strokeStyle='#bb9aa8';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(166,516);ctx.lineTo(W-166,516);ctx.stroke();
 ctx.font='35px Georgia, "Times New Roman", serif';ctx.fillStyle='#302c3d';ctx.textAlign='left';
 const lineHeight=49;
 lines.forEach((line,i)=>ctx.fillText(line,166,573+i*lineHeight));
 const footerY=1518;
 ctx.strokeStyle='#b895a8a0';ctx.beginPath();ctx.moveTo(166,footerY-40);ctx.lineTo(W-166,footerY-40);ctx.stroke();
 star(ctx,185,footerY,13,'#a77d99');ctx.font='italic 25px Georgia, serif';ctx.fillStyle='#765a75';ctx.fillText('A wish from your birthday universe.',212,footerY+7);
 ctx.textAlign='center';ctx.fillStyle='#d3c0df';ctx.font='22px Georgia, serif';ctx.fillText('In another universe, I’d still celebrate you.',W/2,1650);
 if(total>1){ctx.font='18px Arial, sans-serif';ctx.fillStyle='#b4a3c5';ctx.fillText((index+1)+' / '+total,W/2,1684);}
 ctx.textAlign='left';
}
function jpegBytes(canvas){const value=canvas.toDataURL('image/jpeg',.94).split(',')[1];const binary=atob(value);const out=new Uint8Array(binary.length);for(let i=0;i<out.length;i++)out[i]=binary.charCodeAt(i);return out;}
function createKeepsake(note,sealedAt){
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('PDF canvas unavailable');
 ctx.font='35px Georgia, "Times New Roman", serif';
 const lines=splitText(note,ctx,W-332),perPage=18,pages=[];
 for(let i=0;i<lines.length;i+=perPage)pages.push(lines.slice(i,i+perPage));
 const images=pages.map((p,i)=>{drawPage(canvas,p,i,pages.length,sealedAt);return jpegBytes(canvas);});
 return new Blob([packPdf(images)],{type:'application/pdf'});
}
root.CapsuleKeepsake={createKeepsake,packPdf,splitText,drawPage};
if(typeof module!=='undefined'&&module.exports)module.exports={createKeepsake,packPdf,splitText,drawPage,W,H};
})(typeof window!=='undefined'?window:globalThis);
