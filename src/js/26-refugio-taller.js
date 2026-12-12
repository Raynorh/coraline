/* ================= REFUGIO v2.1 — CUARTEL (reclutar, entrenar con temporizador y fusionar ratoncitos) =================
   Misma lógica que la Granja: el cuartel tiene nivel y "cupos" (como las parcelas). Entrenar = sembrar: pagas, pasa el tiempo y
   recoges. Una sola tarjeta por ratón con un botón principal que cambia (Reclutar / Entrenar / Recoger). */
let tallerSel='recolector',tallerFlash=0,barSheet=false,barSel=-1,tallerInfo=false;
function refTrainCap(){return Math.min(REF_MAXL,refMaxBarLv()+1);}
function refCraftCost(id){const c={},mul=balCraftMul(Math.max(0,refCopiesW(id)-1));Object.entries(REF_MOUSE[id].craft).forEach(([k,v])=>c[k]=Math.ceil(v*mul));return c;}
function refJobOf(id){for(let b=0;b<ref.bars.length;b++){const j=ref.bars[b].jobs;for(let i=0;i<ref.bars[b].own;i++)if(j[i]&&j[i].id===id)return{b,i,job:j[i]};}return null;}
function refJobLeft(job){return job.dur-(Date.now()-job.t0);}
function refBarReady(){let n=0;ref.bars.forEach(b=>{for(let i=0;i<b.own;i++){const j=b.jobs[i];if(j&&refJobLeft(j)<=0)n++;}});return n;}
function refFreeSlot(){const B=refBar();for(let i=0;i<B.own;i++)if(!B.jobs[i])return i;return -1;}
const FX_CARD={x:112,y:300};

function tallerCraft(id){const m=REF_MOUSE[id];if(!refMouseUnlocked(id))return;const cost=refCraftCost(id);
 if(!refCan(cost)){refMsg(refMissingText(cost),'#ff9eae');const mm=refMissing(cost)[0];if(mm)refGoRes=mm.res;return;}
 refSpend(cost,'Reclutar '+m.n);let v='normal';const r=Math.random();if(r<REF_SURPRISE.real)v='real';else if(r<REF_SURPRISE.real+REF_SURPRISE.elite)v='elite';
 refGiveMouse(id,v,1);refXp(3,'reclutar');refSave();tallerFlash=40;fxSpark(FX_CARD.x,FX_CARD.y,v==='normal'?16:34,v==='real'?['#ffd166','#fff']:v==='elite'?['#7fdcff','#fff']:undefined);
 if(v!=='normal'){fxConfetti(50);fxRing(FX_CARD.x,FX_CARD.y,REF_VAR[v].col,70);fxText(240,230,'¡SORPRESA! '+REF_VAR[v].ico+' '+m.n+' '+REF_VAR[v].n,REF_VAR[v].col,true);say('Gato Negro','¡Increíble! Te salió un '+m.n+' '+REF_VAR[v].n+' directamente.',4000);}
 else fxText(FX_CARD.x,FX_CARD.y-70,'+1 '+m.n,'#8fe9c9',true);
 refMsg('Reclutaste 1 '+m.n+' '+REF_VAR[v].n+'. Ahora tienes '+refOwnedTotal(id)+' (puestos en el campo: '+refFieldCap(id)+').',REF_VAR[v].col);}
function refMouseCountVar(id){return REF_VARS.filter(v=>refOwned(id,v)).map(v=>refOwned(id,v)+' '+REF_VAR[v].n).join(', ')||'ninguno';}
function refFuseMs(v){const ti=refTier(v),k=Math.max(.4,1-.025*(refMaxBarLv()-1));return Math.round(REF_FUSE_MIN[ti]*60000*k);}
function tallerFuse(id,v){const ti=refTier(v),nv=REF_VARS[ti+1],cost=REF_FUSE[v],m=REF_MOUSE[id];if(!nv)return;
 if(refJobOf(id)){refMsg('Este ratón ya está ocupado en el Cuartel (entrenando o fusionando).','#ffd7a0');return;}
 if(refOwned(id,v)<3){refMsg('Necesitas 3 '+m.n+' '+REF_VAR[v].n+' iguales. Tienes '+refOwned(id,v)+'.','#ff9eae');return;}
 const slot=refFreeSlot();if(slot<0){refMsg('Todos los cupos están ocupados: la fusión necesita un cupo libre mientras dura.','#ffd7a0');return;}
 if(!refCan(cost)){refMsg(refMissingText(cost),'#ff9eae');const mm=refMissing(cost)[0];if(mm)refGoRes=mm.res;return;}
 refSpend(cost,'Fusión de '+m.n);ref.mice[id][v]-=3;const dur=refFuseMs(v);refBar().jobs[slot]={id,fuse:v,to:nv,t0:Date.now(),dur};refSave();
 const sx=slotPos(slot);fxRing(sx.x,sx.y,REF_VAR[nv].col,50);fxSpark(sx.x,sx.y,20,[REF_VAR[nv].col,'#fff']);fxText(sx.x,sx.y+40,'🔀 ¡Fusionando!','#d9b8ff');
 refMsg('3 '+m.n+' '+REF_VAR[v].n+' se están fusionando en 1 '+REF_VAR[nv].n+': tarda '+refFmtTime(dur/1000)+'. Puedes cerrar el juego.','#d9b8ff');}
