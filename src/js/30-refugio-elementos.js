/* ================= MODO ELEMENTAL DE LA DEFENSA =================
   Runas de elemento: se fabrican con 🔮 esencia + un material y se ponen a un TIPO de ratón (todas sus copias).
   Fuego, Agua, Hielo y Rayo cambian lo que hace cada arquetipo y reaccionan entre sí. Solo en modo Elemental. */
const REF_ELEM={
 fuego:{n:'Fuego',ico:'🔥',col:'#ff7a3a',k:'fire',mat:'madera',matN:25,d:'Quema 3 s. Si el enemigo está mojado, solo lo seca (vapor).'},
 agua:{n:'Agua',ico:'💧',col:'#5fc8ff',k:'bubble',mat:'agua',matN:30,d:'Moja 4 s y empuja un poco. Apaga el fuego.'},
 hielo:{n:'Hielo',ico:'❄️',col:'#aeeaff',k:'frost',mat:'semillas',matN:25,d:'Ralentiza. Si está mojado: ¡congelado 1,2 s!'},
 rayo:{n:'Rayo',ico:'⚡',col:'#ffe14d',k:'beam',mat:'componentes',matN:15,d:'Salta a otro enemigo. Si está mojado: ¡descarga +40%!'}};
const REF_ELEM_KEYS=['fuego','agua','hielo','rayo'],REF_RUNE_MAX=8,REF_RUNE_COST=1.2;// +20% de queso por colocación
// Ajustes de balance (los toca la simulación tools/element-sim.js)
const ELT={burn:.2,burnT:3,wet:4,knock:.08,knockMax:1.2,slow:.35,slowT:2.5,freeze:1.2,chain:.25,chainR:1.8,wetBonus:.4,shock:.5,agua:1.1,hielo:1.05,fuego:1,rayo:1,bossFire:.18,bossIce:.25,bossShock:.2,wall:.03,wallEvery:2,heal:1.3,aura:1.2,prod:1.12};
// Efecto del clima sobre cada elemento (solo en modo Elemental)
const WX_ELEM={lluvia:{agua:1.15,rayo:1.1,fuego:.85},tormenta:{rayo:1.2,agua:1.08,fuego:.85},nieve:{hielo:1.2,fuego:.88,agua:.96},sol:{fuego:1.15,hielo:.85,agua:.92},hojas:{fuego:1.08},granizo:{hielo:1.12},niebla:{rayo:.92}};
function wxElemMul(kind,el){return (WX_ELEM[kind]&&WX_ELEM[kind][el])||1;}
function refRunes(){if(!ref.runes)ref.runes={fuego:0,agua:0,hielo:0,rayo:0};if(!ref.runeOn)ref.runeOn={};return ref.runes;}
function refRuneTotal(){const r=refRunes();return REF_ELEM_KEYS.reduce((n,k)=>n+(r[k]||0),0);}
function refRuneUsed(el){refRunes();return Object.values(ref.runeOn).filter(v=>v===el).length;}
function refRuneFree(el){return (refRunes()[el]||0)-refRuneUsed(el);}
function refRuneCost(el){const n=refRuneTotal(),E=REF_ELEM[el];return {esencia:Math.round(4*Math.pow(1.5,n)),[E.mat]:E.matN*(n+1)};}
function refRuneCraft(el){const n=refRuneTotal();if(n>=REF_RUNE_MAX){refMsg('Ya tienes el máximo de runas ('+REF_RUNE_MAX+').','#ffd166');return;}
 const c=refRuneCost(el);if(!refCan(c)){refMsg('Te faltan recursos para la runa: '+refCostText(c),'#ff9eae');return;}
 refSpend(c,'Runa de '+REF_ELEM[el].n);refRunes()[el]++;refSave();refMsg('¡Runa de '+REF_ELEM[el].n+' creada!','#8fe9c9');}
// Ciclo de runas de un tipo de ratón: ninguna → fuego → agua → hielo → rayo → ninguna (solo las que tengas libres o ya puestas)
function refRuneCycle(id){refRunes();const cur=ref.runeOn[id]||null,opts=[null].concat(REF_ELEM_KEYS.filter(e=>e===cur||refRuneFree(e)>0));
 if(opts.length===1){refMsg('No tienes runas libres. Fabrícalas en 🔮 Runas (pantalla de nivel).','#ffd166');return;}
 const nx=opts[(opts.indexOf(cur)+1)%opts.length];if(nx)ref.runeOn[id]=nx;else delete ref.runeOn[id];refSave();}
