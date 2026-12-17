/* ================= REFUGIO v2.1 — DEFENSA =================
   Tablero 10×8. Los Recolectores producen 🧀 queso que usas para colocar defensores; los enemigos
   avanzan por filas; cada fila tiene una ratonera de emergencia; 3-4 oleadas con una gran horda final. */
const BG={cols:10,rows:8,x:30,y:98,cw:43,ch:44};
const BG_COLORS=[['#2f7d4f','#3a8f5c'],['#3a6a3a','#477a45'],['#7a3a6a','#8a4a7a'],['#3a4a7a','#4a5a8a'],['#5a2a4a','#6a3a5a']];
let def={stage:'select',lv:1,deck:[],focus:null,confirmQuit:false};
let bt=null,btHelp=false;
const bgx=c=>BG.x+c*BG.cw,bgy=r=>BG.y+r*BG.ch;

// ---------- Selección de nivel / preparación ----------
function defOpen(){if(!def.mode)def.mode='clasico';def.stage='select';def.lv=Math.max(1,defProg().cleared+1);bt=null;}
function defStakeInfo(){const s=ref.stake,amt=s.tier>0?REF_STAKE_AMT[s.res][s.tier-1]:0;return{res:s.res,tier:s.tier,amt,mult:s.tier>0?REF_STAKE_MULT[s.tier-1]:0,payout:s.tier>0?Math.floor(amt*REF_STAKE_MULT[s.tier-1]):0};}
function defPrepare(){const owned=REF_MICE.filter(m=>refOwnedTotal(m.id)>0).map(m=>m.id);
 def.deck=(ref.deck||[]).filter(id=>owned.includes(id)).slice(0,refDeckSlots());
 if(!def.deck.length)def.deck=owned.slice(0,refDeckSlots());def.focus=def.deck[0]||owned[0];def.stage='prep';}
function defAction(id){
 if(id==='rf:mode:clasico'||id==='rf:mode:elemental'){def.mode=id.slice(8);if(def.mode==='elemental'){let seen=0;try{seen=localStorage.getItem('cor_elguide');}catch(e){}if(!seen)elGuide=0;}def.lv=Math.max(1,defProg().cleared+1);refSave();return;}
 if(id==='rf:druneS'){def.stage='runes';return;}
 if(id==='rf:rback'){def.stage='select';return;}
 if(id.startsWith('rf:rcraft:')){refRuneCraft(id.slice(10));return;}
 if(id.startsWith('rf:drune:')){refRuneCycle(id.slice(9));return;}
 if(id==='rf:dprev'){def.lv=Math.max(1,def.lv-1);return;}
 if(id==='rf:dnext'){def.lv=Math.min(defProg().cleared+1,def.lv+1);return;}
 if(id==='rf:dprep'){if(def.lv>defProg().cleared+1)return;defPrepare();return;}
 if(id==='rf:dsel'){def.stage='select';return;}
 if(id.startsWith('rf:dk:')){const m=id.slice(6);def.focus=m;const i=def.deck.indexOf(m);if(i>=0)def.deck.splice(i,1);else if(def.deck.length<refDeckSlots())def.deck.push(m);else refMsg('Tu mazo está lleno ('+refDeckSlots()+'). Quita un ratón primero. Mejorar la Granja da más espacios.','#ff9eae');return;}
 if(id==='rf:sres'||id==='rf:sresb'){const i=REF_STAKE_RES.indexOf(ref.stake.res),n=REF_STAKE_RES.length;ref.stake.res=REF_STAKE_RES[(i+(id==='rf:sres'?1:n-1))%n];refSave();return;}
 if(id.startsWith('rf:stier:')){ref.stake.tier=+id.slice(9);refSave();return;}
 if(id==='rf:dgo')return defStart();
 if(id.startsWith('rf:cell:')){const p=id.split(':');return btCell(+p[2],+p[3]);}
 if(id.startsWith('rf:card:')){return btSelectCard(+id.slice(8));}
 if(id.startsWith('rf:pel:')){return btCollect(+id.slice(7));}
 if(id==='rf:bshovel'){if(bt){bt.shovel=!bt.shovel;bt.sel=null;}return;}
 if(id==='rf:bwildn'){if(bt){const i=BT_WILD_N.indexOf(bt.wild.n);bt.wild.n=BT_WILD_N[(i+1)%BT_WILD_N.length];}return;}
 if(id==='rf:bresume'){btResume();return;}
 if(id==='rf:bwild')return btWild();
 if(id==='rf:bhelp'){if(bt)bt.paused=true;refTip=null;btHelp=true;return;}
 if(id==='rf:bhelpx'){btHelp=false;if(bt)bt.paused=false;return;}
 if(id==='rf:dpg'||id==='rf:dpgb'){const n=Math.max(1,Math.ceil(REF_MICE.filter(m=>refOwnedTotal(m.id)>0).length/10));def.page=((def.page||0)+(id==='rf:dpg'?1:n-1))%n;return;}
 if(id==='rf:bspeed'){if(bt)bt.speed=bt.speed===1?2:1;return;}
 if(id==='rf:bskip'){if(bt&&bt.phase==='prep')bt.t=Math.max(bt.t,bt.waveStart[0]-.02);return;}
 if(id==='rf:wxinfo'){if(bt&&WX[bt.wx])refMsg(WX[bt.wx].ico+' '+WX[bt.wx].n+': '+(bt.el?WX[bt.wx].desc+' '+btWxElemText(bt.wx):'en el modo Clásico es solo de adorno.'),'#bfe0ff');return;}
 if(id==='rf:bpause'){if(bt&&bt.phase!=='win'&&bt.phase!=='lose')bt.paused=!bt.paused;return;}
 if(id==='rf:bquit'){if(bt){if(bt.phase==='win'||bt.phase==='lose'){defOpen();}else btEnd(false,true);}return;}
 if(id==='rf:bresume'){if(bt)bt.paused=false;return;}
 if(id==='rf:bnext'){def.lv=def.lv+1;defPrepare();bt=null;return;}
 if(id==='rf:bretry'){bt=null;defStart();return;}
 if(id==='rf:bexit'){defOpen();return;}}

// ---------- Inicio de batalla ----------
function defStart(){
 if(!def.deck.length){refMsg('Elige al menos un ratón para tu mazo.','#ff9eae');return;}
 ref.deck=def.deck.slice();const L=def.lv,D=refLevelDef(L),si=defStakeInfo();
 if(si.tier>0){if((ref.res[si.res]||0)<si.amt){refMsg('No te alcanza para esa apuesta: necesitas '+si.amt+' '+refRes(si.res)+'.','#ff9eae');return;}refSpend({[si.res]:si.amt},'Apuesta en la Defensa (nivel '+L+')');}
 refSave();
 const cards=def.deck.map(id=>{const v=refBestVar(id)||'normal',st=refUnitStats(id,v,refTrainLv(id));const elem=def.mode==='elemental'?refRuneFor(id):null;if(elem)st.cost=Math.round(st.cost*REF_RUNE_COST);return{id,v,st,elem,cd:st.arch==='bomb'?8:0,cdMax:st.cd,cap:btCardCap(id)};});
 // calendario de oleadas
 const waveStart=[],spawn=[];let t0=D.prep;
 const poolOf=(w)=>{const size=L<=9?Math.min(BG.rows,3+Math.ceil(L/2)+w):BG.rows;return Array.from({length:BG.rows},(_,i)=>i).sort(()=>Math.random()-.5).slice(0,size);};
 const pick=(w)=>{const base={muneco:10,sombra:5+L*.3,cono:3+L*.4,saltador:2.5+L*.3,arana:2+L*.2,balde:1.5+L*.35,lanzador:1.5+L*.25},wts=D.types.filter(x=>!REF_ENEMY[x].big).map(tp=>[tp,tp==='muneco'?Math.max(4,base.muneco-L*.4):(base[tp]!=null?base[tp]:(REF_ENEMY_W[tp]||1.5)*(1+L*.05))*(1+w*.12)]);
  let tot=wts.reduce((a,b)=>a+b[1],0),r=Math.random()*tot;for(const [tp,wt] of wts){r-=wt;if(r<=0)return tp;}return 'muneco';};
 D.counts.forEach((n,w)=>{waveStart.push(t0);const spread=14+n*.7,last=w===D.waves-1,rp=poolOf(w),rpick=()=>rp[Math.floor(Math.random()*rp.length)];
  for(let i=0;i<n;i++){let tt=t0+(last&&i<n*.35?Math.random()*3.5:Math.random()*spread);let tp=pick(w);
   if(tp==='arana'){for(let k=0;k<3&&i<n;k++,i++)spawn.push({t:tt+k*.3,row:0,type:'arana',wave:w,grp:i,rp});i--;continue;}
   spawn.push({t:tt,row:rpick(),type:tp,wave:w});}
  if(last&&D.boss)spawn.push({t:t0+spread*.55,row:-1,type:'boss',boss:refBossFor(L),wave:w});
  t0+=spread+D.gap;});
 // las arañas de un mismo grupo comparten fila
 const rowOf={};spawn.forEach(s=>{if(s.grp!==undefined){if(rowOf[s.grp]===undefined)rowOf[s.grp]=s.rp[Math.floor(Math.random()*s.rp.length)];s.row=rowOf[s.grp];}});
 spawn.sort((a,b)=>a.t-b.t);
 const bonus=(typeof refTreeStartCheese==='function'?refTreeStartCheese():0)+refPlayerCheese();
 bt={el:def.mode==='elemental',D,L,units:[],enemies:[],proj:[],pellets:[],vis:[],mow:Array(BG.rows).fill(0),mowers:[],cheese:D.start+bonus,tok:{hilo:0,burbuja:0,lena:0,luz:0},wild:{used:0,n:1},boss:null,t:0,spawn,si:0,waveStart,wave:-1,phase:'prep',cards,sel:0,shovel:false,speed:1,paused:false,stake:si,skyT:4,kills:0,mowUsed:0,ban:{t:0},sh:0,wxp:wxPlan(L,waveStart.length),wx:wxPlan(L,waveStart.length)[0],wxT:0,endAt:waveStart[waveStart.length-1]+10+D.counts[D.counts.length-1]*.45,res:null,pid:0};
 btHelp=false;def.stage='battle';bt.ban={t:150,txt:'¡PREPÁRATE!',sub:'Coloca Recolectores: solo recoges queso de filas con uno',col:'#8fe9c9'};}