function tallerFuseAuto(id){for(let i=0;i<REF_VARS.length-1;i++){if(refOwned(id,REF_VARS[i])>=3)return tallerFuse(id,REF_VARS[i]);}
 refMsg('Necesitas 3 ratones de la misma versión para fusionar (Normal→Élite→Maestro→Real→Legendario).','#ff9eae');}
function tallerTrain(id){const lv=refTrainLv(id),m=REF_MOUSE[id];
 if(refJobOf(id)){refMsg('Este ratón ya se está entrenando.','#ffd7a0');return;}
 if(lv>=REF_MAXL){refMsg('Ya está al nivel máximo.');return;}if(lv>=refTrainCap()){refMsg('Tu cuartel necesita nivel '+lv+' para entrenar más a este ratón.','#ffd7a0');return;}
 const slot=refFreeSlot();if(slot<0){refMsg('Todos los cupos del cuartel están ocupados. Espera, acelera o compra otro cupo.','#ffd7a0');return;}
 const L=lv+1,c=refTrainCost(id,L);if(refOverCap(c)){refMsg('Tu almacén no alcanza para este costo: sube la granja o el cuartel.','#ff9eae');return;}
 if(!refCan(c)){refMsg(refMissingText(c),'#ff9eae');const mm=refMissing(c)[0];if(mm)refGoRes=mm.res;return;}
 refSpend(c,'Entrenar '+m.n+' a Nv '+L);refBar().jobs[slot]={id,to:L,t0:Date.now(),dur:balTrainMs(L,refBar().lv)};refSave();
 const sx=slotPos(slot);fxRing(sx.x,sx.y,'#06d6a0',40);fxSpark(sx.x,sx.y,14,['#06d6a0','#fff']);fxText(sx.x,sx.y+40,'💪 ¡A entrenar!','#8fe9c9');refMsg(m.n+' entrena hasta Nv '+L+': tarda '+refFmtTime(balTrainMs(L,refBar().lv)/1000)+'. Puedes cerrar el juego.','#8fe9c9');}
function tallerCollect(b,i){const B=ref.bars[b],j=B.jobs[i];if(!j||refJobLeft(j)>0)return;const m=REF_MOUSE[j.id];
 if(j.fuse){refGiveMouse(j.id,j.to,1);B.jobs[i]=null;refXp(10+10*refTier(j.to),'fusión');refSave();const p=slotPos(i);fxConfetti(60);fxRing(p.x,p.y,REF_VAR[j.to].col,70);fxSpark(p.x,p.y,30,[REF_VAR[j.to].col,'#fff']);fxText(p.x,p.y+40,m.n+' '+REF_VAR[j.to].n+'!',REF_VAR[j.to].col,true);tallerSel=j.id;say('Coraline','¡Fusión lograda! Tienes un '+m.n+' '+REF_VAR[j.to].n+'.',3600);refMsg('¡'+m.n+' '+REF_VAR[j.to].n+' listo!',REF_VAR[j.to].col);return;}
 ref.train[j.id]=Math.max(refTrainLv(j.id),j.to);B.jobs[i]=null;refXp(5+j.to,'entrenamiento');refSave();
 const p=slotPos(i);fxConfetti(40);fxRing(p.x,p.y,'#ffd166',60);fxSpark(p.x,p.y,24);fxText(p.x,p.y+40,m.n+' Nv '+j.to+'!','#ffd166',true);tallerSel=j.id;
 refMsg(m.n+' sube a nivel '+j.to+': +10% de vida y daño por nivel.','#8fe9c9');}