function refRuneFor(id){refRunes();const e=ref.runeOn[id];return e&&(ref.runes[e]||0)>0?e:null;}
function defProg(){if(def.mode==='elemental'){if(!ref.progE)ref.progE={cleared:0,stars:{},wins:0,losses:0};return ref.progE;}return ref.prog;}
// ---- Efectos (en batalla) ----
function btElemFx(e,txt_,col){fxText(bgx(0)+(e.x+.35)*BG.cw,bgy(e.row)+6,txt_,col);}
// Aplica el elemento a un enemigo. dmg = daño del golpe; rate = cadencia del atacante (para que el efecto valga lo mismo en lentos y rápidos)
function btElemHit(e,el,dmg,rate,mulW){if(!e||e.hp<=0||!bt||!bt.el)return;const R=REF_ENEMY[e.type]||{},big=!!R.big,sh=!!e.shared;rate=Math.max(.4,rate||1.2);mulW=mulW||1;const dps=dmg/rate;
 if(el==='fuego'){if(!sh&&e.wetT>0){e.wetT=0;btElemFx(e,'¡Vapor!','#dfe9f2');return;}
  if(sh){dmgEnemy(e,dmg*ELT.bossFire,true);return;}e.burnT=ELT.burnT;e.burnD=Math.max(e.burnD||0,dps*ELT.burn*mulW);e.burnEl=1;}
 else if(el==='agua'){if(sh)return;e.wetT=ELT.wet;if(e.burnT>0){e.burnT=0;btElemFx(e,'¡Apagado!','#9fe4ff');}
  if(!big&&(e.kbT||0)<=0&&(e.kbTot||0)<ELT.knockMax&&e.x<BG.cols-.3){e.x+=ELT.knock;e.kbTot=(e.kbTot||0)+ELT.knock;e.kbT=1;}}
 else if(el==='hielo'){if(sh){btSlow(e,ELT.bossIce,2);return;}
  if(e.burnT>0){e.burnT=0;btElemFx(e,'¡Enfriado!','#cfeaff');}
  if(e.wetT>0){e.wetT=0;if(big)btSlow(e,.55,2);else{e.stunT=Math.max(e.stunT||0,ELT.freeze);e.frz=ELT.freeze;}btElemFx(e,'¡Congelado!','#aeeaff');}
  else btSlow(e,ELT.slow,ELT.slowT);}
 else if(el==='rayo'){const wet=!sh&&e.wetT>0;
  if(sh){dmgEnemy(e,dmg*ELT.bossShock,true);}
  else if(wet){e.wetT=0;dmgEnemy(e,dmg*ELT.wetBonus*mulW,true);if(!big)e.stunT=Math.max(e.stunT||0,ELT.shock);btElemFx(e,'¡Descarga!','#ffe14d');}
  const near=bt.enemies.filter(o=>o!==e&&!o.shared&&o.hp>0&&Math.abs(o.row-e.row)<=1&&Math.abs(o.x-e.x)<=ELT.chainR).sort((a,b)=>Math.abs(a.x-e.x)-Math.abs(b.x-e.x))[0];
  if(near){dmgEnemy(near,dmg*ELT.chain,true);bt.vis.push({k:'arc',x1:e.x,r1:e.row,x2:near.x,r2:near.row,life:.18,max:.18});}}}
// Pulsos de elemento de los ratones que no disparan (muros) y bonificaciones pasivas
function btElemTick(u,dt){if(!bt.el||!u.elem)return;
 if(u.arch==='wall'){u.et=(u.et||0)-dt;if(u.et<=0){const near=btEnemiesInRow(u.row).filter(e=>e.x<=u.col+1.3&&e.x>u.col+.1);
  if(near.length){u.et=ELT.wallEvery;near.forEach(e=>{const d=u.st.hp*ELT.wall;dmgEnemy(e,d,true);btElemHit(e,u.elem,d*3,ELT.wallEvery*1.5);});const px=bgx(u.col)+BG.cw/2,py=bgy(u.row)+BG.ch/2;fxRing(px,py,REF_ELEM[u.elem].col,30);}else u.et=.3;}}}
