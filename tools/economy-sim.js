// Simulador de economía del Refugio (v2.1). Uso: node tools/economy-sim.js
// Carga 22-refugio-balance.js (puro) y compara a un jugador casual, uno equilibrado y uno intensivo que juega TODO el día un solo minijuego.
const fs=require('fs'),vm=require('vm'),path=require('path');
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','src','js','22-refugio-balance.js'),'utf8')+';this.B={balDaily,balRunReward,balTiers,balHallCost,balProdCost,balTrainCost,balTrainMs,balParcelCost,balHacCost,REF_MAXL,REF_MG_REFSCORE,balStoreCap,balYield,balGrowMs,REF_CROP_BAL}',ctx);
const B=ctx.B;
const games={blocks:'tela',fruit:'comida',snake:'madera',tetris:'tela',bubble:'semillas',kong:'componentes',runner:'comida',runner3d:'esencia'};
// perfil: [{game,runs,tier}] por día (tier = tramo medio que alcanza, 1-5; el intensivo es un experto: tramo 4)
const players={
 casual:[{g:'blocks',runs:6,tier:2},{g:'snake',runs:2,tier:2}],
 equilibrado:[{g:'blocks',runs:10,tier:3},{g:'fruit',runs:6,tier:3},{g:'snake',runs:6,tier:3},{g:'bubble',runs:6,tier:3}],
 intensivo:[{g:'blocks',runs:160,tier:4}]};
const TR=[2,4,7,11,16];
function day(p){const got={},res={};p.forEach(s=>{const r=games[s.g];for(let i=0;i<s.runs;i++){const raw=TR[s.tier-1];const eff=B.balDaily(got[r]||0,raw);got[r]=(got[r]||0)+raw;res[r]=(res[r]||0)+eff;}});return res;}
const tot=o=>Object.values(o).reduce((a,b)=>a+b,0);
console.log('INGRESO DIARIO POR MINIJUEGOS (unidades de recurso/día, ya con tope diario suave)');
const inc={};for(const k in players){inc[k]=day(players[k]);console.log(' '+k.padEnd(12),JSON.stringify(Object.fromEntries(Object.entries(inc[k]).map(([a,b])=>[a,Math.round(b)]))),' total',Math.round(tot(inc[k])));}
const ratioTot=tot(inc.intensivo)/tot(inc.casual),mainRes=Object.keys(inc.intensivo)[0],ratioRes=inc.intensivo[mainRes]/Math.max(1,inc.casual[mainRes]||1);
console.log(' intensivo / casual (total):',ratioTot.toFixed(1)+'×   · en su recurso favorito ('+mainRes+'):',ratioRes.toFixed(1)+'×');
// coste acumulado de maxear
let hall={madera:0,semillas:0,comida:0,tela:0};for(let L=1;L<B.REF_MAXL;L++){const c=B.balHallCost(L);for(const k in c)hall[k]+=c[k];}
let prod=0;for(let L=1;L<B.REF_MAXL;L++){const c=B.balProdCost('semillas',L);prod+=Object.values(c).reduce((a,b)=>a+b,0);}
let train=0;for(let L=2;L<=B.REF_MAXL;L++)train+=B.balTrainCost(4,L);
console.log('\nCOSTE DE LLEGAR A NIVEL 20 (un ayuntamiento / una producción / un ratón)');
console.log(' ayuntamiento 1→20:',JSON.stringify(hall),' · una producción:',prod,' · entrenar un ratón (coste base 4):',train);
const days=hall.madera/Math.max(1,inc.equilibrado.madera||1);
console.log(' solo con minijuegos, un jugador equilibrado tardaría ~'+Math.round(days)+' días en la madera del ayuntamiento; la Granja acelera esto (por eso hay que mejorarla).');
// producción de granja a nivel alto
const y1=B.balYield(B.REF_CROP_BAL.girasol.y,1),y20=B.balYield(B.REF_CROP_BAL.girasol.y,20),t1=B.balGrowMs(240,1)/1000,t20=B.balGrowMs(240,20)/1000;
console.log('\nGRANJA girasol: nivel 1 → '+y1+' cada '+Math.round(t1)+' s ; nivel 20 → '+y20+' cada '+Math.round(t20)+' s. Con 9 parcelas ×3 haciendas el ritmo es ~'+Math.round(y20*27*(86400/(t20*6))/ (86400/(t20*6))*6)+' por día si cosechas 6 veces.');
console.log('\nHACIENDA nº2:',JSON.stringify(B.balHacCost(1)),' nº3:',JSON.stringify(B.balHacCost(2)),'· almacén máx. con ayuntamiento 20:',B.balStoreCap('madera',20));
let ok=true;const chk=(n,c)=>{console.log((c?'OK   ':'FALLA ')+n);if(!c)ok=false;};
console.log('\nCRITERIOS');
const hrs={casual:.5,equilibrado:2,intensivo:8};
for(const k in inc)console.log(' '+k.padEnd(12)+(tot(inc[k])/hrs[k]).toFixed(0).padStart(4)+' unidades por hora jugada');
chk('jugar 8 h seguidas un solo juego rinde menos de 1,5× lo que rinde jugar 2 h variado',tot(inc.intensivo)<=1.5*tot(inc.equilibrado));
chk('jugar TODO el día un solo juego rinde < 250 de un recurso al día (nadie junta 10 000)',inc.intensivo[mainRes]<250);
chk('el rendimiento por hora del intensivo es < 1/2 del casual (rendimientos decrecientes)',tot(inc.intensivo)/8<(tot(inc.casual)/.5)/2);
chk('ningún costo supera el almacén máximo de ayuntamiento 20',B.balStoreCap('madera',20)>=B.balHallCost(19).madera);
process.exit(ok?0:1);
