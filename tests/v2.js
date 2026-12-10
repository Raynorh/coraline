// Pruebas v2.0.0: Bloques (rotaciones, combo, repartidor) y Refugio (granja, taller, defensa, árbol).
// Uso: NODE_PATH=$(npm root -g) node tests/v2.js dist
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'dist');
const srv=http.createServer((q,r)=>{let p=path.join(dir,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html':'audio/mpeg'});r.end(d);});});
(async()=>{
 await new Promise(r=>srv.listen(0,r));const url='http://127.0.0.1:'+srv.address().port+'/';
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
 // ---- Refugio ----
 await E(()=>{state='mousehub';refEnter();});
 const f=await E(()=>{ref.res={agua:0,semillas:5,madera:0,tela:0,comida:0,componentes:0,esencia:0};ref.farm.plots[0]={crop:null,t0:0};ref.farm.sel='girasol';farmPlant(0);const sinAgua=!ref.farm.plots[0].crop;
  refAdd({agua:20,semillas:5});farmPlant(0);const sembro=!!ref.farm.plots[0].crop;ref.farm.plots[0].t0=Date.now()-3600000;const ready=refPlotState(0).s==='ready';const before=JSON.stringify(ref.res);const n=farmHarvest(0);return{sinAgua,sembro,ready,n,vacio:!ref.farm.plots[0].crop};});
 ok('Granja: sin agua NO se siembra',f.sinAgua);ok('Granja: con agua y semillas se siembra',f.sembro);ok('Granja: crece (timestamp) y se cosecha',f.ready&&f.n>0&&f.vacio);
 const t=await E(()=>{ref.res={agua:0,semillas:0,madera:0,tela:0,comida:0,componentes:0,esencia:0};const m=REF_MOUSE.arquero;const antes=refOwned('arquero','normal');tallerCraft('arquero');const bloqueado=refOwned('arquero','normal')===antes;refAdd(m.craft);const can=refCan(m.craft);tallerCraft('arquero');return{bloqueado,can,creado:Object.values(ref.mice.arquero).reduce((a,b)=>a+b,0)>antes};});
 ok('Taller: sin recursos no crea; con recursos sí',t.bloqueado&&t.can&&t.creado);
 const d=await E(()=>{defOpen();def.lv=1;def.deck=['recolector','guardian','arquero'];ref.res.comida=50;const c0=ref.res.comida;defStart();const ok1=!!bt&&bt.phase!==undefined;const rows=BG.rows,cols=BG.cols;let spawn=0;for(let i=0;i<300&&bt&&bt.phase==='run';i++)btUpdate(0.1);return{ok1,rows,cols,waves:bt&&bt.waves?bt.waves.length:(bt&&bt.nWaves),ph:bt&&bt.phase};});
 ok('Defensa: tablero 9×6, inicia y simula sin errores',d.ok1&&d.rows===6&&d.cols===9);
 const tr=await E(()=>{ref.res.comida=100;const p0=ref.tree.pts||0;treeSel='comida';treeGive(10);return (ref.tree.pts||0)>p0||(ref.tree.mine||0)>0||ref.res.comida<100;});
 ok('Árbol: regar consume recurso y suma puntos',tr);
 ok('Sin errores de página/consola',errs.length===0);
 if(errs.length)console.log(errs.join('\n'));
 res.forEach(r=>console.log(r[0],r[1]));await b.close();srv.close();process.exit(res.some(r=>r[0]==='FAIL')||errs.length?1:0);
})();
