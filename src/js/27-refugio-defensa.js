/* ================= REFUGIO v2.1 — DEFENSA =================
   Tablero 9×6. Los Recolectores producen 🧀 queso que usas para colocar defensores; los enemigos
   avanzan por filas; cada fila tiene una ratonera de emergencia; 3-4 oleadas con una gran horda final. */
const BG={cols:9,rows:6,x:34,y:98,cw:47,ch:58};
const BG_COLORS=[['#2f7d4f','#3a8f5c'],['#3a6a3a','#477a45'],['#7a3a6a','#8a4a7a'],['#3a4a7a','#4a5a8a'],['#5a2a4a','#6a3a5a']];
let def={stage:'select',lv:1,deck:[],focus:null,confirmQuit:false};
let bt=null;
const bgx=c=>BG.x+c*BG.cw,bgy=r=>BG.y+r*BG.ch;

// ---------- Selección de nivel / preparación ----------
function defOpen(){def.stage='select';def.lv=Math.max(1,ref.prog.cleared+1);bt=null;}
function defStakeInfo(){const s=ref.stake,amt=s.tier>0?REF_STAKE_AMT[s.res][s.tier-1]:0;return{res:s.res,tier:s.tier,amt,mult:s.tier>0?REF_STAKE_MULT[s.tier-1]:0,payout:s.tier>0?Math.floor(amt*REF_STAKE_MULT[s.tier-1]):0};}
function defPrepare(){const owned=REF_MICE.filter(m=>refOwnedTotal(m.id)>0).map(m=>m.id);
 def.deck=(ref.deck||[]).filter(id=>owned.includes(id)).slice(0,refDeckSlots());
 if(!def.deck.length)def.deck=owned.slice(0,refDeckSlots());def.focus=def.deck[0]||owned[0];def.stage='prep';}
function defAction(id){
 if(id==='rf:dprev'){def.lv=Math.max(1,def.lv-1);return;}
 if(id==='rf:dnext'){def.lv=Math.min(ref.prog.cleared+1,def.lv+1);return;}
 if(id==='rf:dprep'){if(def.lv>ref.prog.cleared+1)return;defPrepare();return;}
 if(id==='rf:dsel'){def.stage='select';return;}
 if(id.startsWith('rf:dk:')){const m=id.slice(6);def.focus=m;const i=def.deck.indexOf(m);if(i>=0)def.deck.splice(i,1);else if(def.deck.length<refDeckSlots())def.deck.push(m);else refMsg('Tu mazo está lleno ('+refDeckSlots()+'). Quita un ratón primero. Mejorar la Granja da más espacios.','#ff9eae');return;}
 if(id==='rf:sres'||id==='rf:sresb'){const i=REF_STAKE_RES.indexOf(ref.stake.res),n=REF_STAKE_RES.length;ref.stake.res=REF_STAKE_RES[(i+(id==='rf:sres'?1:n-1))%n];refSave();return;}
 if(id.startsWith('rf:stier:')){ref.stake.tier=+id.slice(9);refSave();return;}
 if(id==='rf:dgo')return defStart();
 if(id.startsWith('rf:cell:')){const p=id.split(':');return btCell(+p[2],+p[3]);}
 if(id.startsWith('rf:card:')){return btSelectCard(+id.slice(8));}
 if(id.startsWith('rf:pel:')){return btCollect(+id.slice(7));}
 if(id==='rf:bshovel'){if(bt){bt.shovel=!bt.shovel;bt.sel=null;}return;}
 if(id==='rf:bspeed'){if(bt)bt.speed=bt.speed===1?2:1;return;}
 if(id==='rf:bskip'){if(bt&&bt.phase==='prep')bt.t=Math.max(bt.t,bt.waveStart[0]-.02);return;}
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
 const cards=def.deck.map(id=>{const v=refBestVar(id)||'normal',st=refUnitStats(id,v,refTrainLv(id));return{id,v,st,cd:id==='explosivo'?8:0,cdMax:st.cd,cap:btCardCap(id)};});
 // calendario de oleadas
 const waveStart=[],spawn=[];let t0=D.prep;
 const poolOf=(w)=>{const size=L<=9?Math.min(BG.rows,2+Math.ceil(L/3)+w):BG.rows;return [0,1,2,3,4,5].sort(()=>Math.random()-.5).slice(0,size);};
 const pick=(w)=>{const base={muneco:10,sombra:5+L*.3,cono:3+L*.4,saltador:2.5+L*.3,arana:2+L*.2,balde:1.5+L*.35,lanzador:1.5+L*.25},wts=D.types.filter(x=>x!=='gigante').map(tp=>[tp,tp==='muneco'?Math.max(4,base.muneco-L*.4):base[tp]*(1+w*.12)]);
  let tot=wts.reduce((a,b)=>a+b[1],0),r=Math.random()*tot;for(const [tp,wt] of wts){r-=wt;if(r<=0)return tp;}return 'muneco';};
 D.counts.forEach((n,w)=>{waveStart.push(t0);const spread=14+n*.7,last=w===D.waves-1,rp=poolOf(w),rpick=()=>rp[Math.floor(Math.random()*rp.length)];
  for(let i=0;i<n;i++){let tt=t0+(last&&i<n*.35?Math.random()*3.5:Math.random()*spread);let tp=pick(w);
   if(tp==='arana'){for(let k=0;k<3&&i<n;k++,i++)spawn.push({t:tt+k*.3,row:0,type:'arana',wave:w,grp:i,rp});i--;continue;}
   spawn.push({t:tt,row:rpick(),type:tp,wave:w});}
  if(last)for(let b=0;b<D.bossN;b++)spawn.push({t:t0+spread*.6+b*3,row:rpick(),type:'gigante',wave:w});
  t0+=spread+D.gap;});
 // las arañas de un mismo grupo comparten fila
 const rowOf={};spawn.forEach(s=>{if(s.grp!==undefined){if(rowOf[s.grp]===undefined)rowOf[s.grp]=s.rp[Math.floor(Math.random()*s.rp.length)];s.row=rowOf[s.grp];}});
 spawn.sort((a,b)=>a.t-b.t);
 const bonus=(typeof refTreeStartCheese==='function'?refTreeStartCheese():0)+refPlayerCheese();
 bt={D,L,units:[],enemies:[],proj:[],pellets:[],vis:[],mow:Array(BG.rows).fill(0),mowers:[],cheese:D.start+bonus,t:0,spawn,si:0,waveStart,wave:-1,phase:'prep',cards,sel:0,shovel:false,speed:1,paused:false,stake:si,skyT:4,kills:0,mowUsed:0,ban:{t:0},sh:0,endAt:waveStart[waveStart.length-1]+10+D.counts[D.counts.length-1]*.45,res:null,pid:0};
 def.stage='battle';bt.ban={t:150,txt:'¡PREPÁRATE!',sub:'Coloca Recolectores: solo recoges queso de filas con uno',col:'#8fe9c9'};}

