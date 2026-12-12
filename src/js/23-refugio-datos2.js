/* ================= REFUGIO v2.2 — CATÁLOGO AMPLIADO (ratones y enemigos) =================
   Más de 40 ratones: ejército, economía, control, apoyo y utilidad. Todos siguen la misma lógica de "soldado":
   un arquetipo (collector, melee, wall, shooter, artillery, cloud, healer, aura, trap, bomb) + parámetros.
   Los ratones avanzados cuestan queso Y un material de campo (🧵 hilo, 🫧 burbujas, 🪵 leña, 💡 luz) que
   producen otros recolectores. Así hay que montar una economía en el campo, no solo queso. */
const REF_TOK={
 queso:{ico:'🧀',n:'Queso',col:'#ffe38f'},hilo:{ico:'🧵',n:'Hilo',col:'#ff9ed2'},burbuja:{ico:'🫧',n:'Burbujas',col:'#9fe4ff'},
 lena:{ico:'🪵',n:'Leña',col:'#e0a86a'},luz:{ico:'💡',n:'Luz',col:'#fff08a'}};
const REF_TOKS=['queso','hilo','burbuja','lena','luz'];
// Recursos del Refugio que piden craft/entrenamiento según la familia del ratón.
const REF_FAM={
 eco:{c:['semillas','comida'],t:['semillas','comida']},
 melee:{c:['madera','comida'],t:['madera','comida']},
 shoot:{c:['tela','comida'],t:['tela','comida']},
 ctrl:{c:['tela','esencia','comida'],t:['tela','esencia']},
 sup:{c:['tela','semillas','esencia'],t:['tela','semillas']},
 boom:{c:['componentes','madera','comida'],t:['componentes','madera']}};
