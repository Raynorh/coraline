/* ================= MODO BLOQUES (inspirado en Block Blast) ================= */
const BC=8,BS=43,BX=68,BY=105,B_TRAY_Y=544,B_TRAY_H=124,B_PILL_Y=480;
// Cada pieza existe en TODAS sus orientaciones (arriba, derecha, abajo, izquierda). Se generan girando 90° y
// descartando duplicados: una línea tiene 2 (horizontal/vertical), la T y la L tienen 4, el cuadrado 1.
function bRotate(cells){return cells.map(([x,y])=>[-y,x]);}
function bNorm(cells){const mx=Math.min(...cells.map(c=>c[0])),my=Math.min(...cells.map(c=>c[1]));return cells.map(([x,y])=>[x-mx,y-my]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);}
function bOrientations(base){const out=[],seen=new Set();let c=base;for(let i=0;i<4;i++){const n=bNorm(c),k=JSON.stringify(n);if(!seen.has(k)){seen.add(k);out.push(n);}c=bRotate(c);}return out;}
// [nombre, celdas base, peso por dificultad (fácil→experto), peso con presión alta]. El peso de la familia se reparte entre sus orientaciones.
const B_FAMILIES=[
 ['punto',[[0,0]],[7,5,3,2],1],
 ['domino',[[0,0],[1,0]],[6,5,3,3],1.5],
 ['linea3',[[0,0],[1,0],[2,0]],[9,8,6,6],2],
 ['esquina',[[0,0],[0,1],[1,1]],[6,6,6,5],2.5],
 ['cuadrado',[[0,0],[1,0],[0,1],[1,1]],[4,3,3,2],2.5],
 ['linea4',[[0,0],[1,0],[2,0],[3,0]],[4,4,4,4],3],
 ['T',[[0,0],[1,0],[2,0],[1,1]],[8,6,6,6],3],
 ['L',[[0,0],[0,1],[0,2],[1,2]],[5,5,5,4],3],
 ['J',[[1,0],[1,1],[1,2],[0,2]],[5,5,5,4],3],
 ['S',[[1,0],[2,0],[0,1],[1,1]],[2,2,3,3],3],
 ['Z',[[0,0],[1,0],[1,1],[2,1]],[2,2,3,3],3],
 ['rect',[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]],[2,2,2,2],4],
 ['P',[[0,0],[1,0],[0,1],[1,1],[0,2]],[3,2,2,2],4],
 ['esquinaG',[[0,0],[1,0],[2,0],[0,1],[0,2]],[2,2,2,2],4],
 ['U',[[0,0],[1,0],[2,0],[0,1],[2,1]],[1,1,2,2],4],
 ['linea5',[[0,0],[1,0],[2,0],[3,0],[4,0]],[2,2,2,2],5],
 ['cuadrado3',[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]],[.4,.6,.8,1],5]
];
const BSHAPES=[],B_SHAPE_META=[],B_EASY=[[],[],[],[]],B_HARD=[];
B_FAMILIES.forEach(([name,cells,easy,hard])=>{const rots=bOrientations(cells);rots.forEach((r,ri)=>{BSHAPES.push(r);B_SHAPE_META.push({fam:name,rot:ri,n:rots.length});for(let d=0;d<4;d++)B_EASY[d].push(easy[d]/rots.length);B_HARD.push(hard/rots.length);});});
let bgrid=[],bpieces=[],bselected=-1,bscore=0,bturn=0,bRescueUsed=false,bcombo=0,bBestCombo=0,bNoClear=0,bdragging=false,bdragMoved=false,bdragStart=null,bpreview=null;
const bPops=[];
let bTime=0,bBest=0,bHints=1,bSwaps=1,bShapeJokers=1,bHintTarget=null,bPressure=0,bPressureMsg=false,bSkin=0,bJokerPicker=false;
// Mejor puntaje previo de este perfil en Bloques (para el reto "a punto de superar el récord").
function bBestScore(){try{const list=JSON.parse(localStorage.getItem('coraline_scores_v2')||'[]');return list.filter(v=>v&&v.mode==='Bloques'&&(!profile||v.profileId===profile.id)).reduce((m,v)=>Math.max(m,Number(v.score)||0),0);}catch(e){return 0;}}
const B_START=[0,0,8,6];// bloque inicial: Experto tiene menos clutter que Difícil para mantener apertura estratégica
function bNew(){bRevives=0;bgrid=Array.from({length:BC},()=>Array(BC).fill(-1));for(let k=0;k<B_START[dIdx()];k++){let t=0,x,y;do{x=ri(BC);y=ri(BC);t++;}while(t<40&&bgrid[y][x]!==-1);bgrid[y][x]=ri(7);}bselected=-1;bscore=0;bturn=0;bRescueUsed=false;bcombo=0;bBestCombo=0;bNoClear=0;bdragging=false;bdragMoved=false;bdragStart=null;bpreview=null;bPops.length=0;
 bTime=0;bBest=bBestScore();bHints=1;bSwaps=1;bShapeJokers=1;bHintTarget=null;bPressure=0;bPressureMsg=false;bJokerPicker=false;bSkinStart();
 score=0;rescued=0;stone=0;armed=false;proj=null;falling=[];parts=[];floats=[];jumpers=[];clearTimeout(endTimer);endTimer=null;bpieces=bDeal();
 say('Coraline',bBest>0?'Tu récord es '+bBest.toLocaleString('es-CL')+'. ¡Vamos a superarlo!':'Arrastra los botones al tablero. Completa líneas y encadena combos.',3600);}
// ---------- Dificultad dinámica ----------
// La presión sube con el tiempo de juego (desde 1 min) y al acercarse al récord personal.
function bUpdatePressure(){// Dificultad de las piezas: sube al acercarte a TU récord y se queda arriba si lo superas (bBest es el récord al empezar la partida).
 const timeP=clamp01((bTime/1000-90)/300)*.6,recP=bBest>0?clamp01((bscore-.5*bBest)/(.5*bBest)):clamp01(bscore/9000)*.7;
 bPressure=Math.max(timeP,recP);
 if(bPressure>.5&&!bPressureMsg){bPressureMsg=true;say('Gato Negro',bBest>0&&bscore>=bBest?'¡Récord superado! Desde aquí las piezas ya no te regalan nada…':'Te acercas a tu récord… las piezas se ponen más exigentes.',3200);}}
function bNormalizeCells(cells){const mx=Math.min(...cells.map(c=>c[0])),my=Math.min(...cells.map(c=>c[1]));return cells.map(([x,y])=>[x-mx,y-my]);}
function bPiece(){const base=B_EASY[dIdx()],hard=B_HARD.map(v=>v*(dIdx()===0?.65:dIdx()===1?.85:dIdx()===2?1:1.08)),w=base.map((v,i)=>v*(1-bPressure)+hard[i]*bPressure);
 let roll=Math.random()*w.reduce((a,b)=>a+b,0),idx=0;for(;idx<w.length-1;idx++){roll-=w[idx];if(roll<=0)break;}
 return{cells:bNormalizeCells(BSHAPES[idx]),color:ri(7)};}