// ---------- Acciones del jugador ----------
function btSelectCard(i){if(!bt||bt.phase==='win'||bt.phase==='lose')return;bt.shovel=false;bt.sel=bt.sel===i?null:i;}
function btHasCol(r){return bt.units.some(u=>u.arch==='collector'&&(u.st.tok||'queso')==='queso'&&u.row===r);}
function btCollect(pid){if(!bt)return;const i=bt.pellets.findIndex(p=>p.id===pid);if(i<0)return;const p=bt.pellets[i];if(!p.own&&!btHasCol(p.row)){btNote('🔒 Ese queso cayó en una fila sin Recolector: solo se recoge en filas que tengan uno.');return;}bt.pellets.splice(i,1);const tk=p.tok||'queso';if(tk==='queso')bt.cheese+=p.val;else bt.tok[tk]=(bt.tok[tk]||0)+p.val;fxFly(p.x,p.y,60,70,REF_TOK[tk].ico,0);fxText(p.x,p.y-10,'+'+p.val,REF_TOK[tk].col);}
// Cada copia del Cuartel da 3 puestos de SU versión (Real > Élite > Normal). Se usan primero las mejores.
function btCardCap(id){let n=0;REF_VARS.forEach(v=>n+=3*refOwned(id,v));return Math.min(16,Math.max(8,Math.round(n*5/3)));}
function btPickVar(card){const used={};bt.units.forEach(u=>{if(u.id===card.id)used[u.v0]=(used[u.v0]||0)+1;});
 let pick='normal';for(let i=REF_VARS.length-1;i>=0;i--){const v=REF_VARS[i],sup=3*refOwned(card.id,v);if(sup>0&&(used[v]||0)<sup){pick=v;break;}}
 if(pick!==card.v){card.v=pick;card.st=refUnitStats(card.id,pick,refTrainLv(card.id));card.cdMax=card.st.cd;}}
function btCanPay(card){const st=card.st;return bt.cheese>=st.cost&&(!st.cost2||(bt.tok[st.cost2.k]||0)>=st.cost2.n);}
function btPay(card){const st=card.st;bt.cheese-=st.cost;if(st.cost2)bt.tok[st.cost2.k]-=st.cost2.n;}
function btNeedText(card){const st=card.st;let t='';if(bt.cheese<st.cost)t+='Te faltan '+Math.ceil(st.cost-bt.cheese)+' 🧀 queso. ';if(st.cost2&&(bt.tok[st.cost2.k]||0)<st.cost2.n)t+='Necesitas '+st.cost2.n+' '+REF_TOK[st.cost2.k].ico+' '+REF_TOK[st.cost2.k].n+' (los produce un '+REF_MICE.find(m=>m.arch==='collector'&&m.b.tok===st.cost2.k).n+').';return t;}
function btMake(card,r,c){const m=REF_MOUSE[card.id],st=card.st;return{id:card.id,elem:card.elem||null,arch:st.arch,v:card.v,v0:card.v,st,row:r,col:c,hp:st.hp,t:st.arch==='collector'?st.rate*.55:(st.rate||1)*.4,atk:0,hit:0,born:0,fuse:st.arch==='bomb'?(st.fuse||0):0,arm:st.arm||0,buf:0,ph:Math.random()*6};}
function btCell(r,c){if(!bt||bt.paused||bt.phase==='win'||bt.phase==='lose')return;
 const u=bt.units.find(x=>x.row===r&&x.col===c);
 if(bt.shovel){if(u){bt.units.splice(bt.units.indexOf(u),1);const back=Math.floor(u.st.cost*.25);bt.cheese+=back;fxText(bgx(c)+BG.cw/2,bgy(r)+20,'+'+back+' 🧀','#ffe38f');fxSpark(bgx(c)+BG.cw/2,bgy(r)+30,8,['#bbb','#fff']);}return;}
 const card=bt.cards[bt.sel];if(!card){btNote('Primero elige una carta de abajo y luego toca una casilla.');return;}
 if(card.cd>0){btNote('Esa carta se está recargando.');return;}
 const cx=bgx(c)+BG.cw/2,cy=bgy(r)+BG.ch/2;
 if(u){ // MEJORA EN BATALLA: poner un ratón del mismo tipo sobre otro lo sube de versión
  if(u.id!==card.id){btNote('Esa casilla está ocupada. Para mejorar, pon el MISMO tipo de ratón encima.');return;}
  const U=refTier(u.v);btPickVar(card);const T=refTier(card.v);
  if(U>=4){btNote('¡Ese ratón ya es Legendario!');return;}
  if(U>=3&&T<3){btNote('Para pasar de Real a Legendario necesitas poner un Real encima (de tu Cuartel).');return;}
  if(!btCanPay(card)){btNote(btNeedText(card));return;}
  btPay(card);card.cd=card.cdMax;const nv=REF_VARS[U+1],st=refUnitStats(u.id,nv,refTrainLv(u.id));u.v=nv;u.st=st;u.arch=st.arch;u.hp=st.hp;u.born=0;
  fxRing(cx,cy,REF_VAR[nv].col,44);fxSpark(cx,cy,22,[REF_VAR[nv].col,'#fff']);fxText(cx,cy-18,REF_VAR[nv].ico+' '+REF_VAR[nv].n+'!',REF_VAR[nv].col,true);if(typeof SFX!=='undefined'&&SFX.ready)SFX.ready();return;}
 btPickVar(card);
 const placed=bt.units.filter(x=>x.id===card.id).length;if(placed>=card.cap){btNote('Ya tienes '+placed+' '+REF_MOUSE[card.id].n+' en el campo (máximo '+card.cap+'). Recluta otra copia en el Cuartel para más puestos.');return;}
 if(!btCanPay(card)){btNote(btNeedText(card));return;}
 btPay(card);card.cd=card.cdMax;
 bt.units.push(btMake(card,r,c));fxSpark(cx,cy+14,8,['#fff','#8fe9c9']);if(typeof SFX!=='undefined'&&SFX.stick)SFX.stick();
 if(card.st.arch==='bomb')bt.sel=null;}
function btNote(t){bt.note={t,life:150};}

// ---------- Simulación ----------
function dmgEnemy(e,d,pierce){if(e.shared){e.shared.hp-=d;e.shared.hit=.2;e.hit=.2;return;}if(e.armor>0&&!pierce){const a=Math.min(e.armor,d);e.armor-=a;d-=a;}e.hp-=d;e.hit=.25;}
function btSlow(e,sl,t){if(!sl||REF_ENEMY[e.type].immune)return;e.slow=Math.max(e.slow,sl);e.slowT=Math.max(e.slowT,t);if(e.shared){e.shared.slow=e.slow;e.shared.slowT=e.slowT;}}
function btEnemiesInRow(r){return bt.enemies.filter(e=>e.row===r&&e.hp>0&&e.x<BG.cols+.6);}
function btBanner(t,sub,col){bt.ban={t:130,txt:t,sub:sub||'',col:col||'#ffd166'};}
function btSpawn(s){const D=bt.D;
 if(s.type==='boss'){const B=s.boss,hp=B.hp*D.hpMul,sh={hp,max:hp,x:BG.cols+.2,def:B,slow:0,slowT:0,hit:0,t:0,regen:REF_ENEMY[B.id].regen||0,ph:0};bt.boss=sh;
  for(let r=0;r<BG.rows;r++)bt.enemies.push({type:B.id,boss:true,shared:sh,row:r,x:sh.x,hp,maxhp:hp,armor:0,spd:B.spd,dps:B.dps,slowT:0,slow:0,jl:0,jump:0,hit:0,t:0,rt:0,ph:0,wave:s.wave});
  btBanner('¡JEFE FINAL!',B.n+': todas las filas cuentan','#ff5d8f');return;}
 const d=REF_ENEMY[s.type],el=D.eliteP>0&&!d.big&&Math.random()<D.eliteP,hp=d.hp*D.hpMul*(el?1.8:1);
 bt.enemies.push({type:s.type,elite:el,row:s.row,x:s.x!=null?s.x:BG.cols+.4+Math.random()*.4,hp,maxhp:hp+(d.armor||0),armor:(d.armor||0)*(el?1.8:1)*Math.max(1,D.hpMul*.5),spd:d.spd*D.spdMul*(.92+Math.random()*.16),dps:d.dps*(el?1.3:1)*Math.min(2.5,1+(D.hpMul-1)*.12),slowT:0,slow:0,jl:d.jumps||(s.type==='saltador'?1:0),jump:0,hit:0,t:Math.random()*5,rt:0,ph:Math.random()*6,wave:s.wave,hl:d.heal?d.heal.rate:0,dv:d.devour||0,burnT:0,stunT:0});}
function btExplode(u){const st=u.st,cx=u.col+.5;bt.enemies.forEach(e=>{if(Math.abs(e.row-u.row)<=1&&Math.abs(e.x+.35-cx)<=st.radius){dmgEnemy(e,st.dmg,true);if(u.elem)btElemHit(e,u.elem,st.dmg,1.5);}});
 const px=bgx(u.col)+BG.cw/2,py=bgy(u.row)+BG.ch/2;fxRing(px,py,'#ff9f43',70);fxRing(px,py,'#fff',45);fxSpark(px,py,40,['#ff9f43','#ffd166','#ff5d3a','#fff'],4);bt.sh=8;}