function wxElemU(u){return bt.el&&u.elem?wxElemMul(bt.wx,u.elem)*(ELT[u.elem]||1):1;}
function btWxElemText(kind){const t=WX_ELEM[kind];if(!t)return'';return 'Elementos: '+Object.entries(t).map(([e,m])=>REF_ELEM[e].ico+(m>1?'+':'−')+Math.round(Math.abs(m-1)*100)+'%').join(' ')+'.';}
// ---- Pantalla de runas ----
function drawDefRunes(){const n=refRuneTotal();
 txt('🔮 RUNAS DE ELEMENTO',240,122,'900 16px Quicksand,sans-serif','#ffd166');
 rWrap('Una runa se pone a un TIPO de ratón (en "Preparar defensa", toca el círculo de su carta). Cambia cómo ataca y cuesta +20% de queso. Tienes '+n+' de '+REF_RUNE_MAX+' runas posibles.',240,144,444,14,'600 11px Quicksand,sans-serif','#e9ddf7','center',3);
 REF_ELEM_KEYS.forEach((el,i)=>{const E=REF_ELEM[el],y=190+i*82,c=refRuneCost(el),can=refCan(c)&&n<REF_RUNE_MAX;
  rPanel(8,y,464,76,{fill:'rgba(24,11,42,.95)',stroke:E.col,lw:1.8,r:12});
  txt(E.ico,38,y+34,'30px sans-serif','#fff');txt(E.n,38,y+62,'900 11px Quicksand,sans-serif',E.col);
  rWrap(E.d,200,y+22,230,13,'700 10.5px Quicksand,sans-serif','#fff','center',3);
  txtS('Tienes '+(refRunes()[el]||0)+' · libres '+refRuneFree(el),200,y+66,'800 10px Quicksand,sans-serif','#8fe9c9');
  rBtn(344,y+8,120,60,'Crear','rf:rcraft:'+el,{fs:12,off:!can,note:n>=REF_RUNE_MAX?'Ya tienes el máximo de runas.':'Te faltan recursos: '+refCostText(c),sub:refCostText(c),subCol:'#ffd166',col:E.col});
  rHit(344,y+8,120,60,'rf:tip:'+(c.esencia>(ref.res.esencia||0)?'esencia':Object.keys(c).find(k=>k!=='esencia')),1);});
 rPanel(8,520,464,92,{});txt('CÓMO ATACAN CON ELEMENTO',240,538,'900 11px Quicksand,sans-serif','#ffd166');
 ['Tiradores y artillería: su disparo lleva el elemento.','Cuerpo a cuerpo y nubes: cada golpe lo aplica.','Muros: pulso al tocarlos · Trampas y bombas: al activarse.','Curanderos y auras: +30% / +20% · Recolectores: +12% queso.'].forEach((s,i)=>txt(s,240,556+i*14,'600 10.5px Quicksand,sans-serif','#e9ddf7'));
 txt('Reacciones: 💧+⚡ descarga · 💧+❄️ congelado · 💧+🔥 vapor · 🔥+❄️ se cancelan',240,630,'700 10.5px Quicksand,sans-serif','#ffe38f');
 rBtn(16,646,200,38,'← Volver','rf:rback',{fs:13,r:12});rBtn(264,646,200,38,'❓ ¿Cómo funcionan?','rf:eg',{fs:13,r:12,col:'#ffd166'});
 if(refToast){const a=Math.min(1,refToast.life/30);ctx.globalAlpha=a;rPanel(12,690,456,40,{fill:'rgba(12,5,22,.96)',stroke:refToast.col});rWrap(refToast.t,240,707,436,14,'700 11.5px Quicksand,sans-serif',refToast.col,'center',2);ctx.globalAlpha=1;}}

// ---- Guía paso a paso ----
let elGuide=null;
const EL_GUIDE=[
 ['1 · Consigue una runa','Entra en 🔮 Runas y toca «Crear» en el elemento que quieras (🔥 💧 ❄️ ⚡). Cuesta esencia ✨ + un material. Es una compra única: la runa queda en tu colección.','🔮'],
 ['2 · Ponla a un ratón','En «Preparar defensa», cada carta tiene un circulito 🔮 abajo a la derecha. Tócalo y va pasando por tus runas libres. Una runa por TIPO de ratón (todos sus ejemplares la usan).','👆'],
 ['3 · Juega y mira el efecto','Ese ratón ahora ataca con el elemento: un arquero con 🔥 lanza flechas incendiarias, uno con ❄️ ralentiza, con ⚡ salta entre enemigos. Cuesta +20% de queso.','🏹🔥'],
 ['4 · Combina para reaccionar','Si un enemigo está 💧 mojado y lo golpea ⚡ recibe descarga; con ❄️ se congela; con 🔥 sale vapor. 🔥 y ❄️ se anulan entre sí. Mezcla elementos en distintas filas.','💧⚡'],
 ['5 · Vigila el clima','Arriba en batalla ves el clima. Lluvia refuerza 💧 y ⚡, nieve refuerza ❄️, sol refuerza 🔥. Elige tus runas según el clima del nivel.','🌧️']];
function drawElGuide(){const g=EL_GUIDE[elGuide];if(!g){elGuide=null;return;}
 rHit(0,0,W,H,'rf:none',30);ctx.fillStyle='rgba(5,2,12,.86)';ctx.fillRect(0,0,W,H);
 rPanel(24,170,432,380,{fill:'rgba(26,12,46,.99)',stroke:'#c8a2ff',lw:2.5,r:18});
 txt('¿CÓMO FUNCIONAN LOS ELEMENTOS?',240,204,'900 13px Quicksand,sans-serif','#b79cd6');
 txt(g[2],240,262,'48px sans-serif','#fff');
 txt(g[0],240,312,'900 18px Quicksand,sans-serif','#ffd166');
 rWrap(g[1],240,344,380,19,'600 13.5px Quicksand,sans-serif','#fff','center',7);
 for(let i=0;i<EL_GUIDE.length;i++){ctx.fillStyle=i===elGuide?'#ffd166':'#4a3270';ctx.beginPath();ctx.arc(240+(i-2)*16,486,4,0,7);ctx.fill();}
 const last=elGuide===EL_GUIDE.length-1;
 if(elGuide>0)rBtn(40,502,110,38,'◀ Atrás','rf:egp',{p:31,fs:13});
 rBtn(165,502,150,38,last?'¡Listo!':'Siguiente ▶','rf:egn',{p:31,fs:14,col:'#06d6a0'});
 rBtn(330,502,110,38,'Cerrar','rf:egx',{p:31,fs:13});}
