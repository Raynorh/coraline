/* ================= REFUGIO v2.0 — INTERFAZ, EFECTOS Y SPRITES =================
   Kit de interfaz (paneles, botones con estado bloqueado, texto con saltos de línea, barra de recursos),
   sistema de efectos (texto flotante, objetos que vuelan, chispas, confeti) y dibujo de ratoncitos y enemigos. */

// ---------- Zonas clicables con prioridad (las ventanas emergentes van primero) ----------
let refHits=[],refNotes=[];
function rHit(x,y,w,h,id,p){refHits.push({x,y,w,h,id,p:p||1});}
function rHover(x,y,w,h){return IS_TOUCH?false:(mouseX>=x&&mouseX<=x+w&&mouseY>=y&&mouseY<=y+h);}
function rPanel(x,y,w,h,o){o=o||{};ctx.save();ctx.fillStyle=o.fill||'rgba(24,11,42,.93)';rr(x,y,w,h,o.r==null?14:o.r);ctx.fill();if(o.stroke!==false){ctx.strokeStyle=o.stroke||'#6b4a94';ctx.lineWidth=o.lw||1.6;ctx.stroke();}ctx.restore();}
// Botón. o.off → bloqueado (gris); o.note → texto que se muestra al tocarlo bloqueado; o.col → color del borde; o.sub → segunda línea.
function rBtn(x,y,w,h,label,id,o){o=o||{};const on=!o.off,hv=on&&rHover(x,y,w,h),col=o.col||'#9b5de5';
 ctx.save();
 if(on){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,hv?'#5a2a96':(o.fill||'#3a1d62'));g.addColorStop(1,hv?'#3d1c6b':(o.fill2||'#241044'));ctx.fillStyle=g;}else ctx.fillStyle='#17101f';
 rr(x,y,w,h,o.r==null?Math.min(16,h/2):o.r);ctx.fill();ctx.strokeStyle=on?(o.sel?'#06d6a0':col):'#42355a';ctx.lineWidth=o.sel?3:2;ctx.stroke();
 const fs=o.fs||13;
 if(o.sub){txt(label,x+w/2,y+h/2-2,'800 '+fs+'px Quicksand,sans-serif',on?'#fff':'#7d6a96');txt(o.sub,x+w/2,y+h/2+13,'700 10px Quicksand,sans-serif',on?(o.subCol||'#ffd166'):'#7d6a96');}
 else txt(label,x+w/2,y+h/2+fs*.36,'800 '+fs+'px Quicksand,sans-serif',on?'#fff':'#7d6a96');
 ctx.restore();
 if(on)rHit(x,y,w,h,id,o.p);else{const n=refNotes.push(o.note||'Todavía no disponible.')-1;let id2='rf:note:'+n;if(o.need){const m=refMissing(o.need)[0];if(m)id2='rf:need:'+m.res+':'+n;}rHit(x,y,w,h,id2,o.p);}}
function rWrap(t,x,y,maxW,lh,font,col,align,maxLines){font=fontMin(font);ctx.font=font;const words=String(t).split(' '),lines=[];let l='';
 words.forEach(w=>{const test=l?l+' '+w:w;if(ctx.measureText(test).width>maxW&&l){lines.push(l);l=w;}else l=test;});if(l)lines.push(l);
 if(maxLines&&lines.length>maxLines){lines.length=maxLines;lines[maxLines-1]=lines[maxLines-1].replace(/\s*\S*$/,'')+'…';}
 lines.forEach((ln,i)=>txt(ln,x,y+i*lh,font,col,align||'center'));return lines.length;}
// Fila de costos: cada recurso con lo que tienes / lo que necesitas (verde si alcanza, rojo si falta).
function rCostRow(cx,y,cost,o){o=o||{};const items=Object.entries(cost).filter(([,v])=>v>0),cw=o.cw||64,gap=o.gap||5,total=items.length*cw+(items.length-1)*gap;let x=cx-total/2,ok=true;
 items.forEach(([k,v])=>{const have=ref.res[k]||0,good=have>=v;if(!good)ok=false;
  ctx.fillStyle=good?'rgba(6,214,160,.16)':'rgba(255,93,143,.18)';rr(x,y,cw,34,10);ctx.fill();ctx.strokeStyle=good?'#06d6a0':'#ff5d8f';ctx.lineWidth=1.5;ctx.stroke();
  rHit(x,y,cw,34,'rf:tip:'+k,3);
  txt(refRes(k),x+16,y+22,'18px sans-serif','#fff');txt(String(v),x+cw-22,y+15,'900 13px Quicksand,sans-serif','#fff');txt(have+' hay',x+cw-22,y+28,'700 9px Quicksand,sans-serif',good?'#8fe9c9':'#ff9eae');x+=cw+gap;});
 return ok;}

// ---------- Encabezado y barra de recursos ----------
let refTip=null,refGoRes=null,refReturn=false;const refShown={};
function refShownSync(){REF_RES.forEach(r=>refShown[r]=ref.res[r]||0);}
function refChipPos(r){const i=Math.max(0,REF_RES.indexOf(r));return{x:40+i*66.7,y:75};}
function refHeader(title,back){
 rBtn(8,8,84,34,'← Atrás','rf:'+(back||'back'),{fs:13});
 txt(title,240,32,'900 17px Quicksand,sans-serif','#ffd166');
 rBtn(442,8,30,34,'❔','rf:help',{fs:15,r:12});}