(function(){
 let n=0;
 // M(id,nombre,rol,arch,familia,b,leyenda,perk,art,cost2)
 const M=(id,nm,role,arch,fam,b,legend,perkE,perkR,art,cost2)=>{const k=n++,F=REF_FAM[fam],base=3+Math.floor(k/4),craft={},train=[];
  F.c.forEach((r,i)=>craft[r]=Math.max(1,base+(i?0:1)-(r==='esencia'?base-1:0)));F.t.forEach((r,i)=>train.push([r,Math.max(1,2+Math.floor(k/5)-(r==='esencia'?1:0))]));
  const m={id,arch,n:nm,role,unlock:9+k,craft,train,legend,b,perk:{elite:perkE,real:perkR},art};if(cost2)m.cost2=cost2;REF_MICE.push(m);REF_MOUSE[id]=m;};
 // --- economía de campo ---
 M('tejedor','Tejedor','Produce 🧵 hilo','collector','eco',{hp:300,cost:75,cd:7.5,rate:14,amount:2,tok:'hilo'},'Teje 🧵 hilo en el campo. El hilo se necesita para ratones avanzados (Tirador, Trovador, Redero).','Teje más hilo.','Teje el doble y más rápido.',{hat:'band',c:'#ff7ac0',body:'#c25b9a',item:'🧵'});
 M('burbujero','Burbujero','Produce 🫧 burbujas','collector','eco',{hp:300,cost:75,cd:7.5,rate:14,amount:2,tok:'burbuja'},'Sopla 🫧 burbujas. Las usan los ratones de hielo y veneno (Soplaburbujas, Ventisca, Envenenador).','Más burbujas.','El doble de burbujas, más rápido.',{hat:'cap',c:'#7fd6ff',body:'#4aa6d6',item:'🫧'});
 M('lenador','Leñador','Produce 🪵 leña','collector','eco',{hp:450,cost:75,cd:7.5,rate:14,amount:2,tok:'lena'},'Corta 🪵 leña. La piden los ratones pesados (Gladiador, Centinela, Pirómano, Artillero).','Más leña.','El doble de leña, más rápido.',{hat:'cap',c:'#c0392b',body:'#8a4b2a',item:'🪓'});
 M('farolero','Farolero','Produce 💡 luz','collector','eco',{hp:300,cost:100,cd:9,rate:16,amount:2,tok:'luz'},'Enciende 💡 luz. Es la energía de los ratones de apoyo y de élite (Bardo, Sacerdote, Capitán, Paladín).','Más luz.','El doble de luz, más rápido.',{hat:'top',c:'#2a2a4a',body:'#e0c050',item:'🏮'});
 M('quesero','Quesero Mayor','Mucho queso, lento','collector','eco',{hp:380,cost:125,cd:12,rate:20,amount:62,tok:'queso'},'Un recolector pesado: tarda más, pero cada vez suelta mucho 🧀 queso.','Más queso por entrega.','Entregas enormes de queso.',{hat:'crown',c:'#ffd166',body:'#d9a441',item:'🧀'});
 M('banquero','Banquero','Queso y luz','collector','eco',{hp:320,cost:150,cd:14,rate:26,amount:100,tok:'queso'},'Guarda el queso en lingotes: muy lento al inicio, pero rinde cientos de 🧀 en una batalla larga.','Más lingotes.','Lingotes dobles.',{hat:'top',c:'#1a1a1a',body:'#3d3d5c',item:'💰'});
 // --- ejército cuerpo a cuerpo ---
 M('espadachin','Espadachín','Cuerpo a cuerpo','melee','melee',{hp:900,cost:100,cd:12,rate:.7,dmg:55},'Rápido y mortal: pega el doble de seguido que un Guardián, pero aguanta menos.','Golpes más fuertes.','Golpes veloces y devastadores.',{hat:'band',c:'#e5484d',body:'#b8454a',item:'🗡️'});
 M('escudero','Escudero','Muro resistente','wall','melee',{hp:3200,cost:100,cd:20,thorns:0},'Un muro vivo: no ataca, pero aguanta una barbaridad de mordiscos. Ideal para proteger a los frágiles.','Aún más resistente.','Muro casi indestructible.',{hat:'helm',c:'#9aa3b2',body:'#7788a8',item:'🛡️'});
 M('lancero','Lancero','Largo alcance corto','melee','melee',{hp:700,cost:125,cd:12,rate:1.1,dmg:42,reach:2.1},'Su lanza llega a 2 casillas: golpea enemigos antes de que toquen a tu línea.','Más daño.','Lanza larguísima.',{hat:'helm',c:'#c7b27a',body:'#9a7a3a',item:'🔱'});
 M('gladiador','Gladiador','Pegador pesado','melee','melee',{hp:650,cost:150,cd:14,rate:1.4,dmg:120},'Golpea poco, pero MUY fuerte. Perfecto contra enemigos con armadura.','Golpes brutales.','Rompe cualquier armadura.',{hat:'helm',c:'#b5651d',body:'#a0522d',item:'⚔️'},{k:'lena',n:2});
 M('paladin','Paladín','Tanque que devuelve','melee','melee',{hp:2400,cost:200,cd:20,rate:1.2,dmg:46,thorns:22},'Gran escudo y espada: aguanta mucho, pega y devuelve daño a quien lo muerde.','Más espinas.','Aura sagrada de espinas.',{hat:'helm',c:'#f2e6a0',body:'#e8c850',item:'✝️'},{k:'luz',n:2});
 M('centinela','Centinela','Muro con espinas','wall','melee',{hp:5200,cost:175,cd:24,thorns:45},'Un muro enorme cubierto de pinchos. Los enemigos se hacen daño solo por morderlo.','Pinchos más largos.','Muro mortal e imponente.',{hat:'helm',c:'#6a7385',body:'#5c6784',item:'🦔'},{k:'lena',n:3});
 M('segador','Segador','Golpea 3 filas','melee','melee',{hp:800,cost:200,cd:16,rate:1.3,dmg:50,cleave:1},'Su guadaña golpea a la vez al enemigo de su fila y a los de las filas vecinas.','Más daño en área.','Siega todo el frente.',{hat:'hood',c:'#3d2a5a',body:'#2f2145',item:'🌾'});
 // --- ejército a distancia ---
 M('hondero','Hondero','Barato y constante','shooter','shoot',{hp:260,cost:75,cd:6,rate:.8,dmg:13,k:'stone',noMulti:1},'Lanza piedritas sin parar. Barato, ideal para llenar filas al inicio.','Más rápido.','Una lluvia de piedras.',{hat:'cap',c:'#8b6f47',body:'#7d6a4a',item:'🪨'});
 M('ballestero','Ballestero','Flecha potente','shooter','shoot',{hp:320,cost:150,cd:8,rate:2.2,dmg:48,k:'bolt'},'Dispara saetas pesadas por toda su fila. Más lento, pero cada tiro duele.','Saetas más fuertes.','Dobles saetas.',{hat:'hood',c:'#2f6a3a',body:'#3f9a67',item:'🏹'});
 M('tirador','Tirador','Daño enorme, lento','shooter','shoot',{hp:260,cost:225,cd:10,rate:4.5,dmg:170,k:'bolt',noMulti:1},'Un único disparo demoledor. Mata cualquier cosa grande. Necesita 🧵 hilo.','Disparo aún más fuerte.','Disparo devastador.',{hat:'top',c:'#4a3a2a',body:'#6a5a3a',item:'🎯'},{k:'hilo',n:2});
 M('trovador','Trovador','Dispara a 3 filas','shooter','shoot',{hp:300,cost:200,cd:10,rate:1.7,dmg:18,k:'note',rows:1,noMulti:1},'Sus notas viajan por su fila y las dos vecinas a la vez. Cubre muchísimo campo. Necesita 🧵 hilo.','Notas más fuertes.','Concierto sin fin.',{hat:'wiz',c:'#ff7ac0',body:'#9a4a8a',item:'🎵'},{k:'hilo',n:3});
 M('mago','Mago de Luz','Rayo que atraviesa','shooter','shoot',{hp:300,cost:225,cd:12,rate:2,dmg:32,k:'beam',pierce:1,noMulti:1},'Su rayo atraviesa a TODOS los enemigos de la fila. Necesita 💡 luz.','Rayo más intenso.','Rayo cegador.',{hat:'wiz',c:'#ffe14d',body:'#6a5ac8',item:'🔆'},{k:'luz',n:3});
 M('soplaburbujas','Soplaburbujas','Burbujas lentas','shooter','ctrl',{hp:300,cost:125,cd:9,rate:1.6,dmg:10,k:'bubble',slow:.35,slowT:3,noMulti:1},'Sus burbujas pegajosas ralentizan a los enemigos de la fila. Necesita 🫧 burbujas.','Más lentitud.','Casi los congela.',{hat:'cap',c:'#9fe4ff',body:'#5bb8e8',item:'🫧'},{k:'burbuja',n:2});
 M('piromano','Pirómano','Quema con el tiempo','shooter','boom',{hp:280,cost:175,cd:10,rate:2.1,dmg:26,k:'fire',burn:1,noMulti:1},'Sus llamas siguen quemando al enemigo después del impacto. Necesita 🪵 leña.','Quema más fuerte.','Llamas infernales.',{hat:'helm',c:'#ff7a2a',body:'#d8473c',item:'🔥'},{k:'lena',n:2});
 // --- control ---
 M('redero','Redero','Atrapa y detiene','shooter','ctrl',{hp:300,cost:150,cd:10,rate:2.4,dmg:8,k:'net',stun:1.4,noMulti:1},'Lanza redes que detienen en seco al enemigo un instante. Necesita 🧵 hilo.','Redes más largas.','Los inmoviliza mucho.',{hat:'hood',c:'#4a6a4a',body:'#6a8a5a',item:'🕸️'},{k:'hilo',n:2});
 M('ventisca','Ventisca','Hielo en toda la fila','shooter','ctrl',{hp:300,cost:250,cd:14,rate:2.2,dmg:22,k:'frost',slow:.4,slowT:4,pierce:1,noMulti:1},'Una ráfaga de hielo que atraviesa toda la fila y ralentiza a todos. Necesita 🫧 burbujas.','Más frío.','Ventisca polar.',{hat:'hood',c:'#cfefff',body:'#8ed8f8',item:'❄️'},{k:'burbuja',n:3});
 M('pinchero','Pinchero','Trampa de púas','trap','melee',{hp:400,cost:80,cd:10,rate:.5,dmg:42},'Un suelo de púas: daña mucho a quien lo pise y no bloquea el paso.','Púas más afiladas.','Púas letales y que frenan.',{hat:'cap',c:'#8a8a8a',body:'#7a7a7a',item:'📌'});
 M('pegajoso','Pegajoso','Trampa de pegamento','trap','ctrl',{hp:400,cost:60,cd:9,rate:.8,dmg:5,slow:.6},'Pone pegamento en el suelo: los enemigos que lo pisan casi no avanzan.','Más pegajoso.','Pegamento eterno.',{hat:'cap',c:'#ffd84d',body:'#d9b020',item:'🍯'});
 M('minero','Minero','Mina oculta','bomb','boom',{hp:1,cost:100,cd:25,dmg:1300,radius:.9,fuse:0,contact:1,arm:3},'Entierra una mina: tras 3 segundos explota sola en cuanto un enemigo la pisa.','Explosión mayor.','Mina devastadora.',{hat:'helm',c:'#e0a53a',body:'#8a6a3a',item:'⛏️'});
 // --- apoyo ---
 M('enfermero','Enfermero','Cura pequeña y rápida','healer','sup',{hp:360,cost:75,cd:8,rate:1,heal:18,radius:1.1},'Cura poquito pero muy seguido a los ratones pegados a él.','Cura más.','Cura en área mayor.',{hat:'cap',c:'#ffffff',body:'#f4f0f8',item:'💊'});
 M('bardo','Bardo','Más rápidos y fuertes','aura','sup',{hp:360,cost:150,cd:12,buff:.25,radius:1.6},'Su música anima a los ratones cercanos: atacan y producen un 25% más rápido. Necesita 💡 luz.','Aura más fuerte.','Aura épica.',{hat:'wiz',c:'#c39bff',body:'#7a5ac8',item:'🎸'},{k:'luz',n:2});
 M('sacerdote','Sacerdote','Gran curandero','healer','sup',{hp:420,cost:200,cd:14,rate:3,heal:90,radius:2.1},'Curaciones potentes que alcanzan a muchos ratones. Necesita 💡 luz.','Cura más.','Milagro en área.',{hat:'hood',c:'#fffbe0',body:'#f0e8c0',item:'✨'},{k:'luz',n:3});
 M('capitan','Capitán','Aura de mando','aura','sup',{hp:700,cost:250,cd:18,buff:.4,radius:2.6},'Su bandera da +40% de velocidad y daño a todos los ratones en 2 casillas a la redonda. Necesita 💡 luz.','Bandera más grande.','Mando legendario.',{hat:'crown',c:'#e5484d',body:'#b8454a',item:'🚩'},{k:'luz',n:4});
 // --- utilidad ---
 M('senuelo','Señuelo','Distrae a los enemigos','wall','melee',{hp:1800,cost:25,cd:10,thorns:0},'Un muñequito de paja baratísimo: los enemigos lo muerden en vez de a tus tropas. Ponlo en primera línea.','Más resistente.','Casi eterno.',{hat:'cap',c:'#d9b46a',body:'#c8a05a',item:'🪆'});
 // --- área / artillería ---
 M('dinamitero','Dinamitero','Explosión rápida','bomb','boom',{hp:1,cost:125,cd:28,dmg:1500,radius:1.3,fuse:1.6},'Enciende una dinamita grande: explota en 1,6 segundos con un radio amplio.','Más grande.','Explosión inmensa.',{hat:'helm',c:'#d8473c',body:'#7a3a2a',item:'🧨'});
 M('envenenador','Envenenador','Niebla tóxica larga','cloud','boom',{hp:300,cost:150,cd:12,rate:.8,dmg:12,range:6},'Una niebla verde de largo alcance que daña sin parar y atraviesa armaduras. Necesita 🫧 burbujas.','Más alcance.','Toda la fila.',{hat:'hood',c:'#7be08f',body:'#3a8a4a',item:'☠️'},{k:'burbuja',n:2});
 M('canonero','Cañonero','Artillería rápida','artillery','boom',{hp:360,cost:275,cd:10,rate:2.4,dmg:72,splash:36},'Dispara bolas de cañón veloces con un poco de daño en área.','Más daño.','Bombardeo constante.',{hat:'helm',c:'#4a4a5a',body:'#5a5a72',item:'💣'});
 M('artillero','Artillero Pesado','Artillería devastadora','artillery','boom',{hp:420,cost:350,cd:14,rate:5,dmg:240,splash:120},'Un mortero enorme: un disparo lentísimo que destroza grupos enteros. Necesita 🪵 leña.','Impacto mayor.','Cataclismo.',{hat:'helm',c:'#2f2f3f',body:'#4a4a5a',item:'☄️'},{k:'lena',n:3});
})();

