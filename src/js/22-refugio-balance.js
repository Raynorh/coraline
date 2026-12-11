/* ================= REFUGIO v2.1 — BALANCE CENTRAL =================
   TODOS los números de la economía viven aquí (costos, tiempos, topes, recompensas). Este archivo es "puro":
   no usa el canvas ni el estado, así que tools/economy-sim.js puede cargarlo y simular jugadores.
   Idea: lo primero de cada mejora es barato (para demostrar que vale la pena); después todo crece de forma
   exponencial hasta el nivel 20, que equivale a un jugador con muchísimo tiempo jugando. */
const REF_MAXL=20;                          // nivel máximo de ayuntamiento, producciones, cuartel y entrenamientos
const REF_MAX_PLOTS=9,REF_MAX_HAC=3,REF_MAX_SLOTS=6,REF_MAX_BAR=3;
function bexp(base,g,n){return Math.ceil(base*Math.pow(g,Math.max(0,n)));}

// ---------- Granja ----------
const REF_CROP_BAL={ // sec = tiempo base de crecimiento (nivel 1); y = cosecha base
 girasol:{sec:240,y:4},quesera:{sec:420,y:5},arbolito:{sec:600,y:4},algodon:{sec:480,y:4}};
const REF_PROD_RES=['agua','semillas','comida','madera','tela'];   // materiales cuya producción se mejora
function balParcelCost(own){const n=own-1;return{madera:bexp(10,1.75,n),semillas:bexp(12,1.75,n),comida:bexp(8,1.75,n)};}   // comprar la parcela nº own+1
function balHallCost(L){return{madera:bexp(18,1.30,L-1),semillas:bexp(18,1.30,L-1),comida:bexp(14,1.30,L-1),tela:bexp(12,1.30,L-1)};}  // ayuntamiento L → L+1
function balProdCost(res,L){const g=1.28,n=L-1;
 const t={agua:{madera:bexp(10,g,n),semillas:bexp(6,g,n)},semillas:{semillas:bexp(10,g,n),madera:bexp(5,g,n)},comida:{comida:bexp(10,g,n),semillas:bexp(5,g,n)},
  madera:{madera:bexp(10,g,n),comida:bexp(5,g,n)},tela:{tela:bexp(10,g,n),semillas:bexp(5,g,n)}};return t[res];}
function balHacCost(count){const m=Math.pow(2.6,count-1);return{madera:Math.ceil(500*m),semillas:Math.ceil(500*m),comida:Math.ceil(400*m),tela:Math.ceil(300*m)};}  // comprar la hacienda nº count+1
function balGrowMs(base,prodLv){return base*1000*Math.max(.5,1-.025*(prodLv-1));}
function balYield(base,prodLv){return Math.max(1,Math.round(base*(1+.10*(prodLv-1))));}
function balWellMs(prodLv){return Math.round(60000/(1+.12*(prodLv-1)));}      // 1 💧 cada 60 s en nivel 1
function balWellCap(hall){return 8+2*hall;}

// ---------- Cuartel ----------
function balSlotCost(own){const n=own-1;return{comida:bexp(12,1.8,n),madera:bexp(10,1.8,n),tela:bexp(8,1.8,n)};}                // comprar el cupo nº own+1
function balBarCost(count){const m=Math.pow(2.6,count-1);return{comida:Math.ceil(450*m),madera:Math.ceil(400*m),tela:Math.ceil(350*m),componentes:Math.ceil(30*m)};}
function balBarLvCost(L){return{madera:bexp(20,1.30,L-1),tela:bexp(16,1.30,L-1),comida:bexp(14,1.30,L-1)};}                          // cuartel L → L+1
function balTrainCost(base,L){return Math.ceil(base*1.5*Math.pow(1.30,L-2));}                                                    // por componente de coste, entrenar hasta el nivel L (2..20)
function balTrainMs(L,barLv){return Math.round(90000*Math.pow(1.30,L-2)*Math.max(.5,1-.025*(barLv-1)));}
function balCraftMul(copiesW){return Math.pow(1.18,Math.min(12,Math.max(0,copiesW)));}                                         // reclutar otra copia sale un poco más caro
function balStatMul(lv){return 1+.10*(lv-1);}                                                                                  // +10 % de vida y daño por nivel
function balFieldCap(copiesW){return Math.min(12,3*Math.max(1,copiesW));}                                                       // cada copia = 3 puestos en el campo

