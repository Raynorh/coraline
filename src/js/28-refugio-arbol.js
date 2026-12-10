/* ================= REFUGIO v2.0 — ÁRBOL DEL MUNDO (aporte comunitario) =================
   Todos los jugadores riegan el mismo árbol con recursos. Cuando crece de nivel, quienes ayudaron reciben cofres y
   todo el mundo recibe bendiciones (más cosecha, más queso inicial). Si el ranking en línea está conectado y se ejecutó
   docs/supabase_arbol_v2.0.sql, el árbol es compartido; si no, funciona como el árbol de este dispositivo. */
const REF_TREE_PTS={agua:.5,semillas:1,madera:1,tela:1,comida:1,componentes:3,esencia:8};
function treeNeedCum(L){let s=0;for(let i=1;i<=L;i++)s+=80+40*i;return s;}
function treeLevelOf(total){let L=0;while(L<40&&total>=treeNeedCum(L+1))L++;return L;}
const treeRemote={total:null,ok:false,err:'',busy:false,at:0};
let treeSel='comida';
function treeTotal(){return treeRemote.ok?treeRemote.total+(ref.tree.pending||0):ref.tree.pts;}
function treeLevel(){return treeLevelOf(Math.max(treeTotal(),ref.tree.seen||0));}
function refTreeBoost(){return 1+Math.min(.4,.03*treeLevel());}
function refTreeStartCheese(){return Math.min(60,10*Math.floor(treeLevel()/2));}
function treeDay(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function treeStreakMult(){return 1+.1*Math.min(5,Math.max(0,(ref.tree.streak||1)-1));}
async function treeSync(force){if(!(typeof SB!=='undefined'&&SB.on())||treeRemote.busy)return;if(!force&&Date.now()-treeRemote.at<20000)return;treeRemote.busy=true;treeRemote.at=Date.now();
 try{if(ref.tree.pending>0&&profile){const amt=Math.floor(ref.tree.pending);const out=await SB.req('POST','rpc/tree_contribute',{p_profile:profile.id,p_name:String(profile.nickname||'Jugador').slice(0,18),p_amount:amt});ref.tree.pending=Math.max(0,ref.tree.pending-amt);refSave();if(typeof out==='number')treeRemote.total=out;}
  const rows=await SB.req('GET','world_tree?select=total&id=eq.1');if(rows&&rows[0]){treeRemote.total=Number(rows[0].total)||0;treeRemote.ok=true;ref.tree.seen=Math.max(ref.tree.seen||0,treeRemote.total);treeRemote.err='';}else{treeRemote.ok=false;treeRemote.err='El árbol compartido aún no está creado (falta el SQL).';}}
 catch(e){treeRemote.ok=false;treeRemote.err='Sin conexión al árbol compartido: usando tu árbol local.';}
 finally{treeRemote.busy=false;}}
function treeGive(n){const r=treeSel,have=ref.res[r]||0,give=Math.min(n,have);if(give<=0){refMsg('No tienes '+REF_RES_DEF[r].n+' para regar el árbol.','#ff9eae');return;}
 refSpend({[r]:give},'Regaste el Árbol del Mundo');const today=treeDay();
 if(ref.tree.lastDay!==today){const y=new Date(Date.now()-864e5),ys=y.getFullYear()+'-'+(y.getMonth()+1)+'-'+y.getDate();ref.tree.streak=ref.tree.lastDay===ys?(ref.tree.streak||0)+1:1;ref.tree.lastDay=today;}
 const pts=Math.max(1,Math.round(give*REF_TREE_PTS[r]*treeStreakMult())),before=treeLevel();
 ref.tree.pts+=pts;ref.tree.pending=(ref.tree.pending||0)+(treeRemote.ok||(typeof SB!=='undefined'&&SB.on())?pts:0);ref.tree.given[r]=(ref.tree.given[r]||0)+give;
 if(!treeRemote.ok)ref.tree.seen=Math.max(ref.tree.seen||0,ref.tree.pts);else treeRemote.total+=0;
 refSave();const tp=refChipPos(r);for(let i=0;i<Math.min(8,give);i++)fxFly(tp.x,tp.y,240,250,refRes(r),i*3);fxSpark(240,230,16,['#8fe9c9','#ffd166','#fff']);fxText(240,200,'+'+pts+' pts','#8fe9c9',true);
 refMsg('Regaste el árbol con '+give+' '+refRes(r)+' (+'+pts+' puntos'+(treeStreakMult()>1?', racha de riego x'+treeStreakMult().toFixed(1):'')+').','#8fe9c9');
 if(treeLevel()>before){fxConfetti(80);fxRing(240,230,'#ffd166',90);say('Coraline','¡El Árbol del Mundo creció a nivel '+treeLevel()+'!',4000);}
 treeSync(true);}
function treeCanClaim(){const L=ref.tree.claimed+1;return L<=treeLevel()&&ref.tree.pts>=12*L;}
function treeClaim(){const L=ref.tree.claimed+1;if(L>treeLevel()){refMsg('El árbol aún no llegó al nivel '+L+'.');return;}if(ref.tree.pts<12*L){refMsg('Para el cofre del nivel '+L+' necesitas haber aportado '+12*L+' puntos (llevas '+Math.floor(ref.tree.pts)+').','#ff9eae');return;}
 const items={comida:4+L,componentes:1+Math.floor(L/4)};const alt=['semillas','madera','tela'];items[alt[L%3]]=3+L;if(L%2===0)items.esencia=1+Math.floor(L/6);
 refAdd(items,'Cofre del Árbol · nivel '+L);let gift=null;if(L%5===0){const un=REF_MICE.filter(m=>refMouseUnlocked(m.id));if(un.length){gift=un[Math.floor(Math.random()*un.length)];refGiveMouse(gift.id,'real',1);}}
 ref.tree.claimed=L;refSave();fxConfetti(70);fxSpark(240,250,30);fxText(240,210,'¡Cofre nivel '+L+'!','#ffd166',true);refMsg('Cofre del Árbol: '+refCostText(items)+(gift?' + ¡1 '+gift.n+' REAL 👑!':''),'#ffd166');}
function treeAction(id){if(id.startsWith('rf:tr:')){treeSel=id.slice(6);return;}if(id.startsWith('rf:give:'))return treeGive(+id.slice(8));if(id==='rf:claim')return treeClaim();}

function drawTreeArt(cx,by,L,total){const s=.55+Math.min(L,20)*.05,sw=Math.sin(tick*.03)*2;
 const g=ctx.createRadialGradient(cx,by-100,10,cx,by-100,150);g.addColorStop(0,'rgba(143,233,201,'+(.12+.02*Math.min(L,10))+')');g.addColorStop(1,'rgba(143,233,201,0)');ctx.fillStyle=g;ctx.fillRect(0,by-260,W,300);
 rEll(cx,by+4,70*s,10,'rgba(0,0,0,.35)');ctx.fillStyle='#6b4423';ctx.beginPath();ctx.moveTo(cx-16*s,by);ctx.quadraticCurveTo(cx-10*s,by-60*s,cx-8*s,by-110*s);ctx.lineTo(cx+8*s,by-110*s);ctx.quadraticCurveTo(cx+10*s,by-60*s,cx+16*s,by);ctx.closePath();ctx.fill();ctx.strokeStyle='#3a2410';ctx.lineWidth=2;ctx.stroke();
 ctx.strokeStyle='#6b4423';ctx.lineWidth=7*s;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(cx,by-80*s);ctx.lineTo(cx-34*s,by-120*s);ctx.moveTo(cx,by-90*s);ctx.lineTo(cx+36*s,by-124*s);ctx.stroke();ctx.lineCap='butt';
 const blobs=[[0,-150,58],[-42,-128,42],[42,-130,44],[-18,-176,40],[24,-172,38],[0,-118,46]];blobs.forEach(([x,y,r],i)=>{rCirc(cx+x*s+sw*(i%2?1:-1),by+y*s,r*s,i%2?'#2f9e63':'#38b36f','#1c6b43',2);});
 const n=Math.min(24,L*2+1);for(let i=0;i<n;i++){const a=i*2.399,rr2=(14+((i*37)%50))*s*1.25,x=cx+Math.cos(a)*rr2*1.3,y=by-140*s+Math.sin(a)*rr2*.9,tw=.5+.5*Math.sin(tick*.08+i);ctx.shadowColor='#ffe38f';ctx.shadowBlur=8*tw;rCirc(x,y,2.6+tw,['#ffe38f','#ff9ec0','#8fe9c9','#aeeaff'][i%4]);ctx.shadowBlur=0;}
 if(L===0)txt('🌱',cx,by-20,'34px sans-serif','#fff');}
function drawTree(){
 treeSync(false);const total=treeTotal(),L=treeLevel(),cur=treeNeedCum(L),nxt=treeNeedCum(L+1),p=Math.max(0,Math.min(1,(total-cur)/(nxt-cur)));
 rPanel(6,100,468,262,{fill:'rgba(10,24,22,.85)',stroke:'#2f8a68'});drawTreeArt(240,330,L,total);
 txt('🌳 ÁRBOL DEL MUNDO · NIVEL '+L,240,124,'900 16px Quicksand,sans-serif','#ffd166');
 txt(treeRemote.ok?'🌍 Compartido con todos los jugadores':'📍 '+(typeof SB!=='undefined'&&SB.on()?(treeRemote.err||'Conectando…'):'Árbol de este dispositivo'),240,142,'700 10.5px Quicksand,sans-serif',treeRemote.ok?'#8fe9c9':'#b79cd6');
 ctx.fillStyle='rgba(0,0,0,.6)';rr(40,346,400,14,7);ctx.fill();ctx.fillStyle='#8fe9c9';rr(40,346,Math.max(6,400*p),14,7);ctx.fill();txt(Math.floor(total-cur)+' / '+(nxt-cur)+' puntos para el nivel '+(L+1),240,357,'800 10px Quicksand,sans-serif','#07050e');
 // beneficios
 rPanel(6,368,468,58,{});txt('BENDICIÓN DEL ÁRBOL (para todos)',240,386,'900 11px Quicksand,sans-serif','#ffd166');
 txt('🌾 +'+Math.round((refTreeBoost()-1)*100)+'% en cosechas y recompensas de minijuegos   ·   🧀 +'+refTreeStartCheese()+' queso inicial en la Defensa',240,406,'700 10.5px Quicksand,sans-serif','#fff');txt('Sube de nivel regándolo: cada 2 niveles, más queso inicial.',240,420,'600 9.5px Quicksand,sans-serif','#b79cd6');
 // aporte
 rPanel(6,432,468,138,{});txt('REGAR EL ÁRBOL · tu aporte: '+Math.floor(ref.tree.pts)+' pts'+(ref.tree.streak>1?' · 🔥 racha '+ref.tree.streak+' días':''),240,450,'900 11.5px Quicksand,sans-serif','#ffd166');
 REF_RES.forEach((r,i)=>{const x=12+i*66,sel=treeSel===r;rPanel(x,458,62,40,{fill:sel?'rgba(6,112,90,.95)':'rgba(18,8,34,.9)',stroke:sel?'#06d6a0':'#4a3270',lw:sel?2.6:1.2,r:9});txt(refRes(r),x+16,y0(484),'18px sans-serif','#fff');txt(String(ref.res[r]||0),x+44,y0(480),'900 11px Quicksand,sans-serif','#fff');txt('x'+REF_TREE_PTS[r],x+44,y0(493),'700 8.5px Quicksand,sans-serif','#8fe9c9');rHit(x,458,62,40,'rf:tr:'+r);});
 [1,5,10].forEach((n,i)=>{const have=ref.res[treeSel]||0;rBtn(14+i*154,506,148,40,'Regar con '+n+' '+refRes(treeSel),'rf:give:'+n,{fs:12,off:have<1,sub:'+'+Math.max(1,Math.round(Math.min(n,have)*REF_TREE_PTS[treeSel]*treeStreakMult()))+' puntos',subCol:'#8fe9c9',note:'No tienes '+REF_RES_DEF[treeSel].n+'.'});});
 txt('Cada recurso vale puntos distintos (x1, x3 componentes, x8 esencia). Riega a diario para subir tu racha.',240,562,'600 9.5px Quicksand,sans-serif','#b79cd6');
 const nl=ref.tree.claimed+1,can=treeCanClaim();
 rBtn(60,578,360,48,can?'🎁 Reclamar cofre del nivel '+nl:nl>L?'🎁 Próximo cofre: nivel '+nl:'🎁 Cofre del nivel '+nl,'rf:claim',{off:!can,sub:can?'¡Disponible!':nl>L?'el árbol debe llegar a nivel '+nl:'necesitas aportar '+12*nl+' pts (llevas '+Math.floor(ref.tree.pts)+')',subCol:can?'#8fe9c9':'#b79cd6',col:'#ffd166',note:nl>L?'El árbol todavía no llegó al nivel '+nl+'. ¡Rieguen entre todos!':'Aporta '+12*nl+' puntos en total para merecer este cofre.'});
 if(refToast){const a=Math.min(1,refToast.life/30);ctx.globalAlpha=a;rPanel(12,640,456,44,{fill:'rgba(12,5,22,.95)',stroke:refToast.col});rWrap(refToast.t,240,660,436,15,'700 12px Quicksand,sans-serif',refToast.col,'center',2);ctx.globalAlpha=1;}}
