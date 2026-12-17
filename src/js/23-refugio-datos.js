/* ================= REFUGIO v2.1 — DATOS Y ECONOMÍA =================
   Todo lo del Refugio (granja, taller, defensa, árbol) vive en los archivos 23–29.
   Aquí: recursos, ratones (con variantes Normal/Élite/Real), enemigos, niveles y guardado. */

// ---------- Recursos ----------
const REF_RES=['agua','semillas','madera','tela','comida','componentes','esencia'];
const REF_RES_DEF={
 agua:{ico:'💧',n:'Agua',use:'Se gasta al sembrar. Sin agua no crece nada.',from:'Pozo de la Granja: se llena sola con el tiempo.'},
 semillas:{ico:'🌱',n:'Semillas',use:'Se siembran en la Granja y entrenan a Recolectores, Sanadores y Alquimistas.',from:'Burbujas · Girasoles de la Granja.'},
 madera:{ico:'🪵',n:'Madera',use:'Mejora la Granja y fabrica Guardianes, Traperos y Catapultas.',from:'Snake · Arbolitos de la Granja.'},
 tela:{ico:'🧵',n:'Tela',use:'Equipa Arqueros, Congeladores y Sanadores; fusiona ratones.',from:'Bloques y Tetris · Algodón de la Granja.'},
 comida:{ico:'🧀',n:'Comida',use:'Crea ratoncitos y es lo que más se apuesta en la Defensa.',from:'Frutillas y Corredor 2D · Quesera de la Granja.'},
 componentes:{ico:'⚙️',n:'Componentes',use:'Ratones mecánicos (Explosivo, Alquimista, Catapulta) y mejoras fuertes.',from:'Aventura.'},
 esencia:{ico:'✨',n:'Esencia',use:'Ratones Élite y Reales. También alimenta el Árbol del Mundo.',from:'Corredor 3D · Cofres del Árbol.'}};
// Qué recurso entrega cada minijuego (los tramos de puntaje están en 22-refugio-balance.js).
const REF_MG={blocks:'tela',fruit:'comida',snake:'madera',tetris:'tela',bubble:'semillas',kong:'componentes',runner:'comida',runner3d:'esencia'};
function refRes(r){return REF_RES_DEF[r]?REF_RES_DEF[r].ico:'';}
function refCostText(cost){return Object.entries(cost||{}).filter(([,v])=>v).map(([k,v])=>v+' '+refRes(k)).join(' · ');}

// ---------- Variantes (rareza) ----------
const REF_VAR={
 normal:{n:'Normal',m:1,col:'#cdb6ea',ico:''},
 elite:{n:'Élite',m:1.5,col:'#7fdcff',ico:'⭐'},
 maestro:{n:'Maestro',m:1.85,col:'#c39bff',ico:'🔮'},
 real:{n:'Real',m:2.2,col:'#ffd166',ico:'👑'},
 legendario:{n:'Legendario',m:3,col:'#ff7ac8',ico:'🌈'}};
const REF_VARS=['normal','elite','maestro','real','legendario'];
const REF_TIER_COST=[1,1.1,1.22,1.38,1.65];     // lo que sale del Cuartel con rareza alta cuesta más queso en batalla…
const REF_TIER_CD=[1,1.1,1.25,1.4,1.7];         // …y tarda más en poder colocarse otra vez
const REF_TIER_W=[1,3,6,9,15];                  // peso de cada copia al contar tu ejército
function refTier(v){const i=REF_VARS.indexOf(v);return i<0?0:i;}
// Fusionar 3 ratones iguales da 1 de la versión siguiente. Cuesta recursos Y TIEMPO (ocupa un cupo del Cuartel).
const REF_FUSE={normal:{tela:2,esencia:1},elite:{tela:4,esencia:3,comida:6},maestro:{tela:8,esencia:6,comida:14,componentes:2},real:{tela:16,esencia:14,comida:30,componentes:6}};
const REF_FUSE_MIN=[8,25,70,180];               // minutos base de cada fusión (se acorta con el nivel del cuartel)
const REF_SURPRISE={elite:.08,real:.02};            // al crear un ratón: probabilidad de que salga mejorado
const REF_MAXTRAIN=REF_MAXL;