function bCanOn(g,piece,x,y){return piece.cells.every(([dx,dy])=>x+dx>=0&&x+dx<BC&&y+dy>=0&&y+dy<BC&&g[y+dy][x+dx]===-1);}
function bHasMoveOn(g,p){if(!p)return false;for(let y=0;y<BC;y++)for(let x=0;x<BC;x++)if(bCanOn(g,p,x,y))return true;return false;}
function bFullLines(g){const rows=[],cols=[];for(let r=0;r<BC;r++)if(g[r].every(v=>v!==-1))rows.push(r);for(let c=0;c<BC;c++)if(g.every(row=>row[c]!==-1))cols.push(c);return{rows,cols};}
function bApply(g,p,x,y){const h=g.map(r=>r.slice());p.cells.forEach(([dx,dy])=>h[y+dy][x+dx]=p.color);const {rows,cols}=bFullLines(h);rows.forEach(r=>{for(let c=0;c<BC;c++)h[r][c]=-1;});cols.forEach(c=>{for(let r=0;r<BC;r++)h[r][c]=-1;});return h;}
// ¿Se pueden colocar las tres piezas (en algún orden)? Garantiza que una mano difícil nunca sea imposible.
function bSolvable(deal){let nodes=0,exhausted=false;
 function dfs(g,rem){if(exhausted)return false;if(!rem.length)return true;if(++nodes>12000){exhausted=true;return false;}
  for(let i=0;i<rem.length&&!exhausted;i++){const p=rem[i],rest=rem.filter((_,j)=>j!==i);
   for(let y=0;y<BC&&!exhausted;y++)for(let x=0;x<BC&&!exhausted;x++){if(!bCanOn(g,p,x,y))continue;if(dfs(bApply(g,p,x,y),rest))return true;}}
  return false;}
 return dfs(bgrid,deal);}
function bTightness(deal){let n=0;deal.forEach(p=>{for(let y=0;y<BC;y++)for(let x=0;x<BC;x++)if(bCanOn(bgrid,p,x,y))n++;});return n;}
// ---------- Repartidor inteligente ----------
// Un "hueco muerto" es una casilla vacía en una región tan pequeña que casi nada la rellena. El repartidor prueba
// manos candidatas y se queda con una que se pueda colocar COMPLETA sin crear huecos nuevos (en todas las dificultades;
// Difícil/Experto toleran algo más). Si ninguna cumple tras muchos intentos, usa la mejor que encontró.
function bHoleScore(g){const seen=new Uint8Array(BC*BC);let pen=0;
 for(let y=0;y<BC;y++)for(let x=0;x<BC;x++){if(g[y][x]!==-1||seen[y*BC+x])continue;
  let n=0;const st=[[x,y]];seen[y*BC+x]=1;
  while(st.length){const [cx,cy]=st.pop();n++;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{const X=cx+a,Y=cy+b;if(X<0||X>=BC||Y<0||Y>=BC||g[Y][X]!==-1||seen[Y*BC+X])return;seen[Y*BC+X]=1;st.push([X,Y]);});}
  pen+=n===1?3:n===2?1.5:n===3?.5:0;}
 return pen;}
function bApplyInfo(g,p,x,y){const h=g.map(r=>r.slice());p.cells.forEach(([dx,dy])=>h[y+dy][x+dx]=p.color);const {rows,cols}=bFullLines(h);rows.forEach(r=>{for(let c=0;c<BC;c++)h[r][c]=-1;});cols.forEach(c=>{for(let r=0;r<BC;r++)h[r][c]=-1;});return{g:h,lines:rows.length+cols.length};}
// Busca (con haz de K mejores colocaciones por pieza) la secuencia que deja menos huecos muertos. Devuelve {pen,val,first}.
function bPlan(pieces,K){K=K||3;const items=[];pieces.forEach((p,i)=>{if(p)items.push({p,i});});
 let best={pen:Infinity,val:Infinity,first:null};if(!items.length)return best;
 function rec(g,rem,first,lines){
  if(!rem.length){const pen=bHoleScore(g),val=pen-.35*lines;if(val<best.val)best={pen,val,first};return;}
  rem.forEach(it=>{const rest=rem.filter(o=>o!==it),cand=[];
   for(let y=0;y<BC;y++)for(let x=0;x<BC;x++){if(!bCanOn(g,it.p,x,y))continue;const r=bApplyInfo(g,it.p,x,y);cand.push({g:r.g,lines:r.lines,s:bHoleScore(r.g)-.35*r.lines,x,y});}
   cand.sort((a,b)=>a.s-b.s);
   cand.slice(0,K).forEach(c=>rec(c.g,rest,first||{i:it.i,x:c.x,y:c.y},lines+c.lines));});}
 rec(bgrid,items,null,0);return best;}
const B_HOLE_ALLOW=[0,0,.5,1.5];
// Reparto de 3 piezas: se generan varios repartos válidos y se ordenan por lo "cómodos" que son (cuánto encajan sin dejar huecos).
// Con poca presión eliges de los más cómodos; con mucha presión, de los más duros que aún tienen solución. Nunca es injusto (siempre resoluble).
function bDeal(){bUpdatePressure();bSkinCheck();const base=bHoleScore(bgrid),cands=[],t0=performance.now();
 for(let tries=0;tries<16&&(tries<5||performance.now()-t0<22);tries++){const deal=[bPiece(),bPiece(),bPiece()];if(!deal.every(p=>bHasMoveOn(bgrid,p)))continue;
  let pen=bPlan(deal,3).pen;if(pen===Infinity){if(!bSolvable(deal))continue;pen=base+60;}
  cands.push({deal,pen});}
 if(cands.length){cands.sort((x,y)=>x.pen-y.pen);const n=cands.length,hard=Math.min(.92,bPressure*1.05);
  const i=Math.min(n-1,Math.round(hard*(n-1)+(Math.random()-.5)*Math.min(2,n*.15)));return cands[Math.max(0,i)].deal;}
 // Respaldo: el DFS intenta comprobar tres piezas unitarias. Si el tablero está demasiado apretado, no se afirma que el trato sea solvable.
 const singles=[0,1,2].map(()=>({cells:[[0,0]],color:ri(7)}));if(bSolvable(singles))return singles;if(bgrid.some(row=>row.some(v=>v===-1)))return [singles[0],null,null];
 return [bPiece(),bPiece(),bPiece()];}