function tallerSpeed(i){const j=refBar().jobs[i];if(!j)return;const cut=refSpeedUse(refJobLeft(j));if(!cut)return;j.t0-=cut;refSave();const p=slotPos(i);fxRing(p.x,p.y,'#c39bff',50);fxSpark(p.x,p.y,16,['#c39bff','#fff']);fxText(p.x,p.y+40,'⚡ -'+refFmtTime(cut/1000),'#d9b8ff',true);refMsg('¡Acelerado! Le quitaste '+refFmtTime(cut/1000)+'.','#d9b8ff');}
function tallerBuySlot(){const B=refBar();if(B.own>=REF_MAX_SLOTS){refMsg('Este cuartel ya tiene todos sus cupos.');return;}const c=balSlotCost(B.own);
 if(refOverCap(c)){refMsg('Tu almacén no alcanza para este cupo: sube la granja.','#ff9eae');return;}if(!refCan(c)){refMsg('Cupo nuevo: '+refCostText(c)+'. '+refMissingText(c),'#ff9eae');const mm=refMissing(c)[0];if(mm)refGoRes=mm.res;return;}
 refSpend(c,'Cupo de entrenamiento nº '+(B.own+1));const i=B.own;B.own++;refXp(4+B.own,'cupo');refSave();const p=slotPos(i);fxSpark(p.x,p.y,18,['#ffd166','#fff']);fxRing(p.x,p.y,'#ffd166',40);fxText(p.x,p.y+40,'¡Cupo nuevo!','#ffd166',true);refMsg('Compraste el cupo de entrenamiento nº '+B.own+'.','#ffd166');}
function tallerBarUp(){const B=refBar(),L=B.lv;if(L>=REF_MAXL){refMsg('Tu cuartel ya está al máximo.');return;}const c=balBarLvCost(L);if(refOverCap(c)){refMsg('Tu almacén no alcanza para este costo: sube la granja.','#ff9eae');return;}
 if(!refCan(c)){refMsg(refMissingText(c),'#ff9eae');const mm=refMissing(c)[0];if(mm)refGoRes=mm.res;return;}refSpend(c,'Cuartel Nv '+(L+1));B.lv++;refXp(6+L*2,'cuartel');refSave();fxConfetti(60);fxRing(240,230,'#ffd166',70);fxText(240,230,'¡Cuartel Nv '+B.lv+'!','#ffd166',true);
 say('Gato Negro','¡Cuartel nivel '+B.lv+'! Los entrenamientos son más rápidos y tus ratones pueden llegar a nivel '+refTrainCap()+'.',4200);}
function tallerBuyBar(){const n=ref.bars.length;if(n>=REF_MAX_BAR){refMsg('Ya tienes el máximo de cuarteles.');return;}const c=balBarCost(n);if(refOverCap(c)){refMsg('Tu almacén no alcanza: sube la granja y el cuartel.','#ff9eae');return;}
 if(!refCan(c)){refMsg(refMissingText(c),'#ff9eae');const mm=refMissing(c)[0];if(mm)refGoRes=mm.res;return;}refSpend(c,'Nuevo cuartel');ref.bars.push(refNewBar());ref.barCur=n;barSheet=false;barSel=-1;refXp(40,'cuartel');refSave();fxConfetti(80);say('Coraline','¡Nuevo cuartel! Más cupos para entrenar a tu ejército a la vez.',4000);}
function tallerAction(id){
 if(id.startsWith('rf:tm:')){tallerSel=id.slice(6);return;}
 if(id==='rf:craft')return tallerCraft(tallerSel);
 if(id==='rf:fuse')return tallerFuseAuto(tallerSel);
 if(id==='rf:train')return tallerTrain(tallerSel);
 if(id==='rf:collect'){const j=refJobOf(tallerSel);if(j)tallerCollect(j.b,j.i);return;}
 if(id.startsWith('rf:slot:')){const i=+id.slice(8),B=refBar();if(i===B.own)return tallerBuySlot();const j=B.jobs[i];if(j){if(refJobLeft(j)<=0)tallerCollect(ref.barCur,i);else{barSel=barSel===i?-1:i;tallerSel=j.id;}}else refMsg('Cupo libre: elige un ratón y toca "Entrenar".');return;}
 if(id==='rf:tspeed'){if(barSel>=0)tallerSpeed(barSel);return;}
 if(id==='rf:info'){tallerInfo=true;return;}if(id==='rf:infox'){tallerInfo=false;return;}if(id==='rf:barsheet'){barSheet=true;return;}if(id==='rf:barsheetx'){barSheet=false;return;}
 if(id==='rf:barup')return tallerBarUp();if(id==='rf:buybar')return tallerBuyBar();
 if(id.startsWith('rf:bar:')){ref.barCur=Math.min(ref.bars.length-1,+id.slice(7));barSel=-1;refSave();return;}
 if(id==='rf:tprev'||id==='rf:tnext'){const i=REF_MICE.findIndex(m=>m.id===tallerSel),n=REF_MICE.length;tallerSel=REF_MICE[(i+(id==='rf:tnext'?1:n-1))%n].id;}}
