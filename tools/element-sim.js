// Simulación de balance del modo Elemental: cada elemento × arquetipo contra hordas, comparado con el mismo ratón sin runa.
// Uso: NODE_PATH=$(npm root -g) node tools/element-sim.js [dist]
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'dist');
const srv=http.createServer((q,r)=>{fs.readFile(path.join(dir,'index.html'),(e,d)=>{r.writeHead(200,{'Content-Type':'text/html'});r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch();const pg=await b.newPage({viewport:{width:480,height:760}});
await pg.addInitScript(()=>{window.__noRsm=true;});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/?dev=1');await pg.waitForTimeout(500);
const out=await pg.evaluate(()=>{
 const wxs=['sol','lluvia','tormenta','nieve','hojas','granizo','niebla'];
 let _s=12345;const seed=()=>{_s=12345;Math.random=()=>{_s|=0;_s=_s+0x6D2B79F5|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
 function setup(id,elem,opt){seed();ref=refDefault();def.mode='elemental';defOpen();def.mode='elemental';def.lv=opt.L||8;defPrepare();def.deck=[id];
  ref.runes={fuego:9,agua:9,hielo:9,rayo:9};ref.runeOn=elem?{[id]:elem}:{};defStart();const b=bt;b.phase='run';b.wx=opt.wx||'none';b.wxp=[b.wx];b.cheese=99999;b.spawn=[];b.si=0;b.sel=0;b.mow.fill(1);b.mowers=[];b.skyT=1e9;
  [2,3,4].forEach(r=>{b.cards[0].cd=0;btCell(r,1);});if(b.units.length<3)return null;b.units.forEach(u=>{u.hp=u.st.hp=1e9;});return b;}
 // A) daño antes del contacto (cuenta lentos y quemaduras): hordas desde el borde derecho hasta que la primera llega al ratón
 function pre(id,elem,opt){opt=opt||{};const b=setup(id,elem,opt);if(!b)return null;for(let r=2;r<=4;r++)for(let i=0;i<10;i++)btSpawn({type:opt.type||'muneco',row:r,x:BG.cols-.2+i*.9,t:0,wave:0});
  const hp0=b.enemies.reduce((a,e)=>a+e.hp,0);let t=0;while(t<80){btUpdate(1/20);t+=1/20;if(b.enemies.some(e=>e.hp>0&&e.x<=2.3))break;}
  return hp0-b.enemies.reduce((a,e)=>a+Math.max(0,e.hp),0)+b.kills*0;}
 // B) en contacto: tiempo en limpiar una horda ya pegada al ratón
 function con(id,elem,opt){opt=opt||{};const b=setup(id,elem,opt);if(!b)return null;for(let r=2;r<=4;r++)for(let i=0;i<8;i++)btSpawn({type:opt.type||'muneco',row:r,x:2.0+i*.8,t:0,wave:0});
  let t=0;while(t<300){btUpdate(1/20);t+=1/20;if(!b.enemies.some(e=>e.hp>0))break;}return t;}
 function score(id,elem,opt){const a0=pre(id,null,opt),b0=con(id,null,opt);if(a0==null)return null;const a1=pre(id,elem,opt),b1=con(id,elem,opt),rp=a0>50?a1/a0:1;return{pre:+rp.toFixed(2),con:+(b0/b1).toFixed(2),tot:+Math.sqrt(rp*(b0/b1)).toFixed(2)};}
 const res={},cases=['arquero','guardian','catapulta','alquimista','hondero','espadachin','lancero'];
 cases.forEach(id=>{if(!REF_MOUSE[id])return;res[id]={};['fuego','agua','hielo','rayo'].forEach(el=>{res[id][el]=score(id,el);});});
 res.clima={};wxs.forEach(w=>{const row={};['fuego','agua','hielo','rayo'].forEach(el=>{const q=score('arquero',el,{wx:w});row[el]=q&&q.tot;});res.clima[w]=row;});
 return res;});
console.log(JSON.stringify(out,null,1));await b.close();srv.close();})();
