/* ================= REFUGIO v2.0 — TALLER (crear, fusionar y entrenar ratoncitos) ================= */
let tallerSel='recolector',tallerFlash=0;
function tallerCraft(id){const m=REF_MOUSE[id];if(!refMouseUnlocked(id))return;if(!refCan(m.craft)){refMsg(refMissingText(m.craft),'#ff9eae');return;}
 refSpend(m.craft,'Crear '+m.n);let v='normal';const r=Math.random();if(r<REF_SURPRISE.real)v='real';else if(r<REF_SURPRISE.real+REF_SURPRISE.elite)v='elite';
 refGiveMouse(id,v,1);refSave();tallerFlash=40;fxSpark(240,230,v==='normal'?16:34,v==='real'?['#ffd166','#fff']:v==='elite'?['#7fdcff','#fff']:undefined);
 if(v!=='normal'){fxConfetti(50);fxRing(240,230,REF_VAR[v].col,70);fxText(240,150,'¡SORPRESA! '+REF_VAR[v].ico+' '+m.n+' '+REF_VAR[v].n,REF_VAR[v].col,true);say('Gato Negro','¡Increíble! Te salió un '+m.n+' '+REF_VAR[v].n+' directamente.',4000);}
 else fxText(240,150,'+1 '+m.n,'#8fe9c9',true);
 refMsg('Creaste 1 '+m.n+' '+REF_VAR[v].n+'. Ahora tienes '+refOwnedTotal(id)+' en total.',REF_VAR[v].col);}
function tallerFuse(id,v){const nv=v==='normal'?'elite':'real',cost=REF_FUSE[v],m=REF_MOUSE[id];
 if(refOwned(id,v)<3){refMsg('Necesitas 3 '+m.n+' '+REF_VAR[v].n+' iguales. Tienes '+refOwned(id,v)+'.','#ff9eae');return;}
 if(!refCan(cost)){refMsg(refMissingText(cost),'#ff9eae');return;}
 refSpend(cost,'Fusión de '+m.n);ref.mice[id][v]-=3;refGiveMouse(id,nv,1);refSave();fxConfetti(60);fxRing(240,230,REF_VAR[nv].col,80);fxSpark(240,230,30,[REF_VAR[nv].col,'#fff']);
 fxText(240,150,'¡'+m.n+' '+REF_VAR[nv].n+'!',REF_VAR[nv].col,true);say('Coraline','¡Fusión lograda! Tienes un '+m.n+' '+REF_VAR[nv].n+'.',3600);refMsg('3 '+m.n+' '+REF_VAR[v].n+' se fusionaron en 1 '+REF_VAR[nv].n+'.',REF_VAR[nv].col);}
function tallerTrain(id){const lv=refTrainLv(id),m=REF_MOUSE[id];if(lv>=REF_MAXTRAIN)return;const c=refTrainCost(id,lv);if(!refCan(c)){refMsg(refMissingText(c),'#ff9eae');return;}
 refSpend(c,'Entrenar '+m.n);ref.train[id]=lv+1;refSave();fxRing(240,230,'#06d6a0',60);fxSpark(240,230,20,['#06d6a0','#fff']);fxText(240,150,m.n+' Nv '+(lv+1)+'!','#8fe9c9',true);refMsg(m.n+' sube a nivel '+(lv+1)+': +12% de vida y daño.','#8fe9c9');}
function tallerAction(id){
 if(id.startsWith('rf:tm:')){tallerSel=id.slice(6);return;}
 if(id==='rf:craft')return tallerCraft(tallerSel);
 if(id==='rf:fuse:normal')return tallerFuse(tallerSel,'normal');
 if(id==='rf:fuse:elite')return tallerFuse(tallerSel,'elite');
 if(id==='rf:train')return tallerTrain(tallerSel);
 if(id==='rf:tprev'||id==='rf:tnext'){const i=REF_MICE.findIndex(m=>m.id===tallerSel),n=REF_MICE.length;tallerSel=REF_MICE[(i+(id==='rf:tnext'?1:n-1))%n].id;}}