function slotPos(i){return{x:14+i*62+29,y:124};}
function drawTaller(){
 const B=refBar();
 // cupos de entrenamiento
 rPanel(8,96,464,70,{});
 for(let i=0;i<REF_MAX_SLOTS;i++){const x=14+i*62,y=106,p=slotPos(i),open=i<B.own,buy=i===B.own,j=open?B.jobs[i]:null;
  if(open){const rd=j&&refJobLeft(j)<=0;rPanel(x,y,58,50,{fill:rd?'rgba(120,90,10,.9)':j?'rgba(6,112,90,.55)':'rgba(18,8,34,.9)',stroke:rd?'#ffd166':barSel===i?'#c39bff':j?'#06d6a0':'#4a3270',lw:rd?3:1.6,r:9});
   if(j){ctx.globalAlpha=rd?1:.8;drawMouse(j.id,p.x,p.y+2,28,{still:!rd,v:j.fuse?j.to:(refBestVar(j.id)||'normal')});ctx.globalAlpha=1;if(rd)txt('❗ Recoger',p.x,y+46,'900 8.5px Quicksand,sans-serif','#ffe38f');else{ctx.fillStyle='rgba(0,0,0,.6)';rr(x+5,y+40,48,6,3);ctx.fill();ctx.fillStyle='#8fe9c9';rr(x+5,y+40,Math.max(3,48*(1-refJobLeft(j)/j.dur)),6,3);ctx.fill();}}
   else{txt('vacío',p.x,y+24,'800 11px Quicksand,sans-serif','#9d88b8');txt('entrena',p.x,y+38,'700 9.5px Quicksand,sans-serif','#7d6a96');}}
  else if(buy){const c=balSlotCost(B.own),ok=refCan(c);rPanel(x,y,58,50,{fill:'rgba(18,8,34,.6)',stroke:'#ffd166',lw:1.6,r:9});txtS('🔒 +cupo',p.x,y+15,'900 10px Quicksand,sans-serif','#ffd166');{const parts=refCostText(c).split(' · ');txtS(parts.slice(0,2).join(' '),p.x,y+30,'700 8.5px Quicksand,sans-serif',ok?'#8fe9c9':'#ff9eae');if(parts[2])txtS(parts[2],p.x,y+41,'700 8.5px Quicksand,sans-serif',ok?'#8fe9c9':'#ff9eae');}}
  else rPanel(x,y,58,50,{fill:'rgba(10,5,18,.6)',stroke:'#2a2040',r:9});
  if(open||buy)rHit(x,y,58,50,'rf:slot:'+i);}
 rBtn(392,106,74,50,'🏰 Nv '+B.lv,'rf:barsheet',{fs:12,r:10,col:'#ffd166',sub:ref.bars.length>1?'cuartel '+(ref.barCur+1)+'/'+ref.bars.length:'mejorar',subCol:'#ffe38f'});
 // tira de tipos
const PG=9,idx=Math.max(0,REF_MICE.findIndex(m=>m.id===tallerSel)),page=Math.floor(idx/PG),pages=Math.ceil(REF_MICE.length/PG),w=Math.floor(464/PG);
 txtS('Ratones '+(page*PG+1)+'–'+Math.min(REF_MICE.length,page*PG+PG)+' de '+REF_MICE.length+'  ·  usa ◀ ▶ para ver más',240,225,'700 9px Quicksand,sans-serif','#9d88b8');
 REF_MICE.slice(page*PG,page*PG+PG).forEach((m,ii)=>{const i=ii,x=8+i*w,y=164,un=refMouseUnlocked(m.id),sel=tallerSel===m.id,cnt=refOwnedTotal(m.id);
  rPanel(x,y,w-3,50,{fill:sel?'rgba(6,112,90,.95)':'rgba(18,8,34,.9)',stroke:sel?'#06d6a0':'#4a3270',lw:sel?2.6:1.3,r:10});
  ctx.globalAlpha=un?1:.35;drawMouse(m.id,x+(w-3)/2,y+25,26,{still:true,v:refBestVar(m.id)||'normal'});ctx.globalAlpha=1;
  if(!un)txt('🔒',x+(w-3)/2,y+32,'15px sans-serif','#fff');else if(cnt>0){ctx.fillStyle='#06d6a0';ctx.beginPath();ctx.arc(x+w-12,y+10,8,0,TAU);ctx.fill();txt(String(cnt),x+w-12,y+14,'900 10px Quicksand,sans-serif','#07050e');}
  if(refJobOf(m.id)){txt('💪',x+10,y+13,'11px sans-serif','#fff');}
  rHit(x,y,w-3,50,'rf:tm:'+m.id);});
 const id=tallerSel,m=REF_MOUSE[id],un=refMouseUnlocked(id),bestV=refBestVar(id)||'normal',lv=refTrainLv(id),own=refOwnedTotal(id),job=refJobOf(id);
 rPanel(8,228,464,164,{});
 rBtn(14,286,30,34,'◀','rf:tprev',{fs:14,r:10});rBtn(436,286,30,34,'▶','rf:tnext',{fs:14,r:10});
 rEll(112,326,60,18,'rgba(155,93,229,.25)');
 ctx.save();if(!un||!own)ctx.globalAlpha=un?.55:.3;drawMouse(id,112,FX_CARD.y,96,{v:bestV,still:false,t:tick/60});ctx.restore();
 if(tallerFlash>0){tallerFlash--;ctx.globalAlpha=tallerFlash/40*.5;rEll(112,FX_CARD.y,70,70,'#fff');ctx.globalAlpha=1;}
 txt(m.n,300,248,'900 20px Quicksand,sans-serif','#fff');txt(m.role,300,266,'800 12px Quicksand,sans-serif','#8fe9c9');
 if(!un){txt('🔒 Se desbloquea al superar',300,300,'800 12px Quicksand,sans-serif','#ffd166');txt('el nivel '+m.unlock+' de la Defensa',300,316,'800 12px Quicksand,sans-serif','#ffd166');}
 else{
  REF_VARS.forEach((v,i)=>{const x=188+i*56,c=refOwned(id,v);rPanel(x,272,54,62,{fill:c?'rgba(60,32,96,.9)':'rgba(18,8,34,.9)',stroke:c?REF_VAR[v].col:'#4a3270',r:8});txtS((REF_VAR[v].ico||'')+(v==='legendario'?'Legend.':REF_VAR[v].n),x+27,284,'800 9.5px Quicksand,sans-serif',REF_VAR[v].col);
   ctx.save();ctx.globalAlpha=c?1:.35;drawMouse(id,x+27,311,26,{v,still:true});ctx.restore();txtS('× '+c,x+27,329,'900 12px Quicksand,sans-serif',c?'#fff':'#7d6a96');});
  const b=refUnitStats(id,bestV,lv);txt('❤ '+b.hp+(b.dmg?'   ⚔ '+b.dmg:'')+'   Nivel '+lv+'/'+REF_MAXL,300,348,'800 11.5px Quicksand,sans-serif','#e9c6ff');
  txt(own?'Puestos en el campo: '+refFieldCap(id)+' (cada copia = 3)':'Aún no tienes ninguno',300,362,'700 10.5px Quicksand,sans-serif','#ffd166');
  txt('En batalla cuesta '+b.cost+' 🧀',300,375,'700 10.5px Quicksand,sans-serif','#ffe38f');
  const lvPct=(lv-1)/(REF_MAXL-1);ctx.fillStyle='rgba(0,0,0,.5)';rr(190,382,200,6,3);ctx.fill();ctx.fillStyle='#06d6a0';rr(190,382,Math.max(4,200*lvPct),7,3);ctx.fill();}
 rWrap(m.legend,240,412,440,15,'600 11.5px Quicksand,sans-serif','#fff','center',3);
 if(un)rBtn(120,440,240,26,'📖 ¿Qué hace cada versión?','rf:info',{fs:12,r:10,col:'#7fdcff'});
 if(!un){txt('Supera niveles en la pestaña Defensa para conseguir este ratón.',240,520,'700 12px Quicksand,sans-serif','#cdb6ea');}
 else{
  // ---- acción principal: cambia según el estado ----
  let label,cost=null,off=false,sub='',act='rf:train',note='',need=null;
  const ready=job&&refJobLeft(job.job)<=0;
  if(!own){label='Reclutar '+m.n;cost=refCraftCost(id);act='rf:craft';sub='+1 copia (¡puede salir Élite o Real!)';need=cost;off=!refCan(cost);note=refMissingText(cost);}
  else if(ready){label=job.job.fuse?'✅ Recoger: '+m.n+' '+REF_VAR[job.job.to].n:'✅ Recoger: '+m.n+' Nv '+job.job.to;act='rf:collect';sub=job.job.fuse?'¡terminó la fusión!':'¡terminó de entrenar!';}
  else if(job){label=job.job.fuse?'🔀 Fusionando → '+REF_VAR[job.job.to].n:'💪 Entrenando a Nv '+job.job.to;off=true;sub='faltan '+refFmtTime(refJobLeft(job.job)/1000);note='Toca el cupo de arriba para acelerarlo con ✨.';}
  else if(lv>=REF_MAXL){label='Nivel máximo';off=true;note='Ya está al nivel máximo.';}
  else if(lv>=refTrainCap()){label='Sube el cuartel a Nv '+lv;off=true;note='Tu cuartel (Nv '+refMaxBarLv()+') solo permite entrenar hasta el nivel '+refTrainCap()+'. Súbelo con el botón 🏰.';}
  else{const L=lv+1;cost=refTrainCost(id,L);need=cost;label='Entrenar a Nv '+L;sub='tarda '+refFmtTime(balTrainMs(L,B.lv)/1000)+' · usa 1 cupo';off=refFreeSlot()<0||!refCan(cost)||!!refOverCap(cost);note=refFreeSlot()<0?'Todos los cupos están ocupados. Espera, acelera o compra otro cupo.':refOverCap(cost)?'Tu almacén no alcanza para este costo: sube la granja.':refMissingText(cost);if(refFreeSlot()<0)need=null;}
  if(cost)rCostRow(240,478,cost,{cw:68,gap:5});
  rBtn(60,516,360,46,label,act,{off,note,need,fs:15,sub,subCol:'#8fe9c9',col:off?'#42355a':'#06d6a0',fill:'#0a6b55',fill2:'#06432f'});
  // ---- secundarias ----
  const cc=refCraftCost(id);let fv=null;for(let i=0;i<REF_VARS.length-1;i++)if(refOwned(id,REF_VARS[i])>=3){fv=REF_VARS[i];break;}
  const fvv=fv||REF_VARS.find((v,i)=>i<4&&refOwned(id,v)>0&&refOwned(id,v)<3)||'normal',fc=REF_FUSE[fvv],nxt=REF_VARS[refTier(fvv)+1],fuseOk=!!fv&&refCan(fc)&&!job&&refFreeSlot()>=0;
  rBtn(14,570,226,34,'➕ Otra copia (Normal)',own?'rf:craft':'rf:none',{fs:12,off:!own||!refCan(cc),sub:own?refCostText(cc):'',subCol:'#ffd166',need:own?cc:null,note:own?refMissingText(cc):'Primero recluta uno.'});
  rBtn(244,570,222,34,'🔀 Fusionar 3→1','rf:fuse',{fs:12,off:!fuseOk,sub:'3 '+REF_VAR[fvv].n+' → '+REF_VAR[nxt].n+' · tarda '+refFmtTime(refFuseMs(fvv)/1000),subCol:'#cfe9ff',need:(fv&&!job&&refFreeSlot()>=0)?fc:null,note:!fv?'Necesitas 3 de la misma versión (tienes '+refMouseCountVar(id)+').':job?'Este ratón ya está ocupado en el Cuartel.':refFreeSlot()<0?'Necesitas un cupo libre mientras dura la fusión.':refMissingText(fc)});}
 txt('Tienes '+REF_MICE.filter(m=>refOwnedTotal(m.id)>0).length+' de '+REF_MICE.length+' tipos de ratón',240,622,'700 10px Quicksand,sans-serif','#b79cd6');
 // acelerar entrenamiento elegido
 const bj=barSel>=0?B.jobs[barSel]:null;
 if(bj&&refJobLeft(bj)>0){const sp=balSpeed(refJobLeft(bj));rPanel(12,634,456,48,{fill:'rgba(12,5,22,.95)',stroke:'#c39bff'});txt(REF_MOUSE[bj.id].n+' · faltan '+refFmtTime(refJobLeft(bj)/1000),130,662,'800 11.5px Quicksand,sans-serif','#fff');
  rBtn(250,638,212,40,'⚡ Acelerar','rf:tspeed',{fs:12.5,col:'#c39bff',sub:sp?'quita '+refFmtTime(sp.cut/1000)+' · cuesta '+sp.cost+' ✨':'',subCol:'#d9b8ff',off:!sp||!refCan({esencia:sp.cost}),need:sp?{esencia:sp.cost}:null,note:'Necesitas ✨ esencia (Corredor 3D).'});}
 else if(refToast){const a=Math.min(1,refToast.life/30);ctx.globalAlpha=a;rPanel(12,634,456,48,{fill:'rgba(12,5,22,.95)',stroke:refToast.col});rWrap(refToast.t,240,654,436,15,'700 12px Quicksand,sans-serif',refToast.col,'center',2);ctx.globalAlpha=1;}
 else txt('Cada minijuego da un material distinto: toca un recurso arriba y te llevo a jugarlo.',240,672,'600 10.5px Quicksand,sans-serif','#b79cd6');
 if(barSheet)drawBarSheet();if(tallerInfo)drawTallerInfo();}
