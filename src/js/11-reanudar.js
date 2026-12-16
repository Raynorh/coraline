/* ================= MEMORIA DE PARTIDA + REVIVIR =================
   - Si sales del juego a mitad de una partida (cierras la pestaña, cambias de app, se apaga el teléfono),
     la partida queda guardada en este dispositivo y puedes continuar exactamente donde quedaste.
   - En Bloques puedes revivir cuando ya no quedan movimientos, sacrificando el 5% (1.ª vez) o el 50% (2.ª vez) de tus puntos acumulados. */
const RSM_VER=1;
// Qué variables guarda cada juego. get() lee el estado; set() lo restaura después de que el juego haga su "new".
const RSM={
 blocks:{get:()=>({bgrid,bpieces,bscore,bturn,bRescueUsed,bcombo,bBestCombo,bNoClear,bHints,bSwaps,bShapeJokers,bPressure,bSkin,bTime,bRevives,score}),
  set:o=>{({bgrid,bpieces,bscore,bturn,bRescueUsed,bcombo,bBestCombo,bNoClear,bHints,bSwaps,bShapeJokers,bPressure,bSkin,bTime,bRevives,score}=o);bselected=-1;bdragging=false;bpreview=null;bHintTarget=null;},
  info:o=>'⭐ '+Math.floor(o.score||0).toLocaleString('es-CL')+' puntos · jugada '+(o.bturn||0)},
 tetris:{get:()=>({tb,tp,tnext,tlines,tlevel,tacc,tpieces,tHold,tbag,tMap,savedTotal,score,rescued,combo}),
  set:o=>{({tb,tp,tnext,tlines,tlevel,tacc,tpieces,tHold,tbag,tMap,savedTotal,score,rescued,combo}=o);tBusy=0;tStage=null;tChain=0;},
  info:o=>'⭐ '+Math.floor(o.score||0).toLocaleString('es-CL')+' puntos · '+(o.tlines||0)+' líneas'},
 snake:{get:()=>({snObs,snake,sdir,snext,sfood,sacc,score,rescued}),
  set:o=>{({snObs,snake,sdir,snext,sfood,sacc,score,rescued}=o);sSwipe=null;},
  info:o=>'⭐ '+Math.floor(o.score||0).toLocaleString('es-CL')+' puntos · largo '+((o.snake||[]).length)},
 fruit:{get:()=>({fr,fCur,fNext,fCombo,fMerges,score,rescued}),
  set:o=>{({fr,fCur,fNext,fCombo,fMerges,score,rescued}=o);fDown=false;fCD=0;fOver=0;fComboT=0;},
  info:o=>'⭐ '+Math.floor(o.score||0).toLocaleString('es-CL')+' puntos · '+(o.fMerges||0)+' fusiones'},
 bubble:{get:()=>({grid,cur,nxt,ammo,score,rescued,stone,bomb,bombArmed,bubbleSec,bMice,miceLeft,riseCnt,bShots,combo,bNcol,savedTotal,bubbleLevel}),
  set:o=>{({grid,cur,nxt,ammo,score,rescued,stone,bomb,bombArmed,bubbleSec,bMice,miceLeft,riseCnt,bShots,combo,bNcol,savedTotal,bubbleLevel}=o);proj=null;armed=false;updateStoneBtn();},
  info:o=>'⭐ '+Math.floor(o.score||0).toLocaleString('es-CL')+' puntos'+(isLevels()?' · nivel '+o.bubbleLevel:'')},
 kong:{get:()=>({kLevelNo,kHearts,kHeartMax,kButtons,kMice,kLetters,kAmmo,kChar,wy:!!kWy.on,score,rescued}),
  set:o=>{({kLevelNo,kHearts,kHeartMax,kButtons,kMice,kLetters,kAmmo,kChar,score,rescued}=o);kWy.on=!!o.wy;kBuild(kLevelNo);},
  info:o=>'Nivel '+o.kLevelNo+' · ❤ '+o.kHearts+' · ⭐ '+Math.floor(o.score||0).toLocaleString('es-CL')+' (reinicia el nivel)'}};
function rsmKey(){if(!profile||!RSM[mode])return null;return 'cor_rsm_'+profile.id+'_'+mode+'_'+modeKey()+'_'+diff+(mode==='bubble'&&isLevels()?'':'');}
function rsmRead(){const k=rsmKey();if(!k)return null;try{const s=localStorage.getItem(k);if(!s)return null;const o=JSON.parse(s);if(!o||o.v!==RSM_VER||!o.data)return null;if(Date.now()-o.t>1000*60*60*24*30){localStorage.removeItem(k);return null;}return o;}catch(e){return null;}}
function rsmClear(){const k=rsmKey();if(k){try{localStorage.removeItem(k);}catch(e){}}}
function rsmSave(){if(window.__noRsm||state!=='play'&&state!=='pause')return;const k=rsmKey();if(!k)return;try{const data=RSM[mode].get();if(mode==='bubble'&&state==='play'&&(!grid))return;localStorage.setItem(k,JSON.stringify({v:RSM_VER,t:Date.now(),data}));}catch(e){}}
let rsmBypass=false;
// Al tocar "jugar": si hay una partida guardada, pregunta si quieres continuarla.
function rsmAsk(){if(rsmBypass||window.__noRsm)return false;const o=rsmRead();if(!o)return false;state='rsmask';return true;}
function rsmLoad(){const o=rsmRead();rsmBypass=true;try{startPlay();}finally{rsmBypass=false;}
 if(o){try{RSM[mode].set(o.data);fixedSteps&&(fixedSteps.last=performance.now());}catch(e){console.error('rsm',e);}}
 state='pause';setMusic('pausa');setPowerBtns(false);say('Coraline','¡Retomamos donde quedaste!',2600);}