function drawTaller(){
 // tira de tipos
 const n=REF_MICE.length,w=Math.floor(464/n);
 REF_MICE.forEach((m,i)=>{const x=8+i*w,y=100,un=refMouseUnlocked(m.id),sel=tallerSel===m.id,cnt=refOwnedTotal(m.id);
  rPanel(x,y,w-3,54,{fill:sel?'rgba(6,112,90,.95)':'rgba(18,8,34,.9)',stroke:sel?'#06d6a0':'#4a3270',lw:sel?2.6:1.3,r:10});
  ctx.globalAlpha=un?1:.35;drawMouse(m.id,x+(w-3)/2,y+27,28,{still:true,v:refBestVar(m.id)||'normal'});ctx.globalAlpha=1;
  if(!un)txt('🔒',x+(w-3)/2,y+34,'15px sans-serif','#fff');else if(cnt>0){ctx.fillStyle='#06d6a0';ctx.beginPath();ctx.arc(x+w-12,y+10,8,0,TAU);ctx.fill();txt(String(cnt),x+w-12,y+14,'900 10px Quicksand,sans-serif','#07050e');}
  rHit(x,y,w-3,54,'rf:tm:'+m.id);});
 const id=tallerSel,m=REF_MOUSE[id],un=refMouseUnlocked(id),bestV=refBestVar(id)||'normal',lv=refTrainLv(id);
 rPanel(8,160,464,150,{});
 rBtn(14,222,30,34,'◀','rf:tprev',{fs:14,r:10});rBtn(436,222,30,34,'▶','rf:tnext',{fs:14,r:10});
 rEll(112,246,60,18,'rgba(155,93,229,.25)');
 ctx.save();if(!un)ctx.globalAlpha=.35;drawMouse(id,112,232,96,{v:bestV,still:false,t:tick/60});ctx.restore();
 if(tallerFlash>0){tallerFlash--;ctx.globalAlpha=tallerFlash/40*.5;rEll(112,232,70,70,'#fff');ctx.globalAlpha=1;}
 txt(m.n,300,186,'900 20px Quicksand,sans-serif','#fff');txt(m.role,300,204,'800 12px Quicksand,sans-serif','#8fe9c9');
 if(!un){txt('🔒 Se desbloquea al superar',300,236,'800 12px Quicksand,sans-serif','#ffd166');txt('el nivel '+m.unlock+' de la Defensa',300,252,'800 12px Quicksand,sans-serif','#ffd166');}
 else{
  REF_VARS.forEach((v,i)=>{const x=190+i*82,c=refOwned(id,v);rPanel(x,214,76,44,{fill:c?'rgba(60,32,96,.9)':'rgba(18,8,34,.9)',stroke:c?REF_VAR[v].col:'#4a3270',r:9});txt((REF_VAR[v].ico?REF_VAR[v].ico+' ':'')+REF_VAR[v].n,x+38,y0(228),'800 10px Quicksand,sans-serif',REF_VAR[v].col);txt('× '+c,x+38,y0(250),'900 17px Quicksand,sans-serif',c?'#fff':'#7d6a96');});
  const b=refUnitStats(id,bestV,lv);txt('❤ '+b.hp+(b.dmg?'   ⚔ '+b.dmg:'')+'   Nv '+lv+'/'+REF_MAXTRAIN,300,276,'800 11.5px Quicksand,sans-serif','#e9c6ff');txt('En batalla cuesta '+b.cost+' 🧀',300,294,'700 10.5px Quicksand,sans-serif','#ffd166');}
 rWrap(m.legend,240,332,440,16,'600 12px Quicksand,sans-serif','#fff','center',3);
 if(un){rWrap('⭐ Élite: '+m.perk.elite+'  ·  👑 Real: '+m.perk.real,240,384,440,13,'700 10.5px Quicksand,sans-serif','#cfe9ff','center',2);}
 if(!un){txt('Supera niveles en la pestaña Defensa para conseguir este ratón.',240,470,'700 12px Quicksand,sans-serif','#cdb6ea');}
 else{
  // CREAR
  rPanel(8,414,464,62,{});txt('CREAR',34,432,'900 11px Quicksand,sans-serif','#ffd166');const okC=rCostRow(150,436,m.craft,{cw:62,gap:4});
  rBtn(300,422,166,46,'Crear ratón','rf:craft',{off:!okC,sub:okC?'+1 Normal (¡puede salir Élite/Real!)':'',subCol:'#8fe9c9',note:refMissingText(m.craft)+' Juega minijuegos para conseguirlo.'});
  // FUSIONAR
  rPanel(8,482,464,62,{});txt('FUSIONAR',38,500,'900 11px Quicksand,sans-serif','#ffd166');
  [['normal','elite'],['elite','real']].forEach(([v,nv],i)=>{const x=12+i*230,have=refOwned(id,v),cost=REF_FUSE[v],ok=have>=3&&refCan(cost);
   rBtn(x+(i?4:2),506,222,34,'3 '+REF_VAR[v].n+' → 1 '+REF_VAR[nv].n,'rf:fuse:'+v,{fs:11.5,off:!ok,col:REF_VAR[nv].col,sub:null,note:have<3?'Necesitas 3 '+m.n+' '+REF_VAR[v].n+' (tienes '+have+').':refMissingText(cost)});
   txt('Tienes '+have+'/3 · '+refCostText(cost),x+113,(i?500:500),'700 9.5px Quicksand,sans-serif',have>=3?'#8fe9c9':'#b79cd6');});
  // ENTRENAR
  const maxed=lv>=REF_MAXTRAIN,tc=maxed?{}:refTrainCost(id,lv);
  rPanel(8,550,464,62,{});txt('ENTRENAR',40,568,'900 11px Quicksand,sans-serif','#ffd166');
  if(maxed)txt('¡Nivel máximo!',150,594,'800 13px Quicksand,sans-serif','#8fe9c9');else{rCostRow(150,572,tc,{cw:62,gap:4});}
  rBtn(300,558,166,46,maxed?'Nivel máximo':'Entrenar a Nv '+(lv+1),'rf:train',{off:maxed||!refCan(tc),sub:maxed?'':'+12% vida y daño',subCol:'#8fe9c9',note:maxed?'Ya está al máximo.':refMissingText(tc)});
 }
 txt('Tus ratones: '+refMouseCountText(),240,634,'700 10.5px Quicksand,sans-serif','#b79cd6');
 if(refToast){const a=Math.min(1,refToast.life/30);ctx.globalAlpha=a;rPanel(12,646,456,44,{fill:'rgba(12,5,22,.95)',stroke:refToast.col});rWrap(refToast.t,240,666,436,15,'700 12px Quicksand,sans-serif',refToast.col,'center',2);ctx.globalAlpha=1;}
 else txt('Cada minijuego te da materiales distintos: míralos en "Elige tu aventura".',240,672,'600 10.5px Quicksand,sans-serif','#b79cd6');}
function y0(v){return v;}