function bCan(piece,x,y){return bCanOn(bgrid,piece,x,y);}
function bHasMove(p){return bHasMoveOn(bgrid,p);}
function bPlace(piece,x,y){
 if(!piece||bselected<0||!bCan(piece,x,y))return false;
 piece.cells.forEach(([dx,dy])=>bgrid[y+dy][x+dx]=piece.color);
 const placed=piece.cells.length*10;bscore+=placed;floats.push({x:240,y:430,txt:'+'+placed,c:'#b8f7e2',life:48});
 const {rows,cols}=bFullLines(bgrid),lines=rows.length+cols.length;
 const clear=new Set();rows.forEach(r=>{for(let c=0;c<BC;c++)clear.add(r*BC+c);});cols.forEach(c=>{for(let r=0;r<BC;r++)clear.add(r*BC+c);});
 if(clear.size){
  // Combo encadenado: la racha sobrevive hasta 2 jugadas sin limpiar; el multiplicador llega a x8.
  bcombo++;bNoClear=0;bBestCombo=Math.max(bBestCombo,bcombo);
  // Multiplicador = líneas rotas a la vez + racha acumulada (rompes 5 de golpe → x5; si además vienes en racha, suma más). Tope x10.
  const multiplier=Math.min(10,lines+bcombo-1),base=clear.size*20,multiBonus=lines>1?150*(lines-1):0,comboBonus=100*bcombo;
  const gained=(base+multiBonus)*multiplier+comboBonus;bscore+=gained;
  clear.forEach(k=>bgrid[Math.floor(k/BC)][k%BC]=-1);
  if(multiplier>=3)bSkinChange('¡COMBO x'+multiplier+'! NUEVO DISEÑO','#ffd166');
  const LN=['','','DOBLE','TRIPLE','CUÁDRUPLE','QUÍNTUPLE','SÉXTUPLE','¡LEYENDA!','¡LEYENDA!','¡LEYENDA!','¡LEYENDA!','¡LEYENDA!','¡LEYENDA!','¡LEYENDA!','¡LEYENDA!','¡LEYENDA!','¡LEYENDA!'];
  bPops.push({big:multiplier>1?'COMBO x'+multiplier:'¡LÍNEA!',sub:(lines>1?LN[Math.min(lines,16)]+' · '+lines+' líneas · ':'')+(bcombo>1?'racha '+bcombo+' · ':'')+'+'+gained.toLocaleString('es-CL'),life:84,max:84,hot:multiplier>=4,lines:lines});
  say('Coraline',lines>=3?'¡'+lines+' líneas de golpe! ¡Increíble!':bcombo>=3?'¡Eso fue increíble! ¡Sigue el combo!':'¡Línea despejada! ¡Buen trabajo!',1800);
  SFX.pop(Math.min(4,lines));
  if(bgrid.every(r=>r.every(v=>v===-1))){bscore+=800;floats.push({x:240,y:380,txt:'¡TABLERO LIMPIO! +800',c:'#8fe9c9',life:110});say('Coraline','¡Has vaciado el tablero! Los botones brillan con un nuevo diseño.',3200);}
  if(bcombo%4===0){bHints++;say('Gato Negro','¡Racha x'+bcombo+'! Ganaste otra 💡 pista.',2600);}
 }else{bNoClear++;if(bNoClear>=3&&bcombo>0){bcombo=0;bNoClear=0;say('Gato Negro','Se acabó la racha… ¡empieza otra!',1600);}}
 bpieces[bselected]=null;bselected=-1;bdragging=false;bpreview=null;bHintTarget=null;bturn++;score=bscore;bUpdatePressure();
 if(bpieces.every(p=>!p))bpieces=bDeal();
 if(bpieces.filter(Boolean).every(p=>!bHasMove(p))){
  const empty=bgrid.some(row=>row.some(v=>v===-1));
  if(empty&&!bRescueUsed&&true){
   const slot=bpieces.findIndex(p=>!p||!bHasMove(p));bpieces[slot]={cells:[[0,0]],color:ri(7)};bRescueUsed=true;
   say('Gato Negro','¡Todavía hay una salida! Te guardé una pieza pequeña.',3000);
  }else{lose();}
 }
 return true;}
function bPieceBounds(p){return{w:Math.max(...p.cells.map(a=>a[0]))+1,h:Math.max(...p.cells.map(a=>a[1]))+1};}
// 15 diseños de pieza: cada vez que vacías el tablero cambia al siguiente.
// ---- 30 diseños de ficha: [nombre, forma, acabado]. Acabados: gloss (brillante), flat (plano con bisel), neon, glass (cristal), candy (rayas), metal.
const B_SK=[['Clásico',0,'gloss'],['Gema',1,'gloss'],['Corazón',2,'gloss'],['Estrella',3,'gloss'],['Hexágono',4,'gloss'],['Burbuja',5,'gloss'],['Flor',6,'gloss'],['Cristal',7,'glass'],['Gota',8,'gloss'],['Escudo',9,'gloss'],['Hoja',10,'gloss'],['Cruz',11,'gloss'],['Galleta',12,'gloss'],['Anillo',13,'gloss'],['Octágono',14,'gloss'],
 ['Neón',0,'neon'],['Diamante',15,'glass'],['Caramelo',5,'candy'],['Píxel',0,'flat'],['Metal',14,'metal'],['Hielo',4,'glass'],['Trébol',17,'flat'],['Neón ♥',2,'neon'],['Neón ★',3,'neon'],['Gelatina',8,'glass'],['Moneda',5,'metal'],['Pastilla',18,'gloss'],['Mosaico',12,'candy'],['Rubí',1,'metal'],['Cometa',16,'flat']];
