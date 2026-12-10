/* ================= REFUGIO v2.0 — GRANJA (mapa con ayuntamiento, parcelas y pozo) ================= */
const REF_CROPS={
 girasol:{n:'Girasol',ico:'🌻',res:'semillas',yield:3,cost:{semillas:1,agua:1},sec:40,col:'#f2c230',desc:'Devuelve más semillas de las que cuesta.'},
 quesera:{n:'Quesera',ico:'🧀',res:'comida',yield:4,cost:{semillas:1,agua:1},sec:70,col:'#ffd166',desc:'Una mata que da trozos de queso.'},
 arbolito:{n:'Arbolito',ico:'🪵',res:'madera',yield:3,cost:{semillas:2,agua:2},sec:110,col:'#8a5a2b',desc:'Crece lento, da madera.'},
 algodon:{n:'Algodón',ico:'🧵',res:'tela',yield:3,cost:{semillas:1,agua:2},sec:95,col:'#e9e4f5',desc:'Fibras suaves para fabricar tela.'}};
const REF_CROP_IDS=['girasol','quesera','arbolito','algodon'];
const REF_FARM_MAX=8;
function refFarmPlots(){return Math.min(9,3+ref.farm.level);}
function refFarmTier(){return 1+Math.floor((ref.farm.level-1)/2);}
function refGrowMs(c){return REF_CROPS[c].sec*1000*Math.max(.55,1-.07*(ref.farm.level-1));}
function refCropYield(c){const b=typeof refTreeBoost==='function'?refTreeBoost():1;return Math.max(1,Math.round((REF_CROPS[c].yield+(ref.farm.level>=4?1:0)+(ref.farm.level>=7?1:0))*b));}
function refWellCap(){return 6+2*ref.farm.level;}
const REF_WELL_MS=12000;
function refWellStored(){return Math.min(refWellCap(),Math.floor((Date.now()-ref.farm.wellT)/REF_WELL_MS));}
function refPlotState(i){const p=ref.farm.plots[i];if(!p||!p.crop)return{s:'empty'};const g=refGrowMs(p.crop),el=Date.now()-p.t0;return el>=g?{s:'ready',crop:p.crop}:{s:'grow',crop:p.crop,p:el/g,left:Math.ceil((g-el)/1000)};}
function refReadyCount(){let n=0;for(let i=0;i<refFarmPlots();i++)if(refPlotState(i).s==='ready')n++;return n;}
function refGrowingCount(){let n=0;for(let i=0;i<refFarmPlots();i++)if(refPlotState(i).s==='grow')n++;return n;}
function refUpgradeCost(){const L=ref.farm.level;return{madera:6*L+4,semillas:5*L+3,comida:4*L};}
// Posiciones del mapa
const FARM_PLOT_W=92,FARM_PLOT_H=64;
function refPlotPos(i){return{x:144+(i%3)*96,y:296+Math.floor(i/3)*74};}
const FARM_HALL={x:240,y:158},FARM_WELL={x:70,y:178};

function refMsg(t,col){refToast={t,col:col||'#ffd166',life:200};}
let refToast=null;

function farmCollectWell(){const n=refWellStored();if(n<=0){refMsg('El pozo aún se está llenando. ¡Vuelve en unos segundos!');return;}
 const room=(REF_CAP.agua||40)-(ref.res.agua||0);if(room<=0){refMsg('Tu reserva de agua está llena (máx. '+REF_CAP.agua+').');return;}
 const take=Math.min(n,room);ref.farm.wellT+=take*REF_WELL_MS;if(take>=n&&n>=refWellCap())ref.farm.wellT=Date.now()-0;
 refAdd({agua:take},'Pozo de la Granja');refSave();
 for(let i=0;i<Math.min(6,take);i++)fxFly(FARM_WELL.x,FARM_WELL.y+10,refChipPos('agua').x,refChipPos('agua').y,'💧',i*4);
 fxText(FARM_WELL.x,FARM_WELL.y-30,'+'+take+' 💧','#8fdcff',true);refMsg('Sacaste '+take+' de agua del pozo. ¡Ya puedes sembrar!','#8fdcff');if(typeof SFX!=='undefined'&&SFX.ready)SFX.ready();}