// ---------- Ratones ----------
// b = estadísticas de combate base (Normal, Nv 1). cost = queso en batalla; cd = recarga de la carta (s).
const REF_MICE=[
 {id:'recolector',arch:'collector',n:'Recolector',role:'Recolecta queso',unlock:0,craft:{semillas:4,comida:3},train:[['semillas',3],['comida',2]],
  legend:'Produce 🧀 queso cada pocos segundos. ¡Toca el queso para guardarlo! Con él compras más defensores. Sin Recolectores no hay ejército.',
  b:{hp:300,cost:50,cd:7.5,rate:10,amount:25,tok:'queso'},perk:{elite:'Produce un 50% más de queso.',real:'Produce el doble de queso y más rápido.'}},
 {id:'guardian',arch:'melee',n:'Guardián',role:'Cuerpo a cuerpo',unlock:0,craft:{madera:4,comida:3},train:[['madera',4],['comida',2]],
  legend:'Muro con espada: aguanta muchos mordiscos y golpea a lo que tenga justo delante. Ponlo al frente de la fila.',
  b:{hp:1500,cost:75,cd:20,rate:.8,dmg:30},perk:{elite:'Más resistente y pega más fuerte.',real:'Casi indestructible y devuelve daño a quien lo muerde.'}},
 {id:'arquero',arch:'shooter',n:'Arquero',role:'Larga distancia',unlock:0,craft:{tela:3,comida:4},train:[['tela',3],['comida',2]],
  legend:'Dispara flechas por TODA su fila, desde lejos. Es frágil: protégelo con un Guardián delante.',
  b:{hp:300,cost:100,cd:7.5,rate:1.4,dmg:20,k:'arrow'},perk:{elite:'Flechas más fuertes.',real:'Dispara dos flechas a la vez.'}},
 {id:'congelador',arch:'shooter',n:'Congelador',role:'Control',unlock:2,craft:{tela:3,esencia:1,comida:4},train:[['tela',3],['esencia',1]],
  legend:'Lanza escarcha que daña y RALENTIZA a los enemigos de su fila. Ideal contra los veloces.',
  b:{hp:300,cost:175,cd:7.5,rate:1.5,dmg:18,slow:.5,slowT:3.5,k:'frost'},perk:{elite:'Ralentiza más y por más tiempo.',real:'Casi los detiene y daña más.'}},
 {id:'trampero',arch:'trap',n:'Trampero',role:'Trampa de suelo',unlock:3,craft:{madera:3,componentes:1,comida:2},train:[['madera',3],['componentes',1]],
  legend:'Pone una ratonera en el suelo: no bloquea el paso, pero daña a todo enemigo que la pise. Barata y constante.',
  b:{hp:500,cost:60,cd:12,rate:.6,dmg:22},perk:{elite:'La ratonera pega más fuerte.',real:'Pega mucho más y además ralentiza.'}},
 {id:'explosivo',arch:'bomb',n:'Explosivo',role:'Área (un uso)',unlock:4,craft:{componentes:2,madera:2,comida:3},train:[['componentes',2],['madera',2]],
  legend:'Explota casi al instante y arrasa todo en 3×3 casillas. Se usa una sola vez: guárdalo para una emergencia.',
  b:{hp:1,cost:150,cd:35,dmg:1800,radius:1.6,fuse:1},perk:{elite:'Explosión más grande.',real:'Explosión enorme y devastadora.'}},
 {id:'sanador',arch:'healer',n:'Sanador',role:'Apoyo',unlock:5,craft:{tela:3,semillas:4,esencia:1},train:[['tela',3],['semillas',3]],
  legend:'Cura a los ratones que tiene alrededor (3×3). Mantiene vivos a tus Guardianes.',
  b:{hp:400,cost:100,cd:10,rate:2,heal:35,radius:1.5},perk:{elite:'Cura más rápido.',real:'Cura muchísimo y en un área mayor (5×5).'}},
 {id:'alquimista',arch:'cloud',n:'Alquimista',role:'Niebla ácida',unlock:6,craft:{componentes:2,semillas:4,esencia:1},train:[['componentes',2],['semillas',3]],
  legend:'Suelta una niebla ácida de corto alcance que atraviesa armaduras y daña a TODOS los enemigos de su fila.',
  b:{hp:300,cost:125,cd:12,rate:1.3,dmg:22,range:4.5},perk:{elite:'Niebla más potente y más larga.',real:'Niebla letal de largo alcance.'}},
 {id:'catapulta',arch:'artillery',n:'Catapulta',role:'Artillería',unlock:8,craft:{componentes:4,madera:4,tela:2},train:[['componentes',3],['madera',3]],
  legend:'Lanza bolas de queso curado de gran daño que también golpean a las filas vecinas.',
  b:{hp:350,cost:250,cd:9,rate:3.4,dmg:110,splash:55},perk:{elite:'Golpe y salpicadura más fuertes.',real:'Bolas devastadoras con gran área.'}}
];
const REF_MOUSE={};REF_MICE.forEach(m=>REF_MOUSE[m.id]=m);
// Minijuegos que entregan los materiales que usa cada ratón (para mostrar "este juego mejora a…").
function refMiceFedBy(res){return REF_MICE.filter(m=>Object.keys(m.craft).includes(res)||m.train.some(t=>t[0]===res));}
function refTrainCost(id,L){const m=REF_MOUSE[id],c={};m.train.forEach(([r,a])=>c[r]=balTrainCost(a,L));return c;}   // coste de entrenar hasta el nivel L
// Estadísticas finales de una unidad de batalla. Cada ratón tiene un "arquetipo" (arch) que decide cómo actúa en el campo.
function refUnitStats(id,v,lv){const m=REF_MOUSE[id],b=Object.assign({},m.b),ti=refTier(v),vm=REF_VAR[v].m,lm=balStatMul(lv||1),A=m.arch||id;
 b.hp=Math.round(b.hp*vm*lm);if(b.dmg)b.dmg=Math.round(b.dmg*vm*lm);b.v=v;b.lv=lv||1;b.arch=A;b.ti=ti;
 const e=ti>=1,r=ti>=3;
 if(A==='collector'){b.amount=Math.round(m.b.amount*[1,1.5,1.75,2,2.6][ti]);b.rate=m.b.rate*[1,1,.93,.8,.68][ti];b.hp=Math.round(m.b.hp*vm*lm);b.tok=m.b.tok||'queso';}
 if(A==='melee'){if(r&&!b.thorns)b.thorns=Math.round(14*lm);if(b.thorns&&ti>=1)b.thorns=Math.round(b.thorns*vm*lm);}
 if(A==='wall'){if(b.thorns)b.thorns=Math.round(b.thorns*vm*lm);}
 if(A==='shooter'){b.shots=(m.b.shots||1)+(r&&!m.b.noMulti?1:0);if(b.slow)b.slow=Math.min(.85,b.slow+.07*ti);if(b.slowT)b.slowT=b.slowT+.7*ti;if(b.stun)b.stun=b.stun+.3*ti;}
 if(A==='trap'){if(r&&!b.slow)b.slow=.45;b.hp=Math.round(m.b.hp*Math.min(vm,1.5));}
 if(A==='bomb'){b.radius=m.b.radius+.3*ti;b.hp=1;}
 if(A==='healer'){b.heal=Math.round(m.b.heal*vm*lm);if(r)b.radius=m.b.radius+1;}
 if(A==='aura'){b.buff=m.b.buff*(1+.2*ti);b.hp=Math.round(m.b.hp*vm*lm);}
 if(A==='cloud'){b.range=m.b.range+.5*ti;}
 if(A==='artillery'){b.splash=Math.round(m.b.splash*vm*lm);}
 b.cost=Math.round(m.b.cost*REF_TIER_COST[ti]);b.cd=Math.max(2,Math.round(m.b.cd*REF_TIER_CD[ti]*REF_CD_MUL*10)/10);if(m.cost2)b.cost2={k:m.cost2.k,n:Math.ceil(m.cost2.n*REF_TIER_COST[ti])};
 return b;}