function btFire(u,row,dmg,st){bt.proj.push({k:st.k||'arrow',row,x:u.col+.9,dmg,slow:st.slow,slowT:st.slowT,stun:st.stun,burn:st.burn,pierce:st.pierce,hits:[]});}
function btUpdate(dt){const b=bt;if(!b||b.paused||b.phase==='win'||b.phase==='lose')return;b.t+=dt;
 if(b.ban.t>0)b.ban.t--;if(b.note&&--b.note.life<=0)b.note=null;if(b.sh>0)b.sh-=dt*30;
 // oleadas
 if(b.phase==='prep'&&b.t>=b.waveStart[0])b.phase='run';
 for(let w=b.wave+1;w<b.waveStart.length;w++){if(b.t>=b.waveStart[w]){b.wave=w;const last=w===b.waveStart.length-1;if(b.wxp&&b.wxp[w]&&b.wxp[w]!==b.wx){b.wx=b.wxp[w];b.wxT=0;btBanner(WX[b.wx].ico+' '+WX[b.wx].n,b.el?WX[b.wx].desc.split('.')[0]+'.':'Solo de adorno en el modo Clásico','#9fd8ff');}else btBanner(last?'¡ÚLTIMA OLEADA!':'OLEADA '+(w+1)+' DE '+b.waveStart.length,last?(b.D.boss?'¡Llega el JEFE!':'¡Una gran horda se acerca!'):'¡Defiende tus filas!',last?'#ff5d8f':'#ffd166');if(typeof SFX!=='undefined'&&SFX.danger)SFX.danger();}else break;}
 while(b.si<b.spawn.length&&b.t>=b.spawn[b.si].t){btSpawn(b.spawn[b.si]);b.si++;}
 // peligros del clima
 if(b.el&&b.phase==='run'&&(b.wx==='tormenta'||b.wx==='granizo')){b.wxH=(b.wxH||0)-dt;if(b.wxH<=0){const st_=b.wx==='tormenta';b.wxH=st_?5.5:3.2;const ev=b.enemies.filter(e=>!e.shared&&e.hp>0&&e.x<BG.cols);if(ev.length){const e=ev[Math.floor(Math.random()*ev.length)];dmgEnemy(e,st_?60+b.L*6:18+b.L*2,true);fxSpark(bgx(0)+(e.x+.35)*BG.cw,bgy(e.row)+BG.ch/2,10,['#fff','#bfe0ff'],3);}if(!st_&&b.units.length){const u=b.units[Math.floor(Math.random()*b.units.length)];if(u.arch!=='trap'){u.hp-=6+b.L*.5;u.hit=.25;}}if(st_)b.sh=Math.max(b.sh,5);}}
 // queso del cielo
 if(b.phase!=='win'&&(b.skyT-=dt)<=0){b.skyT=6.5+Math.random()*3;const rows=Array.from({length:BG.rows},(_,i)=>i),crow=rows.filter(r=>btHasCol(r)),rr_=(crow.length&&Math.random()<.65)?crow[Math.floor(Math.random()*crow.length)]:Math.floor(Math.random()*BG.rows);b.pellets.push({id:++b.pid,x:bgx(Math.floor(Math.random()*BG.cols))+BG.cw/2,y:BG.y-10,ty:bgy(rr_)+BG.ch/2+10,val:25,age:0,sky:true,row:rr_,tok:'queso'});}
 b.cards.forEach(c=>{if(c.cd>0)c.cd=Math.max(0,c.cd-dt);});
 // auras (Bardo, Capitán)
 b.units.forEach(u=>{u.buf=0;});b.units.forEach(u=>{if(u.arch==='aura')b.units.forEach(o=>{if(o!==u&&Math.abs(o.col-u.col)<=u.st.radius&&Math.abs(o.row-u.row)<=u.st.radius)o.buf=Math.max(o.buf,u.st.buff*(u.elem?ELT.aura:1));});});
 // unidades
 b.units.slice().forEach(u=>{const st=u.st,A=u.arch;u.born+=dt;if(u.atk>0)u.atk=Math.max(0,u.atk-dt*4);if(u.hit>0)u.hit-=dt;u.t-=dt*(1+u.buf);const mul=(1+u.buf)*(b.el?wxMulFor(b.wx,u.id):1)*wxElemU(u);btElemTick(u,dt);
  const row=btEnemiesInRow(u.row);
  if(A==='collector'){if(u.t<=0){u.t=st.rate;const tk=st.tok||'queso';b.pellets.push({id:++b.pid,x:bgx(u.col)+BG.cw/2+8,y:bgy(u.row)+BG.ch/2,ty:bgy(u.row)+BG.ch/2+12,val:Math.round(st.amount*(u.elem?ELT.prod:1)),age:0,own:true,row:u.row,tok:tk});u.atk=1;}}
  else if(A==='melee'){const reach=st.reach||1.12,near=r2=>btEnemiesInRow(r2).filter(e=>e.x<=u.col+reach&&e.x>u.col+.2).sort((a2,b2)=>a2.x-b2.x)[0],f=near(u.row);
   if(f&&u.t<=0){u.t=st.rate;u.atk=1;dmgEnemy(f,st.dmg*mul);if(u.elem)btElemHit(f,u.elem,st.dmg*mul,st.rate);if(st.cleave)[u.row-1,u.row+1].forEach(r2=>{const g=r2>=0&&r2<BG.rows?near(r2):null;if(g)dmgEnemy(g,st.dmg*mul);});}else if(!f&&u.t<0)u.t=0;}
  else if(A==='shooter'){const rws=st.rows?[u.row-1,u.row,u.row+1].filter(r2=>r2>=0&&r2<BG.rows):[u.row],tg=rws.some(r2=>btEnemiesInRow(r2).some(e=>e.x>u.col+.3));
   if(tg&&u.t<=0){u.t=st.rate;u.atk=1;const shots=st.shots||1;rws.forEach(r2=>{for(let s2=0;s2<shots;s2++)bt.proj.push({el:u.elem,rt:st.rate,k:u.elem?REF_ELEM[u.elem].k:(st.k||'arrow'),row:r2,x:u.col+.9-s2*.45,dmg:st.dmg*mul,slow:st.slow,slowT:st.slowT,stun:st.stun,burn:st.burn,pierce:st.pierce,hits:[]});});}}
  else if(A==='artillery'){const tg=row.some(e=>e.x>u.col+.8);if(tg&&u.t<=0){u.t=st.rate;u.atk=1;b.proj.push({el:u.elem,rt:st.rate,k:'ball',row:u.row,x:u.col+.9,dmg:st.dmg*mul,splash:st.splash,arc:true,hits:[]});}}
  else if(A==='cloud'){const tg=row.filter(e=>e.x>u.col+.4&&e.x<u.col+.6+st.range);if(tg.length&&u.t<=0){u.t=st.rate;u.atk=1;tg.forEach(e=>{dmgEnemy(e,st.dmg*mul,true);if(u.elem)btElemHit(e,u.elem,st.dmg*mul,st.rate);});b.vis.push({k:'cloud',row:u.row,x:u.col+.7,len:st.range,life:.5,max:.5});}}
  else if(A==='healer'){if(u.t<=0){u.t=st.rate;let any=false;b.units.forEach(o=>{if(o!==u&&Math.abs(o.col-u.col)<=st.radius&&Math.abs(o.row-u.row)<=st.radius&&o.hp<o.st.hp){o.hp=Math.min(o.st.hp,o.hp+st.heal*(u.elem?ELT.heal:1));any=true;fxText(bgx(o.col)+BG.cw/2,bgy(o.row)+10,'+'+st.heal,'#8fe9c9');}});if(any)u.atk=1;}}
  else if(A==='trap'){if(u.t<=0){const on=b.enemies.filter(e=>e.row===u.row&&e.hp>0&&e.x>u.col-.2&&e.x<u.col+1);if(on.length){u.t=st.rate;u.atk=1;on.forEach(e=>{dmgEnemy(e,st.dmg*mul,false);if(st.slow)btSlow(e,st.slow,1.5);if(u.elem)btElemHit(e,u.elem,st.dmg*mul,st.rate);});}else u.t=0;}}
  else if(A==='bomb'){if(st.contact){if(u.arm>0)u.arm-=dt;else if(b.enemies.some(e=>e.row===u.row&&e.hp>0&&e.x>u.col-.3&&e.x<u.col+.9)){btExplode(u);b.units.splice(b.units.indexOf(u),1);}}
   else{u.fuse-=dt;if(u.fuse<=0){btExplode(u);b.units.splice(b.units.indexOf(u),1);}}}});
 // proyectiles
 for(let i=b.proj.length-1;i>=0;i--){const p=b.proj[i];p.x+=(p.k==='ball'?5.5:p.k==='beam'?12:8)*dt;let hit=null;for(const e of b.enemies){if(e.row===p.row&&e.hp>0&&p.x>=e.x-.1&&p.x<=e.x+.8&&!(p.pierce&&p.hits.includes(e))){if(!hit||e.x<hit.x)hit=e;}}
  if(hit){dmgEnemy(hit,p.dmg,false);if(p.el)btElemHit(hit,p.el,p.dmg,p.rt);btSlow(hit,p.slow,p.slowT);if(p.stun&&!REF_ENEMY[hit.type].big){hit.stunT=Math.max(hit.stunT||0,p.stun);}if(p.burn){hit.burnT=3;hit.burnD=Math.max(hit.burnD||0,p.dmg*.45);}
   if(p.splash)b.enemies.forEach(e=>{if(e!==hit&&Math.abs(e.row-p.row)<=1&&Math.abs(e.x-hit.x)<=1.2){dmgEnemy(e,p.splash,false);if(p.el)btElemHit(e,p.el,p.splash,p.rt);}});
   const px=bgx(0)+p.x*BG.cw,py=bgy(p.row)+BG.ch/2;fxSpark(px,py,p.k==='ball'?14:5,p.k==='frost'||p.k==='bubble'?['#aeeaff','#fff']:p.k==='ball'?['#ffd84d','#fff']:p.k==='fire'?['#ff9f43','#ffd166']:['#ddd','#fff'],p.k==='ball'?3:1.5);if(p.k==='ball')fxRing(px,py,'#ffd84d',34);
   if(p.pierce){p.hits.push(hit);}else b.proj.splice(i,1);}
  else if(p.x>BG.cols+1)b.proj.splice(i,1);}
 // jefe de vida compartida: avanza todo junto, ataca en todas las filas
 if(b.boss&&b.boss.hp>0){const B=b.boss,d=REF_ENEMY[B.def.id];if(B.hit>0)B.hit-=dt;if(B.slowT>0)B.slowT-=dt;B.t+=dt;if(B.regen)B.hp=Math.min(B.max,B.hp+B.regen*dt);
  const sf=(B.slowT>0?1-B.slow:1)*((b.el&&WX[b.wx]&&WX[b.wx].spd)||1);let eating=false;
  for(let r=0;r<BG.rows;r++){const blk=b.units.filter(u=>u.row===r&&u.arch!=='trap'&&B.x<=u.col+1.3&&B.x>u.col+.1).sort((a2,b2)=>b2.col-a2.col)[0];if(blk){eating=true;blk.hp-=B.def.dps/ BG.rows*2.2*dt;blk.hit=.2;if(blk.st.thorns)B.hp-=blk.st.thorns*dt;}}
  if(!eating)B.x-=B.def.spd*sf*dt;
  if(B.x<-.15)btEnd(false);
  b.enemies.forEach(e=>{if(e.shared){e.x=B.x;e.hp=B.hp;e.eat=eating;}});}
 // enemigos
 b.enemies.forEach(e=>{if(e.shared)return;e.t+=dt;if(e.hit>0)e.hit-=dt;if(e.jump>0)e.jump-=dt;if(e.slowT>0)e.slowT-=dt;if(e.stunT>0)e.stunT-=dt;if(e.wetT>0)e.wetT-=dt;if(e.kbT>0)e.kbT-=dt;
  const d=REF_ENEMY[e.type];
  if(d.regen&&e.hp>0)e.hp=Math.min(e.maxhp-e.armor,e.hp+d.regen*dt);
  if(e.burnT>0){e.burnT-=dt;e.hp-=(e.burnD||0)*dt;e.hit=Math.max(e.hit,.05);}
  if(d.heal){e.hl-=dt;if(e.hl<=0){e.hl=d.heal.rate;b.enemies.forEach(o=>{if(o!==e&&!o.shared&&o.hp>0&&Math.abs(o.row-e.row)<=1&&Math.abs(o.x-e.x)<=d.heal.radius&&o.hp<o.maxhp-o.armor){o.hp=Math.min(o.maxhp-o.armor,o.hp+d.heal.amt);fxText(bgx(0)+(o.x+.35)*BG.cw,bgy(o.row)+8,'+'+d.heal.amt,'#8fe9c9');}});}}
  if(e.stunT>0)return;
  const sf=(e.slowT>0?1-e.slow:1)*(d.rage?1+(1-Math.max(0,e.hp)/(e.maxhp-e.armor||1))*1.2:1)*((b.el&&WX[b.wx]&&WX[b.wx].spd)||1);
  const blk=b.units.filter(u=>u.row===e.row&&u.arch!=='trap'&&e.x<=u.col+1.12&&e.x>u.col+.2).sort((a,b2)=>b2.col-a.col)[0];
  if(blk){if(e.jl>0){e.jl--;e.jump=.6;e.x=blk.col-.25;}
   else if(d.explode){b.units.forEach(u=>{if(Math.abs(u.row-e.row)<=1&&Math.abs(u.col+.5-(e.x+.2))<=d.explode.radius){u.hp-=d.explode.dmg;u.hit=.3;}});const px=bgx(0)+(e.x+.35)*BG.cw,py=bgy(e.row)+BG.ch/2;fxRing(px,py,'#ff9f43',50);fxSpark(px,py,24,['#ff9f43','#ffd166','#fff'],3);e.hp=0;e.noLoot=true;}
   else{blk.hp-=e.dps*dt;blk.hit=.2;if(blk.st.thorns)e.hp-=blk.st.thorns*dt;e.eat=true;
    if(d.devour){e.dv-=dt;if(e.dv<=0){e.dv=d.devour;blk.hp=0;fxText(bgx(blk.col)+BG.cw/2,bgy(blk.row)+10,'¡DEVORADO!','#ff5d8f',true);}}}}
  else{e.eat=false;
   if(d.ranged){const tg=b.units.filter(u=>u.row===e.row&&u.col+1<=e.x&&e.x-(u.col+1)<=d.ranged.range).sort((a,b2)=>b2.col-a.col)[0];
    if(tg){e.rt-=dt;if(e.rt<=0){e.rt=d.ranged.rate;tg.hp-=d.ranged.dmg*Math.min(2.5,1+(b.D.hpMul-1)*.12);tg.hit=.25;b.vis.push({k:'btn',row:e.row,x:e.x,tx:tg.col+.8,life:.35,max:.35});}}
    else e.x-=e.spd*sf*dt;}
   else e.x-=e.spd*sf*dt;}
  if(e.x<-.15&&e.hp>0){if(b.mow[e.row]===0){b.mow[e.row]=1;b.mowUsed++;b.mowers.push({row:e.row,x:-.5});e.hp=0;e.noLoot=true;btBanner('¡RATONERA!','La trampa de emergencia despejó la fila '+(e.row+1),'#ff9f43');}else{btEnd(false);}}});
 // ratoneras de emergencia
 for(let i=b.mowers.length-1;i>=0;i--){const m=b.mowers[i];m.x+=7*dt;b.enemies.forEach(e=>{if(e.row===m.row&&e.hp>0&&e.x<=m.x+.8&&e.x>m.x-1){if(e.shared){if(!m.hb){m.hb=1;dmgEnemy(e,e.shared.max*.02);}}else e.hp=0;}});if(m.x>BG.cols+1)b.mowers.splice(i,1);}
 // unidades muertas
 for(let i=b.units.length-1;i>=0;i--)if(b.units[i].hp<=0){const u=b.units[i];fxSpark(bgx(u.col)+BG.cw/2,bgy(u.row)+BG.ch/2,10,['#bbb','#fff']);b.units.splice(i,1);}
 // enemigos muertos
 for(let i=b.enemies.length-1;i>=0;i--){const e=b.enemies[i];if(e.hp<=0){if(e.shared){if(e.row===0){b.kills++;fxConfetti(80);fxSpark(bgx(0)+(e.x+.35)*BG.cw,BG.y+BG.rows*BG.ch/2,60,['#e0c288','#fff','#ffd166'],5);defProg().bosses=(defProg().bosses||0)+1;}b.enemies.splice(i,1);continue;}
  b.kills++;const px=bgx(0)+(e.x+.35)*BG.cw,py=bgy(e.row)+BG.ch/2;fxSpark(px,py,REF_ENEMY[e.type].big?40:9,['#e0c288','#fff','#c9a46a']);if(!e.noLoot&&Math.random()<.07)b.pellets.push({id:++b.pid,x:px,y:py,ty:py+10,val:15,age:0,row:e.row,tok:'queso'});
  const sp=REF_ENEMY[e.type].split;if(sp&&!e.noLoot)for(let k=0;k<sp;k++)btSpawn({type:'mini',row:e.row,x:Math.max(0,e.x+(k?.25:-.1)),wave:e.wave});
  b.enemies.splice(i,1);}}
 // queso y recursos de campo
 for(let i=b.pellets.length-1;i>=0;i--){const p=b.pellets[i];p.age+=dt;if(p.y<p.ty)p.y=Math.min(p.ty,p.y+(p.sky?70:50)*dt);if(!p.own&&!btHasCol(p.row)&&p.age>6){b.pellets.splice(i,1);continue;}if(p.age>8){const tk=p.tok||'queso';fxFly(p.x,p.y,60,70,REF_TOK[tk].ico,0);if(tk==='queso')b.cheese+=Math.round(p.val*.6);else b.tok[tk]=(b.tok[tk]||0)+Math.max(1,Math.round(p.val*.6));b.pellets.splice(i,1);}}
 for(let i=b.vis.length-1;i>=0;i--){b.vis[i].life-=dt;if(b.vis[i].life<=0)b.vis.splice(i,1);}
 // victoria
 if(b.si>=b.spawn.length&&b.enemies.length===0&&b.phase!=='win'&&b.phase!=='lose')btEnd(true);}