function farmPlant(i){const pl=ref.farm.plots[i],c=ref.farm.sel,d=REF_CROPS[c];
 if(i>=refFarmPlots()){refMsg('Esa parcela se desbloquea al mejorar la granja.');return;}
 if(pl.crop){const st=refPlotState(i);if(st.s==='ready')farmHarvest(i);else refMsg('Aquí crece '+REF_CROPS[pl.crop].n+': faltan '+st.left+' s.');return;}
 if(!refCan(d.cost)){refMsg(refMissingText(d.cost)+((ref.res.agua||0)<(d.cost.agua||0)?' Saca agua del pozo 💧.':''),'#ff9eae');return;}
 refSpend(d.cost,'Siembra: '+d.n);pl.crop=c;pl.t0=Date.now();ref.farm.planted++;refSave();
 const p=refPlotPos(i);fxSpark(p.x,p.y,10,['#8b5a2b','#6fcf97','#fff']);fxText(p.x,p.y-24,'🌱 ¡Sembrado!','#8fe9c9');fxFly(refChipPos('semillas').x,refChipPos('semillas').y,p.x,p.y,'🌱',0);fxFly(refChipPos('agua').x,refChipPos('agua').y,p.x,p.y,'💧',6);
 refMsg(d.n+' sembrado. Estará listo en '+Math.round(refGrowMs(c)/1000)+' s.','#8fe9c9');}
function farmHarvest(i){const pl=ref.farm.plots[i];if(!pl||!pl.crop||refPlotState(i).s!=='ready')return 0;const c=REF_CROPS[pl.crop],n=refCropYield(pl.crop);
 refAdd({[c.res]:n},'Cosecha: '+c.n);pl.crop=null;pl.t0=0;ref.farm.harvested++;refSave();
 const p=refPlotPos(i),tp=refChipPos(c.res);fxSpark(p.x,p.y,14);fxText(p.x,p.y-26,'+'+n+' '+refRes(c.res),'#ffd166',true);for(let k=0;k<Math.min(5,n);k++)fxFly(p.x,p.y,tp.x,tp.y,refRes(c.res),k*4);return n;}
function farmHarvestAll(){let tot={},cnt=0;for(let i=0;i<refFarmPlots();i++){if(refPlotState(i).s==='ready'){const c=REF_CROPS[ref.farm.plots[i].crop];const n=farmHarvest(i);tot[c.res]=(tot[c.res]||0)+n;cnt++;}}
 if(!cnt){refMsg('Todavía no hay nada listo para cosechar. Las parcelas listas brillan y tienen un ❗.');return;}refMsg('¡Cosechaste '+cnt+' parcela(s)! '+refCostText(tot),'#ffd166');}
function farmUpgrade(){const L=ref.farm.level;if(L>=REF_FARM_MAX){refMsg('Tu granja ya está al máximo.');return;}const cost=refUpgradeCost();if(!refCan(cost)){refMsg(refMissingText(cost),'#ff9eae');return;}
 refSpend(cost,'Mejora de la Granja');ref.farm.level++;ref.farm.hallPop=Date.now();refSave();
 fxConfetti(70);fxRing(FARM_HALL.x,FARM_HALL.y,'#ffd166',60);fxRing(FARM_HALL.x,FARM_HALL.y,'#fff',90);fxSpark(FARM_HALL.x,FARM_HALL.y,30);
 const np=refFarmPlots();const msg=['¡Granja nivel '+ref.farm.level+'!',np>refFarmPlots()-1&&np>3+L?'Nueva parcela desbloqueada':'Más rápida y más generosa'];
 say('Gato Negro','¡Granja nivel '+ref.farm.level+'! '+(3+ref.farm.level<=9?'Tienes una parcela nueva. ':'')+'Los cultivos crecen más rápido y el pozo guarda más agua.',4200);
 fxText(240,230,msg[0],'#ffd166',true);refMsg('Mejoraste la granja a nivel '+ref.farm.level+': '+refFarmPlots()+' parcelas, pozo de '+refWellCap()+' 💧, cultivos más rápidos.','#ffd166');}

