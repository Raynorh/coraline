/* ================= REFUGIO v2.1 — GRANJA (haciendas, parcelas compradas, ayuntamiento y producciones) =================
   Cada hacienda tiene su propio ayuntamiento, sus parcelas (se COMPRAN) y un nivel de producción por material.
   Regla cruzada: la producción de un material no puede superar el nivel del ayuntamiento. */
const REF_CROPS={
 girasol:{n:'Girasol',ico:'🌻',res:'semillas',cost:{semillas:1,agua:1},col:'#f2c230',desc:'Devuelve más semillas de las que cuesta.'},
 quesera:{n:'Quesera',ico:'🧀',res:'comida',cost:{semillas:1,agua:1},col:'#ffd166',desc:'Una mata que da trozos de queso.'},
 arbolito:{n:'Arbolito',ico:'🪵',res:'madera',cost:{semillas:2,agua:2},col:'#8a5a2b',desc:'Crece lento, da madera.'},
 algodon:{n:'Algodón',ico:'🧵',res:'tela',cost:{semillas:1,agua:2},col:'#e9e4f5',desc:'Fibras suaves para fabricar tela.'}};
const REF_CROP_IDS=['girasol','quesera','arbolito','algodon'];
let farmSel=-1,farmSheet=false;
function refFarmPlots(){return refHac().own;}
function refFarmTier(){return 1+Math.floor((refHac().hall-1)/5);}
function refProd(res){return refHac().prod[res]||1;}
function refGrowMs(c){return balGrowMs(REF_CROP_BAL[c].sec,refProd(REF_CROPS[c].res));}
function refCropYield(c){const b=typeof refTreeBoost==='function'?refTreeBoost():1;return Math.max(1,Math.round(balYield(REF_CROP_BAL[c].y,refProd(REF_CROPS[c].res))*b));}
function refWellProd(){return Math.max.apply(null,ref.farm.haciendas.map(h=>h.prod.agua));}
function refWellMs(){return balWellMs(refWellProd());}
function refWellCap(){return balWellCap(refMaxHall());}
function refWellStored(){return Math.min(refWellCap(),Math.floor((Date.now()-ref.farm.wellT)/refWellMs()));}
function refPlotState(i){const p=refHac().plots[i];if(!p||!p.crop)return{s:'empty'};const g=refGrowMs(p.crop),el=Date.now()-p.t0;return el>=g?{s:'ready',crop:p.crop}:{s:'grow',crop:p.crop,p:el/g,left:Math.ceil((g-el)/1000),rem:g-el};}
function refReadyCount(){let n=0;ref.farm.haciendas.forEach((h,hi)=>{const cur=ref.farm.cur;ref.farm.cur=hi;for(let i=0;i<h.own;i++)if(refPlotState(i).s==='ready')n++;ref.farm.cur=cur;});return n;}
function refReadyHere(){let n=0;for(let i=0;i<refFarmPlots();i++)if(refPlotState(i).s==='ready')n++;return n;}
function refGrowingCount(){let n=0;ref.farm.haciendas.forEach((h,hi)=>{const cur=ref.farm.cur;ref.farm.cur=hi;for(let i=0;i<h.own;i++)if(refPlotState(i).s==='grow')n++;ref.farm.cur=cur;});return n;}
function refFmtTime(s){s=Math.max(0,Math.ceil(s));if(s>=3600)return Math.floor(s/3600)+' h '+Math.floor(s%3600/60)+' min';if(s>=60)return Math.floor(s/60)+' min '+(s%60?s%60+' s':'');return s+' s';}
// Posiciones del mapa
const FARM_PLOT_W=92,FARM_PLOT_H=64;
function refPlotPos(i){return{x:144+(i%3)*96,y:296+Math.floor(i/3)*74};}
const FARM_HALL={x:240,y:158},FARM_WELL={x:70,y:178};

function refMsg(t,col){refToast={t,col:col||'#ffd166',life:200};}
let refToast=null;

// ---- acelerar (gasta ✨ esencia; quita hasta la mitad del tiempo que falta; máximo REF_SPEED_DAILY al día) ----
function refSpeedUse(remMs){refDayRoll();const sp=balSpeed(remMs);if(!sp)return 0;
 if(ref.spd.n>=REF_SPEED_DAILY){refMsg('Hoy ya aceleraste '+REF_SPEED_DAILY+' veces. Mañana podrás volver a hacerlo.','#ff9eae');return 0;}
 const cost={esencia:sp.cost};if(!refCan(cost)){refMsg(refMissingText(cost)+' La esencia ✨ se gana en el Corredor 3D.','#ff9eae');refGoRes=refMissing(cost)[0].res;return 0;}
 refSpend(cost,'Acelerar');ref.spd.n++;refSave();return sp.cut;}
