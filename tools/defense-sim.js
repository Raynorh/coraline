// Simulación de un jugador "razonable" en la Defensa: mide cuánto tarda en cubrir las 8 filas y si gana.
// Uso: NODE_PATH=$(npm root -g) node tools/defense-sim.js [dist]
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'dist');
const srv=http.createServer((q,r)=>{fs.readFile(path.join(dir,'index.html'),(e,d)=>{r.writeHead(200,{'Content-Type':'text/html'});r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch();const pg=await b.newPage({viewport:{width:480,height:760}});
await pg.addInitScript(()=>{window.__noRsm=true;});await pg.goto('http://127.0.0.1:'+srv.address().port+'/?dev=1');await pg.waitForTimeout(500);
const out=await pg.evaluate(()=>{
 let _s=7;Math.random=()=>{_s|=0;_s=_s+0x6D2B79F5|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 function play(L,deckIds,skill){ref=refDefault();def.mode='clasico';defOpen();def.lv=L;defPrepare();def.deck=deckIds.slice();
  deckIds.forEach(id=>{ref.mice[id]=ref.mice[id]||{};});defStart();const b=bt;b.phase='run';b.paused=false;
  let t=0,cover=null,firstWave=null,lastPlace=0;const dt=.1;
  const order=[];[['recolector',0,0],['recolector',1,0]].forEach(x=>order.push(x));
  for(const r of [0,1,2,3,4,5,6,7]){order.push(['guardian',r,4]);}for(const r of [0,1,2,3,4,5,6,7]){order.push(['arquero',r,1]);}
  order.splice(2,0,['recolector',6,0]);for(const r of [3,4,2,5,6,1,7,0]){order.push(['guardian',r,6]);order.push(['arquero',r,2]);order.push(['congelador',r,3]);order.push(['trampero',r,7]);}
  while(t<600&&b.phase!=='win'&&b.phase!=='lose'){
   if(b.wave>=0&&firstWave===null)firstWave=t;
   // recoger queso (el jugador toca todo lo que cae)
   b.pellets.forEach(p=>{if(p.y>=p.ty-2&&!p.taken){p.taken=true;b.cheese+=p.val;p.age=99;}});
   if(Math.floor(t*10)%5===0){for(const [id,row,col0] of order){const ci=def.deck.indexOf(id);if(ci<0)continue;if(b.units.some(u=>u.row===row&&u.col===col0))continue;const c=b.cards[ci];if(c.cd>0||b.cheese<c.st.cost)continue;
     b.sel=ci;const n0=b.units.length;btCell(row,col0);if(b.units.length>n0)break;}}
   if(Math.floor(t*10)%5===2&&b.cheese>250){const up=b.units.filter(u=>u.arch!=='collector').sort((x,y)=>REF_VARS.indexOf(x.v)-REF_VARS.indexOf(y.v))[0];if(up){const ci=def.deck.indexOf(up.id);if(ci>=0&&b.cards[ci].cd<=0){b.sel=ci;btCell(up.row,up.col);}}}
   btUpdate(dt);t+=dt;
   if(cover===null&&new Set(b.units.map(u=>u.row)).size>=BG.rows)cover=t;}
  const ids={};b.units.forEach(u=>ids[u.id]=(ids[u.id]||0)+1);return{ids,wv:b.wave,en:b.enemies.filter(e=>e.hp>0).length,L,res:b.phase,t:+t.toFixed(0),cover:cover===null?null:+cover.toFixed(0),wave1:firstWave===null?null:+firstWave.toFixed(0),units:b.units.length,cheeseLeft:Math.round(b.cheese)};}
 const deck=['recolector','guardian','arquero','congelador','trampero'];const rows=[];[1,3,5,8,12].forEach(L=>rows.push(play(L,deck)));
 // con mazo de 4: congelador extra
 return rows;});
console.log(JSON.stringify(out));await b.close();srv.close();})();
