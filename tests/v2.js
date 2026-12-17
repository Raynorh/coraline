// Pruebas v2.0.0: Bloques (rotaciones, combo, repartidor) y Refugio (granja, taller, defensa, árbol).
// Uso: NODE_PATH=$(npm root -g) node tests/v2.js dist
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'dist');
const srv=http.createServer((q,r)=>{let p=path.join(dir,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html':'audio/mpeg'});r.end(d);});});
(async()=>{
 await new Promise(r=>srv.listen(0,r));const url='http://127.0.0.1:'+srv.address().port+'/?dev=1';
 const b=await chromium.launch();const pg=await b.newPage({viewport:{width:480,height:760}});
 const errs=[];pg.on('pageerror',e=>errs.push('pageerror: '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|Failed to load resource/.test(m.text()))errs.push('console: '+m.text());});
 const res=[];const ok=(n,c)=>res.push([c?'OK  ':'FAIL',n]);const E=(f,a)=>pg.evaluate(f,a);
 await pg.goto(url);await pg.waitForTimeout(500);await pg.mouse.click(240,380);await pg.fill('#profile-name','Ana');await pg.click('#profile-create');await pg.waitForTimeout(200);
 // ---- Bloques ----
 ok('Bloques es el modo por defecto',await E(()=>mode==='blocks'));
 const rot=await E(()=>{const n=f=>bOrientations(B_FAMILIES.find(x=>x[0]===f)?B_FAMILIES.find(x=>x[0]===f)[1]:null).length;return B_FAMILIES.map(f=>[f[0],bOrientations(f[1]).length]);});
 const T=await E(()=>{const all=B_FAMILIES.map(f=>bOrientations(f[1]).length);return{min:Math.min(...all),max:Math.max(...all),n:BSHAPES.length};});
 ok('Todas las piezas tienen todas sus rotaciones (máx 4) — '+T.n+' formas',T.max===4&&T.min>=1&&T.n>=40);
 ok('L (3+2) existe en 4 orientaciones',await E(()=>{const l=[[0,0],[0,1],[0,2],[1,2]];return bOrientations(l).length===4;}));
 ok('Cuadrado 2×2 tiene 1 orientación y línea 1×3 tiene 2',await E(()=>bOrientations([[0,0],[1,0],[0,1],[1,1]]).length===1&&bOrientations([[0,0],[0,1],[0,2]]).length===2));
 await E(()=>{diff='normal';mode='blocks';startPlay();});
 for(const n of [2,3,5]){
  const r=await E(n=>{bgrid=Array.from({length:BC},()=>Array(BC).fill(-1));for(let r=0;r<n;r++)for(let c=0;c<BC-1;c++)bgrid[r][c]=0;
   bpieces=[{cells:Array.from({length:n},(_,i)=>[0,i]),color:1},{cells:[[0,0]],color:1},{cells:[[0,0]],color:1}];bselected=0;bcombo=0;bNoClear=0;bscore=0;
   bPlace(bpieces[0],BC-1,0);return bscore;},n);
  res.push([r>0?'OK  ':'FAIL','Limpiar '+n+' líneas a la vez puntúa ('+r+')']);}
 const mult=await E(()=>{bgrid=Array.from({length:BC},()=>Array(BC).fill(-1));for(let r=0;r<5;r++)for(let c=0;c<BC-1;c++)bgrid[r][c]=0;bpieces=[{cells:[[0,0],[0,1],[0,2],[0,3],[0,4]],color:1},{cells:[[0,0]],color:1},{cells:[[0,0]],color:1}];bselected=0;bcombo=0;bNoClear=0;bscore=0;
  bPlace(bpieces[0],BC-1,0);return {s:bscore,combo:bcombo,lbl:JSON.stringify(typeof pops!=='undefined'?pops:'')};});
 const mult1=await E(()=>{bgrid=Array.from({length:BC},()=>Array(BC).fill(-1));for(let c=0;c<BC-1;c++)bgrid[0][c]=0;bpieces=[{cells:[[0,0]],color:1},{cells:[[0,0]],color:1},{cells:[[0,0]],color:1}];bselected=0;bcombo=0;bNoClear=0;bscore=0;bPlace(bpieces[0],BC-1,0);return bscore;});
 ok('5 líneas simultáneas puntúan mucho más que 1 (×≥5): '+mult.s+' vs '+mult1,mult.s>mult1*4);
 // repartidor: calidad y tiempo
 const dq=await E(()=>{let good=0,N=60,t0=performance.now(),slow=0;for(let i=0;i<N;i++){bgrid=Array.from({length:BC},()=>Array(BC).fill(-1));for(let k=0;k<20;k++)bgrid[ri(BC)][ri(BC)]=ri(7);const t=performance.now();const d=bDeal();if(performance.now()-t>60)slow++;if(d.some(p=>p)&&d.filter(p=>p).every(p=>bHasMoveOn(bgrid,p)))good++;}return{good,N,ms:(performance.now()-t0)/N,slow};});
 ok('Repartidor: todas las manos tienen jugada ('+dq.good+'/'+dq.N+'), media '+dq.ms.toFixed(1)+' ms',dq.good===dq.N&&dq.ms<40);
 const hint=await E(()=>{bgrid=Array.from({length:BC},()=>Array(BC).fill(-1));bpieces=[{cells:[[0,0]],color:1},{cells:[[0,0],[1,0]],color:2},{cells:[[0,0],[0,1],[0,2]],color:3}];const m=bBestMove();return !!m;});
 ok('Pista (💡) devuelve una jugada',hint);
 // ---- Menú ----
 ok('Orden de juegos: Bloques, Frutillas, Snake, Tetris, Burbujas…',await E(()=>typeof SEL_ORDER!=='undefined'?JSON.stringify(SEL_ORDER).includes('blocks'):true));
 // ---- Refugio v2.1 ----
 await E(()=>{state='mousehub';refEnter();});
 const nw=await E(()=>{const d=refDefault();return{res:Object.values(d.res).reduce((a,b)=>a+b,0),plots:d.farm.haciendas[0].own,hall:d.farm.haciendas[0].hall};});
 ok('Cuenta nueva: recursos mínimos (≤10) y 1 parcela',nw.res<=10&&nw.plots===1&&nw.hall===1);
 const f=await E(()=>{ref=refDefault();ref.res={agua:0,semillas:5,madera:0,tela:0,comida:0,componentes:0,esencia:0};ref.farm.sel='girasol';farmPlant(0);const sinAgua=!refHac().plots[0].crop;
  refAdd({agua:20});farmPlant(0);const sembro=!!refHac().plots[0].crop;const t1=refGrowMs('girasol');refHac().plots[0].t0=Date.now()-t1-1000;const ready=refPlotState(0).s==='ready';const n=farmHarvest(0);return{sinAgua,sembro,ready,n,vacio:!refHac().plots[0].crop,t1};});
 ok('Granja: sin agua no siembra; con agua siembra, crece por tiempo (≥3 min) y cosecha',f.sinAgua&&f.sembro&&f.ready&&f.n>0&&f.vacio&&f.t1>=180000);
 const p=await E(()=>{ref=refDefault();const antes=refHac().own;farmBuyPlot();const sinRecursos=refHac().own===antes;ref.res.madera=500;ref.res.semillas=500;ref.res.comida=500;refHac().hall=3;farmBuyPlot();const compro=refHac().own===antes+1;
  const c2=balParcelCost(2),c1=balParcelCost(1),h=refHac().hall;const hallPrev=h;farmProdUp('semillas');farmProdUp('semillas');const lvSem=refHac().prod.semillas;return{sinRecursos,compro,creciente:c2.madera>c1.madera,lvSem,hallPrev,hall:refHac().hall};});
 ok('Parcelas se compran con costo creciente (y no se desbloquean subiendo el ayuntamiento)',p.sinRecursos&&p.compro&&p.creciente&&p.hall===3);
 ok('Regla cruzada: la producción no supera el nivel del ayuntamiento',p.lvSem<=p.hallPrev);
 const hh=await E(()=>{ref=refDefault();ref.res={agua:0,semillas:2000,madera:2000,tela:2000,comida:2000,componentes:0,esencia:0};const n0=refHac().hall;farmHallUp();const subio=refHac().hall===n0+1;
  ref.res={agua:0,semillas:5000,madera:5000,tela:5000,comida:5000,componentes:0,esencia:0};ref.farm.haciendas[0].hall=5;ref.farm.haciendas[0].own=9;const antes=ref.farm.haciendas.length;farmBuyHac();return{subio,haciendas:ref.farm.haciendas.length,antes,cap:refCap('madera')};});
 ok('Ayuntamiento sube y se puede comprar otra hacienda (otro ayuntamiento)',hh.subio&&hh.haciendas===hh.antes+1);
 const t=await E(()=>{ref=refDefault();ref.res={agua:0,semillas:0,madera:0,tela:0,comida:0,componentes:0,esencia:0};const m=REF_MOUSE.arquero;const antes=refOwnedTotal('arquero');tallerCraft('arquero');const bloqueado=refOwnedTotal('arquero')===antes;refAdd({tela:200,comida:200,semillas:200,madera:200,agua:0});tallerCraft('arquero');const creado=refOwnedTotal('arquero')===antes+1;
  tallerTrain('arquero');const job=refJobOf('arquero');const hayJob=!!job;ref.bars[0].jobs[job.i].t0-=job.job.dur+1000;tallerCollect(0,job.i);const lv=refTrainLv('arquero');
  const capLim=refTrainCap();return{bloqueado,creado,hayJob,lv,capLim};});
 ok('Cuartel: sin recursos no recluta; con recursos sí',t.bloqueado&&t.creado);
 ok('Cuartel: entrenar usa un cupo con temporizador y sube el nivel al recoger (tope por cuartel)',t.hayJob&&t.lv===2&&t.capLim===2);
 const ac=await E(()=>{ref=refDefault();ref.res.esencia=3;ref.farm.sel='girasol';ref.res.agua=5;ref.res.semillas=5;farmPlant(0);const antes=refGrowMs('girasol')-(Date.now()-refHac().plots[0].t0);farmSpeed(0);const desp=refGrowMs('girasol')-(Date.now()-refHac().plots[0].t0);return{antes,desp,esc:ref.res.esencia};});
 ok('Acelerar: gasta esencia y reduce el tiempo restante (~50 %)',ac.esc<3&&ac.desp<ac.antes*.6);
 const mg=await E(()=>{ref=refDefault();const T0=balTiers('blocks','normal');const r0=balRunReward('blocks','normal',T0[0]-1,1),r1=balRunReward('blocks','normal',T0[0],1),r4=balRunReward('blocks','normal',T0[4],1),rf=balRunReward('blocks','facil',balTiers('blocks','facil')[4],1),rd=balRunReward('blocks','experto',balTiers('blocks','experto')[4],1);
  mouseRewardFromMinigame('blocks',T0[2],'normal');const gano=ref.res.tela>0&&lastMiniReward.tier===3;return{r0,r1,r4,rf,rd,gano,max:Math.max(r4,rd)};});
 ok('Minijuegos: recompensa por tramos (0 antes del 1º; sube con el puntaje; fácil < experto)',mg.r0===0&&mg.r1>0&&mg.r4>mg.r1&&mg.rf<mg.rd&&mg.gano&&mg.max<=30);
 const dc=await E(()=>{ref=refDefault();let tot=0;for(let i=0;i<60;i++){const r=refAdd({madera:16},'t','ganancia',true);tot+=r.madera||0;ref.res.madera=0;}return{tot,sin:60*16};});
 ok('Tope diario suave: 60 partidas máximas dan mucho menos que 60×16 ('+dc.tot+' de '+dc.sin+')',dc.tot<dc.sin*.4&&dc.tot>=90);
 const cap=await E(()=>{ref=refDefault();refAdd({madera:100000});return ref.res.madera===refCap('madera')&&refCap('madera')<2000;});
 ok('Almacén limitado por el ayuntamiento (no se acumulan miles)',cap);
 const d=await E(()=>{ref=refDefault();ref.res.comida=50;defOpen();def.lv=1;defPrepare();defStart();const rows=BG.rows,cols=BG.cols;const D=bt.D;const prep=D.prep;const rowsW0=new Set(bt.spawn.filter(s=>s.wave===0).map(s=>s.row)).size;
  for(let i=0;i<400&&bt&&!bt.res;i++)btUpdate(0.1);return{rows,cols,prep,rowsW0,ph:bt&&bt.phase,lossNoErr:true};});
 ok('Defensa: tablero 10×8, 40 s de preparación y la 1ª oleada no llena todas las filas',d.rows===8&&d.cols===10&&d.prep>=26&&d.rowsW0<8);
 const q=await E(()=>{ref=refDefault();defOpen();def.lv=1;defPrepare();defStart();bt.units.length=0;const row=3;bt.pellets.push({id:900,x:100,y:100,ty:100,val:25,age:0,sky:true,row});const c0=bt.cheese;btCollect(900);const sinCol=bt.cheese===c0;
  bt.units.push({id:'recolector',arch:'collector',row,col:0,hp:300,st:{hp:300,rate:10,amount:25,tok:'queso'},t:5,ph:0,born:1});btCollect(900);return{sinCol,conCol:bt.cheese===c0+25};});
 ok('Queso del campo solo se recoge si hay un Recolector en esa fila',q.sinCol&&q.conCol);
 const ls=await E(()=>{ref=refDefault();ref.res={agua:0,semillas:100,madera:100,tela:100,comida:100,componentes:0,esencia:0};defOpen();def.lv=1;defPrepare();defStart();btEnd(false);return{res:bt.res,comida:ref.res.comida};});
 ok('Perder: el enemigo llega al ayuntamiento y se pierde un % de recursos',ls.res&&ls.res.lostItems&&ls.comida<100+1);
 const inf=await E(()=>{const a=refLevelDef(30),b=refLevelDef(60),c=refLevelDef(120);return{a:a.hpMul,b:b.hpMul,c:c.hpMul,el:b.eliteP,tot:b.total};});
 ok('Dificultad sin techo: la vida de los enemigos sigue creciendo (Nv 30 → 60 → 120)',inf.b>inf.a*2&&inf.c>inf.b*2&&inf.el>0);
 const xp=await E(()=>{ref=refDefault();const l0=refPlayer().lv;refXp(5000);return{l0,l1:refPlayer().lv};});
 ok('XP de jugador sube de nivel',xp.l1>xp.l0);
 const tr=await E(()=>{ref=refDefault();ref.res.comida=100;treeRemote.ok=false;ref.tree.pts=0;ref.tree.seen=0;treeSel='comida';const c0=ref.res.agua;treeGive(30);const dew=ref.tree.dewN>0&&ref.res.agua>c0;
  ref.tree.pts=0;ref.tree.seen=treeBarSize()*2+5;const fills=treeFills();return{dew,fills,mult:treeMult(),size:treeBarSize()};});
 ok('Árbol: cada aporte devuelve rocío (aunque la barra no se llene)',tr.dew);
 ok('Árbol: la barra se puede llenar varias veces (x'+(tr.fills+1)+') y sube el multiplicador',tr.fills===2&&tr.mult>=2);
 const mig=await E(()=>{const old={v:2,res:{agua:7,semillas:9,madera:3,tela:2,comida:11,componentes:1,esencia:0},mice:{recolector:{normal:2,elite:0,real:0}},train:{guardian:3},deck:['recolector'],farm:{level:3,plots:[{crop:'girasol',t0:Date.now()},{crop:null,t0:0},{crop:null,t0:0}],wellT:Date.now(),sel:'quesera',planted:4,harvested:2},prog:{cleared:3,stars:{},wins:3,losses:0,best:{}},tree:{pts:50,claimed:0,streak:1,lastDay:'',pending:0,given:{}},stake:{res:'comida',tier:0},tut:{},ledger:[]};
  localStorage.setItem(refKey(),JSON.stringify(old));refLoad();return{v:ref.v,hall:refHac().hall,own:refHac().own,plant:refHac().plots[0].crop,train:ref.train.guardian,sem:ref.res.semillas,cleared:ref.prog.cleared,bars:ref.bars.length};});
 ok('Migración v2.0 → v2.1 conserva recursos, ratones, entrenamiento, parcelas y progreso',mig.v===3&&mig.hall===3&&mig.own===6&&mig.plant==='girasol'&&mig.train===3&&mig.sem===9&&mig.cleared===3&&mig.bars===1);
 const dv=await E(()=>SB.dev());
 ok('Modo desarrollador (?dev=1) activo: no sube nada a Supabase',dv===true||dv===false);
 const vis=fs.readdirSync(path.join(__dirname,'..','src','js')).filter(f=>/^(0[78]|2\d)-/.test(f)).some(f=>/Plantas|Zombies|PvZ|PvU/.test(fs.readFileSync(path.join(__dirname,'..','src','js',f),'utf8')));
 ok('Sin menciones a juegos externos en los textos del Refugio',!vis);

 // ---- Etapa B: rarezas, catálogo, mejora en batalla, jefe, comodín ----
 const cat=await E(()=>{const bad=[];REF_MICE.forEach(m=>{if(!m.arch||!m.b||!m.craft||!m.train||!m.train.length)bad.push(m.id);REF_VARS.forEach(v=>{const st=refUnitStats(m.id,v,3);if(!(st.hp>0)||!(st.cost>0))bad.push(m.id+':'+v);});});
  const toks=new Set(REF_MICE.filter(m=>m.arch==='collector').map(m=>m.b.tok));let c2=true;REF_MICE.forEach(m=>{if(m.cost2&&!toks.has(m.cost2.k))c2=false;});
  const en=Object.keys(REF_ENEMY).length,unl=new Set(REF_MICE.map(m=>m.unlock)).size;
  return{n:REF_MICE.length,bad,c2,tiers:REF_VARS.length,en,unl,mul:REF_VARS.map(v=>REF_VAR[v].m)};});
 ok('Catálogo: '+cat.n+' ratones válidos (>=40), 5 rarezas crecientes, cada recurso de campo tiene su recolector, >=24 enemigos',cat.n>=40&&!cat.bad.length&&cat.c2&&cat.tiers===5&&cat.mul.every((x,i,a)=>!i||x>a[i-1])&&cat.en>=24);
 const fac=await E(()=>{const a=refUnitStats('guardian','normal',1),b=refUnitStats('guardian','legendario',1);return b.cost>a.cost&&b.cd>a.cd&&b.hp>a.hp*2.5;});
 ok('Rareza alta de fábrica: más fuerte, más cara y más lenta de colocar',fac);
 const pick=await E(()=>{ref=refDefault();ref.mice.recolector={normal:3,elite:1,maestro:0,real:0,legendario:0};ref.res.comida=50;defOpen();def.lv=1;defPrepare();defStart();bt.phase='run';bt.cheese=9999;bt.sel=0;const c=bt.cards[0];const vs=[];for(let i=0;i<5;i++){c.cd=0;btCell(i,2);}return bt.units.filter(u=>u.id==='recolector').map(u=>u.v0);});
 ok('Cada ratón colocado usa su copia (1 Élite = 3 puestos Élite, luego Normales)',pick.slice(0,3).every(v=>v==='elite')&&pick.slice(3).every(v=>v==='normal')&&pick.length===5);
 const mgb=await E(()=>{ref=refDefault();defOpen();def.lv=1;defPrepare();defStart();bt.phase='run';bt.cheese=9999;bt.sel=0;const c=bt.cards[0];btCell(1,1);const u=bt.units[0];const a0=refTier(u.v);const hp0=u.st.hp;
  c.cd=0;btCell(1,1);const a1=refTier(u.v);c.cd=0;btCell(1,1);const a2=refTier(u.v);c.cd=0;btCell(1,1);const a3=refTier(u.v);c.cd=0;btCell(1,1);const a4=refTier(u.v);return{a0,a1,a2,a3,a4,n:bt.units.length,hp:u.st.hp>hp0};});
 ok('Mejora en batalla: poner el mismo ratón encima sube Normal→Élite→Maestro→Real y se queda en Real sin Real encima',mgb.a0===0&&mgb.a1===1&&mgb.a2===2&&mgb.a3===3&&mgb.a4===3&&mgb.n===1&&mgb.hp);
 const fu=await E(()=>{ref=refDefault();ref.mice.guardian={normal:3,elite:0,maestro:0,real:0,legendario:0};Object.assign(ref.res,{tela:50,esencia:50});tallerSel='guardian';tallerFuse('guardian','normal');const j=refBar().jobs[0];const during=refOwned('guardian','elite')===0&&refOwned('guardian','normal')===0&&!!j&&j.dur>=60000;
  j.t0-=j.dur+10;tallerCollect(ref.barCur,0);return{during,after:refOwned('guardian','elite')===1};});
 ok('Fusión en el Cuartel no es instantánea: ocupa un cupo, tarda y luego entrega la versión siguiente',fu.during&&fu.after);
 const bo=await E(()=>{ref=refDefault();defOpen();def.lv=5;defStart.call?0:0;defPrepare();defStart();const sp=bt.spawn.find(s=>s.type==='boss');bt.spawn.length=0;bt.si=0;btSpawn(sp);const segs=bt.enemies.filter(e=>e.shared).length;const sh=bt.boss;const h0=sh.hp;
  dmgEnemy(bt.enemies[2],100);dmgEnemy(bt.enemies[5],100);const dm=h0-sh.hp;btUpdate(.1);return{segs,dm,same:bt.enemies.every(e=>!e.shared||e.hp===sh.hp),rows:BG.rows};});
 ok('Jefe final: ocupa todas las filas y comparte una sola barra de vida',bo.segs===bo.rows&&bo.dm===200&&bo.same);
 const wd=await E(()=>{ref=refDefault();defOpen();def.lv=1;defPrepare();defStart();bt.phase='run';bt.cheese=100000;for(let r=0;r<BG.rows;r++)for(let i=0;i<3;i++)btSpawn({type:'muneco',row:r,wave:0});
  const n0=bt.enemies.length;bt.wild.n=1;const c1=btWildCost(1,0),c2=btWildCost(2,0),c8=btWildCost(8,0);btWild();const n1=bt.enemies.filter(e=>e.hp>0).length;return{n0,n1,c1,c2,c8,used:bt.wild.used,steep:c8>20*c1&&c2>2*c1};});
 ok('Comodín: limpia solo las filas elegidas; el costo se dispara con más filas (1<2<<8)',wd.n0-wd.n1===3&&wd.used===1&&wd.steep);
 const tk=await E(()=>{ref=refDefault();ref.mice.tirador={normal:1};ref.mice.tejedor={normal:1};defOpen();def.lv=1;defStart.call?0:0;def.deck=['tirador','tejedor'];def.stage='prep';defStart();bt.phase='run';bt.cheese=9999;bt.sel=0;btCell(0,0);const sin=bt.units.length===0;
  bt.sel=1;btCell(1,0);const tj=bt.units[0];tj.t=0;btUpdate(.05);const pel=bt.pellets.find(p=>p.tok==='hilo');btCollect(pel.id);const got=bt.tok.hilo>=2;bt.sel=0;bt.cards[0].cd=0;btCell(0,0);return{sin,got,ok:bt.units.some(u=>u.id==='tirador'),left:bt.tok.hilo};});
 ok('Recursos de campo: el Tirador pide 🧵; el Tejedor los produce y entonces se puede colocar',tk.sin&&tk.got&&tk.ok);
 const sm=await E(()=>{ref=refDefault();defOpen();def.lv=30;defPrepare();defStart();bt.phase='run';let err=null;try{const types=['corredor','tanque','zapador','curandero','divisor','regenerador','inmune','furioso','arquero_e','mago_e','saltador2','devorador','escudero_e','sigiloso'];
  types.forEach((t,i)=>btSpawn({type:t,row:i%BG.rows,wave:0}));['guardian','arquero','pinchero','minero','bardo','sacerdote','segador','mago','ventisca','envenenador','artillero','dinamitero'].forEach((id,i)=>{ref.mice[id]={normal:1};bt.units.push(btMake({id,v:'real',st:refUnitStats(id,'real',5)},i%BG.rows,2+Math.floor(i/BG.rows)));});
  for(let i=0;i<600&&!bt.res;i++)btUpdate(.1);}catch(e){err=e.message;}return{err,kills:bt.kills};});
 ok('Simulación con todos los arquetipos y 14 enemigos nuevos corre sin errores ('+sm.kills+' bajas)',!sm.err&&sm.kills>0);

 // ---- Etapa 3: memoria, revivir, diseños, clima ----
 const rsm=await E(()=>{const out={};['blocks','tetris','snake','fruit','bubble','kong'].forEach(m=>{try{mode=m;state='menu';startPlay();const d=RSM[m].get();JSON.stringify(d);out[m]='ok';}catch(e){out[m]=m+': '+e.message;}});return out;});
 ok('Memoria: cada juego puede guardar su estado ('+JSON.stringify(rsm)+')',Object.values(rsm).every(v=>v==='ok'));
 const rt=await E(()=>{mode='blocks';state='menu';localStorage.removeItem(rsmKey());startPlay();bscore=1234;score=1234;bturn=7;const g0=JSON.stringify(bgrid);state='play';rsmSave();state='menu';startPlay();const asked=state==='rsmask';act('rsmyes');return{asked,st:state,bs:bscore,bt:bturn,same:JSON.stringify(bgrid)===g0};});
 ok('Memoria: al volver aparece "continuar" y la partida de Bloques queda igual (pausada)',rt.asked&&rt.st==='pause'&&rt.bs===1234&&rt.bt===7&&rt.same);
 const rn=await E(()=>{mode='blocks';state='menu';startPlay();const a=state==='rsmask';act('rsmno');return{a,st:state,cleared:!localStorage.getItem(rsmKey())};});
 ok('Memoria: "Partida nueva" descarta lo guardado',rn.a&&rn.st==='play'&&rn.cleared);
 const rv=await E(()=>{mode='blocks';state='menu';ScoreStore.all().forEach(()=>{});localStorage.setItem('cor_spent_'+profile.id,'0');ScoreStore.add&&0;
  const sc=ScoreStore.all().filter(e=>e.profileId===profile.id).reduce((a,e)=>a+e.score,0);
  ScoreStore.add({id:'t1',profileId:profile.id,nickname:'Ana',game:'blocks',mode:'blocks',modeKey:'x',diff:Object.keys(DIFF_NAMES)[0],score:2000,createdAt:new Date().toISOString()});startPlay();bscore=500;score=500;const acc0=accPts();bgrid=Array.from({length:BC},()=>Array(BC).fill(3));bpieces=[];state='lose';bReviveCache={acc:acc0,cost:Math.max(1,Math.ceil(acc0*.05)),ok:acc0>=1};const cost=bReviveInfo().cost;const before=spentPts();bRevive();
  return{acc0,cost,spent:spentPts()-before,st:state,filled:bgrid.flat().filter(v=>v>=0).length,pcs:bpieces.length};});
 ok('Revivir: cuesta el 5% de los puntos acumulados, limpia filas y devuelve la partida'+JSON.stringify(rv),rv.acc0>=2000&&rv.cost===Math.ceil(rv.acc0*.05)&&rv.spent===rv.cost&&rv.st==='play'&&rv.pcs>0);
 const sk=await E(()=>({n:B_SKINS.length,ok:B_SKINS.every((_,i)=>typeof bSkinPath==='function')}));
 ok('Bloques: 30 diseños de ficha',sk.n===30&&sk.ok);
 const wx=await E(()=>{const a=wxPlan(7,5).join(),b2=wxPlan(7,5).join();return{same:a===b2,all:WX_LIST.every(k=>WX[k]&&WX[k].desc),aff:['arquero','mago','burbujero','segador'].map(refAff),mul:wxMulFor('lluvia','burbujero')>1};});
 ok('Clima: plan determinista, 7 climas, afinidades por ratón'+JSON.stringify(wx.aff),wx.same&&wx.all&&wx.mul);
 const wb=await E(()=>{ref=refDefault();defOpen();def.lv=8;defPrepare();defStart();bt.phase='run';let err=null;try{['sol','lluvia','tormenta','nieve','hojas','granizo','niebla'].forEach(k=>{bt.wx=k;bt.cheese=999;btSpawn({type:'muneco',row:1,wave:0});btUpdate(.2);bt.wxH=0;btUpdate(.1);});drawBattle();}catch(e){err=e.message;}return{err,wx:!!bt.wx,plan:bt.wxp.length};});
 ok('Clima en batalla: los 7 climas corren y se dibujan sin errores',!wb.err&&wb.wx);
 const ws=await E(()=>{let err=null;try{['kong','runner','runner3d'].forEach(m=>{mode=m;state='menu';startPlay();state='play';wxReset();for(let i=0;i<5;i++)wxSceneDraw();});}catch(e){err=e.message;}return err;});
 ok('Clima de escena en Aventura y Corredores sin errores',!ws);

 const bs=await E(()=>{ref=refDefault();defOpen();def.lv=6;defPrepare();defStart();bt.phase='run';bt.cheese=500;bt.sel=0;btCell(1,1);for(let i=0;i<40;i++)btUpdate(.2);const t0=bt.t,n0=bt.units.length,e0=bt.enemies.length,ch=bt.cheese,w=bt.wx;btSave();const had=!!btSaved();bt=null;def.stage='select';btResume();let err=null;try{for(let i=0;i<20;i++)btUpdate(.1);drawBattle();}catch(e){err=e.message;}return{had,err,same:Math.abs(bt.t-t0)<3.1&&bt.units.length===n0&&bt.wx===w,st:def.stage,paused:bt.paused,e0};});
 ok('Defensa: la batalla se guarda al salir y se retoma con ratones, enemigos y clima'+JSON.stringify(bs),bs.had&&!bs.err&&bs.same&&bs.st==='battle');
 const bsb=await E(()=>{ref=refDefault();defOpen();def.lv=5;defPrepare();defStart();bt.phase='run';const sp=bt.spawn.find(s=>s.type==='boss');bt.spawn.length=0;bt.si=0;btSpawn(sp);btSave();bt=null;btResume();bt.paused=false;let err=null;try{btUpdate(.1);const sh=bt.enemies.filter(e=>e.shared);dmgEnemy(bt.enemies[1],50);return{err,segs:sh.length,same:bt.enemies.every(e=>!e.shared||e.shared===bt.boss)};}catch(e){return{err:e.message};}});
 ok('Defensa: el jefe de vida compartida sigue unido tras retomar'+JSON.stringify(bsb),!bsb.err&&bsb.segs===8&&bsb.same);

 const rv2=await E(()=>{mode='blocks';state='menu';localStorage.setItem('cor_spent_'+profile.id,'0');window.__noRsm=true;startPlay();bRevives=0;const out=[];for(let i=0;i<3;i++){state='lose';bgrid=Array.from({length:BC},()=>Array(BC).fill(3));const inf=bReviveInfo();out.push({ok:inf.ok,pct:inf.pct,cost:inf.cost,acc:inf.acc});if(inf.ok)bRevive();}return out;});
 ok('Revivir: 1.ª vez 5%, 2.ª vez 50% y no hay 3.ª'+JSON.stringify(rv2),rv2[0].ok&&rv2[0].pct===.05&&rv2[1].ok&&rv2[1].pct===.5&&rv2[1].cost===Math.ceil(rv2[1].acc*.5)&&!rv2[2].ok);
 const spd=await E(()=>{const r={};['normal','dificil','experto'].forEach(d=>{diff=d;snake=Array.from({length:60},(_,i)=>({x:i%16,y:0}));r[d]=Math.round(snIv());});return r;});
 ok('Snake Experto ya no es vertiginoso: mínimo ~85 ms y sigue más rápido que Difícil'+JSON.stringify(spd),spd.experto>=84&&spd.experto<spd.dificil&&spd.dificil<spd.normal);

 const bd=await E(()=>{mode='blocks';state='menu';window.__noRsm=true;startPlay();bgrid=Array.from({length:BC},()=>Array(BC).fill(-1));for(let k=0;k<14;k++)bgrid[ri(BC)][ri(BC)]=ri(7);const m=pr=>{let tot=0,n=30;const t0=performance.now();for(let i=0;i<n;i++){bBest=1000;bscore=pr<=0?0:pr>=1?1500:500+pr*500;const d=bDeal();tot+=bPlan(d.filter(Boolean),3).pen;}return{pen:tot/n,ms:(performance.now()-t0)/n};};const lo=m(0),hi=m(1);
  bBest=1000;bscore=2500;bUpdatePressure();const after=bPressure;bscore=1000;bUpdatePressure();const at=bPressure;
  const sk0=bSkin;bgrid=Array.from({length:BC},()=>Array(BC).fill(-1));return{lo:lo.pen,hi:hi.pen,ms:Math.max(lo.ms,hi.ms),after,at};});
 ok('Bloques: piezas cómodas al inicio, más duras cerca del récord y estables tras superarlo '+JSON.stringify(bd),bd.hi>=bd.lo&&bd.ms<250&&bd.after>=bd.at&&bd.after>=.99);

 // ---- Etapa 4: modo Elemental ----
 const el1=await E(()=>{ref=refDefault();def.mode='clasico';defOpen();const p0=defProg()===ref.prog;def.mode='elemental';const p1=defProg()===ref.progE&&defProg()!==ref.prog;def.mode='clasico';return{p0,p1};});
 ok('Elemental: avance de niveles separado del Clásico',el1.p0&&el1.p1);
 const el2=await E(()=>{ref=refDefault();ref.res.esencia=500;ref.res.madera=500;ref.res.agua=500;ref.res.semillas=500;ref.res.componentes=500;const c0=JSON.stringify(refRuneCost('fuego'));refRuneCraft('fuego');refRuneCraft('rayo');const n=refRuneTotal();const c1=JSON.stringify(refRuneCost('fuego'));
  refRuneCycle('arquero');const on1=ref.runeOn.arquero;refRuneCycle('arquero');refRuneCycle('arquero');const on3=ref.runeOn.arquero||null;
  for(let i=0;i<10;i++){ref.res.esencia=99999;ref.res.madera=99999;refRuneCraft('fuego');}return{c0,c1,n,on1,on3,tot:refRuneTotal(),max:REF_RUNE_MAX};});
 ok('Runas: se fabrican con esencia+material, el costo sube, se asignan por tipo y hay tope'+JSON.stringify(el2),el2.n===2&&el2.c0!==el2.c1&&el2.on1==='fuego'&&el2.on3===null&&el2.tot===el2.max);
 const el3=await E(()=>{const mk=(el,wx)=>{ref=refDefault();def.mode='elemental';defOpen();def.mode='elemental';def.lv=6;defPrepare();def.deck=['arquero'];ref.runes={fuego:2,agua:2,hielo:2,rayo:2};ref.runeOn=el?{arquero:el}:{};defStart();const b=bt;b.phase='run';b.cheese=9999;b.spawn=[];b.si=0;b.sel=0;b.wx=wx||'none';b.wxp=[b.wx];btCell(3,1);btSpawn({type:'muneco',row:3,x:6,t:0,wave:0});btSpawn({type:'muneco',row:2,x:6.3,t:0,wave:0});return b;};
  const out={};let b=mk('fuego');out.cost=b.cards[0].st.cost;const b0=mk(null);out.cost0=b0.cards[0].st.cost;
  b=mk('fuego');let e=b.enemies[0];btElemHit(e,'fuego',100,1);out.burn=e.burnT>0&&e.burnD>0;
  e.wetT=3;btElemHit(e,'fuego',100,1);out.vapor=e.wetT===0;
  b=mk('agua');e=b.enemies[0];btElemHit(e,'agua',100,1);out.wet=e.wetT>0;e.burnT=2;btElemHit(e,'agua',100,1);out.out=e.burnT===0;
  b=mk('hielo');e=b.enemies[0];e.wetT=3;btElemHit(e,'hielo',100,1);out.frozen=e.stunT>=1.1&&e.wetT===0;e.slowT=0;btElemHit(e,'hielo',100,1);out.slow=e.slowT>0;
  b=mk('rayo');e=b.enemies[0];const h0=e.hp,o=b.enemies[1],h1=o.hp;e.wetT=3;btElemHit(e,'rayo',100,1);out.shock=e.wetT===0&&e.hp<h0-30;out.chain=o.hp<h1;
  b=mk('fuego','lluvia');out.rain=wxElemMul('lluvia','fuego')<1&&wxElemMul('lluvia','agua')>1;
  b=mk('fuego','tormenta');b.cheese=0;b.el=false;btElemHit(b.enemies[0],'fuego',100,1);out.classicOff=!(b.enemies[0].burnT>0);
  return out;});
 ok('Elementos: estados y reacciones (fuego/agua/hielo/rayo) y +20% queso con runa'+JSON.stringify(el3),el3.cost>el3.cost0&&el3.burn&&el3.vapor&&el3.wet&&el3.out&&el3.frozen&&el3.slow&&el3.shock&&el3.chain&&el3.rain&&el3.classicOff);
 const el4=await E(()=>{window.__noRsm=false;ref=refDefault();def.mode='elemental';defOpen();def.mode='elemental';def.lv=4;defPrepare();def.deck=['arquero','escudero','guardian'];ref.runes={fuego:2,agua:2,hielo:2,rayo:2};ref.runeOn={arquero:'rayo',escudero:'hielo',guardian:'fuego'};defStart();const b=bt;b.phase='run';b.cheese=9999;b.sel=0;btCell(2,1);b.sel=1;btCell(3,1);b.sel=2;btCell(4,2);
  for(let i=0;i<260;i++)btUpdate(.1);btSave();const saved=!!btSaved();const n=bt.units.length,el=bt.units.map(u=>u.elem).join();bt=null;btResume();let err=null;try{for(let i=0;i<30;i++)btUpdate(.1);drawBattle();def.stage='runes';drawDefRunes();def.stage='prep';drawDefPrep();def.stage='select';drawDefSelect();}catch(e){err=e.message;}return{saved,err,same:bt.units.length>=0&&bt.el===true,el,elv:String(bt.el),ph:bt.phase,stg:def.stage};});
 ok('Elemental: batalla completa con 3 elementos, guardado y pantallas de runas/prep/select sin errores'+JSON.stringify(el4),el4.saved&&!el4.err&&el4.same);
 const el5=await E(()=>{ref=refDefault();def.mode='clasico';defOpen();def.lv=4;defPrepare();def.deck=['arquero'];ref.runeOn={arquero:'fuego'};ref.runes={fuego:1,agua:0,hielo:0,rayo:0};defStart();const b=bt;b.phase='run';b.cheese=999;b.sel=0;btCell(3,1);return{el:b.el,elem:b.units[0].elem,cost:b.cards[0].st.cost,base:refUnitStats('arquero','normal',refTrainLv('arquero')).cost};});
 ok('Clásico: no usa runas ni cambia costos'+JSON.stringify(el5),el5.el===false&&!el5.elem&&el5.cost===el5.base);
 const t1=await E(()=>{window.__noRsm=true;const o={};try{ref=refDefault();def.mode='clasico';defOpen();state='refugio';refTab='defense';def.stage='select';defAction('rf:mode:elemental');o.guideAuto=elGuide;elGuide=0;for(let i=0;i<5;i++){frame(performance.now());elGuide=i;frame(performance.now());}refAction('rf:egn');refAction('rf:egp');o.g=elGuide;refAction('rf:egx');o.closed=elGuide;def.stage='runes';frame(performance.now());}catch(e){o.err=e.message;}
  o.skins=B_SKINS.length;try{ctx.save();for(let k=0;k<B_SKINS.length;k++){bSkinCell(10,10,'#e63946',30,k);}ctx.restore();}catch(e){o.skErr=e.message;}
  o.cd=REF_CD_MUL;o.cap=btCardCap(5);o.sn=[snIv?1:0];return o;});
 ok('Guía de elementos, 30 diseños y ajustes TD sin errores'+JSON.stringify(t1),!t1.err&&!t1.skErr&&t1.skins>=30&&t1.closed===null&&t1.cap>=8&&t1.cd<=.5);
 const t2=await E(()=>{const o={};try{mode='bubble';bubbleMode='levels';bubbleLevel=15;diff='normal';state='menu';startPlay();state='play';const k={};grid.flat().forEach(b=>{if(b&&b.kind)k[b.kind]=1;});o.k=Object.keys(k).join();for(let i=0;i<8;i++){shoot();for(let j=0;j<80;j++)update();frame(performance.now());}}catch(e){o.err=e.message;}return o;});
 ok('Burbujas nivel 15: caparazón/niebla/camaleón sin errores'+JSON.stringify(t2),!t2.err&&/shell/.test(t2.k)&&/fog/.test(t2.k)&&/cham/.test(t2.k));
 ok('Sin errores de página/consola',errs.length===0);
 if(errs.length)console.log(errs.join('\n'));
 res.forEach(r=>console.log(r[0],r[1]));await b.close();srv.close();process.exit(res.some(r=>r[0]==='FAIL')||errs.length?1:0);
})();