function farmSpeed(i){const st=refPlotState(i);if(st.s!=='grow')return;const cut=refSpeedUse(st.rem);if(!cut)return;refHac().plots[i].t0-=cut;refSave();
 const p=refPlotPos(i);fxRing(p.x,p.y,'#c39bff',50);fxSpark(p.x,p.y,16,['#c39bff','#fff','#ffd166']);fxText(p.x,p.y-26,'⚡ -'+refFmtTime(cut/1000),'#d9b8ff',true);refMsg('¡Acelerado! Le quitaste '+refFmtTime(cut/1000)+' al cultivo.','#d9b8ff');}

function farmCollectWell(){const n=refWellStored();if(n<=0){refMsg('El pozo aún se está llenando (1 💧 cada '+refFmtTime(refWellMs()/1000)+'). ¡Vuelve en un rato!');return;}
 const room=refCap('agua')-(ref.res.agua||0);if(room<=0){refMsg('Tu reserva de agua está llena (máx. '+refCap('agua')+'). Mejorar la granja amplía el almacén.');return;}
 const take=Math.min(n,room);ref.farm.wellT=Math.max(ref.farm.wellT+take*refWellMs(),Date.now()-refWellCap()*refWellMs());
 refAdd({agua:take},'Pozo de la Granja');refSave();
 for(let i=0;i<Math.min(6,take);i++)fxFly(FARM_WELL.x,FARM_WELL.y+10,refChipPos('agua').x,refChipPos('agua').y,'💧',i*4);
 fxText(FARM_WELL.x,FARM_WELL.y-30,'+'+take+' 💧','#8fdcff',true);refMsg('Sacaste '+take+' de agua del pozo. ¡Ya puedes sembrar!','#8fdcff');if(typeof SFX!=='undefined'&&SFX.ready)SFX.ready();}
function farmPlant(i){const H=refHac(),pl=H.plots[i],c=ref.farm.sel,d=REF_CROPS[c];
 if(i>H.own){refMsg('Primero compra las parcelas anteriores.');return;}
 if(i===H.own){return farmBuyPlot();}
 if(pl.crop){const st=refPlotState(i);if(st.s==='ready'){farmHarvest(i);farmSel=-1;}else{farmSel=i;refMsg('Aquí crece '+REF_CROPS[pl.crop].n+': faltan '+refFmtTime(st.left)+'.');}return;}
 if(!refCan(d.cost)){refMsg(refMissingText(d.cost)+((ref.res.agua||0)<(d.cost.agua||0)?' Saca agua del pozo 💧.':''),'#ff9eae');const m=refMissing(d.cost)[0];if(m&&m.res!=='agua')refGoRes=m.res;return;}
 refSpend(d.cost,'Siembra: '+d.n);pl.crop=c;pl.t0=Date.now();ref.farm.planted++;refXp(1,'siembra');refSave();
 const p=refPlotPos(i);fxSpark(p.x,p.y,10,['#8b5a2b','#6fcf97','#fff']);fxText(p.x,p.y-24,'🌱 ¡Sembrado!','#8fe9c9');fxFly(refChipPos('semillas').x,refChipPos('semillas').y,p.x,p.y,'🌱',0);fxFly(refChipPos('agua').x,refChipPos('agua').y,p.x,p.y,'💧',6);
 refMsg(d.n+' sembrado. Estará listo en '+refFmtTime(refGrowMs(c)/1000)+'.','#8fe9c9');}
function farmHarvest(i){const pl=refHac().plots[i];if(!pl||!pl.crop||refPlotState(i).s!=='ready')return 0;const c=REF_CROPS[pl.crop],n=refCropYield(pl.crop);
 const real=refAdd({[c.res]:n},'Cosecha: '+c.n),got=real[c.res]||0;pl.crop=null;pl.t0=0;ref.farm.harvested++;refXp(2,'cosecha');refSave();
 const p=refPlotPos(i),tp=refChipPos(c.res);fxSpark(p.x,p.y,14);fxText(p.x,p.y-26,'+'+got+' '+refRes(c.res),'#ffd166',true);for(let k=0;k<Math.min(5,got);k++)fxFly(p.x,p.y,tp.x,tp.y,refRes(c.res),k*4);
 if(got<n)refMsg('Tu almacén está lleno: se perdieron '+(n-got)+' '+refRes(c.res)+'. Mejorar la granja amplía el almacén.','#ff9eae');return got;}