// ---------- Acciones del jugador ----------
function btSelectCard(i){if(!bt||bt.phase==='win'||bt.phase==='lose')return;bt.shovel=false;bt.sel=bt.sel===i?null:i;}
function btHasCol(r){return bt.units.some(u=>u.id==='recolector'&&u.row===r);}
function btCollect(pid){if(!bt)return;const i=bt.pellets.findIndex(p=>p.id===pid);if(i<0)return;const p=bt.pellets[i];if(!p.own&&!btHasCol(p.row)){btNote('🔒 Ese queso cayó en una fila sin Recolector: solo se recoge en filas que tengan uno.');return;}bt.pellets.splice(i,1);bt.cheese+=p.val;fxFly(p.x,p.y,60,70,'🧀',0);fxText(p.x,p.y-10,'+'+p.val,'#ffe38f');}
// Cada copia del Cuartel da 3 puestos de SU versión (Real > Élite > Normal). Se usan primero las mejores.
function btCardCap(id){let n=0;REF_VARS.forEach(v=>n+=3*refOwned(id,v));return Math.min(12,Math.max(3,n));}
function btPickVar(card){const used={};bt.units.forEach(u=>{if(u.id===card.id)used[u.v]=(used[u.v]||0)+1;});
 const order=['real','elite','normal'];let pick='normal';for(const v of order){const sup=3*refOwned(card.id,v);if(sup>0&&(used[v]||0)<sup){pick=v;break;}}
 if(pick!==card.v){card.v=pick;card.st=refUnitStats(card.id,pick,refTrainLv(card.id));card.cdMax=card.st.cd;}}
function btCell(r,c){if(!bt||bt.paused||bt.phase==='win'||bt.phase==='lose')return;
 const u=bt.units.find(x=>x.row===r&&x.col===c);
 if(bt.shovel){if(u){bt.units.splice(bt.units.indexOf(u),1);const back=Math.floor(u.st.cost*.25);bt.cheese+=back;fxText(bgx(c)+BG.cw/2,bgy(r)+20,'+'+back+' 🧀','#ffe38f');fxSpark(bgx(c)+BG.cw/2,bgy(r)+30,8,['#bbb','#fff']);}return;}
 const card=bt.cards[bt.sel];if(!card){btNote('Primero elige una carta de abajo y luego toca una casilla.');return;}
 if(u){btNote('Esa casilla ya está ocupada.');return;}
 if(card.cd>0){btNote('Esa carta se está recargando.');return;}
 const placed=bt.units.filter(x=>x.id===card.id).length;btPickVar(card);if(placed>=card.cap){btNote('Ya tienes '+placed+' '+REF_MOUSE[card.id].n+' en el campo (máximo '+card.cap+'). Recluta otra copia en el Cuartel para más puestos.');return;}
 if(bt.cheese<card.st.cost){btNote('Te falta queso: cuesta '+card.st.cost+' 🧀 y tienes '+Math.floor(bt.cheese)+'. ¡Recoge el queso de los Recolectores!');return;}
 bt.cheese-=card.st.cost;card.cd=card.cdMax;
 const nu={id:card.id,v:card.v,st:card.st,row:r,col:c,hp:card.st.hp,t:card.id==='recolector'?card.st.rate*.55:card.st.rate*.4,atk:0,hit:0,born:0,fuse:card.id==='explosivo'?card.st.fuse:0,ph:Math.random()*6};
 bt.units.push(nu);fxSpark(bgx(c)+BG.cw/2,bgy(r)+BG.ch/2+14,8,['#fff','#8fe9c9']);if(typeof SFX!=='undefined'&&SFX.stick)SFX.stick();
 if(card.id==='explosivo')bt.sel=null;}
function btNote(t){bt.note={t,life:150};}

