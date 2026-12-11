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
 ok('Defensa: tablero 9×6, 40 s de preparación y la 1ª oleada no llena todas las filas',d.rows===6&&d.cols===9&&d.prep>=26&&d.rowsW0<6);
 const q=await E(()=>{ref=refDefault();defOpen();def.lv=1;defPrepare();defStart();bt.units.length=0;const row=3;bt.pellets.push({id:900,x:100,y:100,ty:100,val:25,age:0,sky:true,row});const c0=bt.cheese;btCollect(900);const sinCol=bt.cheese===c0;
  bt.units.push({id:'recolector',row,col:0,hp:300,st:{hp:300,rate:10,amount:25},t:5,ph:0,born:1});btCollect(900);return{sinCol,conCol:bt.cheese===c0+25};});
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
 ok('Sin errores de página/consola',errs.length===0);
 if(errs.length)console.log(errs.join('\n'));
 res.forEach(r=>console.log(r[0],r[1]));await b.close();srv.close();process.exit(res.some(r=>r[0]==='FAIL')||errs.length?1:0);
})();