// Comodín: limpia filas enteras. Cuanto más filas, MUCHO más caro; y sube cada vez que lo usas.
const BT_WILD_N=[1,2,3,4,8];
function btWildCost(n,used){return Math.round(110*Math.pow(n,1.75)*(1+used*.6));}
function btWild(){const b=bt;if(!b||b.phase==='win'||b.phase==='lose')return;
 if(b.wild.used>=3){btNote('Ya usaste el comodín 3 veces en esta batalla.');return;}
 const n=b.wild.n,cost=btWildCost(n,b.wild.used);if(b.cheese<cost){btNote('Comodín de '+n+' fila(s): cuesta '+cost+' 🧀 y tienes '+Math.floor(b.cheese)+'.');return;}
 const sc=[];for(let r=0;r<BG.rows;r++){let v=0;b.enemies.forEach(e=>{if(e.row===r&&e.hp>0)v+=e.shared?3:1/(Math.max(0,e.x)+1.2);});sc.push({r,v});}
 sc.sort((a,c)=>c.v-a.v);const rows=sc.slice(0,n).filter(x=>x.v>0).map(x=>x.r);if(!rows.length){btNote('No hay enemigos que limpiar ahora mismo.');return;}
 b.cheese-=cost;b.wild.used++;let k=0;
 b.enemies.forEach(e=>{if(rows.includes(e.row)&&e.hp>0){if(e.shared){if(e.row===rows[0])dmgEnemy(e,e.shared.max*.05*rows.length);}else{e.hp=0;e.noLoot=true;k++;}}});
 rows.forEach(r=>{b.mowers.push({row:r,x:-.5,wild:true});fxRing(bgx(0)+40,bgy(r)+BG.ch/2,'#ff9f43',60);});b.sh=10;
 btBanner('¡COMODÍN!',k+' enemigos limpiados en '+rows.length+' fila(s)','#ff9f43');}