function refStatLine(id,st){const A=st.arch;
 if(A==='collector')return 'Produce '+st.amount+' '+REF_TOK[st.tok||'queso'].ico+' cada '+Math.round(st.rate)+' s';
 if(A==='wall')return 'No ataca: aguanta golpes'+(st.thorns?' y devuelve '+st.thorns+'/s':'');
 if(A==='healer')return 'Cura '+st.heal+' cada '+st.rate+' s';
 if(A==='aura')return '+'+Math.round(st.buff*100)+'% de velocidad y daño cerca';
 if(A==='bomb')return 'Explota: '+st.dmg+' de daño en área';
 if(A==='trap')return 'Púas: '+st.dmg+' cada '+st.rate+' s'+(st.slow?' y ralentiza':'');
 return 'Ataca cada '+(st.rate||0).toFixed(1)+' s'+(st.shots>1?' (x'+st.shots+')':'');}
function drawTallerInfo(){const id=tallerSel,m=REF_MOUSE[id],lv=refTrainLv(id);
 rHit(0,0,W,H,'rf:none',20);ctx.fillStyle='rgba(5,2,12,.9)';ctx.fillRect(0,0,W,H);
 rPanel(8,78,464,610,{fill:'rgba(22,10,40,.99)',stroke:'#7fdcff',lw:2.5,r:18});rBtn(424,84,40,30,'✕','rf:infox',{fs:13,r:10,p:21});
 txt(m.n+' · 5 versiones',220,104,'900 16px Quicksand,sans-serif','#fff');rWrap(m.legend,240,126,420,14,'600 11.5px Quicksand,sans-serif','#e9ddf7','center',3);
 REF_VARS.forEach((v,i)=>{const y=172+i*84,st=refUnitStats(id,v,lv);rPanel(16,y,448,78,{fill:'rgba(40,20,70,.9)',stroke:REF_VAR[v].col,lw:2});
  ctx.save();drawMouse(id,58,y+44,50,{v,still:false,t:tick/60});ctx.restore();
  txt((REF_VAR[v].ico+' '+REF_VAR[v].n).trim()+(refOwned(id,v)?'  (tienes '+refOwned(id,v)+')':''),262,y+18,'900 13px Quicksand,sans-serif',REF_VAR[v].col);
  txt('❤ '+st.hp+(st.dmg?'  ⚔ '+st.dmg:'')+'  🧀 '+st.cost+(st.cost2?' + '+st.cost2.n+REF_TOK[st.cost2.k].ico:''),262,y+36,'800 11.5px Quicksand,sans-serif','#fff');
  txt(refStatLine(id,st),262,y+53,'700 11px Quicksand,sans-serif','#ffe38f');
  txt(v==='normal'?'Versión básica (se recluta)':v==='elite'?m.perk.elite:v==='real'?m.perk.real:v==='maestro'?'Entre Élite y Real: más vida, más daño':'La cima: +200% y brillo arcoíris',262,y+69,'600 10.5px Quicksand,sans-serif','#cfe9ff');});
 rWrap('Reclutar crea un NORMAL (con poca suerte sale uno mejor). Fusionar 3 iguales da 1 de la versión siguiente y TARDA (usa un cupo). Los de rareza alta cuestan más queso y tardan más en poder colocarse. En batalla puedes poner un ratón sobre otro igual para subirlo de versión.',240,604,430,14,'600 10.5px Quicksand,sans-serif','#b79cd6','center',6);}