// ---------- Simulación ----------
function dmgEnemy(e,d,pierce){if(e.armor>0&&!pierce){const a=Math.min(e.armor,d);e.armor-=a;d-=a;}e.hp-=d;e.hit=.25;}
function btEnemiesInRow(r){return bt.enemies.filter(e=>e.row===r&&e.hp>0&&e.x<9.6);}
function btBanner(t,sub,col){bt.ban={t:130,txt:t,sub:sub||'',col:col||'#ffd166'};}
function btSpawn(s){const d=REF_ENEMY[s.type],D=bt.D,el=D.eliteP>0&&s.type!=='gigante'&&Math.random()<D.eliteP,hp=d.hp*D.hpMul*(el?1.8:1);
 bt.enemies.push({type:s.type,elite:el,row:s.row,x:9.4+Math.random()*.4,hp,maxhp:hp+(d.armor||0),armor:(d.armor||0)*(el?1.8:1),spd:d.spd*D.spdMul*(.92+Math.random()*.16),dps:d.dps*(el?1.3:1),slowT:0,slow:0,jumped:false,jump:0,hit:0,t:Math.random()*5,rt:0,ph:Math.random()*6,wave:s.wave});}
function btUpdate(dt){const b=bt;if(!b||b.paused||b.phase==='win'||b.phase==='lose')return;b.t+=dt;
 if(b.ban.t>0)b.ban.t--;if(b.note&&--b.note.life<=0)b.note=null;if(b.sh>0)b.sh-=dt*30;
 // oleadas
 if(b.phase==='prep'&&b.t>=b.waveStart[0])b.phase='run';
 for(let w=b.wave+1;w<b.waveStart.length;w++){if(b.t>=b.waveStart[w]){b.wave=w;const last=w===b.waveStart.length-1;btBanner(last?'¡ÚLTIMA OLEADA!':'OLEADA '+(w+1)+' DE '+b.waveStart.length,last?(b.D.boss?'¡Llega el JEFE!':'¡Una gran horda se acerca!'):'¡Defiende tus filas!',last?'#ff5d8f':'#ffd166');if(typeof SFX!=='undefined'&&SFX.danger)SFX.danger();}else break;}
 while(b.si<b.spawn.length&&b.t>=b.spawn[b.si].t){btSpawn(b.spawn[b.si]);b.si++;}
 // queso del cielo
 if(b.phase!=='win'&&(b.skyT-=dt)<=0){b.skyT=9+Math.random()*4;const crow=[0,1,2,3,4,5].filter(r=>btHasCol(r)),rr_=(crow.length&&Math.random()<.65)?crow[Math.floor(Math.random()*crow.length)]:Math.floor(Math.random()*6);b.pellets.push({id:++b.pid,x:bgx(Math.floor(Math.random()*9))+BG.cw/2,y:BG.y-10,ty:bgy(rr_)+BG.ch/2+10,val:25,age:0,sky:true,row:rr_});}
 b.cards.forEach(c=>{if(c.cd>0)c.cd=Math.max(0,c.cd-dt);});
 // unidades
 b.units.forEach(u=>{const st=u.st;u.born+=dt;if(u.atk>0)u.atk=Math.max(0,u.atk-dt*4);if(u.hit>0)u.hit-=dt;u.t-=dt;
  const row=btEnemiesInRow(u.row);
  if(u.id==='recolector'){if(u.t<=0){u.t=st.rate;b.pellets.push({id:++b.pid,x:bgx(u.col)+BG.cw/2+8,y:bgy(u.row)+BG.ch/2,ty:bgy(u.row)+BG.ch/2+12,val:st.amount,age:0,own:true,row:u.row});u.atk=1;}}
  else if(u.id==='guardian'){const f=row.find(e=>e.x<=u.col+1.12&&e.x>u.col+.2);if(f&&u.t<=0){u.t=st.rate;u.atk=1;dmgEnemy(f,st.dmg);}else if(!f&&u.t<0)u.t=0;}
  else if(u.id==='arquero'||u.id==='congelador'){const tg=row.some(e=>e.x>u.col+.3);if(tg&&u.t<=0){u.t=st.rate;u.atk=1;const shots=st.shots||1;for(let s=0;s<shots;s++)b.proj.push({k:u.id==='arquero'?'arrow':'frost',row:u.row,x:u.col+.9-s*.45,dmg:st.dmg,slow:st.slow,slowT:st.slowT});}}
  else if(u.id==='catapulta'){const tg=row.some(e=>e.x>u.col+.8);if(tg&&u.t<=0){u.t=st.rate;u.atk=1;b.proj.push({k:'ball',row:u.row,x:u.col+.9,dmg:st.dmg,splash:st.splash,arc:true});}}
  else if(u.id==='alquimista'){const tg=row.filter(e=>e.x>u.col+.4&&e.x<u.col+.6+st.range);if(tg.length&&u.t<=0){u.t=st.rate;u.atk=1;tg.forEach(e=>dmgEnemy(e,st.dmg,true));b.vis.push({k:'cloud',row:u.row,x:u.col+.7,len:st.range,life:.5,max:.5});}}
  else if(u.id==='sanador'){if(u.t<=0){u.t=st.rate;let any=false;b.units.forEach(o=>{if(o!==u&&Math.abs(o.col-u.col)<=st.radius&&Math.abs(o.row-u.row)<=st.radius&&o.hp<o.st.hp){o.hp=Math.min(o.st.hp,o.hp+st.heal);any=true;fxText(bgx(o.col)+BG.cw/2,bgy(o.row)+10,'+'+st.heal,'#8fe9c9');}});if(any)u.atk=1;}}
  else if(u.id==='trampero'){if(u.t<=0){const on=b.enemies.filter(e=>e.row===u.row&&e.hp>0&&e.x>u.col-.2&&e.x<u.col+1);if(on.length){u.t=st.rate;u.atk=1;on.forEach(e=>{dmgEnemy(e,st.dmg,false);if(st.slow){e.slow=Math.max(e.slow,st.slow);e.slowT=Math.max(e.slowT,1.5);}});}else u.t=0;}}
  else if(u.id==='explosivo'){u.fuse-=dt;if(u.fuse<=0){const cx=u.col+.5;b.enemies.forEach(e=>{if(Math.abs(e.row-u.row)<=1&&Math.abs(e.x+.35-cx)<=st.radius)dmgEnemy(e,st.dmg,true);});b.units.splice(b.units.indexOf(u),1);const px=bgx(u.col)+BG.cw/2,py=bgy(u.row)+BG.ch/2;fxRing(px,py,'#ff9f43',70);fxRing(px,py,'#fff',45);fxSpark(px,py,40,['#ff9f43','#ffd166','#ff5d3a','#fff'],4);b.sh=8;}}});
 // proyectiles
 for(let i=b.proj.length-1;i>=0;i--){const p=b.proj[i];p.x+=(p.k==='ball'?5.5:8)*dt;let hit=null;for(const e of b.enemies){if(e.row===p.row&&e.hp>0&&p.x>=e.x-.1&&p.x<=e.x+.8){if(!hit||e.x<hit.x)hit=e;}}
  if(hit){dmgEnemy(hit,p.dmg,false);if(p.slow){hit.slow=Math.max(hit.slow,p.slow);hit.slowT=Math.max(hit.slowT,p.slowT);}
   if(p.splash)b.enemies.forEach(e=>{if(e!==hit&&Math.abs(e.row-p.row)<=1&&Math.abs(e.x-hit.x)<=1.2)dmgEnemy(e,p.splash,false);});
   const px=bgx(0)+p.x*BG.cw,py=bgy(p.row)+BG.ch/2;fxSpark(px,py,p.k==='ball'?14:5,p.k==='frost'?['#aeeaff','#fff']:p.k==='ball'?['#ffd84d','#fff']:['#ddd','#fff'],p.k==='ball'?3:1.5);if(p.k==='ball')fxRing(px,py,'#ffd84d',34);b.proj.splice(i,1);}
  else if(p.x>10)b.proj.splice(i,1);}
 // enemigos
 b.enemies.forEach(e=>{e.t+=dt;if(e.hit>0)e.hit-=dt;if(e.jump>0)e.jump-=dt;if(e.slowT>0)e.slowT-=dt;
  const sf=e.slowT>0?1-e.slow:1,d=REF_ENEMY[e.type];
  const blk=b.units.filter(u=>u.row===e.row&&u.id!=='trampero'&&e.x<=u.col+1.12&&e.x>u.col+.2).sort((a,b2)=>b2.col-a.col)[0];
  if(blk){if(e.type==='saltador'&&!e.jumped){e.jumped=true;e.jump=.6;e.x=blk.col-.25;}
   else{blk.hp-=e.dps*dt;blk.hit=.2;if(blk.st.thorns)e.hp-=blk.st.thorns*dt;e.eat=true;}}
  else{e.eat=false;
   if(d.ranged){const tg=b.units.filter(u=>u.row===e.row&&u.col+1<=e.x&&e.x-(u.col+1)<=d.ranged.range).sort((a,b2)=>b2.col-a.col)[0];
    if(tg){e.rt-=dt;if(e.rt<=0){e.rt=d.ranged.rate;tg.hp-=d.ranged.dmg;tg.hit=.25;b.vis.push({k:'btn',row:e.row,x:e.x,tx:tg.col+.8,life:.35,max:.35});}}
    else e.x-=e.spd*sf*dt;}
   else e.x-=e.spd*sf*dt;}
  if(e.x<-.15&&e.hp>0){if(b.mow[e.row]===0){b.mow[e.row]=1;b.mowUsed++;b.mowers.push({row:e.row,x:-.5});e.hp=0;btBanner('¡RATONERA!','La trampa de emergencia despejó la fila '+(e.row+1),'#ff9f43');}else{btEnd(false);}}});
 // ratoneras de emergencia
 for(let i=b.mowers.length-1;i>=0;i--){const m=b.mowers[i];m.x+=7*dt;b.enemies.forEach(e=>{if(e.row===m.row&&e.hp>0&&e.x<=m.x+.8&&e.x>m.x-1)e.hp=0;});if(m.x>10)b.mowers.splice(i,1);}
 // unidades muertas
 for(let i=b.units.length-1;i>=0;i--)if(b.units[i].hp<=0){const u=b.units[i];fxSpark(bgx(u.col)+BG.cw/2,bgy(u.row)+BG.ch/2,10,['#bbb','#fff']);b.units.splice(i,1);}
 // enemigos muertos
 for(let i=b.enemies.length-1;i>=0;i--){const e=b.enemies[i];if(e.hp<=0){b.kills++;const px=bgx(0)+(e.x+.35)*BG.cw,py=bgy(e.row)+BG.ch/2;fxSpark(px,py,e.type==='gigante'?40:9,['#e0c288','#fff','#c9a46a']);if(Math.random()<.07)b.pellets.push({id:++b.pid,x:px,y:py,ty:py+10,val:15,age:0,row:e.row});b.enemies.splice(i,1);}}
 // queso
 for(let i=b.pellets.length-1;i>=0;i--){const p=b.pellets[i];p.age+=dt;if(p.y<p.ty)p.y=Math.min(p.ty,p.y+(p.sky?70:50)*dt);if(!p.own&&!btHasCol(p.row)&&p.age>6){b.pellets.splice(i,1);continue;}if(p.age>8){fxFly(p.x,p.y,60,70,'🧀',0);b.cheese+=Math.round(p.val*.6);b.pellets.splice(i,1);}}
 for(let i=b.vis.length-1;i>=0;i--){b.vis[i].life-=dt;if(b.vis[i].life<=0)b.vis.splice(i,1);}
 // victoria
 if(b.si>=b.spawn.length&&b.enemies.length===0&&b.phase!=='win'&&b.phase!=='lose')btEnd(true);}