function btEnd(win,surrender){const b=bt;if(!b||b.phase==='win'||b.phase==='lose')return;btClearSaved();b.phase=win?'win':'lose';b.paused=false;
 const L=b.L,res={win,items:{},stake:b.stake,gift:null,gift2:null,stars:0,surrender:!!surrender,xp:0,lostItems:null,throttled:false,first:false};
 if(win){const stars=b.mowUsed===0?3:b.mowUsed<=2?2:1,first=L>defProg().cleared;res.stars=stars;res.first=first;
  const mul=balReplayMul(first)*(b.el?1.15:1),items={};Object.entries(refLevelReward(L)).forEach(([k,v])=>items[k]=Math.max(1,Math.round(v*mul)));
  const r=refAdd(items,'Defensa · nivel '+L+' superado','ganancia',true);Object.keys(items).forEach(k=>{if(r[k])res.items[k]=r[k];});res.throttled=!!r._throttled;
  if(b.stake.tier>0){const st=b.stake;refAdd({[st.res]:st.amt},'Apuesta devuelta');const extra=refAdd({[st.res]:st.payout-st.amt},'Apuesta ganada en la Defensa','ganancia',true);res.items[st.res]=(res.items[st.res]||0)+st.amt+(extra[st.res]||0);res.payout=st.amt+(extra[st.res]||0);}
  if(first){const gs=b.el?[]:REF_MICE.filter(m=>m.unlock===L);gs.forEach(g=>refGiveMouse(g.id,'normal',1));if(gs.length)res.gift=gs[0].id;defProg().cleared=L;
   if(L%5===0&&!b.el){const un=REF_MICE.filter(m=>refMouseUnlocked(m.id)),pk=un[Math.floor(Math.random()*un.length)];if(pk){const v=L%10===0?'real':'elite';refGiveMouse(pk.id,v,1);res.gift2={id:pk.id,v};}}}
  defProg().stars[L]=Math.max(defProg().stars[L]||0,stars);defProg().wins++;res.xp=Math.round((10+3*L)*(first?1:.5));refXp(res.xp,'defensa');
  fxConfetti(90);btBanner('¡VICTORIA!','','#ffd166');}
 else{defProg().losses++;const cons=Math.max(0,b.wave+1);if(cons){res.items={comida:cons};refAdd(res.items,'Consuelo de la Defensa');}
  const lost={};['comida','semillas','madera','tela'].forEach(k=>{const have=ref.res[k]||0,x=Math.min(balLossCap(L),Math.floor(have*balLossPct(L)));if(x>0)lost[k]=x;});
  if(Object.keys(lost).length){refSpend(lost,'Granja atacado (Defensa nivel '+L+')');res.lostItems=lost;}
  if(b.stake.tier>0)res.lost=b.stake.amt;res.xp=3+Math.min(10,Math.max(0,b.wave+1));refXp(res.xp,'defensa');}
 b.res=res;refSave();}

// ---------- Dibujo ----------
function drawDefSelect(){const L=def.lv,D=refLevelDef(L),locked=L>defProg().cleared+1,st=defProg().stars[L]||0;
 rPanel(8,102,464,70,{});txt(refZone(L).toUpperCase(),240,124,'800 11px Quicksand,sans-serif','#8fe9c9');
 rBtn(16,128,46,38,'◀','rf:dprev',{off:L<=1,note:'Este es el primer nivel.',fs:15});rBtn(418,128,46,38,'▶','rf:dnext',{off:L>=defProg().cleared+1,note:'Supera este nivel para abrir el siguiente.',fs:15});
 txt('NIVEL '+L+(D.boss?'  ·  👹 JEFE':''),240,156,'900 24px Quicksand,sans-serif',D.boss?'#ff8eae':'#ffd166');
 txt('★'.repeat(st)+'☆'.repeat(3-st)+(L<=defProg().cleared?'  superado':locked?'  🔒 bloqueado':'  ¡disponible!'),240,184,'800 13px Quicksand,sans-serif',locked?'#ff9eae':'#ffe38f');
 rPanel(8,196,464,160,{});txt('LO QUE VIENE',240,216,'900 12px Quicksand,sans-serif','#ffd166');
 txt('🌊 '+D.waves+' oleadas   ·   👹 '+D.total+' enemigos   ·   🧀 empiezas con '+(D.start+refPlayerCheese()+(typeof refTreeStartCheese==='function'?refTreeStartCheese():0)),240,236,'800 12.5px Quicksand,sans-serif','#fff');
 const ts=D.types.slice(-8),sx=240-(ts.length-1)*29;ts.forEach((tp,i)=>{drawEnemy(tp,sx+i*58,288,REF_ENEMY[tp].big?52:40,{still:true,t:tick/60,ph:i});txt(REF_ENEMY[tp].n.split(' ').slice(-1)[0].replace('de','').trim()||REF_ENEMY[tp].n,sx+i*58,318,'700 8.5px Quicksand,sans-serif','#cdb6ea');});
 const nw=ts.filter(x=>REF_ENEMY_UNLOCK.some(e=>e[0]===x&&e[1]===L));rWrap(nw.length?'¡Nuevo enemigo: '+REF_ENEMY[nw[0]].n+'! '+REF_ENEMY[nw[0]].desc:D.boss?'¡Jefe final: '+refBossFor(L).n+'! '+refBossFor(L).desc:'Enemigos conocidos, pero más numerosos y rápidos.',240,338,440,13,'700 10.5px Quicksand,sans-serif',nw.length||D.boss?'#ff9eae':'#b79cd6','center',2);
 rPanel(8,364,464,84,{});const rw={};Object.entries(refLevelReward(L)).forEach(([k,v])=>rw[k]=Math.max(1,Math.round(v*balReplayMul(L>defProg().cleared))));txt(L>defProg().cleared?'AL GANAR':'AL GANAR (repetir paga la mitad)',240,384,'900 12px Quicksand,sans-serif','#ffd166');txt(refCostText(rw),240,406,'900 15px Quicksand,sans-serif','#fff');
 const g=REF_MICE.find(m=>m.unlock===L);txt(g&&L>defProg().cleared||L%5===0&&L>defProg().cleared?'🎁 Primera vez: desbloqueas y recibes un '+g.n:L%5===0&&L>defProg().cleared?'🎁 Premio de hito: un ratón '+(L%10===0?'Real 👑':'Élite ⭐')+' al azar':'Además puedes apostar recursos para ganar más.',240,428,'700 11px Quicksand,sans-serif',g&&L>defProg().cleared?'#8fe9c9':'#b79cd6');
 rBtn(60,462,360,52,'⚔ Preparar defensa','rf:dprep',{off:locked,note:'Supera primero el nivel '+(L-1)+'.',fs:17,col:'#06d6a0',fill:'#0a6b55',fill2:'#06432f'});
 {const sv=btSaved();if(sv)rBtn(60,616,360,40,'▶ Continuar batalla guardada · Nivel '+sv.L,'rf:bresume',{fs:13,col:'#ffd166'});}
 {const el=def.mode==='elemental';rPanel(8,526,464,86,{});
  rBtn(16,534,224,36,'🛡 Clásico','rf:mode:clasico',{fs:13,sel:!el});rBtn(248,534,216,36,'🔮 Elemental','rf:mode:elemental',{fs:13,sel:el,col:'#c8a2ff'});
  rWrap(el?'Runas de elemento, estados y reacciones (💧+⚡…) y clima con efecto real. Tiene su propio avance de niveles y paga +15%.':'La defensa de siempre. El clima es solo de adorno. Aguanta todas las oleadas y defiende tus haciendas.',240,590,440,13,'600 10.5px Quicksand,sans-serif','#e9ddf7','center',3);
  if(el){rBtn(16,660,224,34,'🔮 Runas ('+refRuneTotal()+')','rf:druneS',{fs:12,r:12,col:'#c8a2ff'});rBtn(248,660,216,34,'❓ ¿Cómo funcionan?','rf:eg',{fs:12,r:12,col:'#ffd166'});}}
 txt('Tienes '+REF_MICE.filter(m=>refOwnedTotal(m.id)>0).length+' de '+REF_MICE.length+' tipos de ratón ('+REF_MICE.reduce((n,m)=>n+refOwnedTotal(m.id),0)+' en total)',240,640,'700 10.5px Quicksand,sans-serif','#b79cd6');}

function drawDefPrep(){const L=def.lv,D=refLevelDef(L),owned=REF_MICE.filter(m=>refOwnedTotal(m.id)>0),slots=refDeckSlots();
 const pg=Math.min(def.page||0,Math.max(0,Math.ceil(owned.length/10)-1)),pages=Math.ceil(owned.length/10);
 txt((def.mode==='elemental'?'🔮 ':'')+'PREPARA TU DEFENSA · NIVEL '+L,240,118,'900 14px Quicksand,sans-serif','#ffd166');
 txt('Elige hasta '+slots+' ratones ('+def.deck.length+'/'+slots+')'+(pages>1?' · página '+(pg+1)+'/'+pages:'')+(def.mode==='elemental'?'. Círculo 🔮 = runa (+20% 🧀).':'. Toca para añadir o quitar.'),240,138,'700 11.5px Quicksand,sans-serif','#e9c6ff');
 if(pages>1){rBtn(8,100,46,26,'◀','rf:dpgb',{fs:12,r:9});rBtn(426,100,46,26,'▶','rf:dpg',{fs:12,r:9});}
 owned.slice(pg*10,pg*10+10).forEach((m,i)=>{const x=8+(i%5)*94,y=148+Math.floor(i/5)*84,on=def.deck.includes(m.id),v=refBestVar(m.id);
  rPanel(x,y,88,78,{fill:on?'rgba(6,112,90,.9)':'rgba(18,8,34,.92)',stroke:def.focus===m.id?'#ffd166':on?'#06d6a0':'#4a3270',lw:on||def.focus===m.id?2.6:1.4,r:10});
  drawMouse(m.id,x+44,y+34,40,{v,still:true});txt(m.n,x+44,y+66,'800 10px Quicksand,sans-serif','#fff');if(on)txt('✓',x+78,y+14,'900 15px Quicksand,sans-serif','#8fe9c9');
  if(def.mode==='elemental'){const el=refRuneFor(m.id);rCirc(x+76,y+62,10,el?'rgba(10,4,20,.9)':'rgba(10,4,20,.55)',el?REF_ELEM[el].col:'#6a4a90',1.6);txtS(el?REF_ELEM[el].ico:'🔮',x+76,y+66,el?'11px sans-serif':'9px sans-serif','#fff');rHit(x+62,y+48,26,28,'rf:drune:'+m.id,4);}
  if(v!=='normal')txt(REF_VAR[v].ico,x+10,y+14,'13px sans-serif','#fff');rHit(x,y,88,78,'rf:dk:'+m.id);});
 const fm=def.focus&&REF_MOUSE[def.focus];
 rPanel(8,320,464,76,{fill:'rgba(30,14,54,.96)',stroke:'#ffd166'});
 if(fm){const v=refBestVar(fm.id)||'normal',s=refUnitStats(fm.id,v,refTrainLv(fm.id));txt(fm.n+' · '+fm.role,240,340,'900 13px Quicksand,sans-serif','#ffd166');rWrap(fm.legend,240,357,444,14,'600 11px Quicksand,sans-serif','#fff','center',2);txt('Usará: '+REF_VAR[v].n+' Nv '+s.lv+' · ❤ '+s.hp+(s.dmg?' · ⚔ '+s.dmg:'')+' · cuesta '+s.cost+' 🧀',240,390,'700 10px Quicksand,sans-serif','#8fe9c9');}
 // apuesta
 const si=defStakeInfo();rPanel(8,404,464,148,{});txt('🎲 APUESTA (opcional): arriesga recursos y gana más',240,424,'900 12px Quicksand,sans-serif','#ffd166');
 rHit(64,432,352,34,'rf:tip:'+ref.stake.res,3);rBtn(16,432,40,34,'◀','rf:sresb',{fs:13,r:10});rBtn(424,432,40,34,'▶','rf:sres',{fs:13,r:10});txt(refRes(ref.stake.res)+' '+REF_RES_DEF[ref.stake.res].n+' (tienes '+(ref.res[ref.stake.res]||0)+')',240,454,'800 13px Quicksand,sans-serif','#fff');
 for(let t=0;t<4;t++){const x=14+t*115,amt=t?REF_STAKE_AMT[ref.stake.res][t-1]:0,can=(ref.res[ref.stake.res]||0)>=amt;
  rBtn(x,474,108,46,REF_STAKE_NAME[t],'rf:stier:'+t,{fs:11,sel:ref.stake.tier===t&&can,off:!can,note:'No tienes suficiente '+REF_RES_DEF[ref.stake.res].n+' para esta apuesta.',sub:t?amt+' '+refRes(ref.stake.res)+' → ×'+REF_STAKE_MULT[t-1]:'sin riesgo',subCol:'#ffd166'});}
 const eff=si.tier>0&&(ref.res[si.res]||0)>=si.amt;
 txt(eff?'Si ganas todas las oleadas: recibes '+si.payout+' '+refRes(si.res)+' (+'+(si.payout-si.amt)+'). Si pierdes: pierdes '+si.amt+'.':'Sin apuesta: no arriesgas nada y ganas las recompensas normales.',240,540,'700 10.5px Quicksand,sans-serif',eff?'#ffe38f':'#b79cd6');
 rBtn(60,564,360,52,'¡Defender!','rf:dgo',{off:!def.deck.length,note:'Elige al menos un ratón.',fs:19,col:'#06d6a0',fill:'#0a6b55',fill2:'#06432f'});
 rBtn(140,624,200,34,'← Cambiar nivel','rf:dsel',{fs:11.5,r:12});
 if(refToast){const a=Math.min(1,refToast.life/30);ctx.globalAlpha=a;rPanel(12,662,456,40,{fill:'rgba(12,5,22,.96)',stroke:refToast.col});rWrap(refToast.t,240,679,436,14,'700 11.5px Quicksand,sans-serif',refToast.col,'center',2);ctx.globalAlpha=1;}}