const B_SKINS=B_SK.map(s=>s[0]);
function bSkinPath(k,x,y,r){ctx.beginPath();
 const poly=pts=>{pts.forEach((p,i)=>i?ctx.lineTo(x+p[0]*r,y+p[1]*r):ctx.moveTo(x+p[0]*r,y+p[1]*r));ctx.closePath();};
 if(k===1)poly([[0,-1],[.9,-.1],[.45,.85],[-.45,.85],[-.9,-.1]]);
 else if(k===2){ctx.moveTo(x,y+r*.9);ctx.bezierCurveTo(x-r*1.3,y+r*.1,x-r*.8,y-r*.95,x,y-r*.35);ctx.bezierCurveTo(x+r*.8,y-r*.95,x+r*1.3,y+r*.1,x,y+r*.9);ctx.closePath();}
 else if(k===3){const o=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,m=i%2?.45:1;o.push([Math.cos(a)*m,Math.sin(a)*m]);}poly(o);}
 else if(k===4){const o=[];for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3;o.push([Math.cos(a),Math.sin(a)]);}poly(o);}
 else if(k===5){ctx.arc(x,y,r,0,TAU);}
 else if(k===6){for(let i=0;i<5;i++){const a=-Math.PI/2+i*TAU/5;ctx.moveTo(x+Math.cos(a)*r*.55+r*.5,y+Math.sin(a)*r*.55);ctx.arc(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,r*.5,0,TAU);}ctx.moveTo(x+r*.4,y);ctx.arc(x,y,r*.4,0,TAU);}
 else if(k===7)poly([[-.55,-1],[.55,-1],[1,-.55],[1,.55],[.55,1],[-.55,1],[-1,.55],[-1,-.55]].map(q=>[q[0]*.95,q[1]*.95]));
 else if(k===8){ctx.moveTo(x,y-r);ctx.bezierCurveTo(x+r*.9,y-r*.1,x+r*.95,y+r*.95,x,y+r*.95);ctx.bezierCurveTo(x-r*.95,y+r*.95,x-r*.9,y-r*.1,x,y-r);ctx.closePath();}
 else if(k===9){ctx.moveTo(x-r*.9,y-r*.9);ctx.lineTo(x+r*.9,y-r*.9);ctx.lineTo(x+r*.9,y+r*.1);ctx.quadraticCurveTo(x+r*.9,y+r*.8,x,y+r);ctx.quadraticCurveTo(x-r*.9,y+r*.8,x-r*.9,y+r*.1);ctx.closePath();}
 else if(k===10){ctx.moveTo(x-r*.9,y+r*.9);ctx.quadraticCurveTo(x-r*1.1,y-r*.9,x+r*.9,y-r*.9);ctx.quadraticCurveTo(x+r*1.1,y+r*.9,x-r*.9,y+r*.9);ctx.closePath();}
 else if(k===11)poly([[-.35,-1],[.35,-1],[.35,-.35],[1,-.35],[1,.35],[.35,.35],[.35,1],[-.35,1],[-.35,.35],[-1,.35],[-1,-.35],[-.35,-.35]]);
 else if(k===12){rr(x-r*.9,y-r*.9,r*1.8,r*1.8,r*.35);}
 else if(k===13){ctx.arc(x,y,r,0,TAU);ctx.moveTo(x+r*.42,y);ctx.arc(x,y,r*.42,0,TAU,true);}
 else if(k===14){const o=[];for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;o.push([Math.cos(a),Math.sin(a)]);}poly(o);}
 else if(k===15)poly([[0,-1],[.92,0],[0,1],[-.92,0]]);
 else if(k===16)poly([[0,-.95],[.98,.82],[-.98,.82]]);
 else if(k===17){[[0,-.48],[.48,0],[0,.48],[-.48,0]].forEach(q=>{ctx.moveTo(x+q[0]*r+r*.5,y+q[1]*r);ctx.arc(x+q[0]*r,y+q[1]*r,r*.5,0,TAU);});ctx.moveTo(x+r*.35,y);ctx.arc(x,y,r*.35,0,TAU);}
 else if(k===18){rr(x-r,y-r*.68,r*2,r*1.36,r*.68);}
 else poly([[-.9,-.9],[.9,-.9],[.9,.9],[-.9,.9]]);}
function bSkinCell(x,y,color,s,kk){const col=COLORS[color]||COLORS[0],r=s/2,sk=B_SK[kk==null?bSkin:kk]||B_SK[0],sh=sk[1],fin=sk[2],EO=sh===13?'evenodd':'nonzero';
 ctx.save();ctx.lineJoin='round';
 // sombra nítida (sin desenfoque)
 ctx.save();ctx.translate(0,2);bSkinPath(sh,x,y,r);ctx.fillStyle='rgba(0,0,0,.38)';ctx.fill(EO);ctx.restore();
 bSkinPath(sh,x,y,r);
 if(fin==='gloss'){const g=ctx.createRadialGradient(x-r*.3,y-r*.4,r*.1,x,y,r*1.1);g.addColorStop(0,col.f);g.addColorStop(1,col.b);ctx.fillStyle=g;ctx.fill(EO);ctx.lineWidth=1.6;ctx.strokeStyle='rgba(20,10,30,.85)';ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.4)';ctx.beginPath();ctx.ellipse(x-r*.3,y-r*.42,r*.3,r*.14,-.5,0,TAU);ctx.fill();}
 else if(fin==='flat'){ctx.fillStyle=col.b;ctx.fill(EO);ctx.save();ctx.clip(EO);ctx.fillStyle=col.f;ctx.fillRect(x-r*1.2,y-r*1.2,r*2.4,r*1.25);ctx.fillStyle='rgba(255,255,255,.28)';ctx.fillRect(x-r*1.2,y-r*1.2,r*2.4,r*.28);ctx.restore();
  bSkinPath(sh,x,y,r);ctx.lineWidth=2;ctx.strokeStyle='rgba(15,6,26,.9)';ctx.stroke();}
 else if(fin==='neon'){ctx.fillStyle='rgba(14,7,28,.92)';ctx.fill(EO);ctx.lineWidth=4.5;ctx.strokeStyle=col.f;ctx.globalAlpha=.28;ctx.stroke();ctx.globalAlpha=1;ctx.lineWidth=2.2;ctx.strokeStyle=col.f;ctx.stroke();
  bSkinPath(sh,x,y,r*.66);ctx.fillStyle=col.b;ctx.globalAlpha=.55;ctx.fill(EO);ctx.globalAlpha=1;ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.75)';ctx.stroke();}
 else if(fin==='glass'){const g=ctx.createLinearGradient(x,y-r,x,y+r);g.addColorStop(0,col.f);g.addColorStop(1,col.b);ctx.fillStyle=g;ctx.fill(EO);ctx.lineWidth=1.8;ctx.strokeStyle='rgba(255,255,255,.9)';ctx.stroke();
  bSkinPath(sh,x,y,r*.7);ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.5)';ctx.stroke();ctx.fillStyle='rgba(255,255,255,.5)';ctx.beginPath();ctx.moveTo(x-r*.62,y-r*.2);ctx.lineTo(x-r*.18,y-r*.62);ctx.lineTo(x+r*.02,y-r*.55);ctx.lineTo(x-r*.5,y+r*.05);ctx.closePath();ctx.fill();
  bSkinPath(sh,x,y,r);ctx.lineWidth=1.2;ctx.strokeStyle='rgba(20,10,40,.7)';ctx.stroke();}
 else if(fin==='candy'){const g=ctx.createRadialGradient(x-r*.3,y-r*.4,r*.1,x,y,r*1.1);g.addColorStop(0,col.f);g.addColorStop(1,col.b);ctx.fillStyle=g;ctx.fill(EO);ctx.save();ctx.clip(EO);ctx.strokeStyle='rgba(255,255,255,.38)';ctx.lineWidth=r*.28;for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(x+i*r*.55-r,y+r);ctx.lineTo(x+i*r*.55+r,y-r);ctx.stroke();}ctx.restore();
  bSkinPath(sh,x,y,r);ctx.lineWidth=1.8;ctx.strokeStyle='rgba(20,10,30,.85)';ctx.stroke();}
 else if(fin==='metal'){const g=ctx.createLinearGradient(x-r,y-r,x+r,y+r);g.addColorStop(0,col.f);g.addColorStop(.3,'#ffffff');g.addColorStop(.45,col.f);g.addColorStop(.75,col.b);g.addColorStop(1,col.f);ctx.fillStyle=g;ctx.fill(EO);ctx.lineWidth=2;ctx.strokeStyle='rgba(20,10,30,.9)';ctx.stroke();
  bSkinPath(sh,x,y,r*.74);ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.55)';ctx.stroke();}
 if(sh===12&&fin==='gloss'){ctx.strokeStyle='rgba(60,30,20,.45)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-r*.5,y);ctx.lineTo(x+r*.5,y);ctx.moveTo(x,y-r*.5);ctx.lineTo(x,y+r*.5);ctx.stroke();}
 ctx.restore();}
