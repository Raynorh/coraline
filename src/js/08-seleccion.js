/* ================= SELECCIÓN DE MODO Y DIFICULTAD ================= */
function actNew(id){
 if(id==='open'){state='select';setMusic('intro');playDoorGreeting();return true;}
 if(id==='scores'){showScores();return true;}
 if(id==='mb'||id==='mt'||id==='mbl'||id==='ms'||id==='mk'||id==='mr'||id==='mr3'||id==='mf'){mode={mb:'bubble',mt:'tetris',mbl:'blocks',ms:'snake',mk:'kong',mr:'runner',mr3:'runner3d',mf:'fruit'}[id];saveSel();return true;}
 if(id==='skinpick'){state='skinpick';return true;}
 if(id==='skback'){state='select';return true;}
 if(id==='sk:r'||/^sk:\d+$/.test(id)){try{localStorage.setItem('cor_bskin_start',id==='sk:r'?'r':id.slice(3));}catch(e){}state='select';return true;}
 if(id==='swap'){swapShot();return true;}
 if(id==='bstyle'||id==='bst-r'||id==='bst-s'){blocksStyle=(id==='bst-s'||(id==='bstyle'&&blocksStyle!=='square'))?'square':'rounded';savePrefs();return true;}
 if(id==='sub0'||id==='sub1'){const k=Number(id.slice(3));
  if(mode==='blocks')blocksStyle=k?'square':'rounded';else if(mode==='snake')snakeWrap=!!k;else if(mode==='tetris')tetrisMode=k?'classic':'rescue';else bubbleMode=k?'endless':'levels';
  savePrefs();return true;}
 if(id==='bLamp'){bUseHint();return true;}if(id==='bSwap'){bUseSwap();return true;}if(id==='bShape'){bUseShapeJoker();return true;}if(id==='bjcancel'){bJokerPicker=false;return true;}if(/^bj\d+$/.test(id)){bChooseShape(Number(id.slice(2)));return true;}
 if(id==='mousehub'){refEnter();state='mousehub';return true;}if(id.startsWith('rf:')){refAction(id);return true;}
 if(id==='sctl'){snakeCtl=snakeCtl==='swipe'?'':'swipe';savePrefs();return true;}
 if(id==='sU'||id==='sD'||id==='sL'||id==='sR'){sPress(id);return true;}
 if(id==='df'||id==='dn'||id==='dd'||id==='de'){diff={df:'facil',dn:'normal',dd:'dificil',de:'experto'}[id];saveSel();return true;}
 if(id==='go'){if(mode==='bubble'&&bubbleMode==='levels'){state='map';return true;}startPlay();return true;}
 if(/^lv\d+$/.test(id)){const n=Number(id.slice(2));if(n<=bubbleProg().unlocked){bubbleLevel=n;startPlay();}return true;}
 if(id==='legend'){openLegend();return true;}
 if(id==='nextk'){kNext();return true;}
 if(id==='xL'||id==='xR'||id==='xJ'||id==='xS'){pAct(id);return true;}
 if(id==='nextlv'){bubbleLevel=Math.min(MAXLV,bubbleLevel+1);startPlay();return true;}
 if(id==='maplv'){state='map';setPowerBtns(false);setMusic('intro');return true;}
 if(id==='bp0'||id==='bp1'||id==='bp2'){const i=Number(id.slice(2));if(mode==='blocks'&&bpieces[i])bselected=i;return true;}
 if(id==='back'){if(refReturn&&state==='select'){refReturn=false;refEnter();state='mousehub';return true;}state=state==='map'?'select':'menu';return true;}
 if(['tL','tR','tD','tRot','tHard'].includes(id)){tPress(id);return true;}
 return false;}