// ---------- Enemigos ----------
const REF_ENEMY={
 muneco:{n:'Muñeco de Trapo',hp:200,spd:.2,dps:80,desc:'El soldado básico de la Otra Madre.'},
 sombra:{n:'Sombra Corredora',hp:130,spd:.46,dps:70,desc:'Muy veloz. Ralentízala con escarcha.'},
 cono:{n:'Muñeco con Cono',hp:200,armor:280,spd:.2,dps:80,desc:'Su cono absorbe mucho daño.'},
 balde:{n:'Muñeco con Balde',hp:200,armor:850,spd:.18,dps:80,desc:'Muy blindado. La niebla ácida lo atraviesa.'},
 saltador:{n:'Gato Saltador',hp:300,spd:.38,dps:90,desc:'Salta por encima del primer ratón que encuentra.'},
 arana:{n:'Araña de Botones',hp:90,spd:.3,dps:55,desc:'Llegan en grupo. Usa daño de área.'},
 lanzador:{n:'Muñeco Lanzador',hp:220,spd:.17,dps:0,ranged:{range:4,dmg:36,rate:1.8},desc:'Lanza botones desde lejos a tus ratones.'},
 gigante:{n:'Gigante de Botones',hp:5500,spd:.1,dps:420,big:true,desc:'¡JEFE! Aplasta todo a su paso.'}};
