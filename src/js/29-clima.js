/* ================= CLIMA Y ESCENARIO =================
   Lluvia, tormenta, nieve, hojas de otoño, granizo, niebla y sol. Se dibuja sobre la batalla del Refugio, la Aventura y los Corredores.
   En la Defensa el clima también cambia cómo rinden los ratones según su AFINIDAD (luz, oscuridad, agua, naturaleza). */
const WX={
 sol:{n:'Soleado',ico:'☀️',tint:'rgba(255,214,120,.07)',luz:1.2,naturaleza:1.1,oscuridad:.85,agua:1,desc:'Los ratones de luz rinden +20% y los de naturaleza +10%. Los de oscuridad, −15%.'},
 lluvia:{n:'Lluvia',ico:'🌧️',tint:'rgba(70,110,170,.16)',agua:1.25,naturaleza:1.1,luz:.9,oscuridad:1,desc:'Agua +25%, naturaleza +10%, luz −10%.'},
 tormenta:{n:'Tormenta',ico:'⛈️',tint:'rgba(30,30,70,.28)',agua:1.15,oscuridad:1.1,luz:.8,naturaleza:1,spd:1.1,desc:'Agua +15%, oscuridad +10%, luz −20%. Los enemigos corren +10% y caen rayos sobre ellos.'},
 nieve:{n:'Nieve',ico:'❄️',tint:'rgba(200,225,255,.14)',agua:1.1,naturaleza:.85,luz:1,oscuridad:1,spd:.85,desc:'Agua +10%, naturaleza −15%. El frío hace a los enemigos −15% más lentos.'},
 hojas:{n:'Hojas de otoño',ico:'🍂',tint:'rgba(220,130,40,.10)',naturaleza:1.2,oscuridad:1.05,agua:1,luz:1,desc:'Los ratones de naturaleza rinden +20%.'},
 granizo:{n:'Granizo',ico:'🌨️',tint:'rgba(120,150,190,.18)',oscuridad:1.1,luz:.95,agua:1,naturaleza:1,desc:'Oscuridad +10%. El granizo golpea al azar a enemigos y también a tus ratones.'},
 niebla:{n:'Niebla',ico:'🌫️',tint:'rgba(210,215,230,.20)',oscuridad:1.25,luz:.85,agua:1,naturaleza:1,desc:'Oscuridad +25%, luz −15%.'}};
const WX_LIST=['sol','hojas','lluvia','niebla','nieve','tormenta','granizo'];
const AFF={luz:{n:'Luz',ico:'💡',col:'#fff08a'},agua:{n:'Agua',ico:'💧',col:'#7fd6ff'},oscuridad:{n:'Oscuridad',ico:'🌑',col:'#b59bff'},naturaleza:{n:'Naturaleza',ico:'🌿',col:'#8fe9a0'}};
const AFF_OF={
 luz:['farolero','mago','bardo','sacerdote','capitan','paladin','piromano','trovador','enfermero','sanador'],
 agua:['burbujero','soplaburbujas','ventisca','congelador','redero'],
 oscuridad:['segador','envenenador','alquimista','minero','dinamitero','explosivo','trampero','banquero','gladiador','tirador','artillero','canonero','espadachin']};
function refAff(id){for(const k in AFF_OF)if(AFF_OF[k].includes(id))return k;return 'naturaleza';}
function wxMulFor(kind,id){const w=WX[kind];return w?(w[refAff(id)]||1):1;}
// Clima de cada oleada de un nivel (determinista por nivel): el primero y luego cambia con cierta probabilidad.
function wxPlan(L,waves){let s=(L*9301+49297)%233280;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280;};
 const out=[],first=L<3?(L<2?'sol':'hojas'):WX_LIST[Math.floor(rnd()*WX_LIST.length)];out.push(first);
 for(let i=1;i<waves;i++){const prev=out[i-1];out.push(rnd()<.45+Math.min(.2,L*.01)?WX_LIST[Math.floor(rnd()*WX_LIST.length)]:prev);}return out;}