function farmHarvestAll(){let tot={},cnt=0;for(let i=0;i<refFarmPlots();i++){if(refPlotState(i).s==='ready'){const c=REF_CROPS[refHac().plots[i].crop];const n=farmHarvest(i);tot[c.res]=(tot[c.res]||0)+n;cnt++;}}
 if(!cnt){refMsg('Todavía no hay nada listo para cosechar. Las parcelas listas brillan y tienen un ❗.');return;}refMsg('¡Cosechaste '+cnt+' parcela(s)! '+refCostText(tot),'#ffd166');}

// ---- mejoras: ayuntamiento, producciones, parcelas, haciendas ----
function farmFx(){fxConfetti(70);fxRing(FARM_HALL.x,FARM_HALL.y,'#ffd166',60);fxRing(FARM_HALL.x,FARM_HALL.y,'#fff',90);fxSpark(FARM_HALL.x,FARM_HALL.y,30);}
function farmHallUp(){const H=refHac(),L=H.hall;if(L>=REF_MAXL){refMsg('Tu granja ya está al máximo.');return;}const cost=balHallCost(L);if(refOverCap(cost)){refMsg('Tu almacén no alcanza para este costo. ¡Sube la producción o el cuartel para ampliarlo!','#ff9eae');return;}
 if(!refCan(cost)){refMsg(refMissingText(cost),'#ff9eae');return;}refSpend(cost,'Granja Nv '+(L+1));H.hall++;H.hallPop=Date.now();refXp(6+L*2,'granja');refSave();farmFx();
 say('Gato Negro','¡Granja nivel '+H.hall+'! Ahora puedes mejorar la producción de tus materiales hasta ese nivel y tu almacén es más grande.',4200);fxText(240,230,'¡Granja Nv '+H.hall+'!','#ffd166',true);refMsg('Granja nivel '+H.hall+': producciones hasta Nv '+H.hall+' y almacén de '+refCap('semillas')+'.','#ffd166');}
function farmProdUp(res){const H=refHac(),L=H.prod[res];if(L>=REF_MAXL){refMsg('Esa producción ya está al máximo.');return;}if(L>=H.hall){refMsg('Primero sube la granja a nivel '+(L+1)+'.','#ffd7a0');return;}
 const cost=balProdCost(res,L);if(refOverCap(cost)){refMsg('Tu almacén no alcanza para este costo. Sube la granja.','#ff9eae');return;}if(!refCan(cost)){refMsg(refMissingText(cost),'#ff9eae');return;}
 refSpend(cost,'Producción de '+REF_RES_DEF[res].n+' Nv '+(L+1));H.prod[res]=L+1;refXp(3+L,'producción');refSave();fxRing(FARM_HALL.x,FARM_HALL.y,'#8fe9c9',60);fxSpark(FARM_HALL.x,FARM_HALL.y,22,['#8fe9c9','#ffd166','#fff']);
 fxText(240,230,REF_RES_DEF[res].ico+' Producción Nv '+(L+1),'#8fe9c9',true);refMsg('Producción de '+REF_RES_DEF[res].n+' nivel '+(L+1)+': '+(res==='agua'?'el pozo da agua más rápido.':'más cosecha y cultivos más veloces.'),'#8fe9c9');}
function farmBuyPlot(){const H=refHac();if(H.own>=REF_MAX_PLOTS){refMsg('Esta hacienda ya tiene todas sus parcelas.');return;}const cost=balParcelCost(H.own);
 if(refOverCap(cost)){refMsg('Tu almacén no alcanza para esta parcela. Sube la granja para ampliarlo.','#ff9eae');return;}
 if(!refCan(cost)){refMsg('Parcela nueva: '+refCostText(cost)+'. '+refMissingText(cost),'#ff9eae');const m=refMissing(cost)[0];if(m)refGoRes=m.res;return;}
 refSpend(cost,'Parcela nº '+(H.own+1));const i=H.own;H.own++;refXp(4+H.own,'parcela');refSave();const p=refPlotPos(i);fxSpark(p.x,p.y,20,['#ffd166','#8b5a2b','#fff']);fxRing(p.x,p.y,'#ffd166',50);fxText(p.x,p.y-24,'¡Parcela nueva!','#ffd166',true);refMsg('Compraste la parcela nº '+H.own+' de esta hacienda.','#ffd166');}