function btEnd(win,surrender){const b=bt;if(!b||b.phase==='win'||b.phase==='lose')return;b.phase=win?'win':'lose';b.paused=false;
 const L=b.L,res={win,items:{},stake:b.stake,gift:null,gift2:null,stars:0,surrender:!!surrender,xp:0,lostItems:null,throttled:false,first:false};
 if(win){const stars=b.mowUsed===0?3:b.mowUsed<=2?2:1,first=L>ref.prog.cleared;res.stars=stars;res.first=first;
  const mul=balReplayMul(first),items={};Object.entries(refLevelReward(L)).forEach(([k,v])=>items[k]=Math.max(1,Math.round(v*mul)));
  const r=refAdd(items,'Defensa · nivel '+L+' superado','ganancia',true);Object.keys(items).forEach(k=>{if(r[k])res.items[k]=r[k];});res.throttled=!!r._throttled;
  if(b.stake.tier>0){const st=b.stake;refAdd({[st.res]:st.amt},'Apuesta devuelta');const extra=refAdd({[st.res]:st.payout-st.amt},'Apuesta ganada en la Defensa','ganancia',true);res.items[st.res]=(res.items[st.res]||0)+st.amt+(extra[st.res]||0);res.payout=st.amt+(extra[st.res]||0);}
  if(first){const g=REF_MICE.find(m=>m.unlock===L);if(g){refGiveMouse(g.id,'normal',1);res.gift=g.id;}ref.prog.cleared=L;
   if(L%5===0){const un=REF_MICE.filter(m=>refMouseUnlocked(m.id)),pk=un[Math.floor(Math.random()*un.length)];if(pk){const v=L%10===0?'real':'elite';refGiveMouse(pk.id,v,1);res.gift2={id:pk.id,v};}}}
  ref.prog.stars[L]=Math.max(ref.prog.stars[L]||0,stars);ref.prog.wins++;res.xp=Math.round((10+3*L)*(first?1:.5));refXp(res.xp,'defensa');
  fxConfetti(90);btBanner('¡VICTORIA!','','#ffd166');}
 else{ref.prog.losses++;const cons=Math.max(0,b.wave+1);if(cons){res.items={comida:cons};refAdd(res.items,'Consuelo de la Defensa');}
  const lost={};['comida','semillas','madera','tela'].forEach(k=>{const have=ref.res[k]||0,x=Math.min(balLossCap(L),Math.floor(have*balLossPct(L)));if(x>0)lost[k]=x;});
  if(Object.keys(lost).length){refSpend(lost,'Granja atacado (Defensa nivel '+L+')');res.lostItems=lost;}
  if(b.stake.tier>0)res.lost=b.stake.amt;res.xp=3+Math.min(10,Math.max(0,b.wave+1));refXp(res.xp,'defensa');}
 b.res=res;refSave();}