function farmAction(id){
 if(id==='rf:well')return farmCollectWell();
 if(id.startsWith('rf:plot:'))return farmPlant(+id.slice(8));
 if(id.startsWith('rf:crop:')){ref.farm.sel=id.slice(8);refSave();return;}
 if(id==='rf:harvestall')return farmHarvestAll();
 if(id==='rf:upgrade')return farmUpgrade();}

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
 // terreno
 const g=ctx.createLinearGradient(0,98,0,640);g.addColorStop(0,'#1f5b46');g.addColorStop(1,'#16402f');ctx.fillStyle=g;rr(6,100,468,548,18);ctx.fill();ctx.strokeStyle='#2f8a68';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle='rgba(120,255,200,.05)';for(let i=0;i<28;i++){ctx.fillRect(18+((i*97)%440),112+((i*61)%520),10,2);}
 ctx.strokeStyle='#b68a52';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(240,200);ctx.quadraticCurveTo(250,240,240,262);ctx.stroke();ctx.lineCap='butt';
 drawHall(FARM_HALL.x,FARM_HALL.y,refFarmTier(),ref.farm.hallPop);
 txt('Ayuntamiento · Nivel '+ref.farm.level+(ref.farm.level>=REF_FARM_MAX?' (máx.)':''),240,232,'800 12px Quicksand,sans-serif','#fff');
 // pozo
 const ws=refWellStored(),wc=refWellCap();drawWell(FARM_WELL.x,FARM_WELL.y,ws,wc);
 txt('Pozo '+ws+'/'+wc+' 💧',FARM_WELL.x,FARM_WELL.y+50,'800 11px Quicksand,sans-serif','#bfe9ff');rHit(FARM_WELL.x-34,FARM_WELL.y-44,68,100,'rf:well');
 if(ws>0){const b=Math.abs(Math.sin(tick*.1))*4;txt('❗',FARM_WELL.x+22,FARM_WELL.y-34-b,'18px sans-serif','#fff');}
 // adorno derecho: cartel con instrucciones
 rPanel(374,128,92,86,{fill:'rgba(10,30,22,.85)',stroke:'#2f8a68',r:10});
 txt('CÓMO SE JUEGA',420,144,'900 9.5px Quicksand,sans-serif','#ffd166');
 ['1 Saca agua 💧','2 Elige semilla','3 Toca parcela','4 Cosecha ❗'].forEach((l,i)=>txt(l,420,160+i*14,'700 10.5px Quicksand,sans-serif','#e9f7ee'));
 // parcelas
 for(let i=0;i<9;i++){const p=refPlotPos(i),open=i<refFarmPlots(),st=open?refPlotState(i):{s:'lock'},x=p.x-FARM_PLOT_W/2,y=p.y-FARM_PLOT_H/2;
  ctx.save();ctx.fillStyle=open?'#6b4423':'#243a31';rr(x,y,FARM_PLOT_W,FARM_PLOT_H,12);ctx.fill();ctx.strokeStyle=st.s==='ready'?'#ffd166':open?'#8b5a2b':'#35574a';ctx.lineWidth=st.s==='ready'?3.5:2;
  if(st.s==='ready'){ctx.shadowColor='#ffd166';ctx.shadowBlur=14+8*Math.sin(tick*.15);}ctx.stroke();ctx.restore();
  if(open){ctx.strokeStyle='rgba(0,0,0,.2)';ctx.lineWidth=2;for(let r=1;r<4;r++){ctx.beginPath();ctx.moveTo(x+8,y+r*14);ctx.lineTo(x+FARM_PLOT_W-8,y+r*14);ctx.stroke();}}
  if(st.s==='empty'){const d=REF_CROPS[ref.farm.sel];ctx.setLineDash([5,4]);ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1.5;rr(x+10,y+10,FARM_PLOT_W-20,FARM_PLOT_H-20,8);ctx.stroke();ctx.setLineDash([]);txt('+',p.x,p.y+9,'900 26px Quicksand,sans-serif','rgba(255,255,255,.5)');txt('vacía',p.x,p.y+25,'700 9px Quicksand,sans-serif','rgba(255,255,255,.45)');}
  else if(st.s==='grow'){drawPlant(st.crop,st.p,p.x,p.y-4,false);ctx.fillStyle='rgba(0,0,0,.6)';rr(x+8,y+FARM_PLOT_H-12,FARM_PLOT_W-16,7,3);ctx.fill();ctx.fillStyle='#8fe9c9';rr(x+8,y+FARM_PLOT_H-12,Math.max(3,(FARM_PLOT_W-16)*st.p),7,3);ctx.fill();txt(REF_CROPS[st.crop].n+' · '+st.left+'s',p.x,y+10,'800 10px Quicksand,sans-serif','#fff');}
  else if(st.s==='ready'){drawPlant(st.crop,1,p.x,p.y-4,true);txt('¡LISTO!',p.x,y+11,'900 11px Quicksand,sans-serif','#ffe38f');txt('❗',x+FARM_PLOT_W-10,y+8,'16px sans-serif','#fff');}
  else if(st.s==='lock'){txt('🔒',p.x,p.y+4,'20px sans-serif','#fff');txt('Granja Nv '+(i-2),p.x,p.y+22,'700 9px Quicksand,sans-serif','#9ec9b8');}
  rHit(x,y,FARM_PLOT_W,FARM_PLOT_H,'rf:plot:'+i);}
 // semillas disponibles
 txt('Elige qué sembrar:',240,486,'800 12px Quicksand,sans-serif','#e9f7ee');
 REF_CROP_IDS.forEach((id,i)=>{const c=REF_CROPS[id],x=12+i*116,y=494,sel=ref.farm.sel===id,ok=refCan(c.cost);
  rPanel(x,y,110,92,{fill:sel?'rgba(6,112,90,.95)':'rgba(18,8,34,.92)',stroke:sel?'#06d6a0':'#5a3d84',lw:sel?3:1.6});
  txt(c.ico,x+22,y+30,'26px sans-serif','#fff');txt(c.n,x+68,y+22,'800 12px Quicksand,sans-serif','#fff');txt(Math.round(refGrowMs(id)/1000)+' s',x+68,y+37,'700 10px Quicksand,sans-serif','#cdb6ea');
  txt('Cuesta '+refCostText(c.cost),x+55,y+57,'700 10px Quicksand,sans-serif',ok?'#8fe9c9':'#ff9eae');txt('Da '+refCropYield(id)+' '+refRes(c.res)+' '+REF_RES_DEF[c.res].n,x+55,y+75,'800 10px Quicksand,sans-serif','#ffd166');
  rHit(x,y,110,92,'rf:crop:'+id);});
 // botones
 const rc=refReadyCount(),cost=refUpgradeCost(),max=ref.farm.level>=REF_FARM_MAX;
 rBtn(10,598,150,46,'🪣 Sacar agua','rf:well',{sub:refWellStored()+' lista(s)',subCol:'#8fdcff',off:false});
 rBtn(165,598,150,46,'🧺 Cosechar todo','rf:harvestall',{sub:rc?rc+' parcela(s) lista(s)':'nada listo aún',subCol:rc?'#ffe38f':'#9d88b8',off:!rc,note:'Todavía no hay nada listo. Las parcelas listas brillan y muestran ❗.'});
 rBtn(320,598,150,46,max?'Granja al máximo':'⬆ Mejorar granja','rf:upgrade',{sub:max?'':refCostText(cost),off:max||!refCan(cost),note:max?'Tu granja ya está al máximo.':refMissingText(cost)+' Consigue Madera jugando Snake.'});
 if(refToast){const a=Math.min(1,refToast.life/30);ctx.globalAlpha=a;rPanel(12,652,456,44,{fill:'rgba(12,5,22,.95)',stroke:refToast.col});rWrap(refToast.t,240,672,436,15,'700 12px Quicksand,sans-serif',refToast.col,'center',2);ctx.globalAlpha=1;}
 else txt('Mejorar la granja suma parcelas, agua y velocidad. Tus cultivos crecen aunque cierres el juego.',240,678,'600 10.5px Quicksand,sans-serif','#b79cd6');}