// ---------- Acelerar ----------
const REF_SPEED_DAILY=8;
function balSpeed(remMs){if(remMs<=1000)return null;const cut=Math.min(remMs,Math.max(30000,Math.floor(remMs*.5)));return{cut,cost:1+Math.floor(cut/300000)};} // quita hasta el 50 % del tiempo restante; cuesta ✨

// ---------- Almacén y tope diario suave ----------
function balStoreCap(res,topLv){return res==='agua'?30+5*topLv:200+130*topLv;}
const REF_DAILY=[[90,1],[150,.5],[240,.2],[1e12,.05]];  // [acumulado diario por recurso, rendimiento]: 100 % hasta 90, 50 % hasta 150…
function balDaily(got,amount){let rem=amount,out=0,pos=got;for(const [lim,rate] of REF_DAILY){if(rem<=0)break;const room=Math.max(0,lim-pos);if(room<=0)continue;const take=Math.min(room,rem);out+=take*rate;rem-=take;pos+=take;}return out;}

// ---------- Minijuegos: recompensa por tramos de puntaje ----------
const REF_MG_REFSCORE={blocks:4000,fruit:1500,snake:300,tetris:4000,bubble:4000,kong:6000,runner:1500,runner3d:1500};
const REF_TIER_F=[.3,.6,1,1.8,3];        // fracciones del puntaje de referencia
const REF_TIER_R=[2,4,7,11,16];          // recompensa base de cada tramo (Medio)
const REF_DIFF_R={facil:.6,normal:1,dificil:1.3,experto:1.6};   // multiplicador de recompensa
const REF_DIFF_T={facil:.7,normal:1,dificil:1.15,experto:1.3};  // multiplicador de puntaje exigido
function balTiers(game,diff){const rs=REF_MG_REFSCORE[game]||3000,tm=REF_DIFF_T[diff]||1;return REF_TIER_F.map(f=>Math.round(rs*f*tm/10)*10);}
function balTierOf(game,diff,score){const t=balTiers(game,diff);let k=0;t.forEach((v,i)=>{if(score>=v)k=i+1;});return{tier:k,thr:t,next:k<t.length?t[k]:null};}
function balRunReward(game,diff,score,boost){const k=balTierOf(game,diff,score).tier;if(!k)return 0;return Math.max(1,Math.round(REF_TIER_R[k-1]*(REF_DIFF_R[diff]||1)*(boost||1)));}

// ---------- Experiencia del jugador ----------
function balXpNeed(n){return Math.round(50*n*(1+.15*n));}   // XP para pasar del nivel n al n+1
function balXpLevel(xp){let n=1,s=0;while(n<60&&xp>=s+balXpNeed(n)){s+=balXpNeed(n);n++;}return{lv:n,into:xp-s,need:balXpNeed(n)};}

// ---------- Defensa ----------
function balEnemyMul(L){return L<=30?1+.06*(L-1):(1+.06*29)*Math.pow(1.045,L-30);}   // vida de enemigos: sin techo
function balLossPct(L){return Math.min(.15,.04+.002*L);}                               // % de recursos que se pierde al ser derrotado
function balLossCap(L){return 10+4*L;}                                                // tope por recurso perdido
function balReplayMul(first){return first?1:.5;}                                       // repetir un nivel ya superado paga la mitad

// ---------- Árbol del Mundo ----------
const REF_TREE_BAR=400;                    // puntos para llenar una barra (si no hay datos de jugadores activos)
const REF_TREE_DEW=12;                     // cada 12 puntos aportados devuelven un "rocío" personal inmediato
const REF_TREE_DEW_DAILY=12;               // rocíos máximos al día
function balTreeMult(fills){return Math.min(5,1+.5*fills);}                            // multiplicador de recompensas según barras llenadas
function balTreeBar(active){return Math.max(150,Math.min(2000,active?60*active:REF_TREE_BAR));}