// Orden de diseños AL AZAR (barajado, sin repetir hasta usar todos) y cambio cada 10.000 puntos o con un combo x3+
let bSkinSeq=[],bSkinLvl=0;
function bSkinNext(){if(!bSkinSeq.length){const a=B_SK.map((_,i)=>i).filter(i=>i!==bSkin);for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]];}bSkinSeq=a;}return bSkinSeq.shift();}
function bSkinStart(){let v=null;try{v=localStorage.getItem('cor_bskin_start');}catch(e){}const n=v===null||v==='r'?-1:Number(v);bSkinSeq=[];bSkinLvl=0;bSkin=(n>=0&&n<B_SK.length)?n:ri(B_SK.length);}
function bSkinChange(why,col){bSkin=bSkinNext();floats.push({x:240,y:350,txt:why+' · '+B_SKINS[bSkin],c:col||'#ffd166',life:100});}
function bSkinCheck(){const lv=Math.floor(bscore/10000);if(lv>bSkinLvl){bSkinLvl=lv;bSkinChange('¡'+(lv*10000).toLocaleString('es-CL')+' PUNTOS! NUEVO DISEÑO','#ffd166');}}
function bDrawButtonCell(x,y,color,alpha=1,scale=0.82){ctx.save();ctx.globalAlpha=alpha==null?1:alpha;const col=COLORS[color]||COLORS[0];if(bSkin>0&&mode==='blocks'){bSkinCell(x,y,color,BS*scale);}else if(blocksStyle==='square'){const s=BS*scale;ctx.fillStyle='rgba(0,0,0,.35)';rr(x-s/2+1.5,y-s/2+2,s,s,2);ctx.fill();ctx.fillStyle=col.b;rr(x-s/2,y-s/2,s,s,2);ctx.fill();ctx.fillStyle=col.f;rr(x-s/2+4,y-s/2+4,s-8,s-8,1);ctx.fill();ctx.fillStyle='#1b1020';[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{ctx.beginPath();ctx.arc(x+a*s*.18,y+b*s*.18,Math.max(1.2,s*.06),0,TAU);ctx.fill();});ctx.strokeStyle='#f3e9d2';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x-s*.16,y-s*.16);ctx.lineTo(x+s*.16,y+s*.16);ctx.moveTo(x+s*.16,y-s*.16);ctx.lineTo(x-s*.16,y+s*.16);ctx.stroke();}else{ctx.translate(x,y);ctx.scale((BS*scale/2)/R,(BS*scale/2)/R);drawButton(0,0,color,false,alpha);}ctx.restore();}

// ---------- Pieza flotante ----------
// La pieza sigue al puntero píxel a píxel (sin saltar de casilla en casilla). En pantalla táctil se dibuja
// por encima del dedo para que nunca lo tape; al soltar se ancla a la casilla más cercana de su posición real.
const B_FINGER_GAP=46,B_SCALE=1.18,B_GAIN_X=1.5,B_GAIN_Y=1.85;
// Táctil: la pieza parte del hueco de la bandeja y se mueve más rápido que el dedo (ganancia), con un poco de
// elevación para que el dedo no la tape. Ratón: la pieza sigue al puntero exacto.
function bFloat(lift){const p=bpieces[bselected],bb=bPieceBounds(p),pw=bb.w*BS,ph=bb.h*BS;let cx=mouseX,cy=mouseY;
 if(lift&&bdragStart){const sx=15+bselected*153+71,sy=B_TRAY_Y+62,dx=mouseX-bdragStart.x,dy=mouseY-bdragStart.y;
  cx=sx+dx*B_GAIN_X;cy=sy+dy*B_GAIN_Y-Math.min(B_FINGER_GAP,Math.max(0,-dy)*.5);}
 else if(lift)cy-=ph/2+B_FINGER_GAP;
 cx=Math.max(20,Math.min(W-20,cx));cy=Math.max(TOP+10,Math.min(H-20,cy));
 return{left:cx-pw/2,top:cy-ph/2,pw,ph,cx,cy,bb};}
function bShowFloat(){return bselected>=0&&!!bpieces[bselected]&&(bdragging||(lastPtr==='mouse'&&mouseY<B_PILL_Y-4));}
function bTargetAt(lift){const p=bpieces[bselected],f=bFloat(lift);
 const inside=p.cells.some(([dx,dy])=>{const cx=f.left+(dx+.5)*BS,cy=f.top+(dy+.5)*BS;return cx>=BX&&cx<BX+BC*BS&&cy>=BY&&cy<BY+BC*BS;});
 if(!inside)return null;const col=Math.round((f.left-BX)/BS),row=Math.round((f.top-BY)/BS);return{col,row,valid:bCan(p,col,row),f};}
function bUpdatePreview(){if(!bShowFloat()){bpreview=null;return;}bpreview=bTargetAt(lastPtr==='touch');}
// ---------- Comodines (cuestan puntos) ----------
function bCost(){return Math.max(150,Math.round(bscore*.1/10)*10);}
function bBestMove(){const pl=bPlan(bpieces,4);if(pl.first)return pl.first;return bBestMoveSimple();}
function bBestMoveSimple(){let best=null,bs=-1e9;
 bpieces.forEach((p,i)=>{if(!p)return;for(let y=0;y<BC;y++)for(let x=0;x<BC;x++){if(!bCan(p,x,y))continue;
  const g=bgrid.map(r=>r.slice());p.cells.forEach(([dx,dy])=>g[y+dy][x+dx]=p.color);const f=bFullLines(g),lines=f.rows.length+f.cols.length;
  let contact=0;p.cells.forEach(([dx,dy])=>{[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{const X=x+dx+a,Y=y+dy+b;if(X<0||X>=BC||Y<0||Y>=BC||bgrid[Y][X]!==-1)contact++;});});
  let iso=0;for(let yy=0;yy<BC;yy++)for(let xx=0;xx<BC;xx++){if(g[yy][xx]!==-1)continue;if(![[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const X=xx+a,Y=yy+b;return X>=0&&X<BC&&Y>=0&&Y<BC&&g[Y][X]===-1;}))iso++;}
  const others=bpieces.filter((q,j)=>q&&j!==i),fit=others.filter(q=>bHasMoveOn(bApply(bgrid,p,x,y),q)).length;
  const s=lines*120+contact*3-iso*18+(others.length?(fit===others.length?40:-200+fit*60):0);
  if(s>bs){bs=s;best={i,x,y};}}});
 return best;}