// ---------- Enemigos nuevos ----------
// body/head/hat: apariencia del muñeco; flags: fast, heal, split, explode, fly, regen, immune, rage, tank, range
Object.assign(REF_ENEMY,{
 corredor:{n:'Muñeco Corredor',hp:150,spd:.34,dps:70,body:'#e8c75a',head:'#f0d890',hat:'band',desc:'Corre mucho más que el resto.'},
 tanque:{n:'Muñeco Acorazado',hp:700,armor:600,spd:.12,dps:110,body:'#7d8aa0',head:'#c9a46a',hat:'balde',desc:'Muy lento, pero blindado y de mucha vida.'},
 zapador:{n:'Muñeco Zapador',hp:160,spd:.26,dps:0,body:'#d8473c',head:'#d6b57c',hat:'bomb',explode:{dmg:700,radius:1.1},desc:'Corre y estalla contra el primer ratón que encuentra.'},
 curandero:{n:'Muñeco Curandero',hp:220,spd:.18,dps:50,body:'#8fe9c9',head:'#e8dcc0',hat:'cross',heal:{amt:30,rate:1.5,radius:1.6},desc:'Cura a los enemigos cercanos. ¡Elimínalo primero!'},
 divisor:{n:'Muñeco Remendado',hp:320,spd:.18,dps:80,body:'#b98adc',head:'#d6b57c',hat:'patch',split:2,desc:'Al caer se parte en dos muñequitos.'},
 mini:{n:'Remiendo',hp:90,spd:.3,dps:45,body:'#b98adc',head:'#d6b57c',scale:.7,desc:'Un trocito suelto de un Remendado.'},
 regenerador:{n:'Muñeco de Musgo',hp:380,spd:.16,dps:75,body:'#6a9a4a',head:'#a8c07a',hat:'leaf',regen:12,desc:'Se cura solo con el tiempo.'},
 inmune:{n:'Muñeco de Hielo',hp:300,spd:.2,dps:85,body:'#bfe9ff',head:'#e0f6ff',hat:'ice',immune:true,desc:'La escarcha y el pegamento no le hacen nada.'},
 furioso:{n:'Muñeco Furioso',hp:420,spd:.16,dps:100,body:'#e5484d',head:'#e8a090',hat:'horn',rage:true,desc:'Cuanto más herido, más rápido corre.'},
 arquero_e:{n:'Muñeco Arquero',hp:200,spd:.17,dps:0,ranged:{range:6,dmg:30,rate:2.2},body:'#5a8a5a',head:'#d6b57c',hat:'hood',desc:'Dispara desde muy lejos.'},
 mago_e:{n:'Muñeco Hechicero',hp:260,spd:.15,dps:0,ranged:{range:4.5,dmg:60,rate:3.2},body:'#6a4aa0',head:'#d6b57c',hat:'wiz',desc:'Sus hechizos dañan fuerte a distancia.'},
 saltador2:{n:'Gato Acróbata',hp:380,spd:.4,dps:100,jumps:2,desc:'Salta por encima de DOS ratones.'},
 devorador:{n:'Devorador',hp:900,spd:.14,dps:180,body:'#3a2a4a',head:'#5a3a6a',hat:'horn',devour:8,desc:'Cada pocos segundos se come a un ratón entero.'},
 escudero_e:{n:'Muñeco Escudero',hp:350,armor:1200,spd:.14,dps:90,body:'#9aa3b2',head:'#d6b57c',hat:'shield',desc:'Un escudo gigante absorbe casi todo el daño.'},
 sigiloso:{n:'Sombra Sigilosa',hp:240,spd:.36,dps:95,desc:'Rapidísima y resistente. Ralentízala.'},
 gigante_hielo:{n:'Gigante de Escarcha',hp:2600,spd:.09,dps:260,big:true,body:'#8ed8f8',head:'#e0f6ff',hat:'ice',immune:true,desc:'Un gigante de hielo: ignora la escarcha.'},
 gigante_musgo:{n:'Coloso de Musgo',hp:3400,spd:.08,dps:300,big:true,body:'#5a8a3a',head:'#a8c07a',hat:'leaf',regen:25,desc:'Un coloso que se regenera.'}});