// ---------- Dibujo ----------
function drawDefSelect(){const L=def.lv,D=refLevelDef(L),locked=L>ref.prog.cleared+1,st=ref.prog.stars[L]||0;
 rPanel(8,102,464,70,{});txt(refZone(L).toUpperCase(),240,124,'800 11px Quicksand,sans-serif','#8fe9c9');
 rBtn(16,128,46,38,'◀','rf:dprev',{off:L<=1,note:'Este es el primer nivel.',fs:15});rBtn(418,128,46,38,'▶','rf:dnext',{off:L>=ref.prog.cleared+1,note:'Supera este nivel para abrir el siguiente.',fs:15});
 txt('NIVEL '+L+(D.boss?'  ·  👹 JEFE':''),240,156,'900 24px Quicksand,sans-serif',D.boss?'#ff8eae':'#ffd166');
 txt('★'.repeat(st)+'☆'.repeat(3-st)+(L<=ref.prog.cleared?'  superado':locked?'  🔒 bloqueado':'  ¡disponible!'),240,184,'800 13px Quicksand,sans-serif',locked?'#ff9eae':'#ffe38f');
 rPanel(8,196,464,160,{});txt('LO QUE VIENE',240,216,'900 12px Quicksand,sans-serif','#ffd166');
 txt('🌊 '+D.waves+' oleadas   ·   👹 '+D.total+' enemigos   ·   🧀 empiezas con '+(D.start+refPlayerCheese()+(typeof refTreeStartCheese==='function'?refTreeStartCheese():0)),240,236,'800 12.5px Quicksand,sans-serif','#fff');
 const ts=D.types,sx=240-(ts.length-1)*29;ts.forEach((tp,i)=>{drawEnemy(tp,sx+i*58,288,tp==='gigante'?52:40,{still:true,t:tick/60,ph:i});txt(REF_ENEMY[tp].n.split(' ').slice(-1)[0].replace('de','').trim()||REF_ENEMY[tp].n,sx+i*58,318,'700 8.5px Quicksand,sans-serif','#cdb6ea');});
 const nw=ts.filter(x=>REF_ENEMY_UNLOCK.some(e=>e[0]===x&&e[1]===L));rWrap(nw.length?'¡Nuevo enemigo: '+REF_ENEMY[nw[0]].n+'! '+REF_ENEMY[nw[0]].desc:D.boss?'¡Jefe final: '+REF_ENEMY.gigante.n+'! '+REF_ENEMY.gigante.desc:'Enemigos conocidos, pero más numerosos y rápidos.',240,338,440,13,'700 10.5px Quicksand,sans-serif',nw.length||D.boss?'#ff9eae':'#b79cd6','center',2);
 rPanel(8,364,464,84,{});const rw={};Object.entries(refLevelReward(L)).forEach(([k,v])=>rw[k]=Math.max(1,Math.round(v*balReplayMul(L>ref.prog.cleared))));txt(L>ref.prog.cleared?'AL GANAR':'AL GANAR (repetir paga la mitad)',240,384,'900 12px Quicksand,sans-serif','#ffd166');txt(refCostText(rw),240,406,'900 15px Quicksand,sans-serif','#fff');
 const g=REF_MICE.find(m=>m.unlock===L);txt(g&&L>ref.prog.cleared||L%5===0&&L>ref.prog.cleared?'🎁 Primera vez: desbloqueas y recibes un '+g.n:L%5===0&&L>ref.prog.cleared?'🎁 Premio de hito: un ratón '+(L%10===0?'Real 👑':'Élite ⭐')+' al azar':'Además puedes apostar recursos para ganar más.',240,428,'700 11px Quicksand,sans-serif',g&&L>ref.prog.cleared?'#8fe9c9':'#b79cd6');
 rBtn(60,462,360,52,'⚔ Preparar defensa','rf:dprep',{off:locked,note:'Supera primero el nivel '+(L-1)+'.',fs:17,col:'#06d6a0',fill:'#0a6b55',fill2:'#06432f'});
 rPanel(8,526,464,86,{});txt('CÓMO SE JUEGA',240,545,'900 11px Quicksand,sans-serif','#ffd166');
 ['1. Los Recolectores 🧺 dan queso 🧀: solo se recoge el de filas con uno.','2. Con el queso colocas defensores (cada copia = 3 puestos).','3. Aguanta TODAS las oleadas: ¡defiendes tus haciendas!'].forEach((s,i)=>txt(s,240,563+i*16,'600 11px Quicksand,sans-serif','#e9ddf7'));
 txt('Ratones: '+refMouseCountText(),240,640,'700 10.5px Quicksand,sans-serif','#b79cd6');}