function farmBuyHac(){const n=ref.farm.haciendas.length;if(n>=REF_MAX_HAC){refMsg('Ya tienes el máximo de haciendas.');return;}const cost=balHacCost(n);
 if(refOverCap(cost)){refMsg('Tu almacén no alcanza para esta hacienda: sube la granja y el cuartel.','#ff9eae');return;}
 if(!refCan(cost)){refMsg(refMissingText(cost),'#ff9eae');const m=refMissing(cost)[0];if(m)refGoRes=m.res;return;}
 refSpend(cost,'Nueva hacienda');ref.farm.haciendas.push(refNewHac());ref.farm.cur=n;farmSel=-1;farmSheet=false;refXp(40,'hacienda');refSave();farmFx();fxText(240,230,'¡Nueva hacienda!','#ffd166',true);say('Coraline','¡Tienes una nueva hacienda con su propia granja! Empieza de cero, pero crecerá más rápido que la primera.',4600);}
function farmAction(id){
 if(id==='rf:well')return farmCollectWell();
 if(id.startsWith('rf:plot:'))return farmPlant(+id.slice(8));
 if(id.startsWith('rf:crop:')){ref.farm.sel=id.slice(8);refSave();return;}
 if(id==='rf:harvestall')return farmHarvestAll();
 if(id==='rf:sheet'){farmSheet=true;return;}if(id==='rf:sheetx'){farmSheet=false;return;}
 if(id==='rf:hallup')return farmHallUp();
 if(id.startsWith('rf:prod:'))return farmProdUp(id.slice(8));
 if(id==='rf:buyplot')return farmBuyPlot();
 if(id==='rf:buyhac')return farmBuyHac();
 if(id.startsWith('rf:hac:')){ref.farm.cur=Math.min(ref.farm.haciendas.length-1,+id.slice(7));farmSel=-1;refSave();return;}
 if(id==='rf:fspeed'){if(farmSel>=0)farmSpeed(farmSel);return;}}

// ---------- Dibujo ----------
function drawHall(x,y,tier,pop){const s=pop?1+Math.max(0,1-(Date.now()-pop)/700)*.25*Math.sin((Date.now()-pop)/60):1;ctx.save();ctx.translate(x,y+30);ctx.scale(s,s);
 const wall=['#c9a46a','#b98a55','#9aa3b8','#d8b4e8'][tier-1],roof=['#c0392b','#8a3d2a','#3a86ff','#ff5d8f'][tier-1];
 rEll(0,4,56,9,'rgba(0,0,0,.3)');
 if(tier===1){rPoly([[-32,0],[32,0],[0,-52]],'#e8c98a','#7a5a2a',2);rPoly([[-9,0],[9,0],[9,-22],[0,-30],[-9,-22]],'#4a2a12');rCirc(0,-34,3,'#ffd166');}
 else{const w=36+tier*8,h=22+tier*8;rr(-w,-h,w*2,h,5);ctx.fillStyle=wall;ctx.fill();ctx.strokeStyle='#4a3018';ctx.lineWidth=2;ctx.stroke();
  rPoly([[-w-8,-h],[w+8,-h],[0,-h-26-tier*4]],roof,'#2a1018',2);rr(-8,-22,16,22,6);ctx.fillStyle='#4a2a12';ctx.fill();
  [[-w+10],[w-22]].forEach(([wx])=>{rr(wx,-h+8,12,12,2);ctx.fillStyle='#ffe38f';ctx.fill();ctx.strokeStyle='#4a3018';ctx.lineWidth=1.4;ctx.stroke();});
  if(tier>=3){rr(-w-6,-h-14,14,24,2);ctx.fillStyle=wall;ctx.fill();ctx.stroke();rPoly([[-w-8,-h-14],[-w+10,-h-14],[-w+1,-h-28]],roof,'#2a1018',1.5);}
  if(tier>=4){rr(w-8,-h-14,14,24,2);ctx.fillStyle=wall;ctx.fill();ctx.stroke();rPoly([[w-10,-h-14],[w+8,-h-14],[w-1,-h-28]],roof,'#2a1018',1.5);}}
 ctx.strokeStyle='#4a3018';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-62-tier*4);ctx.lineTo(0,-78-tier*4);ctx.stroke();rPoly([[0,-78-tier*4],[16,-73-tier*4+Math.sin(tick*.1)*2],[0,-68-tier*4]],'#ff5d8f');
 ctx.restore();}