function refResBar(){
 rPanel(4,56,472,38,{fill:'rgba(12,5,22,.9)',stroke:'#4a3270',r:12});
 REF_RES.forEach((r,i)=>{const p=refChipPos(r),cur=ref.res[r]||0;
  if(refShown[r]===undefined)refShown[r]=cur;
  if(refShown[r]<cur)refShown[r]=Math.min(cur,refShown[r]+Math.max(.2,(cur-refShown[r])*.12));else if(refShown[r]>cur)refShown[r]=Math.max(cur,refShown[r]-Math.max(.2,(refShown[r]-cur)*.12));
  const moving=Math.abs(refShown[r]-cur)>.3,sel=refTip===r;
  if(sel){ctx.fillStyle='rgba(155,93,229,.35)';rr(p.x-31,58,62,34,10);ctx.fill();}
  txt(REF_RES_DEF[r].ico,p.x-12,p.y+6,'17px sans-serif','#fff');
  txt(String(Math.round(refShown[r])),p.x+13,p.y+5,'900 '+(moving?15:13)+'px Quicksand,sans-serif',moving?'#8fe9c9':'#fff');
  rHit(p.x-32,57,64,36,'rf:tip:'+r,3);});}
function refTipDraw(){if(!refTip)return;const d=REF_RES_DEF[refTip];rHit(0,0,W,H,'rf:tipx',2);
 rPanel(14,98,452,158,{fill:'rgba(18,8,34,.98)',stroke:'#ffd166',lw:2});
 txt(d.ico+' '+d.n+' · tienes '+(ref.res[refTip]||0)+' / '+refCap(refTip),240,122,'900 15px Quicksand,sans-serif','#ffd166');
 rWrap('Sirve para: '+d.use,240,144,420,16,'600 12px Quicksand,sans-serif','#fff','center',2);
 rWrap('Se consigue en: '+d.from,240,184,420,15,'700 11.5px Quicksand,sans-serif','#8fe9c9','center',2);
 rBtn(110,214,260,34,'🎮 Quiero conseguir '+d.n,'rf:want:'+refTip,{fs:13,p:4,col:'#06d6a0'});}
// Ventana "¿Quieres ir a jugar?": lista los minijuegos que dan ese material y te lleva directo.
function refGoDraw(){if(!refGoRes)return;const r=refGoRes,d=REF_RES_DEF[r],gs=Object.keys(REF_MG).filter(g=>REF_MG[g]===r);
 rHit(0,0,W,H,'rf:gox',30);ctx.fillStyle='rgba(5,2,12,.82)';ctx.fillRect(0,0,W,H);
 const ph=gs.length?170+gs.length*54:190,y0_=Math.max(120,Math.round(380-ph/2));rPanel(26,y0_,428,ph,{fill:'rgba(26,12,46,.99)',stroke:'#06d6a0',lw:2.5,r:18});
 txt(d.ico+' Te hace falta '+d.n,240,y0_+34,'900 17px Quicksand,sans-serif','#ffd166');
 if(gs.length){rWrap('Estos minijuegos te lo dan. Elige uno y te llevo directo (después de jugar, vuelve al Refugio desde el menú).',240,y0_+60,380,16,'600 12px Quicksand,sans-serif','#fff','center',3);
  gs.forEach((g,i)=>rBtn(56,y0_+112+i*54,368,44,'🎮 Jugar '+GAMES[g].n,'rf:go:'+g,{fs:15,p:31,col:'#06d6a0',sub:'te da '+d.ico+' '+d.n,subCol:'#8fe9c9'}));}
 else{rWrap(d.from,240,y0_+62,380,16,'700 12px Quicksand,sans-serif','#8fe9c9','center',3);rBtn(56,y0_+112,368,40,'🌾 Ir a la Granja','rf:gofarm',{fs:14,p:31,col:'#06d6a0'});}
 rBtn(130,y0_+ph-48,220,36,'Cerrar','rf:gox',{fs:13,p:31});}
function refGo(g){refGoRes=null;mode=g;if(typeof saveSel==='function')saveSel();refReturn=true;state='select';}

// ---------- Efectos ----------
const refFx=[];
function fxText(x,y,t,col,big){refFx.push({k:'text',x,y,t,col:col||'#fff',life:72,max:72,big:!!big});}
function fxFly(x,y,tx,ty,ico,delay){refFx.push({k:'fly',x,y,sx:x,sy:y,tx,ty,ico,life:44,max:44,delay:delay||0});}
function fxSpark(x,y,n,cols,sp){cols=cols||['#ffd166','#fff','#8fe9c9'];for(let i=0;i<n;i++){const a=Math.random()*TAU,s=(sp||2.2)*(.4+Math.random());refFx.push({k:'spark',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,life:30+Math.random()*20,max:50,col:cols[i%cols.length],r:1.5+Math.random()*2});}}
function fxConfetti(n){const cols=['#ffd166','#ff5d8f','#06d6a0','#9b5de5','#4dd0e1','#ff9f43'];for(let i=0;i<n;i++)refFx.push({k:'conf',x:Math.random()*W,y:-10-Math.random()*80,vx:(Math.random()-.5)*2,vy:1.5+Math.random()*2.5,rot:Math.random()*6,vr:(Math.random()-.5)*.4,life:110,max:110,col:cols[i%cols.length]});}
function fxRing(x,y,col,r){refFx.push({k:'ring',x,y,col:col||'#ffd166',r:r||30,life:26,max:26});}
function refFxUpdate(){for(let i=refFx.length-1;i>=0;i--){const f=refFx[i];
  if(f.delay>0){f.delay--;continue;}f.life--;
  if(f.k==='text')f.y-=.7;else if(f.k==='spark'||f.k==='conf'){f.x+=f.vx;f.y+=f.vy;if(f.k==='spark')f.vy+=.08;else f.rot+=f.vr;}
  if(f.life<=0)refFx.splice(i,1);}}