function wxHash(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);}
// Dibuja las partículas del clima en un rectángulo. a = opacidad global (para los fundidos).
function wxDraw(kind,x0,y0,w,h,t,a){if(!kind||a<=0)return;const W2=WX[kind];ctx.save();ctx.beginPath();ctx.rect(x0,y0,w,h);ctx.clip();ctx.globalAlpha=a;
 ctx.fillStyle=W2.tint;ctx.fillRect(x0,y0,w,h);
 if(kind==='lluvia'||kind==='tormenta'){const n=kind==='tormenta'?150:100,sp=kind==='tormenta'?22:15;ctx.strokeStyle=kind==='tormenta'?'rgba(200,220,255,.85)':'rgba(180,215,255,.8)';ctx.lineWidth=1.8;ctx.beginPath();
  for(let i=0;i<n;i++){const x=(x0+wxHash(i)*(w+80)-((t*sp*.35+i*7)%40)*0)+((t*sp*.4)%1)*0,y=y0+((wxHash(i+500)*h+t*sp*3.2)%(h+30))-15;const xx=x0+((wxHash(i)*(w+60)-t*sp*.55+w+60)%(w+60));ctx.moveTo(xx,y);ctx.lineTo(xx-5,y+16);}ctx.stroke();
  if(kind==='tormenta'){const ph=(t*.016)%6.3;if(ph>6.0&&ph<6.18){ctx.fillStyle='rgba(255,255,255,'+(.55*(1-(ph-6)/.18))+')';ctx.fillRect(x0,y0,w,h);}}}
 else if(kind==='nieve'){ctx.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<55;i++){const x=x0+((wxHash(i)*w+Math.sin(t*.03+i)*14+w)%w),y=y0+((wxHash(i+90)*h+t*(.7+wxHash(i+7)*1.1))%h),r=1+wxHash(i+33)*2.2;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}}
 else if(kind==='hojas'){const cols=['#d9792b','#c0392b','#e0a030','#a0522d'];for(let i=0;i<22;i++){const x=x0+((wxHash(i)*w+Math.sin(t*.025+i*2)*30+t*.35+w)%w),y=y0+((wxHash(i+70)*h+t*(.9+wxHash(i+3)*.9))%h),rot=t*.05+i;ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.fillStyle=cols[i%4];ctx.beginPath();ctx.ellipse(0,0,5,2.6,0,0,TAU);ctx.fill();ctx.restore();}}
 else if(kind==='granizo'){ctx.fillStyle='rgba(235,245,255,.9)';ctx.strokeStyle='rgba(150,180,220,.8)';ctx.lineWidth=.8;for(let i=0;i<34;i++){const x=x0+wxHash(i)*w,y=y0+((wxHash(i+40)*h+t*(7+wxHash(i+9)*4))%h);ctx.beginPath();ctx.arc(x,y,2.4+wxHash(i+5)*1.4,0,TAU);ctx.fill();ctx.stroke();}}
 else if(kind==='niebla'){for(let i=0;i<5;i++){const y=y0+h*(.12+i*.19),off=(t*(.25+i*.07)+i*120)%(w+300)-150;const g=ctx.createLinearGradient(x0+off-160,0,x0+off+160,0);g.addColorStop(0,'rgba(225,230,245,0)');g.addColorStop(.5,'rgba(225,230,245,.28)');g.addColorStop(1,'rgba(225,230,245,0)');ctx.fillStyle=g;ctx.fillRect(x0+off-160,y-26,320,52);}}
 else if(kind==='sol'){ctx.fillStyle='rgba(255,236,170,.10)';for(let i=0;i<4;i++){const bx=x0+w*(.15+i*.25)+Math.sin(t*.01+i)*10;ctx.beginPath();ctx.moveTo(bx,y0);ctx.lineTo(bx+50,y0);ctx.lineTo(bx-30,y0+h);ctx.lineTo(bx-110,y0+h);ctx.closePath();ctx.fill();}}
 ctx.restore();}
// ---------- Clima de escena para Aventura y Corredores (cambia con el avance) ----------
const wxScene={cur:null,prev:null,t:1,key:''};
function wxSceneKind(){
 if(mode==='kong'){const f=typeof kLen==='number'&&kLen>0?Math.max(0,Math.min(.999,(kCam||0)/kLen)):0;return WX_LIST[((kLevelNo||1)*2+Math.floor(f*3))%WX_LIST.length];}
 if(mode==='runner'){return WX_LIST[Math.floor((rDist||0)/450)%WX_LIST.length];}
 if(mode==='runner3d'){return WX_LIST[Math.floor((pDist||0)/450)%WX_LIST.length];}
 return null;}
function wxSceneUpdate(){const k=wxSceneKind();if(k!==wxScene.cur){wxScene.prev=wxScene.cur;wxScene.cur=k;wxScene.t=0;if(k&&wxScene.prev&&state==='play')floats.push({x:240,y:150,txt:WX[k].ico+' '+WX[k].n,c:'#cfe9ff',life:90});}if(wxScene.t<1)wxScene.t=Math.min(1,wxScene.t+.012);}
function wxSceneDraw(){if(state!=='play'&&state!=='pause'&&state!=='lose')return;if(!(mode==='kong'||mode==='runner'||mode==='runner3d'))return;wxSceneUpdate();const t=tick;
 if(wxScene.prev&&wxScene.t<1)wxDraw(wxScene.prev,0,0,W,H,t,.9*(1-wxScene.t));wxDraw(wxScene.cur,0,0,W,H,t,.9*(wxScene.prev?wxScene.t:1));}
function wxReset(){wxScene.cur=wxSceneKind();wxScene.prev=null;wxScene.t=1;}