function drawWell(x,y,stored,cap){rEll(x,y+22,26,7,'rgba(0,0,0,.3)');rr(x-20,y-2,40,24,6);ctx.fillStyle='#8c8f9a';ctx.fill();ctx.strokeStyle='#4a4d58';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle='#3a86ff';rr(x-16,y+1,32,6,3);ctx.fill();ctx.strokeStyle='#5a3a1a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-18,y-2);ctx.lineTo(x-18,y-26);ctx.moveTo(x+18,y-2);ctx.lineTo(x+18,y-26);ctx.stroke();rPoly([[x-26,y-24],[x+26,y-24],[x,y-40]],'#a14a2a','#4a2010',1.6);
 const fl=Math.min(1,stored/cap);ctx.fillStyle='rgba(0,0,0,.6)';rr(x-22,y+26,44,7,3);ctx.fill();ctx.fillStyle='#4dc3ff';rr(x-22,y+26,Math.max(2,44*fl),7,3);ctx.fill();}
function drawPlant(crop,p,x,y,ready){const c=REF_CROPS[crop],sway=Math.sin(tick*.06+x)*(ready?2.5:1.2),sc=ready?1:.35+.65*p;
 ctx.save();ctx.translate(x,y+14);ctx.scale(sc,sc);ctx.strokeStyle='#3f9a4b';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(sway,-14,sway*1.5,-26);ctx.stroke();ctx.lineCap='butt';
 rEll(-8,-12,8,4,'#5cc069',null,0,-.6);rEll(8,-16,8,4,'#4fb25d',null,0,.6);
 if(ready){const b=Math.abs(Math.sin(tick*.12))*5;ctx.font='28px sans-serif';ctx.textAlign='center';ctx.fillText(c.ico,sway*1.5,-30-b);}
 else if(p>.55){rCirc(sway*1.5,-28,5*(p),c.col,'rgba(0,0,0,.3)',1);}
 ctx.restore();}