function drawBattle(){const b=bt,D=b.D,zc=BG_COLORS[Math.min(4,Math.floor((b.L-1)/5))];
 ctx.save();if(b.sh>0)ctx.translate((Math.random()-.5)*b.sh,(Math.random()-.5)*b.sh);
 // HUD
 rBtn(8,6,40,34,'⏸','rf:bpause',{fs:15,r:12});txt('Nivel '+b.L+' · '+D.zone,232,28,'900 14px Quicksand,sans-serif','#ffd166');if(WX[b.wx]){rBtn(396,6,76,34,WX[b.wx].ico+' '+WX[b.wx].n.split(' ')[0],'rf:wxinfo',{fs:11,r:12});}
 rPanel(8,48,96,42,{fill:'rgba(20,10,0,.9)',stroke:'#ffd166'});txt('🧀',26,76,'20px sans-serif','#fff');txt(String(Math.floor(b.cheese)),72,77,'900 19px Quicksand,sans-serif','#ffe38f');
 const tkUse=REF_TOKS.filter(k=>k!=='queso'&&b.cards.some(c=>c.st.cost2&&c.st.cost2.k===k||c.st.tok===k));
 if(tkUse.length){rPanel(108,48,tkUse.length*40+6,42,{fill:'rgba(20,10,30,.9)',stroke:'#c39bff'});tkUse.forEach((k,i)=>{const x=114+i*40;txtS(REF_TOK[k].ico,x+10,68,'15px sans-serif','#fff');txtS(String(Math.floor(b.tok[k]||0)),x+20,84,'900 12px Quicksand,sans-serif',REF_TOK[k].col);});}
 const wx=tkUse.length?108+tkUse.length*40+10:108;
 rPanel(wx,48,472-wx,42,{});const totalT=b.endAt,wv=Math.max(1,b.wave+1);
 txt(b.phase==='prep'?'EMPIEZA EN '+Math.max(0,Math.ceil(b.waveStart[0]-b.t))+'s':'OLEADA '+wv+' / '+b.waveStart.length,wx+66,63,'900 13px Quicksand,sans-serif',b.phase==='prep'?'#8fe9c9':'#fff');
 const left=b.enemies.length+(b.spawn.length-b.si);txt('👹 '+left,452,63,'900 14px Quicksand,sans-serif','#ff9eae');
 const bw=472-wx-24;ctx.fillStyle='rgba(0,0,0,.55)';rr(wx+8,74,bw,9,4);ctx.fill();ctx.fillStyle='#ff9f43';rr(wx+8,74,Math.max(3,bw*Math.min(1,b.t/totalT)),9,4);ctx.fill();
 b.waveStart.forEach((t,i)=>{const fx=wx+8+bw*Math.min(1,t/totalT);txt('🚩',fx,73,'11px sans-serif','#fff');});
 // campo
 for(let r=0;r<BG.rows;r++)for(let c=0;c<BG.cols;c++){ctx.fillStyle=(r+c)%2?zc[0]:zc[1];ctx.fillRect(bgx(c),bgy(r),BG.cw,BG.ch);rHit(bgx(c),bgy(r),BG.cw,BG.ch,'rf:cell:'+r+':'+c,0);}
 ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=3;ctx.strokeRect(BG.x,BG.y,BG.cols*BG.cw,BG.rows*BG.ch);ctx.fillStyle='rgba(8,2,16,.55)';ctx.fillRect(0,BG.y,BG.x,BG.rows*BG.ch);
 const selCard=b.cards[b.sel];
 if(selCard&&!b.shovel&&hoverCell()){const hc=hoverCell();ctx.globalAlpha=.55;drawMouse(selCard.id,bgx(hc.c)+BG.cw/2,bgy(hc.r)+BG.ch/2+6,40,{v:selCard.v,still:true});ctx.globalAlpha=1;ctx.strokeStyle='#06d6a0';ctx.lineWidth=2;ctx.strokeRect(bgx(hc.c)+1,bgy(hc.r)+1,BG.cw-2,BG.ch-2);}
 // ratoneras
 for(let r=0;r<BG.rows;r++){const y=bgy(r)+BG.ch/2;if(b.mow[r]===0){rr(4,y-10,26,20,4);ctx.fillStyle='#b07a40';ctx.fill();ctx.strokeStyle='#4a2d10';ctx.lineWidth=1.5;ctx.stroke();rPoly([[7,y-4],[10,y-9],[13,y-4],[16,y-9],[19,y-4],[22,y-9],[25,y-4]],'#d6dbe6','#555',1);txt('🧀',17,y+8,'9px sans-serif','#fff');}}
 b.mowers.forEach(m=>{const x=bgx(0)+m.x*BG.cw,y=bgy(m.row)+BG.ch/2;rr(x-14,y-10,28,20,4);ctx.fillStyle='#e0a53a';ctx.fill();ctx.strokeStyle='#4a2d10';ctx.stroke();txt('💥',x+10,y+6,'16px sans-serif','#fff');});
 // por fila: unidades y enemigos
 for(let r=0;r<BG.rows;r++){
  b.units.filter(u=>u.row===r).forEach(u=>{const x=bgx(u.col)+BG.cw/2,y=bgy(r)+BG.ch/2+6,pop=Math.min(1,u.born*5);drawMouse(u.id,x,y,36*(.6+.4*pop),{v:u.v,t:tick/60,ph:u.ph,atk:u.atk,hit:u.hit>0?u.hit*3:0,fuse:u.fuse>0&&u.arch==='bomb',charge:u.arch==='collector'?1-u.t/u.st.rate:0});
   if(u.elem){rCirc(x-15,y-14,6.5,'rgba(10,4,20,.85)',REF_ELEM[u.elem].col,1.6);txtS(REF_ELEM[u.elem].ico,x-15,y-10,'9px sans-serif','#fff');}
   if(u.buf>0){ctx.globalAlpha=.5+.3*Math.sin(tick*.2);txtS('⬆',x+14,y-12,'11px sans-serif','#fff');ctx.globalAlpha=1;}
   if(u.hp<u.st.hp&&u.arch!=='bomb')drawHpBar(x,y-22,28,u.hp/u.st.hp);});
  b.enemies.filter(e=>e.row===r&&!e.shared).sort((a,c)=>c.x-a.x).forEach(e=>{const big=!!REF_ENEMY[e.type].big,sz=big?84:40,x=bgx(0)+(e.x+.35)*BG.cw,y=bgy(r)+BG.ch/2+(big?-8:3)-(e.jump>0?Math.sin(e.jump/.6*Math.PI)*22:0);
   if(e.elite){ctx.strokeStyle='rgba(255,93,143,.85)';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(x,y+(big?30:17),big?30:17,6,0,0,TAU);ctx.stroke();}
   if(b.el){const ic=(e.stunT>0&&e.frz>0)?'🧊':e.burnT>0?'🔥':e.wetT>0?'💧':'';if(ic)txtS(ic,x,y-(big?50:24),'12px sans-serif','#fff');}
   drawEnemy(e.type,x,y,sz,{t:e.eat?e.t*1.6:e.t,ph:e.ph,hit:e.hit>0?e.hit*3:0,frozen:e.slowT>0,armor:e.armor>0?1:0,jump:e.jump>0?1:0});
   if(e.hp<e.maxhp-(REF_ENEMY[e.type].armor||0)||e.armor<(REF_ENEMY[e.type].armor||0))drawHpBar(x,y-(big?52:30),big?50:28,(e.hp+e.armor)/e.maxhp);});}
 // jefe final de vida compartida (ocupa todas las filas)
 if(b.boss&&b.boss.hp>0){const B=b.boss,bx=bgx(0)+(B.x+.35)*BG.cw,by=BG.y+BG.rows*BG.ch/2,sz=230;drawEnemy(B.def.id,Math.min(bx+10,400),by-10,sz,{t:B.t*1.5,ph:0,hit:B.hit>0?B.hit*3:0,frozen:B.slowT>0});
  ctx.fillStyle='rgba(0,0,0,.7)';rr(90,BG.y+3,300,13,5);ctx.fill();ctx.fillStyle='#ff5d8f';rr(90,BG.y+3,Math.max(3,300*B.hp/B.max),13,5);ctx.fill();txtS('👹 '+B.def.n+' · '+Math.ceil(100*B.hp/B.max)+'%',240,BG.y+13.5,'900 10px Quicksand,sans-serif','#fff');}
 // proyectiles y efectos
 b.proj.forEach(p=>{const x=bgx(0)+p.x*BG.cw,y=bgy(p.row)+BG.ch/2+2-(p.arc?Math.sin(Math.min(1,(p.x%3)/3)*Math.PI)*14:0);
  if(p.k==='arrow'){ctx.strokeStyle='#e8d5b0';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x-12,y);ctx.lineTo(x+4,y);ctx.stroke();rPoly([[x+4,y-3],[x+10,y],[x+4,y+3]],'#dde');}
  else if(p.k==='frost'){rCirc(x,y,6,'#aeeaff','#fff',1.5);rCirc(x-6,y,3,'rgba(174,234,255,.5)');}
  else if(p.k==='ball')rCirc(x,y,8,'#ffd84d','#b8860b',1.5);
  else if(p.k==='beam'){ctx.strokeStyle='#fff7a8';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-26,y);ctx.lineTo(x+4,y);ctx.stroke();ctx.strokeStyle='#ffe14d';ctx.lineWidth=2;ctx.stroke();}
  else if(p.k==='bolt'){ctx.strokeStyle='#cfd6e6';ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(x-14,y);ctx.lineTo(x+5,y);ctx.stroke();rPoly([[x+5,y-3.5],[x+12,y],[x+5,y+3.5]],'#fff');}
  else if(p.k==='fire'){rCirc(x,y,6,'#ff9f43','#ff5d3a',1.5);rCirc(x-5,y,3.5,'rgba(255,200,80,.6)');}
  else if(p.k==='bubble'){rCirc(x,y,7,'rgba(159,228,255,.45)','#9fe4ff',1.6);}
  else if(p.k==='net'){ctx.strokeStyle='#e8f5d0';ctx.lineWidth=1.4;rCirc(x,y,7,null,'#e8f5d0',1.4);ctx.beginPath();ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.moveTo(x,y-7);ctx.lineTo(x,y+7);ctx.stroke();}
  else if(p.k==='note'){txtS('♪',x,y+5,'900 16px sans-serif','#ff9ed2');}
  else if(p.k==='stone'){rCirc(x,y,4.5,'#9a8a74','#5a4a3a',1.2);}
  else rCirc(x,y,6,'#ffd84d','#b8860b',1.5);});
 b.vis.forEach(v=>{const a=v.life/v.max;if(v.k==='arc'){ctx.strokeStyle='rgba(255,236,120,'+a+')';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(bgx(0)+(v.x1+.35)*BG.cw,bgy(v.r1)+BG.ch/2);ctx.lineTo(bgx(0)+(v.x2+.35)*BG.cw,bgy(v.r2)+BG.ch/2);ctx.stroke();return;}if(v.k==='cloud'){ctx.globalAlpha=a*.6;const x0=bgx(0)+v.x*BG.cw,y=bgy(v.row)+BG.ch/2;for(let i=0;i<7;i++){rCirc(x0+i*v.len*BG.cw/7+Math.sin(tick*.2+i)*3,y+Math.sin(i*2)*8,9+i*1.4,'#9cf08a');}ctx.globalAlpha=1;}
  else if(v.k==='btn'){const p=1-v.life/v.max,x=bgx(0)+(v.x+(v.tx-v.x)*p)*BG.cw,y=bgy(v.row)+BG.ch/2-Math.sin(p*Math.PI)*10;rCirc(x,y,5,'#ffd166','#b8860b',1.2);}});
 b.pellets.forEach(p=>{const bob=Math.sin(tick*.12+p.id)*2,lock=!p.own&&!btHasCol(p.row);ctx.save();if(lock)ctx.globalAlpha=.45;ctx.shadowColor=lock?'#888':'#ffd166';ctx.shadowBlur=lock?0:12;ctx.font='22px sans-serif';ctx.textAlign='center';ctx.fillText(REF_TOK[p.tok||'queso'].ico,p.x,p.y+bob+8);ctx.restore();txt(lock?'🔒 sin Recolector':'+'+p.val,p.x,p.y-12+bob,'800 '+(lock?8:10)+'px Quicksand,sans-serif',lock?'#ffb4c0':'#fff');rHit(p.x-22,p.y-22,44,44,'rf:pel:'+p.id,6);});
 wxDraw(b.wx,BG.x,BG.y,BG.cols*BG.cw,BG.rows*BG.ch,tick,Math.min(1,(b.wxT=(b.wxT||0)+.03)));
 ctx.restore();
 // leyenda de la carta elegida
 rPanel(8,452,464,56,{fill:'rgba(18,8,34,.96)'});
 if(b.shovel)rWrap('🔨 MODO QUITAR: toca un ratón para retirarlo (recuperas 25% del queso). Vuelve a tocar 🔨 para salir.',240,474,440,15,'700 11.5px Quicksand,sans-serif','#ffd166','center',2);
 else if(selCard){const m=REF_MOUSE[selCard.id];btPickVar(selCard);txt(m.n+' '+(selCard.v!=='normal'?REF_VAR[selCard.v].ico+REF_VAR[selCard.v].n:'')+' · '+m.role+' · '+selCard.st.cost+' 🧀'+(selCard.st.cost2?' + '+selCard.st.cost2.n+REF_TOK[selCard.st.cost2.k].ico:''),240,468,'900 12px Quicksand,sans-serif','#ffd166');rWrap(m.legend,240,482,448,12,'600 10px Quicksand,sans-serif','#fff','center',2);}
 else rWrap('Elige una carta de abajo y toca una casilla. Un ratón del mismo tipo puesto ENCIMA de otro lo mejora. ¡Toca lo que sueltan los recolectores!',240,470,440,14,'700 11.5px Quicksand,sans-serif','#cdb6ea','center',2);
 // cartas
 const n=b.cards.length,cw=Math.min(58,Math.floor(464/n)-4);b.cards.forEach((c,i)=>{const x=8+i*(cw+4),y=514,on=b.sel===i,afford=btCanPay(c);
  rPanel(x,y-(on?4:0),cw,88,{fill:on?'rgba(6,112,90,.95)':'rgba(24,11,42,.95)',stroke:on?'#06d6a0':afford&&c.cd<=0?'#9b5de5':'#4a3d60',lw:on?3:1.6,r:10});
  ctx.globalAlpha=afford&&c.cd<=0?1:.55;drawMouse(c.id,x+cw/2,y+32-(on?4:0),32,{v:c.v,still:true});ctx.globalAlpha=1;
  if(c.elem)txtS(REF_ELEM[c.elem].ico,x+10,y+11-(on?4:0),'11px sans-serif','#fff');
  txtS(REF_MOUSE[c.id].n.slice(0,9),x+cw/2,y+56-(on?4:0),'800 9px Quicksand,sans-serif','#fff');txtS('🧀'+c.st.cost,x+cw/2,y+70-(on?4:0),'900 11px Quicksand,sans-serif',bt.cheese>=c.st.cost?'#ffe38f':'#ff9eae');
  if(c.st.cost2)txtS(REF_TOK[c.st.cost2.k].ico+c.st.cost2.n,x+cw/2,y+83-(on?4:0),'900 10px Quicksand,sans-serif',(b.tok[c.st.cost2.k]||0)>=c.st.cost2.n?'#8fe9c9':'#ff9eae');
  {const pl=b.units.filter(x2=>x2.id===c.id).length;txtS(pl+'/'+c.cap,x+cw-12,y+11-(on?4:0),'800 9px Quicksand,sans-serif',pl>=c.cap?'#ff9eae':'#8fe9c9');}
  if(c.cd>0){ctx.fillStyle='rgba(0,0,0,.6)';rr(x,y,cw,88*(c.cd/c.cdMax),10);ctx.fill();txt(Math.ceil(c.cd)+'s',x+cw/2,y+44,'900 13px Quicksand,sans-serif','#fff');}
  rHit(x,y,cw,88,'rf:card:'+i,2);});
 // controles
 rBtn(8,608,89,36,b.shovel?'🔨 Quitando':'🔨 Quitar','rf:bshovel',{fs:11,sel:b.shovel});
 rBtn(101,608,89,36,b.phase==='prep'?'▶ Empezar':'▶ en curso','rf:bskip',{fs:11,off:b.phase!=='prep',note:'La primera oleada ya empezó.'});
 rBtn(194,608,89,36,'⏩ x'+b.speed,'rf:bspeed',{fs:11,sel:b.speed===2});
 rBtn(287,608,89,36,'🏳 Rendirse','rf:bquit',{fs:11,col:'#ff5d8f'});
 rBtn(380,608,92,36,'❔ Ayuda','rf:bhelp',{fs:11,col:'#7fdcff'});
 {const wc=btWildCost(b.wild.n,b.wild.used),left=3-b.wild.used;rBtn(8,650,150,36,'🌪 Limpiar '+b.wild.n+(b.wild.n===8?' (todas)':b.wild.n===1?' fila':' filas'),'rf:bwildn',{fs:11.5,col:'#ff9f43',sub:'toca para cambiar',subCol:'#ffd7a0'});
  rBtn(164,650,308,36,'🌪 Usar comodín · '+wc+' 🧀','rf:bwild',{fs:12.5,col:'#ff9f43',fill:'#6b3a0a',fill2:'#43240a',off:left<=0||b.cheese<wc,note:left<=0?'Ya usaste el comodín 3 veces.':'Te faltan '+Math.ceil(wc-b.cheese)+' 🧀 para este comodín.',sub:'quedan '+left+' · limpia las filas más peligrosas',subCol:'#ffd7a0'});}
 const si=b.stake;if(si.tier>0)txtS('🎲 En juego: '+si.amt+' '+refRes(si.res)+' → si ganas recibes '+si.payout+' '+refRes(si.res),240,706,'800 11.5px Quicksand,sans-serif','#ffd7a0');
 else txtS('Sin apuesta: no arriesgas nada.',240,706,'600 10.5px Quicksand,sans-serif','#9d88b8');
 if(b.note){ctx.globalAlpha=Math.min(1,b.note.life/30);rPanel(20,420,440,30,{fill:'rgba(12,5,22,.95)',stroke:'#ff9eae'});txt(b.note.t.length>70?b.note.t.slice(0,68)+'…':b.note.t,240,440,'700 10.5px Quicksand,sans-serif','#ffd7dc');ctx.globalAlpha=1;}
 if(b.ban.t>0){const a=Math.min(1,b.ban.t/30),sc=1+Math.max(0,(b.ban.t-110)/20)*.4;ctx.save();ctx.globalAlpha=a;ctx.translate(240,250);ctx.scale(sc,sc);ctx.lineJoin='round';ctx.font='900 34px Quicksand,sans-serif';ctx.textAlign='center';ctx.lineWidth=8;ctx.strokeStyle='#1a0830';ctx.strokeText(b.ban.txt,0,0);ctx.fillStyle=b.ban.col;ctx.fillText(b.ban.txt,0,0);if(b.ban.sub){ctx.font='800 14px Quicksand,sans-serif';ctx.lineWidth=5;ctx.strokeText(b.ban.sub,0,28);ctx.fillStyle='#fff';ctx.fillText(b.ban.sub,0,28);}ctx.restore();}
 if(btHelp&&b.phase!=='win'&&b.phase!=='lose'){rHit(0,0,W,H,'rf:none',9);ctx.fillStyle='rgba(5,2,12,.93)';ctx.fillRect(0,0,W,H);rPanel(10,90,460,560,{fill:'rgba(22,10,40,.99)',stroke:'#7fdcff',lw:2.5,r:18});txt('CÓMO FUNCIONA LA BATALLA',240,122,'900 15px Quicksand,sans-serif','#ffd166');
  ['🧀 El queso lo producen los Recolectores. Solo se recoge en filas que tengan uno.','🧵🫧🪵💡 Hilo, burbujas, leña y luz los producen el Tejedor, el Burbujero, el Leñador y el Farolero. Los ratones avanzados cuestan queso Y uno de estos.','⬆ MEJORA: pon un ratón del mismo tipo ENCIMA de otro y sube de versión: Normal → Élite → Maestro → Real (y Legendario con dos Reales). Cuesta queso.','🌪 COMODÍN: limpia las filas más peligrosas. 1 fila es barato; limpiar muchas cuesta muchísimo y sube cada vez que lo usas (máx. 3).','👹 JEFE FINAL: ocupa TODAS las filas y comparte su vida: ataca desde cualquier línea.','🪤 Cada fila tiene una ratonera de emergencia (un uso).'].forEach((t,i)=>rWrap(t,240,160+i*66,420,15,'700 12px Quicksand,sans-serif','#fff','center',4));
  rBtn(110,590,260,44,'Entendido','rf:bhelpx',{p:10,fs:16,col:'#06d6a0'});}
 else if(b.paused&&b.phase!=='win'&&b.phase!=='lose'){rHit(0,0,W,H,'rf:none',9);ctx.fillStyle='rgba(5,2,12,.8)';ctx.fillRect(0,0,W,H);txt('⏸ PAUSA',240,300,'900 32px Quicksand,sans-serif','#ffd166');rBtn(110,330,260,50,'▶ Continuar','rf:bresume',{p:10,fs:16,col:'#06d6a0'});rBtn(110,394,260,50,'🏳 Rendirse y salir','rf:bquit',{p:10,fs:14,col:'#ff5d8f',sub:b.stake.tier>0?'perderás tu apuesta':'',subCol:'#ff9eae'});}
 if(b.res)drawBattleResult();}