function drawDefPrep(){const L=def.lv,D=refLevelDef(L),owned=REF_MICE.filter(m=>refOwnedTotal(m.id)>0),slots=refDeckSlots();
 txt('PREPARA TU DEFENSA · NIVEL '+L,240,118,'900 14px Quicksand,sans-serif','#ffd166');
 txt('Elige hasta '+slots+' ratones ('+def.deck.length+'/'+slots+'). Toca para añadir o quitar.',240,138,'700 11.5px Quicksand,sans-serif','#e9c6ff');
 owned.forEach((m,i)=>{const x=8+(i%5)*94,y=148+Math.floor(i/5)*84,on=def.deck.includes(m.id),v=refBestVar(m.id);
  rPanel(x,y,88,78,{fill:on?'rgba(6,112,90,.9)':'rgba(18,8,34,.92)',stroke:def.focus===m.id?'#ffd166':on?'#06d6a0':'#4a3270',lw:on||def.focus===m.id?2.6:1.4,r:10});
  drawMouse(m.id,x+44,y+34,40,{v,still:true});txt(m.n,x+44,y+66,'800 10px Quicksand,sans-serif','#fff');if(on)txt('✓',x+78,y+14,'900 15px Quicksand,sans-serif','#8fe9c9');
  if(v!=='normal')txt(REF_VAR[v].ico,x+10,y+14,'13px sans-serif','#fff');rHit(x,y,88,78,'rf:dk:'+m.id);});
 const fm=def.focus&&REF_MOUSE[def.focus];
 rPanel(8,320,464,76,{fill:'rgba(30,14,54,.96)',stroke:'#ffd166'});
 if(fm){const v=refBestVar(fm.id)||'normal',s=refUnitStats(fm.id,v,refTrainLv(fm.id));txt(fm.n+' · '+fm.role,240,340,'900 13px Quicksand,sans-serif','#ffd166');rWrap(fm.legend,240,357,444,14,'600 11px Quicksand,sans-serif','#fff','center',2);txt('Usará: '+REF_VAR[v].n+' Nv '+s.lv+' · ❤ '+s.hp+(s.dmg?' · ⚔ '+s.dmg:'')+' · cuesta '+s.cost+' 🧀',240,390,'700 10px Quicksand,sans-serif','#8fe9c9');}
 // apuesta
 const si=defStakeInfo();rPanel(8,404,464,148,{});txt('🎲 APUESTA (opcional): arriesga recursos y gana más',240,424,'900 12px Quicksand,sans-serif','#ffd166');
 rBtn(16,432,40,34,'◀','rf:sresb',{fs:13,r:10});rBtn(424,432,40,34,'▶','rf:sres',{fs:13,r:10});txt(refRes(ref.stake.res)+' '+REF_RES_DEF[ref.stake.res].n+' (tienes '+(ref.res[ref.stake.res]||0)+')',240,454,'800 13px Quicksand,sans-serif','#fff');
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
 rBtn(8,6,40,34,'⏸','rf:bpause',{fs:15,r:12});txt('Nivel '+b.L+' · '+D.zone,252,28,'900 14px Quicksand,sans-serif','#ffd166');
 rPanel(8,48,112,42,{fill:'rgba(20,10,0,.9)',stroke:'#ffd166'});txt('🧀',28,76,'22px sans-serif','#fff');txt(String(Math.floor(b.cheese)),78,77,'900 22px Quicksand,sans-serif','#ffe38f');
 rPanel(128,48,344,42,{});const totalT=b.endAt,wv=Math.max(1,b.wave+1);
 txt(b.phase==='prep'?'EMPIEZA EN '+Math.max(0,Math.ceil(b.waveStart[0]-b.t))+'s':'OLEADA '+wv+' / '+b.waveStart.length,200,63,'900 13px Quicksand,sans-serif',b.phase==='prep'?'#8fe9c9':'#fff');
 const left=b.enemies.length+(b.spawn.length-b.si);txt('👹 '+left,438,63,'900 14px Quicksand,sans-serif','#ff9eae');
 ctx.fillStyle='rgba(0,0,0,.55)';rr(140,74,290,9,4);ctx.fill();ctx.fillStyle='#ff9f43';rr(140,74,Math.max(3,290*Math.min(1,b.t/totalT)),9,4);ctx.fill();
 b.waveStart.forEach((t,i)=>{const fx=140+290*Math.min(1,t/totalT);txt('🚩',fx,73,'11px sans-serif','#fff');});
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
  b.units.filter(u=>u.row===r).forEach(u=>{const x=bgx(u.col)+BG.cw/2,y=bgy(r)+BG.ch/2+7,pop=Math.min(1,u.born*5);drawMouse(u.id,x,y,40*(.6+.4*pop),{v:u.v,t:tick/60,ph:u.ph,atk:u.atk,hit:u.hit>0?u.hit*3:0,fuse:u.fuse>0&&u.id==='explosivo',charge:u.id==='recolector'?1-u.t/u.st.rate:0});
   if(u.hp<u.st.hp&&u.id!=='explosivo')drawHpBar(x,y-26,30,u.hp/u.st.hp);});
  b.enemies.filter(e=>e.row===r).sort((a,c)=>c.x-a.x).forEach(e=>{const big=e.type==='gigante',sz=big?84:46,x=bgx(0)+(e.x+.35)*BG.cw,y=bgy(r)+BG.ch/2+(big?-8:4)-(e.jump>0?Math.sin(e.jump/.6*Math.PI)*22:0);
   if(e.elite){ctx.strokeStyle='rgba(255,93,143,.85)';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(x,y+(big?30:17),big?30:17,6,0,0,TAU);ctx.stroke();}
   drawEnemy(e.type,x,y,sz,{t:e.eat?e.t*1.6:e.t,ph:e.ph,hit:e.hit>0?e.hit*3:0,frozen:e.slowT>0,armor:e.armor>0?1:0,jump:e.jump>0?1:0});
   if(e.hp<e.maxhp-(REF_ENEMY[e.type].armor||0)||e.armor<(REF_ENEMY[e.type].armor||0))drawHpBar(x,y-(big?52:30),big?50:28,(e.hp+e.armor)/e.maxhp);});}
 // proyectiles y efectos
 b.proj.forEach(p=>{const x=bgx(0)+p.x*BG.cw,y=bgy(p.row)+BG.ch/2+2-(p.arc?Math.sin(Math.min(1,(p.x%3)/3)*Math.PI)*14:0);
  if(p.k==='arrow'){ctx.strokeStyle='#e8d5b0';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x-12,y);ctx.lineTo(x+4,y);ctx.stroke();rPoly([[x+4,y-3],[x+10,y],[x+4,y+3]],'#dde');}
  else if(p.k==='frost'){rCirc(x,y,6,'#aeeaff','#fff',1.5);rCirc(x-6,y,3,'rgba(174,234,255,.5)');}
  else rCirc(x,y,8,'#ffd84d','#b8860b',1.5);});
 b.vis.forEach(v=>{const a=v.life/v.max;if(v.k==='cloud'){ctx.globalAlpha=a*.6;const x0=bgx(0)+v.x*BG.cw,y=bgy(v.row)+BG.ch/2;for(let i=0;i<7;i++){rCirc(x0+i*v.len*BG.cw/7+Math.sin(tick*.2+i)*3,y+Math.sin(i*2)*8,9+i*1.4,'#9cf08a');}ctx.globalAlpha=1;}
  else if(v.k==='btn'){const p=1-v.life/v.max,x=bgx(0)+(v.x+(v.tx-v.x)*p)*BG.cw,y=bgy(v.row)+BG.ch/2-Math.sin(p*Math.PI)*10;rCirc(x,y,5,'#ffd166','#b8860b',1.2);}});
 b.pellets.forEach(p=>{const bob=Math.sin(tick*.12+p.id)*2,lock=!p.own&&!btHasCol(p.row);ctx.save();if(lock)ctx.globalAlpha=.45;ctx.shadowColor=lock?'#888':'#ffd166';ctx.shadowBlur=lock?0:12;ctx.font='24px sans-serif';ctx.textAlign='center';ctx.fillText('🧀',p.x,p.y+bob+8);ctx.restore();txt(lock?'🔒 sin Recolector':'+'+p.val,p.x,p.y-12+bob,'800 '+(lock?8:10)+'px Quicksand,sans-serif',lock?'#ffb4c0':'#fff');rHit(p.x-22,p.y-22,44,44,'rf:pel:'+p.id,6);});
 ctx.restore();
 // leyenda de la carta elegida
 rPanel(8,452,464,56,{fill:'rgba(18,8,34,.96)'});
 if(b.shovel)rWrap('🔨 MODO QUITAR: toca un ratón para retirarlo (recuperas 25% del queso). Vuelve a tocar 🔨 para salir.',240,474,440,15,'700 11.5px Quicksand,sans-serif','#ffd166','center',2);
 else if(selCard){const m=REF_MOUSE[selCard.id];txt(m.n+' '+(selCard.v!=='normal'?REF_VAR[selCard.v].ico+REF_VAR[selCard.v].n:'')+' · '+m.role+' · '+selCard.st.cost+' 🧀',240,468,'900 12px Quicksand,sans-serif','#ffd166');rWrap(m.legend,240,483,448,13,'600 10.5px Quicksand,sans-serif','#fff','center',2);}
 else rWrap('Elige una carta de abajo y toca una casilla del campo. ¡Toca el queso 🧀 que sueltan los Recolectores!',240,474,440,15,'700 11.5px Quicksand,sans-serif','#cdb6ea','center',2);
 // cartas
 const n=b.cards.length,cw=Math.min(58,Math.floor(464/n)-4);b.cards.forEach((c,i)=>{const x=8+i*(cw+4),y=514,on=b.sel===i,afford=b.cheese>=c.st.cost;
  rPanel(x,y-(on?4:0),cw,86,{fill:on?'rgba(6,112,90,.95)':'rgba(24,11,42,.95)',stroke:on?'#06d6a0':afford&&c.cd<=0?'#9b5de5':'#4a3d60',lw:on?3:1.6,r:10});
  ctx.globalAlpha=afford&&c.cd<=0?1:.55;drawMouse(c.id,x+cw/2,y+36-(on?4:0),34,{v:c.v,still:true});ctx.globalAlpha=1;
  txt(REF_MOUSE[c.id].n,x+cw/2,y+60-(on?4:0),'800 8.5px Quicksand,sans-serif','#fff');txt('🧀'+c.st.cost,x+cw/2,y+78-(on?4:0),'900 11px Quicksand,sans-serif',afford?'#ffe38f':'#ff9eae');{const pl=b.units.filter(x2=>x2.id===c.id).length;txt(pl+'/'+c.cap,x+cw-12,y+12-(on?4:0),'800 8.5px Quicksand,sans-serif',pl>=c.cap?'#ff9eae':'#8fe9c9');}
  if(c.cd>0){ctx.fillStyle='rgba(0,0,0,.6)';rr(x,y,cw,86*(c.cd/c.cdMax),10);ctx.fill();txt(Math.ceil(c.cd)+'s',x+cw/2,y+44,'900 13px Quicksand,sans-serif','#fff');}
  rHit(x,y,cw,86,'rf:card:'+i,2);});
 // controles
 rBtn(8,608,110,38,b.shovel?'🔨 Quitando':'🔨 Quitar','rf:bshovel',{fs:11.5,sel:b.shovel});
 rBtn(126,608,110,38,b.phase==='prep'?'▶ Empezar ya':'▶ en curso','rf:bskip',{fs:11.5,off:b.phase!=='prep',note:'La primera oleada ya empezó.'});
 rBtn(244,608,110,38,'⏩ Velocidad x'+b.speed,'rf:bspeed',{fs:11.5,sel:b.speed===2});
 rBtn(362,608,110,38,'🏳 Rendirse','rf:bquit',{fs:11.5,col:'#ff5d8f'});
 const si=b.stake;if(si.tier>0)rPanel(8,652,464,34,{fill:'rgba(40,20,0,.9)',stroke:'#ff9f43'}),txt('🎲 En juego: '+si.amt+' '+refRes(si.res)+'  →  si ganas recibes '+si.payout+' '+refRes(si.res),240,674,'800 11.5px Quicksand,sans-serif','#ffd7a0');
 else txt('Sin apuesta: no arriesgas nada.',240,674,'600 10.5px Quicksand,sans-serif','#9d88b8');
 if(b.note){ctx.globalAlpha=Math.min(1,b.note.life/30);rPanel(20,420,440,30,{fill:'rgba(12,5,22,.95)',stroke:'#ff9eae'});txt(b.note.t.length>70?b.note.t.slice(0,68)+'…':b.note.t,240,440,'700 10.5px Quicksand,sans-serif','#ffd7dc');ctx.globalAlpha=1;}
 if(b.ban.t>0){const a=Math.min(1,b.ban.t/30),sc=1+Math.max(0,(b.ban.t-110)/20)*.4;ctx.save();ctx.globalAlpha=a;ctx.translate(240,250);ctx.scale(sc,sc);ctx.lineJoin='round';ctx.font='900 34px Quicksand,sans-serif';ctx.textAlign='center';ctx.lineWidth=8;ctx.strokeStyle='#1a0830';ctx.strokeText(b.ban.txt,0,0);ctx.fillStyle=b.ban.col;ctx.fillText(b.ban.txt,0,0);if(b.ban.sub){ctx.font='800 14px Quicksand,sans-serif';ctx.lineWidth=5;ctx.strokeText(b.ban.sub,0,28);ctx.fillStyle='#fff';ctx.fillText(b.ban.sub,0,28);}ctx.restore();}
 if(b.paused&&b.phase!=='win'&&b.phase!=='lose'){rHit(0,0,W,H,'rf:none',9);ctx.fillStyle='rgba(5,2,12,.8)';ctx.fillRect(0,0,W,H);txt('⏸ PAUSA',240,300,'900 32px Quicksand,sans-serif','#ffd166');rBtn(110,330,260,50,'▶ Continuar','rf:bresume',{p:10,fs:16,col:'#06d6a0'});rBtn(110,394,260,50,'🏳 Rendirse y salir','rf:bquit',{p:10,fs:14,col:'#ff5d8f',sub:b.stake.tier>0?'perderás tu apuesta':'',subCol:'#ff9eae'});}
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