const REF_ENEMY_UNLOCK=[['muneco',1],['sombra',2],['cono',3],['saltador',4],['arana',5],['balde',6],['lanzador',7]];
const REF_ZONES=['Jardín del Otro Mundo','Bosque de Botones','Palacio Rosa','Cavernas de Hilo','Reino de la Otra Madre'];
const REF_MAXLV=9999;   // la Defensa no tiene techo: los enemigos escalan por fórmula
function refZone(L){return REF_ZONES[Math.floor((L-1)/5)%REF_ZONES.length];}
const REF_CD_MUL=.45;   // recarga de cartas: casi a la mitad para poder cubrir las 8 filas a tiempo
function refLevelDef(L){
 const waves=L<=2?3:L<=12?4:5,boss=L%5===0,counts=[];
 for(let w=1;w<=waves;w++)counts.push(Math.min(110,Math.round((2+1.1*L+2.6*w)*1.2)));
 const bossN=boss?1:0,types=REF_ENEMY_UNLOCK.filter(e=>L>=e[1]).map(e=>e[0]);
 return{L,zone:refZone(L),waves,boss,bossN,counts,types:types.concat(boss?[refBossFor(L).id]:[]),total:counts.reduce((a,b)=>a+b,0)+bossN,
  start:Math.round(260+Math.min(140,7*L)),prep:Math.max(40,58-Math.floor(L/3)),gap:18,hpMul:balEnemyMul(L)*1.1,spdMul:Math.min(1.5,1+.012*(L-1)),eliteP:L>30?Math.min(.45,(L-30)*.02):0};}
function refLevelReward(L){const r={comida:6+Math.round(L*2)},alt=['semillas','madera','tela'][L%3];r[alt]=(r[alt]||0)+4+Math.floor(L*.7);
 if(L%4===0)r.componentes=1+Math.floor(L/8);if(L%3===0)r.esencia=1+Math.floor(L/12);return r;}
// Apuesta: recurso, cantidades por nivel de riesgo y multiplicador que se cobra al ganar todas las oleadas.
const REF_STAKE_RES=['comida','semillas','madera','tela','componentes','esencia'];
const REF_STAKE_AMT={comida:[5,15,30],semillas:[5,15,30],madera:[5,15,30],tela:[5,15,30],componentes:[2,6,12],esencia:[1,3,6]};
const REF_STAKE_MULT=[1.6,2.2,3.2];
const REF_STAKE_NAME=['Sin apuesta','Prudente','Valiente','Todo o nada'];