function refFxDraw(){refFx.forEach(f=>{if(f.delay>0)return;const a=Math.max(0,Math.min(1,f.life/(f.max*.4)));ctx.save();ctx.globalAlpha=a;
  if(f.k==='text'){ctx.lineJoin='round';ctx.font='900 '+(f.big?24:16)+'px Quicksand,sans-serif';ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='rgba(20,5,40,.9)';ctx.strokeText(f.t,f.x,f.y);ctx.fillStyle=f.col;ctx.fillText(f.t,f.x,f.y);}
  else if(f.k==='fly'){const p=1-f.life/f.max,e=p*p*(3-2*p),x=f.sx+(f.tx-f.sx)*e,y=f.sy+(f.ty-f.sy)*e-Math.sin(p*Math.PI)*40;ctx.globalAlpha=1;ctx.font='20px sans-serif';ctx.textAlign='center';ctx.fillText(f.ico,x,y);}
  else if(f.k==='spark'){ctx.fillStyle=f.col;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,TAU);ctx.fill();}
  else if(f.k==='conf'){ctx.globalAlpha=1;ctx.translate(f.x,f.y);ctx.rotate(f.rot);ctx.fillStyle=f.col;ctx.fillRect(-4,-2,8,4);}
  else if(f.k==='ring'){const p=1-f.life/f.max;ctx.strokeStyle=f.col;ctx.lineWidth=4*(1-p)+1;ctx.beginPath();ctx.arc(f.x,f.y,f.r*(.3+p*1.2),0,TAU);ctx.stroke();}
  ctx.restore();});}