function hoverCell(){if(IS_TOUCH)return null;const c=Math.floor((mouseX-BG.x)/BG.cw),r=Math.floor((mouseY-BG.y)/BG.ch);return(c>=0&&c<BG.cols&&r>=0&&r<BG.rows)?{r,c}:null;}
function drawBattleResult(){const b=bt,R=b.res;rHit(0,0,W,H,'rf:none',9);ctx.fillStyle='rgba(5,2,12,.82)';ctx.fillRect(0,0,W,H);
 rPanel(24,120,432,470,{fill:'rgba(22,10,40,.98)',stroke:R.win?'#ffd166':'#ff5d8f',lw:3});
 ctx.save();ctx.shadowColor=R.win?'#ffd166':'#ff5d8f';ctx.shadowBlur=18;txt(R.win?'¡VICTORIA!':R.surrender?'Te rendiste':'Derrota',240,172,'900 34px Quicksand,sans-serif',R.win?'#ffd166':'#ff8eae');ctx.restore();
 if(R.win)txt('★'.repeat(R.stars)+'☆'.repeat(3-R.stars),240,206,'900 28px Quicksand,sans-serif','#ffe38f');else txt('Resististe '+Math.max(0,b.wave+1)+' de '+b.waveStart.length+' oleadas',240,204,'700 13px Quicksand,sans-serif','#e9c6ff');
 txt('Enemigos derrotados: '+b.kills+'   ·   Ratoneras usadas: '+b.mowUsed,240,232,'700 11.5px Quicksand,sans-serif','#cdb6ea');
 let y=262;txt(R.win?'RECOMPENSAS':'CONSUELO',240,y,'900 12px Quicksand,sans-serif','#ffd166');y+=10;
 const ent=Object.entries(R.items);if(ent.length){ent.forEach(([k,v],i)=>{const x=240-(ent.length*70)/2+i*70+4;rPanel(x,y+4,64,46,{fill:'rgba(60,32,96,.9)',r:10});txt(refRes(k),x+32,y+26,'20px sans-serif','#fff');txt('+'+v,x+32,y+44,'900 13px Quicksand,sans-serif','#8fe9c9');});}else txt('—',240,y+30,'700 14px Quicksand,sans-serif','#7d6a96');
 y+=66;if(R.win&&R.payout)txt('🎲 Apuesta ganada: recuperas '+R.stake.amt+' y ganas '+(R.payout-R.stake.amt)+' '+refRes(R.stake.res)+' extra',240,y,'800 12px Quicksand,sans-serif','#ffe38f');
 else if(!R.win&&R.lost)txt('🎲 Perdiste tu apuesta de '+R.lost+' '+refRes(R.stake.res),240,y,'800 12px Quicksand,sans-serif','#ff9eae');else txt(R.win?'Sin apuesta esta vez. ¡Arriésgate en el próximo!':'No habías apostado nada: no perdiste recursos.',240,y,'700 11.5px Quicksand,sans-serif','#b79cd6');
 if(R.lostItems){y+=20;txt('🏠 Un enemigo llegó a tu granja: perdiste '+refCostText(R.lostItems),240,y,'800 11px Quicksand,sans-serif','#ff9eae');}
 if(R.xp){y+=20;txt('⭐ +'+R.xp+' XP de jugador'+(R.throttled?'  ·  ⏳ hoy ya recogiste mucho: rinde menos':''),240,y,'800 11px Quicksand,sans-serif','#ffe38f');}
 if(R.gift2){y+=20;txt('🎁 Premio de hito: 1 '+REF_MOUSE[R.gift2.id].n+' '+REF_VAR[R.gift2.v].n+' '+REF_VAR[R.gift2.v].ico,240,y,'800 11px Quicksand,sans-serif','#8fe9c9');}
 if(R.gift){y+=30;const m=REF_MOUSE[R.gift];rPanel(60,y-18,360,64,{fill:'rgba(6,112,90,.6)',stroke:'#06d6a0'});drawMouse(R.gift,100,y+16,40,{still:false});txt('¡Nuevo ratón desbloqueado!',270,y+4,'900 12px Quicksand,sans-serif','#8fe9c9');txt('Recibes 1 '+m.n+' gratis',270,y+24,'800 12px Quicksand,sans-serif','#fff');}
 const by=470;if(R.win)rBtn(70,by,340,46,'Siguiente nivel ▶','rf:bnext',{p:10,fs:15,col:'#06d6a0'});rBtn(70,by+54,160,40,'↻ Reintentar','rf:bretry',{p:10,fs:12.5});rBtn(250,by+54,160,40,'Salir','rf:bexit',{p:10,fs:12.5});}