function drawBarSheet(){const B=refBar(),L=B.lv;
 rHit(0,0,W,H,'rf:none',20);ctx.fillStyle='rgba(5,2,12,.84)';ctx.fillRect(0,0,W,H);
 rPanel(8,120,464,470,{fill:'rgba(22,10,40,.99)',stroke:'#ffd166',lw:2.5,r:18});rBtn(424,126,40,30,'✕','rf:barsheetx',{fs:13,r:10,p:21});
 txt('🏰 Cuartel '+(ref.barCur+1)+' · Nivel '+L+'/'+REF_MAXL,240,146,'900 15px Quicksand,sans-serif','#ffd166');
 if(ref.bars.length>1)ref.bars.forEach((b,i)=>rBtn(20+i*58,130,54,22,'🏰 '+(i+1),'rf:bar:'+i,{fs:10.5,r:8,sel:i===ref.barCur,p:21}));
 rWrap('Cada nivel: entrenamientos 2,5% más rápidos y permite entrenar a tus ratones un nivel más. Nivel de entrenamiento máximo ahora: '+refTrainCap()+'.',240,180,420,15,'600 11px Quicksand,sans-serif','#e9ddf7','center',3);
 const c=L<REF_MAXL?balBarLvCost(L):{};rPanel(16,226,448,96,{fill:'rgba(40,20,70,.9)',stroke:'#ffd166'});txt('Subir el cuartel',130,246,'900 12px Quicksand,sans-serif','#fff');
 if(L<REF_MAXL)rCostRow(166,256,c,{cw:68,gap:4});rBtn(330,268,126,40,L>=REF_MAXL?'Máximo':'⬆ Nv '+(L+1),'rf:barup',{fs:13,p:21,off:L>=REF_MAXL||!refCan(c)||!!refOverCap(c),col:'#ffd166',need:L<REF_MAXL?c:null,note:L>=REF_MAXL?'Ya está al máximo.':refOverCap(c)?'Tu almacén no alcanza: sube la granja.':refMissingText(c)});
 const n=ref.bars.length,bc=n<REF_MAX_BAR?balBarCost(n):{};rPanel(16,340,448,120,{fill:'rgba(40,20,70,.9)',stroke:'#c39bff'});txt('🏰 Otro cuartel ('+n+'/'+REF_MAX_BAR+')',130,360,'900 12px Quicksand,sans-serif','#fff');
 txt('Más cupos para entrenar a la vez. ¡Mucho más caro!',240,376,'600 10px Quicksand,sans-serif','#cdb6ea');if(n<REF_MAX_BAR)rCostRow(240,386,bc,{cw:72,gap:4});
 rBtn(130,426,220,28,n>=REF_MAX_BAR?'Máximo':'Comprar cuartel','rf:buybar',{fs:12.5,p:21,col:'#c39bff',off:n>=REF_MAX_BAR||!refCan(bc)||!!refOverCap(bc),need:n<REF_MAX_BAR?bc:null,note:n>=REF_MAX_BAR?'Ya tienes el máximo.':refOverCap(bc)?'Tu almacén no alcanza.':refMissingText(bc)});
 txt('Cupos de este cuartel: '+B.own+'/'+REF_MAX_SLOTS+' (compra más tocando el 🔒 de la fila de cupos).',240,484,'600 10px Quicksand,sans-serif','#b79cd6');
 if(refToast){const a=Math.min(1,refToast.life/30);ctx.globalAlpha=a;rPanel(20,520,440,52,{fill:'rgba(12,5,22,.97)',stroke:refToast.col});rWrap(refToast.t,240,542,420,14,'700 11px Quicksand,sans-serif',refToast.col,'center',2);ctx.globalAlpha=1;}}
function y0(v){return v;}