function bUseHint(){if(state!=='play'||mode!=='blocks')return;
 if(bHints<=0){say('Gato Negro','Ya usaste tu 💡. Gana otra con una racha de 4.',2400);return;}
 const cost=bCost();if(bscore<cost){say('Gato Negro','Necesitas '+cost+' puntos para usar la 💡.',2200);return;}
 const h=bBestMove();if(!h){say('Gato Negro','No veo ninguna jugada posible…',1800);return;}
 bHints--;bscore-=cost;score=bscore;bHintTarget=h;bselected=h.i;floats.push({x:392,y:120,txt:'−'+cost,c:'#ff8eae',life:60});SFX.ready();
 say('Gato Negro','Mira el brillo dorado: ahí encaja mejor ese botón.',3200);}
function bUseSwap(){if(state!=='play'||mode!=='blocks')return;
 if(bSwaps<=0){say('Gato Negro','Ya cambiaste tus botones en esta partida.',2200);return;}
 const cost=bCost();if(bscore<cost){say('Gato Negro','Necesitas '+cost+' puntos para cambiar los botones.',2400);return;}
 const nd=bDeal();bpieces=bpieces.map((p,i)=>p?nd[i]:null);bSwaps--;bscore-=cost;score=bscore;bselected=-1;bdragging=false;bpreview=null;bHintTarget=null;
 floats.push({x:438,y:120,txt:'−'+cost,c:'#ff8eae',life:60});SFX.bounce();say('Gato Negro','¡Botones nuevos! Úsalos con cabeza.',2600);}