function rsmAct(id){
 if(id==='rsmyes'){rsmLoad();return true;}
 if(id==='rsmno'){rsmClear();rsmBypass=true;try{startPlay();}finally{rsmBypass=false;}return true;}
 if(id==='revive'){bRevive();return true;}
 if(id==='play'&&state==='lose'&&mode==='blocks'&&!scoreRecorded)recordScore();
 if(id==='menu'&&state==='lose'&&mode==='blocks'&&!scoreRecorded)recordScore();
 return false;}
function rsmAgo(t){const m=Math.max(0,Math.round((Date.now()-t)/60000));return m<1?'hace un momento':m<60?'hace '+m+' min':m<1440?'hace '+Math.round(m/60)+' h':'hace '+Math.round(m/1440)+' días';}
function drawRsmAsk(){const o=rsmRead();overlay('Partida en curso',[GAMES[mode].n+' · '+GAMES[mode].modes[modeKey()],o?RSM[mode].info(o.data):'',o?'Guardada '+rsmAgo(o.t):''],'#06d6a0',[['▶ Continuar donde quedé','rsmyes'],['Partida nueva','rsmno'],['Menú principal','menu']]);}
// Guardado automático: cada 3 s jugando, al pausar y al salir/cambiar de app. Termina la partida = se borra.
function rsmTick(){if(state==='mousehub'&&tick%240===0)try{btSave();}catch(e){}if(state==='play'&&tick%180===0)rsmSave();}
function rsmHide(){try{if(typeof btSave==='function')btSave();}catch(e){}if(document.hidden||true){if(state==='play'){try{act('pause');}catch(e){}}rsmSave();if(state==='lose'&&mode==='blocks'&&!scoreRecorded)try{recordScore();}catch(e){}}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)rsmHide();});
window.addEventListener('pagehide',rsmHide);
window.addEventListener('beforeunload',()=>{rsmSave();try{btSave();}catch(e){}});

// ---------------- Revivir en Bloques ----------------
// Puntos acumulados = suma de todos los puntajes de tu perfil − lo ya sacrificado.
function spentKey(){return 'cor_spent_'+(profile?profile.id:'x');}
function spentPts(){try{return Number(localStorage.getItem(spentKey()))||0;}catch(e){return 0;}}
function accPts(){if(!profile)return 0;let t=0;ScoreStore.all().forEach(e=>{if(e.profileId===profile.id)t+=Number(e.score)||0;});return Math.max(0,t-spentPts());}
let bRevives=0,bReviveCache=null;
const B_REVIVE_PCT=[.05,.5],B_REVIVE_MAX=2;// 1.er revivir: 5%; 2.º: 50%; no hay tercero
function bReviveInfo(){const acc=accPts(),pct=B_REVIVE_PCT[Math.min(bRevives,B_REVIVE_PCT.length-1)],cost=Math.max(1,Math.ceil(acc*pct));return{acc,cost,pct,ok:acc>=1&&bRevives<B_REVIVE_MAX,left:B_REVIVE_MAX-bRevives};}
function bRevive(){if(mode!=='blocks'||state!=='lose')return;const inf=bReviveInfo();if(!inf.ok)return;
 try{localStorage.setItem(spentKey(),String(spentPts()+inf.cost));}catch(e){}
 bRevives++;
 // Despeja las 2 filas y 2 columnas más llenas para volver a tener aire.
 const rowsC=bgrid.map((r,i)=>({i,n:r.filter(v=>v!==-1).length})).sort((a,b)=>b.n-a.n).slice(0,2),colsC=Array.from({length:BC},(_,c)=>({c,n:bgrid.filter(r=>r[c]!==-1).length})).sort((a,b)=>b.n-a.n).slice(0,2);
 rowsC.forEach(o=>{for(let c=0;c<BC;c++)bgrid[o.i][c]=-1;});colsC.forEach(o=>{for(let r=0;r<BC;r++)bgrid[r][o.c]=-1;});
 let tries=0;do{bpieces=bDeal();tries++;}while(tries<30&&!bpieces.filter(Boolean).some(p=>bHasMove(p)));
 if(!bpieces.filter(Boolean).some(p=>bHasMove(p)))bpieces[0]={cells:[[0,0]],color:ri(7)};
 bRescueUsed=false;bcombo=0;bNoClear=0;bselected=-1;bdragging=false;bpreview=null;bHintTarget=null;bUpdatePressure();
 state='play';loseT=0;scoreRecorded=false;setMusic('partida');setPowerBtns(true);
 floats.push({x:240,y:380,txt:'💖 ¡REVIVISTE! −'+inf.cost.toLocaleString('es-CL')+' pts acumulados',c:'#ff9ed2',life:130});
 say('Coraline','¡Otra oportunidad! Despejé algo de espacio. Tu puntaje sigue en pie.',3200);rsmSave();}
