/* ================= REFUGIO v2.0 — CENTRO (pestañas, ayuda, entrada y bucle) ================= */
let refTab='home',refHelpOpen=null;
const REF_HELP={
 home:{t:'Bienvenida al Refugio',b:'Aquí se junta todo: los minijuegos te dan materiales, la Granja produce más, el Taller convierte los materiales en ratoncitos y la Defensa pone a prueba a tu ejército. Toca los números de arriba para ver para qué sirve cada recurso.'},
 farm:{t:'Tu Granja',b:'1) Toca el pozo para sacar agua. 2) Elige una semilla abajo. 3) Toca una parcela vacía para sembrar. 4) Cuando brille y tenga ❗, tócala para cosechar. Mejorar la granja suma parcelas, agua y velocidad. Crece aunque cierres el juego.'},
 craft:{t:'Taller de ratoncitos',b:'CREAR gasta materiales y suma un ratón (¡con suerte sale Élite o Real!). FUSIONAR junta 3 iguales en 1 de rareza mayor. ENTRENAR sube su nivel (+12%). El botón se apaga si te faltan materiales; tócalo para saber cuáles.'},
 defense:{t:'Defensa',b:'Como en Plantas vs Zombies: los Recolectores sueltan queso 🧀, tú lo tocas y compras defensores. Cada fila tiene una ratonera de emergencia. Puedes apostar recursos antes de empezar: si resistes todas las oleadas, cobras de más.'},
 tree:{t:'Árbol del Mundo',b:'Riega el árbol con tus recursos. Cuando sube de nivel todos reciben bendiciones (más cosecha y más queso inicial) y quienes aportaron pueden reclamar un cofre. ¡Entre todos crece más rápido!'},
 res:{t:'Recursos',b:'Cada minijuego entrega un recurso principal. Míralos aquí: qué hace cada uno y dónde se consigue.'}};
function refOpenTab(t){refTab=t;refTip=null;refFx.length=0;if(t==='defense'&&!(bt&&def.stage==='battle'&&bt.phase!=='win'&&bt.phase!=='lose'&&!bt.res))defOpen();if(t==='tree')treeSync(true);
 if(REF_HELP[t]&&!ref.tut[t]){refHelpOpen=t;}}
function refEnter(){refTab='home';refTip=null;refToast=null;refShownSync();if(!ref.tut.home)refHelpOpen='home';}
function refAction(id){
 if(id.startsWith('rf:note:')){const n=refNotes[+id.slice(8)];if(n)refMsg(n,'#ffd7a0');return;}
 if(id.startsWith('rf:tip:')){const r=id.slice(7);refTip=refTip===r?null:r;return;}
 if(id==='rf:tipx'){refTip=null;return;}
 if(id==='rf:none')return;
 if(id==='rf:help'){refHelpOpen=refTab;return;}
 if(id==='rf:helpok'){if(refHelpOpen){ref.tut[refHelpOpen]=true;refSave();}refHelpOpen=null;return;}
 if(id==='rf:back'){if(refTab==='home'){state='menu';return;}if(refTab==='defense'&&def.stage==='prep'){def.stage='select';return;}refTab='home';refTip=null;return;}
 if(id.startsWith('rf:tab:')){refOpenTab(id.slice(7));return;}
 if(refTab==='farm')farmAction(id);else if(refTab==='craft')tallerAction(id);else if(refTab==='defense')defAction(id);else if(refTab==='tree')treeAction(id);}
function refUpdate(){if(state!=='mousehub')return;refFxUpdate();if(refToast&&--refToast.life<=0)refToast=null;
 if(refTab==='defense'&&def.stage==='battle'&&bt){const n=bt.speed||1;for(let i=0;i<n;i++)btUpdate(1/60);}}
function drawHomeTile(x,y,w,h,ico,title,sub,status,id,o){o=o||{};const lock=o.lock;
 rPanel(x,y,w,h,{fill:lock?'rgba(16,10,26,.92)':'rgba(30,14,54,.95)',stroke:lock?'#3d3250':(o.col||'#7d52b3'),lw:2});
 ctx.globalAlpha=lock?.45:1;txt(ico,x+38,y+56,'38px sans-serif','#fff');txt(title,x+w/2+22,y+34,'900 16px Quicksand,sans-serif','#fff');rWrap(sub,x+w/2+22,y+54,w-90,13,'600 10.5px Quicksand,sans-serif','#cdb6ea','center',2);ctx.globalAlpha=1;
 if(status){rPanel(x+10,y+h-34,w-20,24,{fill:o.badge||'rgba(6,214,160,.16)',stroke:o.bcol||'#06d6a0',r:12,lw:1.2});txt(status,x+w/2,y+h-17,'800 10.5px Quicksand,sans-serif',lock?'#8d78a8':'#e9fff7');}
 if(lock)rHit(x,y,w,h,'rf:note:'+(refNotes.push('El Mercado se abrirá en una próxima versión: intercambiar ratones con otros jugadores.')-1));else rHit(x,y,w,h,id);
 if(o.alert)txt('❗',x+w-16,y+22,'20px sans-serif','#fff');}