// Cuándo aparece cada tipo (nivel). El orden importa: se mezclan según su peso.
REF_ENEMY_UNLOCK.push(['corredor',8],['tanque',9],['zapador',10],['curandero',11],['divisor',12],['regenerador',13],['saltador2',14],['arquero_e',15],['inmune',16],['furioso',17],['escudero_e',18],['sigiloso',19],['mago_e',20],['devorador',22]);
// Peso base de aparición (se suma al de los antiguos)
const REF_ENEMY_W={corredor:3,tanque:2,zapador:2,curandero:1.2,divisor:1.8,regenerador:1.6,saltador2:1.4,arquero_e:1.4,inmune:1.4,furioso:1.4,escudero_e:1.2,sigiloso:1.8,mago_e:1.1,devorador:.7};
// Jefes finales (vida compartida entre todas las filas). Cada 5 niveles; el tipo depende de la zona.
const REF_BOSSES=[
 {id:'gigante',n:'Gigante de Botones',hp:9000,spd:.07,dps:520,desc:'¡JEFE FINAL! Ocupa TODAS las filas y comparte su vida: ataca desde cualquier línea.'},
 {id:'gigante_hielo',n:'Gigante de Escarcha',hp:12000,spd:.065,dps:560,desc:'¡JEFE FINAL! Ocupa todas las filas y es inmune a la escarcha.'},
 {id:'gigante_musgo',n:'Coloso de Musgo',hp:15000,spd:.06,dps:600,desc:'¡JEFE FINAL! Ocupa todas las filas y se regenera: no lo dejes respirar.'}];
function refBossFor(L){return REF_BOSSES[Math.floor((L/5-1)%REF_BOSSES.length)];}