function drawFarm(){
 const HC=refHac();
 // terreno
 const g=ctx.createLinearGradient(0,98,0,640);g.addColorStop(0,'#1f5b46');g.addColorStop(1,'#16402f');ctx.fillStyle=g;rr(6,100,468,548,18);ctx.fill();ctx.strokeStyle='#2f8a68';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle='rgba(120,255,200,.05)';for(let i=0;i<28;i++){ctx.fillRect(18+((i*97)%440),112+((i*61)%520),10,2);}
 ctx.strokeStyle='#b68a52';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(240,200);ctx.quadraticCurveTo(250,240,240,262);ctx.stroke();ctx.lineCap='butt';
 // haciendas (pestañas)
 ref.farm.haciendas.forEach((h,i)=>{const on=i===ref.farm.cur;rBtn(12+i*104,104,100,26,'🏡 Hacienda '+(i+1),'rf:hac:'+i,{fs:11,r:9,sel:on,p:3});});
 drawHall(FARM_HALL.x,FARM_HALL.y,refFarmTier(),HC.hallPop);
 rHit(FARM_HALL.x-70,FARM_HALL.y-40,140,100,'rf:sheet',3);
 txt('Granja · Nivel '+HC.hall+(HC.hall>=REF_MAXL?' (máx.)':''),240,232,'800 12px Quicksand,sans-serif','#fff');
 txt('toca para mejorar',240,246,'700 9.5px Quicksand,sans-serif','#ffe38f');
 // pozo
 const ws=refWellStored(),wc=refWellCap();drawWell(FARM_WELL.x,FARM_WELL.y,ws,wc);
 txt('Pozo '+ws+'/'+wc+' 💧',FARM_WELL.x,FARM_WELL.y+50,'800 11px Quicksand,sans-serif','#bfe9ff');rHit(FARM_WELL.x-34,FARM_WELL.y-44,68,100,'rf:well');
 if(ws>0){const b=Math.abs(Math.sin(tick*.1))*4;txt('❗',FARM_WELL.x+22,FARM_WELL.y-34-b,'18px sans-serif','#fff');}
 // cartel
 rPanel(374,132,92,86,{fill:'rgba(10,30,22,.85)',stroke:'#2f8a68',r:10});
 txt('CÓMO SE JUEGA',420,148,'900 9.5px Quicksand,sans-serif','#ffd166');
 ['1 Saca agua 💧','2 Elige semilla','3 Toca parcela','4 Cosecha ❗'].forEach((l,i)=>txt(l,420,164+i*14,'700 10.5px Quicksand,sans-serif','#e9f7ee'));
 // parcelas
 for(let i=0;i<REF_MAX_PLOTS;i++){const p=refPlotPos(i),open=i<HC.own,buy=i===HC.own,st=open?refPlotState(i):{s:buy?'buy':'lock'},x=p.x-FARM_PLOT_W/2,y=p.y-FARM_PLOT_H/2;
  ctx.save();ctx.fillStyle=open?'#6b4423':'#243a31';rr(x,y,FARM_PLOT_W,FARM_PLOT_H,12);ctx.fill();ctx.strokeStyle=st.s==='ready'?'#ffd166':open?(farmSel===i?'#c39bff':'#8b5a2b'):buy?'#ffd166':'#35574a';ctx.lineWidth=st.s==='ready'?3.5:2;
  if(buy)ctx.setLineDash([6,4]);if(st.s==='ready'){ctx.shadowColor='#ffd166';ctx.shadowBlur=14+8*Math.sin(tick*.15);}ctx.stroke();ctx.restore();
  if(open){ctx.strokeStyle='rgba(0,0,0,.2)';ctx.lineWidth=2;for(let r=1;r<4;r++){ctx.beginPath();ctx.moveTo(x+8,y+r*14);ctx.lineTo(x+FARM_PLOT_W-8,y+r*14);ctx.stroke();}}
  if(st.s==='empty'){ctx.setLineDash([5,4]);ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1.5;rr(x+10,y+10,FARM_PLOT_W-20,FARM_PLOT_H-20,8);ctx.stroke();ctx.setLineDash([]);txt('+',p.x,p.y+9,'900 26px Quicksand,sans-serif','rgba(255,255,255,.5)');txt('vacía',p.x,p.y+25,'700 9px Quicksand,sans-serif','rgba(255,255,255,.45)');}
  else if(st.s==='grow'){drawPlant(st.crop,st.p,p.x,p.y-4,false);ctx.fillStyle='rgba(0,0,0,.6)';rr(x+8,y+FARM_PLOT_H-12,FARM_PLOT_W-16,7,3);ctx.fill();ctx.fillStyle='#8fe9c9';rr(x+8,y+FARM_PLOT_H-12,Math.max(3,(FARM_PLOT_W-16)*st.p),7,3);ctx.fill();txt(REF_CROPS[st.crop].n,p.x,y+12,'800 11px Quicksand,sans-serif','#fff');txtS(refFmtTime(st.left),p.x,y+FARM_PLOT_H-15,'800 9.5px Quicksand,sans-serif','#e9ffe9');}
  else if(st.s==='ready'){drawPlant(st.crop,1,p.x,p.y-4,true);txt('¡LISTO!',p.x,y+11,'900 11px Quicksand,sans-serif','#ffe38f');txt('❗',x+FARM_PLOT_W-10,y+8,'16px sans-serif','#fff');}
  else if(st.s==='buy'){const c=balParcelCost(HC.own),ok=refCan(c);txt('🔒 Comprar',p.x,p.y-6,'900 11px Quicksand,sans-serif','#ffd166');{const pr=refCostText(c).split(' · ');txtS(pr.slice(0,2).join(' '),p.x,p.y+8,'700 9px Quicksand,sans-serif',ok?'#8fe9c9':'#ff9eae');if(pr[2])txtS(pr[2],p.x,p.y+20,'700 9px Quicksand,sans-serif',ok?'#8fe9c9':'#ff9eae');}}
  else txt('🔒',p.x,p.y+6,'20px sans-serif','#9ec9b8');
  rHit(x,y,FARM_PLOT_W,FARM_PLOT_H,'rf:plot:'+i);}
 // semillas disponibles
 txt('Elige qué sembrar:',240,486,'800 12px Quicksand,sans-serif','#e9f7ee');
 REF_CROP_IDS.forEach((id,i)=>{const c=REF_CROPS[id],x=12+i*116,y=494,sel=ref.farm.sel===id,ok=refCan(c.cost);
  rPanel(x,y,110,92,{fill:sel?'rgba(6,112,90,.95)':'rgba(18,8,34,.92)',stroke:sel?'#06d6a0':'#5a3d84',lw:sel?3:1.6});
  txt(c.ico,x+22,y+30,'26px sans-serif','#fff');txt(c.n,x+68,y+22,'800 12px Quicksand,sans-serif','#fff');txt(refFmtTime(refGrowMs(id)/1000),x+68,y+37,'700 10px Quicksand,sans-serif','#cdb6ea');
  txt('Cuesta '+refCostText(c.cost),x+55,y+57,'700 10px Quicksand,sans-serif',ok?'#8fe9c9':'#ff9eae');txt('Da '+refCropYield(id)+' '+refRes(c.res)+' '+REF_RES_DEF[c.res].n,x+55,y+75,'800 10px Quicksand,sans-serif','#ffd166');
  rHit(x,y,110,92,'rf:crop:'+id);});
 // botones
 const rc=refReadyHere();
 rBtn(10,598,150,46,'🪣 Sacar agua','rf:well',{sub:refWellStored()+' lista(s)',subCol:'#8fdcff'});
 rBtn(165,598,150,46,'🧺 Cosechar todo','rf:harvestall',{sub:rc?rc+' parcela(s) lista(s)':'nada listo aún',subCol:rc?'#ffe38f':'#9d88b8',off:!rc,note:'Todavía no hay nada listo. Las parcelas listas brillan y muestran ❗.'});
 rBtn(320,598,150,46,'🏛 Granja','rf:sheet',{sub:'Nv '+HC.hall+' · mejoras y compras',subCol:'#ffe38f',col:'#ffd166'});
 // acelerar la parcela elegida
 const ss=farmSel>=0?refPlotState(farmSel):{s:'empty'};
 if(ss.s==='grow'){const sp=balSpeed(ss.rem);rPanel(12,652,456,44,{fill:'rgba(12,5,22,.95)',stroke:'#c39bff'});txt(REF_CROPS[ss.crop].n+' · faltan '+refFmtTime(ss.left),130,679,'800 12px Quicksand,sans-serif','#fff');
  rBtn(250,656,212,36,'⚡ Acelerar','rf:fspeed',{fs:12.5,col:'#c39bff',sub:sp?'quita '+refFmtTime(sp.cut/1000)+' · cuesta '+sp.cost+' ✨':'',subCol:'#d9b8ff',off:!sp||!refCan({esencia:sp.cost}),need:sp?{esencia:sp.cost}:null,note:sp?'Necesitas '+sp.cost+' ✨ esencia (Corredor 3D).':'Ya casi termina.'});}
 else if(refToast){const a=Math.min(1,refToast.life/30);ctx.globalAlpha=a;rPanel(12,652,456,44,{fill:'rgba(12,5,22,.95)',stroke:refToast.col});rWrap(refToast.t,240,672,436,15,'700 12px Quicksand,sans-serif',refToast.col,'center',2);ctx.globalAlpha=1;}
 else txt('Tus cultivos crecen aunque cierres el juego. Toca una parcela en crecimiento para acelerarla.',240,678,'600 10.5px Quicksand,sans-serif','#b79cd6');
 if(farmSheet)drawFarmSheet();}