function drawHome(){
 const rc=refReadyCount(),own=REF_MICE.reduce((n,m)=>n+refOwnedTotal(m.id),0);
 drawHomeTile(8,104,230,124,'🌾','Granja','Siembra, riega y cosecha en tu mapa',rc?rc+' parcela(s) lista(s)':refGrowingCount()?refGrowingCount()+' creciendo':'Nv '+ref.farm.level,'rf:tab:farm',{alert:rc>0,col:'#4caf6e'});
 drawHomeTile(242,104,230,124,'🧰','Taller','Crea, fusiona y entrena ratoncitos',own+' ratones · '+REF_MICE.filter(m=>refMouseUnlocked(m.id)).length+'/'+REF_MICE.length+' tipos','rf:tab:craft',{col:'#e0a53a'});
 drawHomeTile(8,236,230,124,'🛡️','Defensa','Oleadas al estilo Plantas vs Zombies, con apuestas','Nivel '+Math.min(REF_MAXLV,ref.prog.cleared+1)+' · '+ref.prog.wins+' victorias','rf:tab:defense',{col:'#ff5d8f'});
 drawHomeTile(242,236,230,124,'🌳','Árbol del Mundo','Entre todos lo hacen crecer y todos ganan','Nivel '+treeLevel(),'rf:tab:tree',{col:'#06d6a0'});
 drawHomeTile(8,368,230,124,'🏪','Mercado','Intercambios entre jugadores','🔒 Próximamente',null,{lock:true,badge:'rgba(255,255,255,.05)',bcol:'#3d3250'});
 drawHomeTile(242,368,230,124,'🎒','Recursos','Qué es cada recurso y de dónde sale','Toca para ver','rf:tab:res',{col:'#4dd0e1'});
 rPanel(8,504,464,112,{});txt('¿CÓMO SE JUEGA TODO ESTO?',240,524,'900 12px Quicksand,sans-serif','#ffd166');
 ['1. Juega los minijuegos: cada uno te da un material distinto.','2. Siembra en la Granja y riega el Árbol del Mundo.','3. En el Taller conviertes materiales en ratoncitos mejores.','4. Defiende el Refugio y arriesga recursos para ganar más.'].forEach((s,i)=>txt(s,240,544+i*17,'600 11px Quicksand,sans-serif','#e9ddf7'));
 rBtn(130,630,220,40,'← Volver al menú','rf:back',{fs:13});
 if(refToast){const a=Math.min(1,refToast.life/30);ctx.globalAlpha=a;rPanel(12,676,456,40,{fill:'rgba(12,5,22,.96)',stroke:refToast.col});rWrap(refToast.t,240,693,436,14,'700 11.5px Quicksand,sans-serif',refToast.col,'center',2);ctx.globalAlpha=1;}}
function drawResTab(){
 REF_RES.forEach((r,i)=>{const d=REF_RES_DEF[r],y=102+i*76,users=refMiceFedBy(r).map(m=>m.n).slice(0,4).join(', ');
  rPanel(8,y,464,70,{});txt(d.ico,36,y+42,'30px sans-serif','#fff');txt(d.n,100,y+22,'900 14px Quicksand,sans-serif','#fff');txt(String(ref.res[r]||0),446,y+26,'900 22px Quicksand,sans-serif','#ffe38f','right');
  rWrap(d.use,100,y+38,320,12,'600 10.5px Quicksand,sans-serif','#e9ddf7','left',2);txt('Se consigue: '+d.from,100,y+62,'700 9.5px Quicksand,sans-serif','#8fe9c9','left');});}
function drawRefugio(){
 refHits=[];refNotes=[];drawSky();drawFog(.12);
 const inBattle=refTab==='defense'&&def.stage==='battle'&&bt;
 if(inBattle)drawBattle();
 else{drawFireflies();
  const titles={home:'🐭 Refugio de los Ratoncitos',farm:'🌾 Mi Granja',craft:'🧰 Taller',defense:'🛡️ Defensa',tree:'🌳 Árbol del Mundo',res:'🎒 Recursos'};
  refHeader(titles[refTab]||'Refugio');refResBar();
  if(refTab==='home')drawHome();else if(refTab==='farm')drawFarm();else if(refTab==='craft')drawTaller();else if(refTab==='tree')drawTree();else if(refTab==='res')drawResTab();
  else if(refTab==='defense'){if(def.stage==='prep')drawDefPrep();else drawDefSelect();if(def.stage==='select'&&refToast){}}
  refTipDraw();}
 refFxDraw();
 if(refHelpOpen){const h=REF_HELP[refHelpOpen];rHit(0,0,W,H,'rf:none',20);ctx.fillStyle='rgba(5,2,12,.8)';ctx.fillRect(0,0,W,H);rPanel(30,230,420,250,{fill:'rgba(26,12,46,.99)',stroke:'#06d6a0',lw:2.5,r:18});
  txt('✨ '+h.t,240,266,'900 17px Quicksand,sans-serif','#ffd166');rWrap(h.b,240,296,370,18,'600 13px Quicksand,sans-serif','#fff','center',8);rBtn(130,424,220,44,'¡Entendido!','rf:helpok',{p:21,fs:15,col:'#06d6a0'});}
 refHits.sort((a,b)=>b.p-a.p).forEach(h=>hits.push(h));}
function drawMouseHub(){drawRefugio();}
refLoad();