// ---------- Estado y guardado (v3) ----------
function refNewHac(){const plots=[];for(let i=0;i<REF_MAX_PLOTS;i++)plots.push({crop:null,t0:0});return{hall:1,own:1,plots,prod:{agua:1,semillas:1,comida:1,madera:1,tela:1}};}
function refNewBar(){return{lv:1,own:1,jobs:Array(REF_MAX_SLOTS).fill(null)};}
function refDefault(){
 return{v:3,res:{agua:4,semillas:3,madera:0,tela:0,comida:0,componentes:0,esencia:0},   // cuenta nueva: lo justo para sembrar la primera parcela
  mice:{recolector:{normal:1,elite:0,real:0},guardian:{normal:1,elite:0,real:0},arquero:{normal:1,elite:0,real:0}},
  train:{},deck:['recolector','guardian','arquero'],
  farm:{haciendas:[refNewHac()],cur:0,wellT:Date.now(),sel:'girasol',planted:0,harvested:0},
  bars:[refNewBar()],barCur:0,
  prog:{cleared:0,stars:{},wins:0,losses:0,best:{}},
  tree:{pts:0,claimed:0,streak:0,lastDay:'',pending:0,given:{},dewPts:0,dewDay:'',dewN:0,seen:0},
  xp:0,day:{d:'',got:{}},spd:{d:'',n:0},
  stake:{res:'comida',tier:0},tut:{},ledger:[]};}