function card(x,y,w,h,sel,id){ctx.save();ctx.fillStyle=sel?'#3a1860':'#1c0d30';rr(x,y,w,h,16);ctx.fill();ctx.strokeStyle=sel?'#06d6a0':'#9b5de5';ctx.lineWidth=sel?4:2;if(sel){ctx.shadowColor='#06d6a0';ctx.shadowBlur=16;}ctx.stroke();ctx.restore();hits.push({x,y,w,h,id});}
function drawSelect(){drawSky();moonButton(446,24,14);drawFog(.15);drawFireflies();const D=DIFF[diff];
 txt('Elige tu aventura',226,30,'900 21px "Cinzel Decorative",Georgia,serif','#ffd166');
 // totales de recursos (toca uno para saber qué hace)
 rPanelSel(4,40,472,36);REF_RES.forEach((r,i)=>{const x=40+i*66.7;txt(REF_RES_DEF[r].ico,x-12,y1(64),'16px sans-serif','#fff');txt(String(ref.res[r]||0),x+13,y1(63),'900 13px Quicksand,sans-serif','#fff');});
 txt('Tus materiales: se usan en el 🐭 Refugio para crear y mejorar ratones',240,90,'600 9.5px Quicksand,sans-serif','#b79cd6');
 const cards=[['mbl','blocks','🔷','Bloques','Encaja y combos'],['mf','fruit','🍓','Frutillas','Fusiona frutas'],['ms','snake','🐍','Snake','El hilo'],['mt','tetris','🧱','Tetris','Filas y rescate'],['mb','bubble','🫧','Burbujas','Niveles y poderes'],['mk','kong','🌲','Aventura','Plataformas 2D'],['mr','runner','🏃','Corredor 2D','Estilo dinosaurio'],['mr3','runner3d','🏁','Corredor 3D','Estilo Pepsiman']];
 cards.forEach(([id,m,ico,nm,tg],i)=>{const row=Math.floor(i/4),col=i%4,x=5+col*118,y=98+row*104;card(x,y,112,98,mode===m,id);txt(ico,x+56,y+27,'26px sans-serif','#fff');txt(nm,x+56,y+46,'800 12px Quicksand,sans-serif','#fff');txt(tg,x+56,y+59,'500 9px Quicksand,sans-serif','#cdb6ea');const r=REF_MG[m],d=REF_RES_DEF[r];ctx.fillStyle='rgba(6,214,160,.2)';rr(x+7,y+66,98,26,9);ctx.fill();txt('Da:',x+20,y+82,'700 9px Quicksand,sans-serif','#8fe9c9');txt(d.ico,x+38,y+84,'14px sans-serif','#fff');txt(d.n,x+78,y+83,'800 '+(d.n.length>8?8.5:10)+'px Quicksand,sans-serif','#fff');});
 txt('Dificultad',240,316,'700 14px Quicksand,sans-serif','#8fe9c9');
 [['df','Fácil','facil'],['dn','Medio','normal'],['dd','Difícil','dificil'],['de','Experto','experto']].forEach(([id,l,k],i)=>{const x=18+i*116,y=324,sel=diff===k;ctx.fillStyle=sel?'#06705a':'#2a1346';rr(x,y,106,36,18);ctx.fill();ctx.strokeStyle=sel?'#06d6a0':'#9b5de5';ctx.lineWidth=sel?3:2;ctx.stroke();txt(l,x+53,y+24,'700 13px Quicksand,sans-serif','#fff');hits.push({x,y,w:106,h:36,id});});
 const d=mode==='bubble'?D.ammo+' botones · '+D.colors+' colores'+(bubbleMode==='endless'?' · sin fin':''):mode==='tetris'?'Caída '+(D.t>=1100?'muy lenta':D.t>=800?'lenta':D.t>=500?'media':'rápida')+(tetrisMode==='rescue'?' · '+D.garb+' filas-trampa':' · por puntos'):mode==='snake'?['Paso lento','Paso medio','Paso rápido','Paso muy rápido'][dIdx()]+' · '+(snakeWrap?'sin paredes':'con paredes'):mode==='kong'?KDIFF[dIdx()].hearts+' corazones · enemigos '+['pocos y lentos','normales','muchos y rápidos','numerosos y ágiles'][dIdx()]+' · jefes '+['fáciles','normales','duros','muy exigentes'][dIdx()]+(dIdx()===3?' · sin Wybie':''):mode==='runner3d'?['5','4','3','2'][dIdx()]+' corazones · velocidad '+['tranquila','media','alta','muy alta'][dIdx()]+' · 3 carriles, sin fin':mode==='runner'?['4','3','2','1'][dIdx()]+' corazones'+' · velocidad '+['tranquila','media','alta','muy alta'][dIdx()]+' · sin fin':mode==='fruit'?'Frasco '+['ancho','normal','angosto','más angosto'][dIdx()]+' · frutas hasta nivel '+(F_SPAWN[dIdx()]+1)+' al soltar · '+['mucho','bastante','poco','reducido'][dIdx()]+' margen sobre la línea':'Tablero 8×8 · '+(blocksStyle==='square'?'botones cuadrados':'botones redondos')+' · con comodines';
 txt(d,240,382,'500 11.5px Quicksand,sans-serif','#cdb6ea');
 const subs=mode==='blocks'?[['Redondo',blocksStyle==='rounded'],['Cuadrado',blocksStyle==='square']]
  :mode==='snake'?[['Con paredes',!snakeWrap],['Sin paredes',snakeWrap]]
  :mode==='tetris'?[['Rescate',tetrisMode==='rescue'],['Clásico',tetrisMode==='classic']]
  :mode==='kong'||mode==='runner'||mode==='runner3d'||mode==='fruit'?[]
  :[['Niveles',bubbleMode==='levels'],['Sin fin',bubbleMode==='endless']];
 if(mode==='blocks'){const st=(()=>{try{return localStorage.getItem('cor_bskin_start');}catch(e){return null;}})(),nm=(st===null||st==='r')?'🎲 Diseño: al azar':'🎨 '+B_SKINS[Number(st)||0];
  [['Redondo',blocksStyle==='rounded',14,118,'sub0'],['Cuadrado',blocksStyle==='square',136,118,'sub1'],[nm,false,258,208,'skinpick']].forEach(([l,sel,x,w,id])=>{const y=392;ctx.fillStyle=sel?'#06705a':(id==='skinpick'?'#4a2a7a':'#2a1346');rr(x,y,w,34,17);ctx.fill();ctx.strokeStyle=sel?'#06d6a0':'#9b5de5';ctx.lineWidth=2;ctx.stroke();txt(l,x+w/2,y+22,'700 13px Quicksand,sans-serif','#fff');hits.push({x,y,w,h:34,id});});}
 else subs.forEach(([l,sel],i)=>{const x=40+i*210,y=392;ctx.fillStyle=sel?'#06705a':'#2a1346';rr(x,y,190,34,17);ctx.fill();ctx.strokeStyle=sel?'#06d6a0':'#9b5de5';ctx.lineWidth=2;ctx.stroke();txt(l,x+95,y+22,'700 14px Quicksand,sans-serif','#fff');hits.push({x,y,w:190,h:34,id:'sub'+i});});
 // panel del juego elegido: qué recurso da y a quién mejora
 const rs=REF_MG[mode],rd=REF_RES_DEF[rs],fed=refMiceFedBy(rs).map(m=>m.n).join(', ');
 ctx.fillStyle='rgba(16,7,30,.94)';rr(12,436,456,112,14);ctx.fill();ctx.strokeStyle='#06d6a0';ctx.lineWidth=1.8;rr(12,436,456,112,14);ctx.stroke();
 txt(GAMES[mode].ico+' '+GAMES[mode].n+' te da  '+rd.ico+' '+rd.n,240,460,'900 15px Quicksand,sans-serif','#ffd166');
 rWrap('Sirve para: '+rd.use,240,480,430,14,'600 11px Quicksand,sans-serif','#fff','center',2);
 rWrap('Mejora a: '+fed,240,516,430,13,'700 10.5px Quicksand,sans-serif','#8fe9c9','center',2);
 txt('Más puntos = más recurso (y bonus de ⚙️ / ✨ con puntuaciones altas)',240,540,'600 9.5px Quicksand,sans-serif','#b79cd6');
 menuBtn('¡Entrar al Otro Mundo!',566,'go','#06d6a0');menuBtn('Volver',620,'back');}