function bShapeIdx(fam,rot){return B_SHAPE_META.findIndex(m=>m.fam===fam&&m.rot===(rot||0));}
const B_JOKER_CATALOG=[['punto',0],['domino',0],['domino',1],['linea3',0],['linea3',1],['esquina',0],['esquina',1],['esquina',2],['esquina',3],['cuadrado',0],['linea4',0],['linea4',1],['T',0],['L',0],['J',0],['S',0],['Z',0],['rect',0],['rect',1],['linea5',0]].map(([f,r])=>bShapeIdx(f,r));
function bUseShapeJoker(){if(state!=='play'||mode!=='blocks')return;if(bShapeJokers<=0){say('Gato Negro','El comodín de forma ya se usó en esta partida.',2200);return;}if(bselected<0||!bpieces[bselected]){say('Gato Negro','Primero selecciona una pieza que quieras sustituir.',2200);return;}const cost=Math.max(250,Math.round(bscore*.18/10)*10);if(bscore<cost){say('Gato Negro','Necesitas '+cost+' puntos para usar el comodín de forma.',2200);return;}bJokerPicker=true;}
function bChooseShape(i){if(!bJokerPicker||!bpieces[bselected])return;const cost=Math.max(250,Math.round(bscore*.18/10)*10),shape=BSHAPES[B_JOKER_CATALOG[i]];if(!shape)return;if(bscore<cost){bJokerPicker=false;return;}bscore-=cost;score=bscore;bpieces[bselected]={cells:bNormalizeCells(shape),color:ri(7)};bShapeJokers--;bJokerPicker=false;bHintTarget=null;bselected=-1;SFX.ready();say('Gato Negro','Pieza cambiada. ¡Que sea una jugada decisiva!',2400);}
function bPillBtn(x,y,w,h,icon,label,id,uses,cost,ok){ctx.save();const g=ok?.5+.5*Math.sin(tick*.08):0;
 ctx.shadowColor='#ffd166';ctx.shadowBlur=ok?8+8*g:0;ctx.fillStyle=ok?'#3a1d62':'#1a0f28';rr(x,y,w,h,h/2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle=ok?'#ffd166':'#5a4a70';ctx.lineWidth=2.5;ctx.stroke();
 ctx.globalAlpha=ok?1:.5;txt(icon,x+25,y+h/2+8,'22px sans-serif','#fff');txt(label,x+w/2+12,y+h/2-2,'800 12px Quicksand,sans-serif','#fff');txt(uses<=0?'agotado':(typeof cost==='string'?cost:'−'+cost+' pts'),x+w/2+12,y+h/2+13,'700 10px Quicksand,sans-serif',ok?'#ffd166':'#b79cd6');ctx.globalAlpha=1;
 ctx.fillStyle=uses>0?'#06d6a0':'#ff5d8f';ctx.beginPath();ctx.arc(x+w-9,y+7,9,0,TAU);ctx.fill();txt(String(uses),x+w-9,y+11,'900 12px Quicksand,sans-serif','#07050e');ctx.restore();hits.push({x,y,w,h,id});}

function drawBlocks(){
 drawSky();bUpdatePressure();
 ctx.fillStyle='rgba(10,5,20,.94)';ctx.fillRect(0,0,W,TOP);
 txt('✦ EL TABLERO DE CORALINE ✦',226,27,'700 16px Quicksand,sans-serif','#ffd166');
 [[404,'⏸','pause'],[448,muted?'🔇':'🔊','mute']].forEach(([x,t,id])=>{ctx.fillStyle='#2a1346';ctx.beginPath();ctx.arc(x,28,17,0,TAU);ctx.fill();ctx.strokeStyle='#9b5de5';ctx.lineWidth=2;ctx.stroke();txt(t,x,34,'16px sans-serif','#fff');hits.push({x:x-17,y:11,w:34,h:34,id});});
 if(bcombo>0)txt('🔥 RACHA '+bcombo+' · el próximo combo suma +'+bcombo+' · quedan '+(3-bNoClear)+' jugadas',226,49,'900 11.5px Quicksand,sans-serif','#ffd166');else txt('Rompe varias líneas a la vez para multiplicar tus puntos',226,49,'700 10px Quicksand,sans-serif','#cdb6ea');
 ctx.save();ctx.shadowColor='#06d6a0';ctx.shadowBlur=14;ctx.fillStyle='rgba(20,12,36,.96)';rr(120,60,240,35,17);ctx.fill();ctx.strokeStyle='#06d6a0';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
 txt('✧ '+bscore.toLocaleString('es-CL')+' PUNTOS ✧',240,83,'900 19px Quicksand,sans-serif','#fff');
 ctx.fillStyle='#2a1346';rr(8,62,100,30,14);ctx.fill();ctx.strokeStyle='#9b5de5';ctx.lineWidth=1.5;ctx.stroke();txt(blocksStyle==='square'?'Cuadrado':'Redondo',58,82,'700 11px Quicksand,sans-serif','#fff');hits.push({x:8,y:62,w:100,h:30,id:'bstyle'});
 txt('RÉCORD',420,73,'700 9px Quicksand,sans-serif','#b79cd6');txt(bBest>0?bBest.toLocaleString('es-CL'):'—',420,90,'900 14px Quicksand,sans-serif','#ffd166');
 if(bPressure>.05){ctx.fillStyle='#1a1228';rr(8,95,108,4,2);ctx.fill();ctx.fillStyle=bPressure>.66?'#ff5d8f':bPressure>.33?'#ff9f43':'#ffd166';rr(8,95,108*bPressure,4,2);ctx.fill();}
 ctx.save();ctx.shadowColor='#9b5de5';ctx.shadowBlur=18;ctx.fillStyle='rgba(24,12,42,.95)';rr(BX-7,BY-7,BC*BS+14,BC*BS+14,15);ctx.fill();ctx.strokeStyle='#9b5de5';ctx.lineWidth=2;ctx.stroke();ctx.restore();
 const sq=blocksStyle==='square'?2:7;
 for(let r=0;r<BC;r++)for(let c=0;c<BC;c++){
  const x=BX+c*BS,y=BY+r*BS,v=bgrid[r][c];
  ctx.fillStyle=v>=0?'rgba(40,24,58,.96)':'rgba(174,145,205,.24)';rr(x+2,y+2,BS-4,BS-4,sq);ctx.fill();
  ctx.strokeStyle=v>=0?'rgba(255,255,255,.28)':'rgba(235,218,255,.68)';ctx.lineWidth=v>=0?1.2:1.5;ctx.stroke();
  if(v<0){ctx.fillStyle='rgba(255,255,255,.12)';ctx.beginPath();ctx.arc(x+BS/2,y+BS/2,2,0,TAU);ctx.fill();}
  if(v>=0)bDrawButtonCell(x+BS/2,y+BS/2,(v+bSkin)%7,1,.84);
 }
 // Pista 💡: brillo dorado donde encaja mejor.
 if(bHintTarget&&bpieces[bHintTarget.i]){const hp=bpieces[bHintTarget.i],pulse=.55+.45*Math.sin(tick*.12);
  hp.cells.forEach(([dx,dy])=>{const x=BX+(bHintTarget.x+dx)*BS,y=BY+(bHintTarget.y+dy)*BS;ctx.save();ctx.shadowColor='#ffd166';ctx.shadowBlur=28*pulse;ctx.fillStyle='rgba(255,209,102,'+(.35+.3*pulse)+')';rr(x,y,BS,BS,sq);ctx.fill();ctx.strokeStyle='#fff3c4';ctx.lineWidth=3.5;ctx.stroke();ctx.restore();});}
 // Guía de destino: casillas donde quedará la pieza (contorno), más las líneas que se completarían.
 bUpdatePreview();
 if(bpreview&&bShowFloat()){const p=bpieces[bselected],ok=bpreview.valid;let nl=0;
  if(ok){const g=bgrid.map(r=>r.slice());p.cells.forEach(([dx,dy])=>g[bpreview.row+dy][bpreview.col+dx]=p.color);const f=bFullLines(g);
   const gp=.5+.5*Math.sin(tick*.18);ctx.save();ctx.shadowColor='#ffd166';ctx.shadowBlur=18;f.rows.forEach(r=>{ctx.fillStyle='rgba(255,209,102,'+(.32+.2*gp)+')';ctx.fillRect(BX,BY+r*BS,BC*BS,BS);ctx.strokeStyle='#ffe38f';ctx.lineWidth=3;ctx.strokeRect(BX,BY+r*BS,BC*BS,BS);});f.cols.forEach(c=>{ctx.fillStyle='rgba(255,209,102,'+(.32+.2*gp)+')';ctx.fillRect(BX+c*BS,BY,BS,BC*BS);ctx.strokeStyle='#ffe38f';ctx.lineWidth=3;ctx.strokeRect(BX+c*BS,BY,BS,BC*BS);});ctx.restore();
   nl=f.rows.length+f.cols.length;}
  p.cells.forEach(([dx,dy])=>{const gx=bpreview.col+dx,gy=bpreview.row+dy;if(gx<0||gx>=BC||gy<0||gy>=BC)return;
   ctx.save();ctx.fillStyle=ok?'rgba(6,214,160,.30)':'rgba(255,93,143,.30)';rr(BX+gx*BS+1,BY+gy*BS+1,BS-2,BS-2,sq);ctx.fill();ctx.strokeStyle=ok?'#06d6a0':'#ff5d8f';ctx.lineWidth=2.5;ctx.stroke();ctx.restore();});
  txt(ok?('✓ POSICIÓN VÁLIDA'+(nl>0?' · ¡'+nl+(nl>1?' LÍNEAS':' LÍNEA')+'!':'')):'✕ NO CABE AHÍ',240,470,'900 14px Quicksand,sans-serif',ok?(nl>0?'#ffe38f':'#06d6a0'):'#ff8eae');
 }
 if(!(bpreview&&bShowFloat()))txt(bdragging?'Suelta sobre el tablero para colocar':IS_TOUCH?'Arrastra un botón al tablero':'Arrastra un botón al tablero o elígelo y haz clic',240,470,'600 12px Quicksand,sans-serif',bdragging?'#06d6a0':'#e4d5f5');
 {const cost=bCost(),jcost=Math.max(250,Math.round(bscore*.18/10)*10);
  bPillBtn(14,B_PILL_Y,148,44,'💡','Pista','bLamp',bHints,cost,bHints>0&&bscore>=cost);
  bPillBtn(166,B_PILL_Y,148,44,'🔄','Cambiar','bSwap',bSwaps,cost,bSwaps>0&&bscore>=cost);
  bPillBtn(318,B_PILL_Y,148,44,'🧩','Forma','bShape',bShapeJokers,bselected>=0?jcost:'elige una pieza',bShapeJokers>0&&bselected>=0&&bscore>=jcost);}
 bpieces.forEach((p,i)=>{const x=15+i*153,y=B_TRAY_Y,w=143,h=B_TRAY_H;ctx.save();ctx.fillStyle=bselected===i?'rgba(44,25,70,.98)':'rgba(22,12,38,.94)';rr(x,y,w,h,15);ctx.fill();ctx.strokeStyle=bselected===i?'#06d6a0':'#b79cd6';ctx.lineWidth=bselected===i?3.5:2;ctx.stroke();if(bselected===i){ctx.shadowColor='#06d6a0';ctx.shadowBlur=15;ctx.stroke();}ctx.restore();
  if(p){ctx.save();if(bdragging&&bselected===i)ctx.globalAlpha=.3;const bb=bPieceBounds(p),sz=Math.min(25,88/bb.w,66/bb.h),ox=x+(w-bb.w*sz)/2,oy=y+14+(74-bb.h*sz)/2;
   p.cells.forEach(([dx,dy])=>bDrawButtonCell(ox+(dx+.5)*sz,oy+(dy+.5)*sz,p.color,1,Math.min(.9,sz/BS*.95)));ctx.restore();
   txt(bselected===i?'✦ SELECCIONADO':'BOTÓN '+(i+1),x+w/2,y+111,'800 10px Quicksand,sans-serif',bselected===i?'#06d6a0':'#e4d5f5');
  }else txt('USADO',x+w/2,y+70,'700 12px Quicksand,sans-serif','#8d78a8');
  hits.push({x,y,w,h,id:'bp'+i});
 });
 txt('Cada línea extra rota a la vez suma +1 al combo · las rachas también suman',240,690,'600 11px Quicksand,sans-serif','#ffd166');
 // Pieza flotante: completamente opaca y siempre por encima de todo lo demás.
 if(bShowFloat()){const p=bpieces[bselected],f=bFloat(lastPtr==='touch');
  const S=BS*B_SCALE,pos2=([dx,dy])=>[f.cx+(dx+.5-f.bb.w/2)*S,f.cy+(dy+.5-f.bb.h/2)*S];
  p.cells.forEach(c=>{const [x,y]=pos2(c);ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(x+3,y+9,S*.4,S*.28,0,0,TAU);ctx.fill();});
  ctx.save();ctx.shadowColor='#ffffff';ctx.shadowBlur=10;p.cells.forEach(c=>{const [x,y]=pos2(c);bDrawButtonCell(x,y,p.color,1,.94*B_SCALE);});ctx.restore();
  if(bdragging&&lastPtr==='touch'){ctx.strokeStyle='rgba(255,255,255,.45)';ctx.lineWidth=2;ctx.setLineDash([3,5]);ctx.beginPath();ctx.moveTo(mouseX,mouseY-14);ctx.lineTo(f.cx,f.cy+f.ph*B_SCALE/2+4);ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(mouseX,mouseY,9,0,TAU);ctx.fill();}}
 if(bJokerPicker){ctx.save();ctx.fillStyle='rgba(5,3,12,.95)';rr(18,330,444,360,18);ctx.fill();ctx.strokeStyle='#ffd166';ctx.lineWidth=2.5;rr(18,330,444,360,18);ctx.stroke();txt('ELIGE UNA PIEZA · 🧩 COMODÍN',240,358,'900 15px Quicksand,sans-serif','#ffd166');
  B_JOKER_CATALOG.forEach((si,i)=>{const col=i%5,row=Math.floor(i/5),x=38+col*83,y=374+row*68;ctx.fillStyle='rgba(60,32,96,.6)';rr(x-6,y-4,66,60,10);ctx.fill();const p=bNormalizeCells(BSHAPES[si]),bb=bPieceBounds({cells:p}),sz=Math.min(14,48/bb.w,40/bb.h),ox=x+(54-bb.w*sz)/2,oy=y+(52-bb.h*sz)/2;p.forEach(([dx,dy])=>bDrawButtonCell(ox+(dx+.5)*sz,oy+(dy+.5)*sz,i%7,1,.8));hits.push({x:x-6,y:y-4,w:66,h:60,id:'bj'+i});});
  txt('Costo '+Math.max(250,Math.round(bscore*.18/10)*10)+' puntos · toca una figura para sustituir',240,652,'600 11px Quicksand,sans-serif','#e9c6ff');ctx.fillStyle='#2a1346';rr(190,658,100,28,14);ctx.fill();ctx.strokeStyle='#9b5de5';ctx.lineWidth=1.5;ctx.stroke();txt('Cancelar',240,677,'700 12px Quicksand,sans-serif','#fff');hits.push({x:190,y:658,w:100,h:28,id:'bjcancel'});ctx.restore();}
 // Carteles grandes de combo: aparecen con rebote en el centro del tablero.
 for(let i=bPops.length-1;i>=0;i--){const q=bPops[i];q.life--;if(q.life<=0){bPops.splice(i,1);continue;}
  const age=q.max-q.life,sc=age<10?.4+age*.085:1+.04*Math.sin(age*.5),al=Math.min(1,q.life/18);
  ctx.save();ctx.globalAlpha=al;ctx.translate(240,BY+BC*BS/2-20-(age*.4));ctx.scale(sc,sc);ctx.textAlign='center';
  ctx.font='900 '+(q.hot?54:46)+'px Quicksand,sans-serif';ctx.lineJoin='round';ctx.lineWidth=9;ctx.strokeStyle='#2a0a4d';ctx.strokeText(q.big,0,0);
  ctx.shadowColor=q.hot?'#ff5d8f':'#ffd166';ctx.shadowBlur=26;ctx.fillStyle=q.hot?'#ff9ec0':'#ffe38f';ctx.fillText(q.big,0,0);ctx.shadowBlur=0;
  ctx.font='900 26px Quicksand,sans-serif';ctx.lineWidth=6;ctx.strokeText(q.sub,0,38);ctx.fillStyle='#fff';ctx.fillText(q.sub,0,38);ctx.restore();}
 floats.forEach(f=>{ctx.globalAlpha=Math.min(1,f.life/20);txt(f.txt,f.x,f.y,'700 16px Quicksand,sans-serif',f.c);});ctx.globalAlpha=1;
 drawBanner();
}
// Toque sobre el tablero con una pieza elegida (sin arrastrar): la pieza queda centrada en el punto tocado.
function bPointer(){if(state!=='play'||mode!=='blocks')return false;
 if(bselected<0||!bpieces[bselected])return false;
 const t=bTargetAt(false);if(!t)return false;
 if(t.valid){if(bPlace(bpieces[bselected],t.col,t.row))SFX.stick();}
 else say('Gato Negro','Ahí no cabe: está ocupado o se sale del tablero. Prueba otra posición.',1900);
 return true;}
function bEndDrag(){
 if(!bdragging)return;
 bUpdatePreview();const pv=bpreview;bdragging=false;
 if(pv&&pv.valid&&bselected>=0&&bpieces[bselected]){if(bPlace(bpieces[bselected],pv.col,pv.row))SFX.stick();}
 else if(pv&&!pv.valid)say('Gato Negro','Ahí no cabe: está ocupado o se sale del tablero.',1500);
 bpreview=null;}