// ---------- Sprites ----------
function rCirc(x,y,r,f,s,lw){ctx.beginPath();ctx.arc(x,y,r,0,TAU);if(f){ctx.fillStyle=f;ctx.fill();}if(s){ctx.strokeStyle=s;ctx.lineWidth=lw||1.2;ctx.stroke();}}
function rEll(x,y,rx,ry,f,s,lw,rot){ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot||0,0,TAU);if(f){ctx.fillStyle=f;ctx.fill();}if(s){ctx.strokeStyle=s;ctx.lineWidth=lw||1.2;ctx.stroke();}}
function rPoly(pts,f,s,lw){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(f){ctx.fillStyle=f;ctx.fill();}if(s){ctx.strokeStyle=s;ctx.lineWidth=lw||1.2;ctx.lineJoin='round';ctx.stroke();}}
const REF_OUTFIT={recolector:'#5aa469',guardian:'#8392b5',arquero:'#3f9a67',congelador:'#62c6ee',explosivo:'#d8473c',alquimista:'#8650d4',sanador:'#f4f0f8',trampero:'#9a6b3f',catapulta:'#e0a53a'};
// Ratoncito: se dibuja en un cuadro de ~44 px de alto y se escala a "size". o={v:variante,t:tiempo,atk:0..1,flip,still,ph,hit}
function drawMouse(id,x,y,size,o){o=o||{};const v=o.v||'normal',t=o.t==null?tick/60:o.t,k=size/44,MM=REF_MOUSE[id],out=(MM&&MM.art&&MM.art.body)||REF_OUTFIT[id]||'#8a8',ln='rgba(20,8,36,.55)';
 ctx.save();ctx.translate(x,y);ctx.scale((o.flip?-1:1)*k,k);
 rEll(0,22,15,4,'rgba(0,0,0,.28)');
 if(v==='legendario'){const g=ctx.createRadialGradient(0,0,4,0,0,38);const hu=(tick*3)%360;g.addColorStop(0,'hsla('+hu+',95%,70%,.65)');g.addColorStop(1,'hsla('+(hu+120)%360+',95%,65%,0)');ctx.fillStyle=g;ctx.fillRect(-40,-40,80,80);}
 else if(v==='maestro'){const g=ctx.createRadialGradient(0,0,4,0,0,33);g.addColorStop(0,'rgba(195,155,255,.55)');g.addColorStop(1,'rgba(195,155,255,0)');ctx.fillStyle=g;ctx.fillRect(-36,-36,72,72);}
 else if(v==='real'){const g=ctx.createRadialGradient(0,0,4,0,0,34);g.addColorStop(0,'rgba(255,214,102,.6)');g.addColorStop(1,'rgba(255,214,102,0)');ctx.fillStyle=g;ctx.fillRect(-36,-36,72,72);}
 else if(v==='elite'){const g=ctx.createRadialGradient(0,0,4,0,0,32);g.addColorStop(0,'rgba(127,220,255,.4)');g.addColorStop(1,'rgba(127,220,255,0)');ctx.fillStyle=g;ctx.fillRect(-34,-34,68,68);}
 ctx.translate(o.atk?o.atk*4:0,o.still?0:Math.sin(t*4+(o.ph||0))*1.3);
 if(id==='trampero'){ // la ratonera grande al frente
  rPoly([[-17,13],[17,13],[19,22],[-19,22]],'#a8743f',ln,1.4);rPoly([[-14,13],[-10,3],[-6,13],[-2,3],[2,13],[6,3],[10,13],[14,3],[14,13]],'#d6dbe6',ln,1.2);
  ctx.strokeStyle='#6a6f7d';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(-16,16);ctx.lineTo(16,16);ctx.stroke();}
 // cola
 ctx.strokeStyle='#e8a1b6';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-10,14);ctx.quadraticCurveTo(-25,10+Math.sin(t*5)*3,-21,-3);ctx.stroke();ctx.lineCap='butt';
 // cuerpo
 rEll(0,9,12.5,11.5,out,ln,1.3);rEll(-7,20,5,3,'#6f6280');rEll(7,20,5,3,'#6f6280');
 if(id==='sanador'){ctx.fillStyle='#06d6a0';ctx.fillRect(-2.5,3,5,13);ctx.fillRect(-6.5,7,13,5);}
 if(id==='explosivo'||id==='alquimista')rEll(0,12,8,5,'rgba(255,255,255,.12)');
 // orejas y cabeza
 rCirc(-10,-17,7.2,'#ece5f2',ln,1.2);rCirc(10,-17,7.2,'#ece5f2',ln,1.2);rCirc(-10,-17,4.2,'#f4a9c3');rCirc(10,-17,4.2,'#f4a9c3');
 rCirc(0,-6,13.5,'#f1ebf6',ln,1.4);
 rCirc(-5.2,-7,2.3,'#1a1228');rCirc(5.2,-7,2.3,'#1a1228');rCirc(-4.4,-7.9,.8,'#fff');rCirc(6,-7.9,.8,'#fff');
 rCirc(-9,-1.5,3,'rgba(255,120,160,.32)');rCirc(9,-1.5,3,'rgba(255,120,160,.32)');
 rEll(0,-2.4,2.6,1.9,'#ff7aa8');ctx.strokeStyle='#8a7a99';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-7,-2);ctx.lineTo(-17,-4);ctx.moveTo(-7,0);ctx.lineTo(-17,1);ctx.moveTo(7,-2);ctx.lineTo(17,-4);ctx.moveTo(7,0);ctx.lineTo(17,1);ctx.stroke();
 ctx.strokeStyle='#7a5a78';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,.2,2.4,.15,Math.PI-.15);ctx.stroke();
 rCirc(-13,8,3.2,'#f1ebf6',ln,1);
 // accesorios
 if(id==='recolector'){rEll(0,-17,17,4.5,'#e8c36a',ln,1.2);ctx.beginPath();ctx.arc(0,-18,10,Math.PI,0);ctx.fillStyle='#f4d98a';ctx.fill();ctx.strokeStyle=ln;ctx.stroke();ctx.fillStyle='#d9534f';ctx.fillRect(-10,-20,20,3.4);
  rPoly([[10,10],[22,10],[20,21],[12,21]],'#9c6a3a',ln,1.2);rPoly([[12,10],[16,2],[21,10]],'#ffd84d',ln,1);rCirc(15,7,1,'#e0a800');
  const pu=o.charge||0;if(pu>.7){ctx.globalAlpha=.4+.4*Math.sin(t*14);rCirc(0,-2,22,null,'#ffd166',2.5);ctx.globalAlpha=1;}}
 else if(id==='guardian'){ctx.beginPath();ctx.arc(0,-12,13.5,Math.PI,0);ctx.fillStyle='#c8d0e0';ctx.fill();ctx.strokeStyle=ln;ctx.lineWidth=1.3;ctx.stroke();ctx.fillStyle='#e8eef8';ctx.fillRect(-1.5,-26,3,13);rPoly([[0,-30],[6,-26],[-1,-24]],'#e5484d');ctx.fillStyle='#aab3c7';ctx.fillRect(-14,-13,28,3);
  rCirc(-13,9,11,'#3a86ff',ln,1.6);rCirc(-13,9,8,null,'#ffd166',1.6);rPoly([[-13,3],[-11,8],[-6,8],[-10,11],[-8,16],[-13,12],[-18,16],[-16,11],[-20,8],[-15,8]],'#fff3c4');
  ctx.save();ctx.translate(15,6+(o.atk?-o.atk*6:0));ctx.rotate(-.5+(o.atk||0)*1.1);ctx.fillStyle='#e8eef8';ctx.fillRect(-1.8,-16,3.6,17);ctx.strokeStyle=ln;ctx.lineWidth=1;ctx.strokeRect(-1.8,-16,3.6,17);ctx.fillStyle='#b8860b';ctx.fillRect(-5,0,10,3);ctx.restore();}
 else if(id==='arquero'){rPoly([[-14,-9],[14,-9],[0,-33]],'#2f8f5b',ln,1.3);rEll(0,-9,14,3.2,'#277a4c',ln,1);rPoly([[8,-20],[18,-30],[12,-17]],'#ff5d8f');
  ctx.strokeStyle='#8a5a2b';ctx.lineWidth=2.6;ctx.beginPath();ctx.arc(17,4,15,-1.15,1.15);ctx.stroke();ctx.strokeStyle='#eee';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(17+15*Math.cos(-1.15),4+15*Math.sin(-1.15));ctx.lineTo(17+15*Math.cos(1.15)-(o.atk||0)*7,4+15*Math.sin(1.15)-(o.atk||0)*10);ctx.lineTo(17+15*Math.cos(1.15),4+15*Math.sin(1.15));ctx.stroke();
  ctx.strokeStyle='#b78a4a';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(10,5);ctx.lineTo(32,5);ctx.stroke();rPoly([[32,2],[37,5],[32,8]],'#dde');rPoly([[-14,3],[-9,3],[-9,19],[-14,19]],'#7a4e24',ln,1);ctx.strokeStyle='#ddd';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-12,3);ctx.lineTo(-13,-3);ctx.moveTo(-10,3);ctx.lineTo(-9,-2);ctx.stroke();}
 else if(id==='congelador'){ctx.beginPath();ctx.arc(0,-12,13.5,Math.PI,0);ctx.fillStyle='#8ee0ff';ctx.fill();ctx.strokeStyle=ln;ctx.lineWidth=1.3;ctx.stroke();ctx.fillStyle='#fff';ctx.fillRect(-14,-14,28,4);rCirc(0,-27,4.2,'#fff',ln,1);
  ctx.strokeStyle='#4aa8d8';ctx.lineWidth=1.4;[[0,-8],[1,-12]].forEach(()=>{});ctx.beginPath();ctx.moveTo(-3,-14);ctx.lineTo(3,-14);ctx.moveTo(0,-17);ctx.lineTo(0,-11);ctx.moveTo(-2.4,-16.4);ctx.lineTo(2.4,-11.6);ctx.moveTo(2.4,-16.4);ctx.lineTo(-2.4,-11.6);ctx.stroke();
  ctx.fillStyle='#fff';rr(-10,2,20,5,2);ctx.fill();ctx.strokeStyle='#8a5a2b';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(16,18);ctx.lineTo(16,-4);ctx.stroke();rPoly([[16,-14],[20,-6],[16,-2],[12,-6]],'#aeeaff',ln,1.1);}
 else if(id==='explosivo'){ctx.beginPath();ctx.arc(0,-12,13.5,Math.PI,0);ctx.fillStyle='#e5484d';ctx.fill();ctx.strokeStyle=ln;ctx.lineWidth=1.3;ctx.stroke();ctx.fillStyle='#222';ctx.fillRect(-14,-13,28,3.4);rCirc(-5,-8.4,4.4,'rgba(120,220,255,.55)','#333',1.4);rCirc(5,-8.4,4.4,'rgba(120,220,255,.55)','#333',1.4);
  rCirc(15,7,8.2,'#262626',ln,1.2);rCirc(12.6,4.6,2,'rgba(255,255,255,.35)');ctx.strokeStyle='#a1824a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(15,-1);ctx.quadraticCurveTo(19,-7,24,-6);ctx.stroke();const sp=.5+.5*Math.sin(t*20);rCirc(24,-6,2.5+sp*1.4,'#ffd166');rCirc(24,-6,1.2,'#fff');if(o.fuse){ctx.globalAlpha=.5;rCirc(15,7,13+Math.sin(t*30)*2,null,'#ff5d3a',3);ctx.globalAlpha=1;}}
 else if(id==='alquimista'){rPoly([[-12,-13],[12,-13],[3,-34],[-3,-34]],'#6a3dc0',ln,1.3);rEll(0,-13,15,3.4,'#5630a4',ln,1);rCirc(0,-24,1.7,'#ffd166');rCirc(-4,-19,1.2,'#ffd166');
  rCirc(-5,-8.4,4.2,'rgba(190,255,200,.5)','#555',1.3);rCirc(5,-8.4,4.2,'rgba(190,255,200,.5)','#555',1.3);
  rPoly([[13,6],[22,6],[20,-2],[15,-2]],'#c9f7d8',ln,1.1);rCirc(17.5,10,6.4,'#7be08f',ln,1.2);ctx.fillStyle='#ffffff55';ctx.beginPath();ctx.arc(15,8,2,0,TAU);ctx.fill();rCirc(17,-5-Math.abs(Math.sin(t*5))*5,1.7,'rgba(160,255,190,.9)');rCirc(21,-8-Math.abs(Math.sin(t*4))*4,1.2,'rgba(160,255,190,.7)');}
 else if(id==='sanador'){rPoly([[-12,-15],[12,-15],[10,-24],[-10,-24]],'#fff',ln,1.3);ctx.fillStyle='#06d6a0';ctx.fillRect(-1.6,-23,3.2,7);ctx.fillRect(-3.6,-21,7.2,3.2);
  ctx.strokeStyle='#8a5a2b';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(16,19);ctx.lineTo(16,-6);ctx.stroke();const hb=1+Math.sin(t*6)*.1;ctx.save();ctx.translate(16,-11);ctx.scale(hb,hb);ctx.fillStyle='#ff5d8f';ctx.beginPath();ctx.moveTo(0,4);ctx.bezierCurveTo(-9,-3,-5,-9,0,-4);ctx.bezierCurveTo(5,-9,9,-3,0,4);ctx.fill();ctx.restore();}
 else if(id==='trampero'){rPoly([[-12,-14],[12,-14],[9,-22],[-9,-22]],'#7a4e24',ln,1.3);rEll(0,-14,15,3,'#5f3b19',ln,1);}
 else if(id==='catapulta'){ctx.beginPath();ctx.arc(0,-12,13.5,Math.PI,0);ctx.fillStyle='#ffd84d';ctx.fill();ctx.strokeStyle=ln;ctx.lineWidth=1.3;ctx.stroke();ctx.fillStyle='#e0a800';ctx.fillRect(-14,-13,28,3.4);rCirc(-5,-8.4,3.6,'rgba(120,220,255,.5)','#444',1.2);rCirc(5,-8.4,3.6,'rgba(120,220,255,.5)','#444',1.2);
  rPoly([[6,22],[34,22],[30,14],[10,14]],'#8a5a2b',ln,1.2);rCirc(14,22,3.4,'#4a3018',ln,1);rCirc(30,22,3.4,'#4a3018',ln,1);
  ctx.save();ctx.translate(20,14);ctx.rotate(-.75+(o.atk||0)*1.5);ctx.fillStyle='#b07a40';ctx.fillRect(-2,-22,4,24);ctx.restore();rCirc(20-Math.sin(-.75+(o.atk||0)*1.5)*-21,14-Math.cos(-.75+(o.atk||0)*1.5)*21,5,'#ffd84d',ln,1.2);}
 else if(MM&&MM.art){const A=MM.art,hc=A.c;
  if(A.hat==='cap'){ctx.beginPath();ctx.arc(0,-12,13.5,Math.PI,0);ctx.fillStyle=hc;ctx.fill();ctx.strokeStyle=ln;ctx.lineWidth=1.3;ctx.stroke();rEll(-9,-11,10,2.6,hc,ln,1);}
  else if(A.hat==='helm'){ctx.beginPath();ctx.arc(0,-12,14,Math.PI,0);ctx.fillStyle=hc;ctx.fill();ctx.strokeStyle=ln;ctx.lineWidth=1.3;ctx.stroke();ctx.fillStyle='rgba(255,255,255,.4)';ctx.fillRect(-14,-13,28,3);rPoly([[0,-26],[5,-30],[-2,-22]],'#e5484d');}
  else if(A.hat==='wiz'){rPoly([[-12,-13],[12,-13],[2,-34],[-2,-34]],hc,ln,1.3);rEll(0,-13,15,3.2,hc,ln,1);rCirc(0,-24,1.6,'#fff');rCirc(-4,-18,1.1,'#fff');}
  else if(A.hat==='hood'){ctx.beginPath();ctx.arc(0,-8,15.5,Math.PI,0);ctx.lineTo(15.5,2);ctx.lineTo(-15.5,2);ctx.closePath();ctx.fillStyle=hc;ctx.fill();ctx.strokeStyle=ln;ctx.lineWidth=1.3;ctx.stroke();rCirc(-5.2,-7,2.3,'#1a1228');rCirc(5.2,-7,2.3,'#1a1228');rCirc(-4.4,-7.9,.8,'#fff');rCirc(6,-7.9,.8,'#fff');}
  else if(A.hat==='top'){rr(-9,-33,18,20,2);ctx.fillStyle=hc;ctx.fill();ctx.strokeStyle=ln;ctx.lineWidth=1.2;ctx.stroke();rEll(0,-13,15,3,hc,ln,1);ctx.fillStyle='#ffd166';ctx.fillRect(-9,-18,18,3);}
  else if(A.hat==='band'){ctx.fillStyle=hc;ctx.fillRect(-13,-14,26,4);rPoly([[13,-13],[22,-9],[13,-10]],hc);}
  else if(A.hat==='crown'){rPoly([[-9,-17],[-9,-26],[-4.5,-21],[0,-28],[4.5,-21],[9,-26],[9,-17]],hc,'#b8860b',1.3);}
  ctx.font='15px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(A.item,19,(o.atk?6-o.atk*5:10));}
 // insignia de variante
 if(v==='elite'){rPoly([[15,-26],[17,-21],[22,-21],[18,-18],[19.6,-13],[15,-16],[10.4,-13],[12,-18],[8,-21],[13,-21]],'#cfefff','#2a89b8',1);}
 if(v==='maestro'){rPoly([[13,-24],[17,-30],[21,-24],[17,-18]],'#e1ccff','#7a4ac8',1.1);rPoly([[-17,-24],[-13,-29],[-9,-24],[-13,-19]],'#e1ccff','#7a4ac8',1.1);}
 if(v==='real'||v==='legendario'){ctx.fillStyle='#ffd166';ctx.strokeStyle='#b8860b';ctx.lineWidth=1.4;rPoly([[-9,-25],[-9,-33],[-4.5,-28],[0,-35],[4.5,-28],[9,-33],[9,-25]],'#ffd166','#b8860b',1.4);rCirc(0,-30,1.6,'#e5484d');rCirc(-5.5,-29,1.1,'#06d6a0');rCirc(5.5,-29,1.1,'#4dc3ff');if(v==='legendario'){const hu=(tick*4)%360;ctx.globalAlpha=.8;rCirc(0,-36,2.4,'hsl('+hu+',90%,65%)');rCirc(-9,-34,1.8,'hsl('+(hu+90)%360+',90%,65%)');rCirc(9,-34,1.8,'hsl('+(hu+200)%360+',90%,65%)');ctx.globalAlpha=1;}}
 if(o.hit>0){ctx.globalAlpha=Math.min(.5,o.hit);rEll(0,0,18,24,'#fff');ctx.globalAlpha=1;}
 ctx.restore();}

// Enemigos de la Otra Madre: muñecos de trapo con ojos de botón. Miran a la izquierda. size ≈ alto en px.
function drawEnemy(type,x,y,size,o){o=o||{};const t=o.t==null?tick/60:o.t,k=size/48,ln='rgba(20,8,36,.6)',sw=Math.sin(t*5+(o.ph||0));
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);rEll(0,23,15,4,'rgba(0,0,0,.3)');
 if(type==='arana'){ctx.strokeStyle='#241833';ctx.lineWidth=2.4;ctx.lineCap='round';for(let i=0;i<3;i++){const a=-.9+i*.8,s2=Math.sin(t*9+i*1.7)*3;[[-1],[1]].forEach(([d])=>{ctx.beginPath();ctx.moveTo(d*6,10);ctx.quadraticCurveTo(d*(16+i*3),2+i*3+s2,d*(20+i*2),14+s2);ctx.stroke();});}ctx.lineCap='butt';
  rEll(0,10,12,9,'#2f2145',ln,1.4);rCirc(-5,6,3.2,'#1a1228');rCirc(5,6,3.2,'#1a1228');rCirc(-5,6,1.4,'#ff5d8f');rCirc(5,6,1.4,'#ff5d8f');rPoly([[-3,15],[0,20],[3,15]],'#e8dff0');}
 else if(type==='saltador'){const j=o.jump||0;ctx.translate(0,-j*10);rEll(0,10,17,9,'#17101f',ln,1.3);
  ctx.strokeStyle='#17101f';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(14,6);ctx.quadraticCurveTo(28,-4,22,-18);ctx.stroke();[-9,9].forEach((lx,i)=>{ctx.beginPath();ctx.moveTo(lx,16);ctx.lineTo(lx+Math.sin(t*8+i*3)*4,25);ctx.stroke();});ctx.lineCap='butt';
  rCirc(-14,2,10,'#17101f',ln,1.3);rPoly([[-22,-4],[-20,-16],[-13,-7]],'#17101f',ln,1);rPoly([[-8,-7],[-4,-15],[-3,-3]],'#17101f',ln,1);rEll(-17,1,2.6,3.6,'#ffe14d');rEll(-10,1,2.6,3.6,'#ffe14d');rCirc(-17,1,1.2,'#000');rCirc(-10,1,1.2,'#000');ctx.strokeStyle='#ccc';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-22,6);ctx.lineTo(-30,4);ctx.moveTo(-22,8);ctx.lineTo(-30,10);ctx.stroke();}
 else if(type==='sombra'){ctx.globalAlpha=.9;ctx.strokeStyle='rgba(120,60,180,.45)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(14,2);ctx.lineTo(32,0);ctx.moveTo(14,9);ctx.lineTo(36,10);ctx.moveTo(14,16);ctx.lineTo(30,18);ctx.stroke();ctx.globalAlpha=1;
  ctx.beginPath();ctx.moveTo(-12,22);ctx.bezierCurveTo(-18,-6,-10,-20,2,-18);ctx.bezierCurveTo(14,-16,18,8,14,22);ctx.closePath();ctx.fillStyle='#2a1745';ctx.fill();ctx.strokeStyle='#5b2e8f';ctx.lineWidth=1.4;ctx.stroke();
  rPoly([[-11,-12],[-8,-24],[-2,-15]],'#2a1745','#5b2e8f',1);rPoly([[2,-17],[8,-24],[10,-11]],'#2a1745','#5b2e8f',1);
  rCirc(-6,-5,4,'#ff3ea5');rCirc(4,-5,4,'#ff3ea5');rCirc(-6,-5,1.6,'#1a0a28');rCirc(4,-5,1.6,'#1a0a28');ctx.strokeStyle='#ff9ed2';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-6,5);ctx.lineTo(-4,8);ctx.lineTo(-2,5);ctx.lineTo(0,8);ctx.lineTo(2,5);ctx.stroke();}
 else{ // muñeco de trapo (y variantes con cono/balde/lanzador/gigante)
  const EN=REF_ENEMY[type]||{},body=EN.body||(type==='lanzador'?'#6f8fd6':'#c9a46a'),head=EN.head||(type==='lanzador'?'#cdb48a':'#d6b57c');if(EN.scale)ctx.scale(EN.scale,EN.scale);
  ctx.strokeStyle='#8a6a3a';ctx.lineWidth=5;ctx.lineCap='round';[[-4,1],[4,-1]].forEach(([lx,d])=>{ctx.beginPath();ctx.moveTo(lx,13);ctx.lineTo(lx+sw*d*5,24);ctx.stroke();});
  ctx.strokeStyle=body;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(-24,-4+sw*2.2);ctx.stroke();ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(16,6-sw*2);ctx.stroke();ctx.lineCap='butt';
  rr(-11,-6,22,22,5);ctx.fillStyle=body;ctx.fill();ctx.strokeStyle='#8a6a3a';ctx.lineWidth=1.5;ctx.stroke();rr(1,4,9,9,1);ctx.fillStyle='#e0c288';ctx.fill();ctx.setLineDash([2,2]);ctx.stroke();ctx.setLineDash([]);
  rCirc(0,-15,12.4,head,'#8a6a3a',1.5);ctx.strokeStyle='#7a4a2a';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-4,-27);ctx.lineTo(-6,-32);ctx.moveTo(1,-28);ctx.lineTo(1,-33);ctx.moveTo(6,-26);ctx.lineTo(9,-31);ctx.stroke();
  rCirc(-5,-16,3.8,'#1a1228');rCirc(5,-16,3.8,'#1a1228');ctx.fillStyle='#4a3a5a';[[-6,-17],[-4,-15],[4,-17],[6,-15]].forEach(([a,b])=>{ctx.fillRect(a-.4,b-.4,.9,.9);});
  ctx.strokeStyle='#4a2a2a';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-6,-8);for(let i=0;i<5;i++)ctx.lineTo(-6+i*3,i%2?-8:-6);ctx.stroke();
  {const hh=EN.hat;if(hh==='band'){ctx.fillStyle='#fff';ctx.fillRect(-12,-22,24,4);}else if(hh==='bomb'){rCirc(0,-30,7,'#222',ln,1.2);ctx.strokeStyle='#ffd166';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(2,-36);ctx.lineTo(7,-42);ctx.stroke();rCirc(7,-42,2+Math.abs(sw),'#ff8c42');}
   else if(hh==='cross'){ctx.fillStyle='#fff';ctx.fillRect(-9,-31,18,8);ctx.fillStyle='#e5484d';ctx.fillRect(-1.6,-30.5,3.2,7);ctx.fillRect(-4,-28.5,8,3);}
   else if(hh==='patch'){rr(-6,-24,10,8,1);ctx.fillStyle='#ff9ed2';ctx.fill();ctx.setLineDash([2,2]);ctx.strokeStyle='#fff';ctx.stroke();ctx.setLineDash([]);}
   else if(hh==='leaf'){rPoly([[-8,-26],[0,-40],[8,-26],[0,-30]],'#4a9a3a',ln,1.2);}
   else if(hh==='ice'){rPoly([[-8,-26],[-3,-42],[0,-30],[4,-44],[8,-26]],'#cfefff','#4aa8d8',1.2);}
   else if(hh==='horn'){rPoly([[-10,-24],[-14,-38],[-5,-27]],'#f2e6c0',ln,1.2);rPoly([[10,-24],[14,-38],[5,-27]],'#f2e6c0',ln,1.2);}
   else if(hh==='hood'){ctx.beginPath();ctx.arc(0,-17,13.5,Math.PI,0);ctx.fillStyle=body;ctx.fill();ctx.strokeStyle=ln;ctx.stroke();}
   else if(hh==='wiz'){rPoly([[-11,-24],[11,-24],[2,-46],[-2,-46]],'#6a4aa0',ln,1.2);rCirc(0,-36,1.6,'#ffd166');}
   else if(hh==='shield'){rr(-26,-14,15,26,5);ctx.fillStyle='#b8c0d0';ctx.fill();ctx.strokeStyle=ln;ctx.lineWidth=1.5;ctx.stroke();rCirc(-18.5,-1,3,'#e5484d');}
   else if(hh==='balde'&&type!=='balde'){rPoly([[-12,-22],[12,-22],[9,-40],[-9,-40]],'#9aa3b2',ln,1.4);}}
  if(type==='cono'&&o.armor!==0){rPoly([[-9,-24],[9,-24],[0,-46]],'#ff8c42',ln,1.3);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-6,-30);ctx.lineTo(6,-30);ctx.moveTo(-3.5,-37);ctx.lineTo(3.5,-37);ctx.stroke();rCirc(0,-46,2.6,'#fff');}
  if(type==='balde'&&o.armor!==0){rPoly([[-12,-22],[12,-22],[9,-40],[-9,-40]],'#9aa3b2',ln,1.4);rEll(0,-40,9,2.6,'#c5ccd8',ln,1);ctx.strokeStyle='#e6ebf3';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-6,-36);ctx.lineTo(-7.5,-26);ctx.stroke();ctx.strokeStyle='#6a7283';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-10,-30);ctx.lineTo(10,-30);ctx.stroke();}
  if(type==='lanzador'){rCirc(-25,-6+sw*2,5.4,'#ffd166','#b8860b',1.4);ctx.fillStyle='#1a1228';[[-27,-8],[-23,-8],[-27,-4],[-23,-4]].forEach(([a,b])=>rCirc(a,b+sw*2,.8,'#1a1228'));}
  if(type==='gigante'||EN.big){ctx.strokeStyle='#d6353f';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-10,-5);ctx.lineTo(10,-5);ctx.stroke();rPoly([[-11,-26],[-11,-36],[-5,-30],[0,-39],[5,-30],[11,-36],[11,-26]],'#ffd166','#b8860b',1.5);rCirc(0,-31,1.8,'#e5484d');}}
 if(o.frozen){ctx.globalAlpha=.4;rEll(0,0,20,28,'#7fdcff');ctx.globalAlpha=1;}
 if(o.hit>0){ctx.globalAlpha=Math.min(.55,o.hit);rEll(0,0,19,27,'#fff');ctx.globalAlpha=1;}
 ctx.restore();}
function drawHpBar(x,y,w,ratio,col){ctx.fillStyle='rgba(0,0,0,.6)';rr(x-w/2,y,w,4,2);ctx.fill();ctx.fillStyle=col||(ratio>.5?'#06d6a0':ratio>.25?'#ffd166':'#ff5d8f');rr(x-w/2,y,Math.max(1,w*Math.max(0,Math.min(1,ratio))),4,2);ctx.fill();}