function rPanelSel(x,y,w,h){ctx.fillStyle='rgba(12,5,22,.9)';rr(x,y,w,h,12);ctx.fill();ctx.strokeStyle='#4a3270';ctx.lineWidth=1.5;ctx.stroke();}
function y1(v){return v;}
function drawBtnS(x,y,ci,mouse,rad,alpha){ctx.save();ctx.translate(x,y);ctx.scale(rad/R,rad/R);drawButton(0,0,ci,mouse,alpha);ctx.restore();}



// ---- Elegir con qué diseño de ficha empiezan los Bloques ----
function drawSkinPick(){ctx.fillStyle='#120a22';ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(155,93,229,.12)';ctx.fillRect(0,0,W,H);
 txt('🎨 Diseño de fichas · Bloques',240,48,'900 18px Quicksand,sans-serif','#ffd166');
 txt('Elige con cuál empezar. Después cambian solos (cada 10.000 pts o combo x3).',240,70,'600 10.5px Quicksand,sans-serif','#cdb6ea');
 let cur=null;try{cur=localStorage.getItem('cor_bskin_start');}catch(e){}
 const rnd=(cur===null||cur==='r');
 B_SK.forEach((sk,i)=>{const col=i%6,row=Math.floor(i/6),x=10+col*76,y=84+row*86,sel=!rnd&&Number(cur)===i;
  ctx.fillStyle=sel?'#06705a':'#241140';rr(x,y,70,78,12);ctx.fill();ctx.strokeStyle=sel?'#06d6a0':'#5a3b86';ctx.lineWidth=sel?3:1.5;ctx.stroke();
  if(i===0){const sq=blocksStyle==='square';ctx.fillStyle=COLORS[0].b;rr(x+17,y+10,36,36,sq?3:12);ctx.fill();ctx.strokeStyle='rgba(20,10,30,.8)';ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle='rgba(255,255,255,.4)';ctx.beginPath();ctx.ellipse(x+28,y+20,8,4,-.5,0,TAU);ctx.fill();}
  else bSkinCell(x+35,y+28,i%7,36,i);
  txtS(sk[0],x+35,y+68,'700 10px Quicksand,sans-serif','#fff');hits.push({x,y,w:70,h:78,id:'sk:'+i});});
 const y2=84+5*86+6;ctx.fillStyle=rnd?'#06705a':'#2a1346';rr(60,y2,360,42,21);ctx.fill();ctx.strokeStyle=rnd?'#06d6a0':'#9b5de5';ctx.lineWidth=2.5;ctx.stroke();txt('🎲 Al azar (recomendado)',240,y2+27,'800 15px Quicksand,sans-serif','#fff');hits.push({x:60,y:y2,w:360,h:42,id:'sk:r'});
 menuBtn('Volver',y2+66,'skback');}