// ---------- Memoria de la batalla (salir a mitad de la Defensa y retomarla) ----------
function btKey(){return 'cor_rsm_bt_'+(profile?profile.id:'x');}
function btSaved(){try{const o=JSON.parse(localStorage.getItem(btKey())||'null');if(!o||o.v!==1||Date.now()-o.t>30*864e5)return null;return o;}catch(e){return null;}}
function btClearSaved(){try{localStorage.removeItem(btKey());}catch(e){}}
function btSave(){if(window.__noRsm)return;if(!bt||def.stage!=='battle')return;if(bt.phase==='win'||bt.phase==='lose'||bt.res){btClearSaved();return;}
 try{bt.enemies.forEach(e=>{e.bossSeg=!!e.shared;});
  const js=JSON.stringify(bt,(k,v)=>(k==='st'||k==='shared'||k==='D'||k==='vis'||k==='res')?undefined:v);
  localStorage.setItem(btKey(),JSON.stringify({v:1,t:Date.now(),L:bt.L,deck:def.deck,bt:js}));}catch(e){}}
function btResume(){const o=btSaved();if(!o)return;try{const b=JSON.parse(o.bt);b.D=refLevelDef(b.L);b.vis=[];b.res=null;b.paused=true;
  const stOf=(id,v)=>refUnitStats(id,v,refTrainLv(id));
  b.cards.forEach(c=>{c.st=stOf(c.id,c.v);if(c.elem)c.st.cost=Math.round(c.st.cost*REF_RUNE_COST);});b.units.forEach(u=>{u.st=stOf(u.id,u.v);});
  b.enemies.forEach(e=>{if(e.bossSeg&&b.boss)e.shared=b.boss;});
  bt=b;def.lv=b.L;def.deck=o.deck||def.deck;def.stage='battle';btHelp=false;bt.ban={t:110,txt:'¡DE VUELTA!',sub:'Tu batalla sigue donde la dejaste (en pausa)',col:'#8fe9c9'};}catch(e){btClearSaved();refMsg('No pude recuperar esa batalla.','#ff9eae');}}