let ref=refDefault();
function refKey(){return 'cor_refugio_v2_'+(profile?profile.id:'guest');}
function refDayKey(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function refMergeHac(h){const d=refNewHac();h=h||{};const o=Object.assign(d,h);o.prod=Object.assign(d.prod,h.prod||{});
 o.plots=d.plots.map((p,i)=>(h.plots&&h.plots[i])||p);o.hall=Math.max(1,Math.min(REF_MAXL,o.hall|0));o.own=Math.max(1,Math.min(REF_MAX_PLOTS,o.own|0));return o;}
function refMergeBar(b){const d=refNewBar();b=b||{};const o=Object.assign(d,b);o.jobs=d.jobs.map((j,i)=>(b.jobs&&b.jobs[i])||null);o.lv=Math.max(1,Math.min(REF_MAXL,o.lv|0));o.own=Math.max(1,Math.min(REF_MAX_SLOTS,o.own|0));return o;}
function refLoad(){
 let raw=null;try{raw=JSON.parse(localStorage.getItem(refKey())||'null');}catch(e){}
 const d=refDefault();
 if(raw&&(raw.v===2||raw.v===3)){
  ref=Object.assign(d,raw);ref.v=3;ref.res=Object.assign(d.res,raw.res||{});
  ref.prog=Object.assign(d.prog,raw.prog||{});ref.tree=Object.assign(d.tree,raw.tree||{});ref.stake=Object.assign(d.stake,raw.stake||{});
  ref.mice=raw.mice||d.mice;ref.train=raw.train||{};ref.deck=Array.isArray(raw.deck)?raw.deck:d.deck;ref.tut=raw.tut||{};ref.ledger=Array.isArray(raw.ledger)?raw.ledger:[];
  ref.day=Object.assign(d.day,raw.day||{});ref.spd=Object.assign(d.spd,raw.spd||{});ref.xp=Math.max(0,Number(raw.xp)||0);
  if(raw.v===2){ // migración v2.0 → v2.1: la granja pasa a haciendas (se conservan parcelas, cultivos y nivel); los entrenamientos se mantienen
   const lv=Math.max(1,Math.min(REF_MAXL,(raw.farm&&raw.farm.level)||1)),h=refNewHac();h.hall=lv;h.own=Math.min(REF_MAX_PLOTS,3+lv);
   ((raw.farm&&raw.farm.plots)||[]).forEach((p,i)=>{if(i<REF_MAX_PLOTS&&p)h.plots[i]=p;});
   ref.farm={haciendas:[h],cur:0,wellT:(raw.farm&&raw.farm.wellT)||Date.now(),sel:(raw.farm&&raw.farm.sel)||'girasol',planted:(raw.farm&&raw.farm.planted)||0,harvested:(raw.farm&&raw.farm.harvested)||0};
   ref.bars=[refNewBar()];ref.barCur=0;ref.tree.seen=0;}
  else{ref.farm=Object.assign(d.farm,raw.farm||{});ref.farm.haciendas=(raw.farm&&raw.farm.haciendas&&raw.farm.haciendas.length?raw.farm.haciendas:[null]).slice(0,REF_MAX_HAC).map(refMergeHac);
   ref.bars=(raw.bars&&raw.bars.length?raw.bars:[null]).slice(0,REF_MAX_BAR).map(refMergeBar);ref.barCur=Math.min(ref.bars.length-1,raw.barCur|0);}
  ref.farm.cur=Math.max(0,Math.min(ref.farm.haciendas.length-1,ref.farm.cur|0));
  Object.keys(ref.train).forEach(k=>{ref.train[k]=Math.max(1,Math.min(REF_MAXL,ref.train[k]|0));});}
 else{ref=d;ref.ledger=[{time:Date.now(),kind:'inicio',source:'Recursos iniciales',items:Object.assign({},ref.res)}];}
 refSave();refShownSync();}
let refDirty=0;
function refSave(){try{localStorage.setItem(refKey(),JSON.stringify(ref));}catch(e){}refDirty=Date.now();}
function refLedger(kind,source,items){const clean={};Object.entries(items||{}).forEach(([k,v])=>{const n=Math.floor(Number(v)||0);if(n)clean[k]=n;});if(!Object.keys(clean).length)return;
 ref.ledger.unshift({time:Date.now(),kind,source:String(source||'Actividad'),items:clean});ref.ledger=ref.ledger.slice(0,60);}
// ---------- Granja/almacén: niveles y topes ----------
function refHac(){return ref.farm.haciendas[ref.farm.cur];}
function refBar(){return ref.bars[ref.barCur];}
function refMaxHall(){return Math.max.apply(null,ref.farm.haciendas.map(h=>h.hall));}
function refMaxBarLv(){return Math.max.apply(null,ref.bars.map(b=>b.lv));}
function refTopLv(){return Math.max(refMaxHall(),refMaxBarLv());}
function refCap(r){return balStoreCap(r,refTopLv());}
// Añade recursos respetando el almacén. opts.capped aplica además el tope diario suave (minijuegos y Defensa).
function refAdd(items,source,kind,capped){const real={};let thr=false;refDayRoll();
 Object.entries(items||{}).forEach(([k,v])=>{if(!REF_RES_DEF[k]||!v)return;let amt=v;
  if(capped&&amt>0){const got=ref.day.got[k]||0,eff=Math.round(balDaily(got,amt));if(eff<amt)thr=true;ref.day.got[k]=got+amt;amt=eff;}
  const cap=refCap(k),before=ref.res[k]||0,after=Math.max(0,Math.min(cap,before+amt));ref.res[k]=after;real[k]=after-before;});
 refLedger(kind||'ganancia',source,real);real._throttled=thr;return real;}
function refDayRoll(){const d=refDayKey();if(ref.day.d!==d){ref.day={d,got:{}};}if(ref.spd.d!==d)ref.spd={d,n:0};}
function refCan(cost){return Object.entries(cost||{}).every(([k,v])=>(ref.res[k]||0)>=v);}
function refMissing(cost){return Object.entries(cost||{}).filter(([k,v])=>(ref.res[k]||0)<v).map(([k,v])=>({res:k,need:v,have:ref.res[k]||0}));}
function refSpend(cost,source){if(!refCan(cost))return false;const neg={};Object.entries(cost||{}).forEach(([k,v])=>{ref.res[k]-=v;neg[k]=-v;});refLedger('gasto',source,neg);return true;}
function refMissingText(cost){const m=refMissing(cost);return m.length?'Te faltan '+m.map(x=>(x.need-x.have)+' '+refRes(x.res)+' '+REF_RES_DEF[x.res].n).join(', ')+'.':'';}
// Costo que supera lo que cabe en el almacén (para avisar al jugador en vez de dejarlo atascado).
function refOverCap(cost){return Object.entries(cost||{}).find(([k,v])=>v>refCap(k));}
// ---------- Experiencia del jugador ----------
function refPlayer(){return balXpLevel(ref.xp||0);}
function refXp(n,why){if(!n)return;const before=refPlayer().lv;ref.xp=(ref.xp||0)+Math.round(n);const after=refPlayer().lv;
 if(after>before&&typeof say==='function')say('Gato Negro','⭐ ¡Subiste al nivel de jugador '+after+'! '+(after%4===1?'Ganas un espacio más en tu mazo de Defensa.':'Cada nivel suma un poco de queso inicial en la Defensa.'),4200);}
function refPlayerCheese(){return Math.min(60,3*(refPlayer().lv-1));}
// Ratones
function refOwned(id,v){return ref.mice[id]?ref.mice[id][v]||0:0;}
function refOwnedTotal(id){return REF_VARS.reduce((n,v)=>n+refOwned(id,v),0);}
// Copias "equivalentes": una Élite vale 3 Normales y una Real 9, así fusionar no te quita puestos en el campo.
function refCopiesW(id){return REF_VARS.reduce((n,v,i)=>n+REF_TIER_W[i]*refOwned(id,v),0);}
function refFieldCap(id){return balFieldCap(refCopiesW(id));}
function refBestVar(id){for(let i=REF_VARS.length-1;i>=0;i--)if(refOwned(id,REF_VARS[i]))return REF_VARS[i];return null;}
function refTrainLv(id){return Math.max(1,Math.min(REF_MAXL,ref.train[id]||1));}
function refMouseUnlocked(id){return ref.prog.cleared>=REF_MOUSE[id].unlock;}
function refGiveMouse(id,v,n){ref.mice[id]=ref.mice[id]||{normal:0,elite:0,maestro:0,real:0,legendario:0};ref.mice[id][v]=(ref.mice[id][v]||0)+(n||1);}
function refDeckSlots(){return Math.min(9,6+Math.floor((refPlayer().lv-1)/4));}
function refMouseCountText(){return REF_MICE.filter(m=>refOwnedTotal(m.id)>0).map(m=>refOwnedTotal(m.id)+'× '+m.n).join(' · ')||'Aún no tienes ratones';}

// ---------- Recompensa de minijuegos (por tramos de puntaje) ----------
let lastMiniReward=null;
function mouseRewardFromMinigame(game,points,difficulty){
 const score=Math.max(0,Math.floor(points||0));if(!score)return;
 const res=REF_MG[game]||'semillas',boost=typeof refTreeBoost==='function'?refTreeBoost():1,T=balTierOf(game,difficulty,score);
 const base=balRunReward(game,difficulty,score,boost);let got=0,thr=false,items={};
 if(base>0){const r=refAdd({[res]:base},'Minijuego: '+(GAMES[game]?GAMES[game].n:game),'ganancia',true);got=r[res]||0;thr=!!r._throttled;if(got>0)items[res]=got;}
 refXp(2+T.tier*3,'minijuego');refSave();
 lastMiniReward={game,res,amount:got,items,tier:T.tier,next:T.next,score,throttled:thr,full:got<=0&&base>0,show:true,t:Date.now()};
 if(typeof say==='function')say('Gato Negro',got>0?'¡Tramo '+T.tier+'/5! +'+refCostText(items)+' para tu Refugio.'+(thr?' (Hoy ya recogiste mucho de esto: rinde menos.)':''):(base>0?'Tu almacén o tu cosecha diaria de este material está llena. ¡Usa lo que tienes!':'Llega a '+T.next+' puntos para ganar tu primer material.'),3600);}