function drawFarmSheet(){const HC=refHac(),L=HC.hall;
 rHit(0,0,W,H,'rf:none',20);ctx.fillStyle='rgba(5,2,12,.84)';ctx.fillRect(0,0,W,H);
 rPanel(8,100,464,590,{fill:'rgba(22,10,40,.99)',stroke:'#ffd166',lw:2.5,r:18});
 txt('🏛 Hacienda '+(ref.farm.cur+1)+' · Granja Nv '+L+'/'+REF_MAXL,240,126,'900 15px Quicksand,sans-serif','#ffd166');
 rBtn(424,106,40,30,'✕','rf:sheetx',{fs:13,r:10,p:21});
 // subir ayuntamiento
 const hc=L<REF_MAXL?balHallCost(L):{};rPanel(16,140,448,84,{fill:'rgba(40,20,70,.9)',stroke:'#ffd166'});
 txt('Subir la granja',130,160,'900 12px Quicksand,sans-serif','#fff');txt('Desbloquea mejores producciones y amplía tu almacén ('+refCap('semillas')+' máx.)',240,174,'600 9.5px Quicksand,sans-serif','#cdb6ea');
 if(L<REF_MAXL)rCostRow(166,182,hc,{cw:60,gap:4});
 rBtn(330,190,126,28,L>=REF_MAXL?'Máximo':'⬆ Nv '+(L+1),'rf:hallup',{fs:12.5,p:21,off:L>=REF_MAXL||!refCan(hc)||!!refOverCap(hc),col:'#ffd166',need:L<REF_MAXL?hc:null,note:L>=REF_MAXL?'Ya está al máximo.':refOverCap(hc)?'Tu almacén no alcanza para este costo.':refMissingText(hc)});
 // producciones
 txt('PRODUCCIÓN POR MATERIAL (no puede superar el nivel de la granja)',240,246,'900 10px Quicksand,sans-serif','#8fe9c9');
 REF_PROD_RES.forEach((r,i)=>{const y=254+i*52,pl=HC.prod[r],c=pl<REF_MAXL?balProdCost(r,pl):{},blocked=pl>=L&&pl<REF_MAXL;
  rPanel(16,y,448,48,{fill:'rgba(18,8,34,.92)',r:10});txt(REF_RES_DEF[r].ico,40,y+31,'22px sans-serif','#fff');txt(REF_RES_DEF[r].n+' · Nv '+pl,92,y+19,'800 12px Quicksand,sans-serif','#fff','left');
  ctx.fillStyle='rgba(0,0,0,.5)';rr(78,y+29,100,8,4);ctx.fill();ctx.fillStyle='#8fe9c9';rr(78,y+29,Math.max(4,100*pl/REF_MAXL),8,4);ctx.fill();
  txt(r==='agua'?'1 💧 cada '+refFmtTime(balWellMs(pl)/1000):'cosecha ×'+(1+.1*(pl-1)).toFixed(1)+' · '+Math.round(100*(1-Math.max(.5,1-.025*(pl-1))))+'% más rápido',185,y+19,'600 9px Quicksand,sans-serif','#cdb6ea','left');
  if(pl<REF_MAXL&&!blocked)txt(refCostText(c),185,y+38,'700 9.5px Quicksand,sans-serif',refCan(c)?'#8fe9c9':'#ff9eae','left');
  else if(blocked)txt('🔒 sube la granja a Nv '+(pl+1),185,y+38,'700 9.5px Quicksand,sans-serif','#ffd7a0','left');
  rBtn(372,y+8,84,32,pl>=REF_MAXL?'Máx.':'⬆ Mejorar','rf:prod:'+r,{fs:11,p:21,off:pl>=REF_MAXL||blocked||!refCan(c)||!!refOverCap(c),need:pl<REF_MAXL&&!blocked?c:null,note:pl>=REF_MAXL?'Ya está al máximo.':blocked?'Primero sube la granja a nivel '+(pl+1)+'.':refOverCap(c)?'Tu almacén no alcanza para este costo.':refMissingText(c)});});
 // parcelas y hacienda nueva
 const pc=HC.own<REF_MAX_PLOTS?balParcelCost(HC.own):{};rPanel(16,518,448,76,{fill:'rgba(40,20,70,.9)',stroke:'#8b5a2b'});
 txt('Parcelas: '+HC.own+'/'+REF_MAX_PLOTS,100,538,'900 12px Quicksand,sans-serif','#fff');if(HC.own<REF_MAX_PLOTS)rCostRow(160,548,pc,{cw:64,gap:4});
 rBtn(330,550,126,32,HC.own>=REF_MAX_PLOTS?'Completa':'+ Parcela','rf:buyplot',{fs:12.5,p:21,off:HC.own>=REF_MAX_PLOTS||!refCan(pc)||!!refOverCap(pc),need:HC.own<REF_MAX_PLOTS?pc:null,note:HC.own>=REF_MAX_PLOTS?'Esta hacienda ya tiene todas sus parcelas.':refOverCap(pc)?'Tu almacén no alcanza: sube la granja.':refMissingText(pc)});
 const n=ref.farm.haciendas.length,hcst=n<REF_MAX_HAC?balHacCost(n):{};rPanel(16,600,448,82,{fill:'rgba(40,20,70,.9)',stroke:'#c39bff'});
 txt('🏡 Otra hacienda ('+n+'/'+REF_MAX_HAC+')',110,618,'900 12px Quicksand,sans-serif','#fff');txt('Es otra hacienda, con su propia granja, parcelas y producciones. ¡Mucho más cara!',240,632,'600 9px Quicksand,sans-serif','#cdb6ea');
 if(n<REF_MAX_HAC)rCostRow(166,640,hcst,{cw:60,gap:4});
 rBtn(330,646,126,30,n>=REF_MAX_HAC?'Máximo':'Comprar','rf:buyhac',{fs:12.5,p:21,off:n>=REF_MAX_HAC||!refCan(hcst)||!!refOverCap(hcst),col:'#c39bff',need:n<REF_MAX_HAC?hcst:null,note:n>=REF_MAX_HAC?'Ya tienes el máximo de haciendas.':refOverCap(hcst)?'Tu almacén no alcanza: sube la granja y el cuartel.':refMissingText(hcst)});
 if(refToast){const a=Math.min(1,refToast.life/30);ctx.globalAlpha=a;rPanel(20,700,440,40,{fill:'rgba(12,5,22,.97)',stroke:refToast.col});rWrap(refToast.t,240,716,420,14,'700 11px Quicksand,sans-serif',refToast.col,'center',2);ctx.globalAlpha=1;}}
