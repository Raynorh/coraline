# Coraline v2.1.0 — Economía de crecimiento (Granja, Cuartel, Defensa y Árbol)

## v2.5.0 — Defensa más justa, guía de elementos, 30 diseños en Bloques
- Defensa: recarga de cartas ×0,45, tope de copias 8–16, más queso inicial y del cielo, primera oleada más tardía (da tiempo a cubrir las filas); enemigos −12% vida. Recompensas más generosas; costos de parcelas, granja y entrenamiento más suaves (tools/economy-sim.js y tools/defense-sim.js).
- Guía paso a paso «¿Cómo funcionan los elementos?» (se abre sola la primera vez y con el botón ❓).
- Bloques: 30 diseños (6 acabados), orden al azar, cambio cada 10.000 puntos o combo x3+, selector para elegir con cuál empezar; fichas más nítidas.
- Gráficos nítidos en pantallas de alta densidad (render a 2×).
- Snake Experto más lento (≈ Difícil). Burbujas: caparazón (nivel 6+), niebla (9+) y camaleón (12+).

## v2.4.0 — Etapa 4: modo Elemental en la Defensa
- Dos modos en la Defensa: **Clásico** (igual que siempre; el clima es solo de adorno) y **Elemental** (runas, estados, reacciones y clima con efecto). El Elemental tiene sus propios niveles y paga +15%.
- Runas 🔥💧❄️⚡: se fabrican con 🔮 esencia + un material (costo creciente, máximo 8). Se ponen a un tipo de ratón desde "Preparar defensa" (círculo 🔮 de su carta); cuesta +20% de queso colocarlo. Tiradores y artillería disparan el elemento, el cuerpo a cuerpo y las nubes lo aplican al golpear, los muros pulsan, las trampas y bombas lo activan, curanderos/auras/recolectores reciben un bono.
- Estados y reacciones: quemado, mojado, congelado, ralentizado, descarga. 💧+⚡ descarga (+40% y aturde), 💧+❄️ congela, 💧+🔥 vapor, 🔥+❄️ se cancelan, ⚡ salta a un segundo enemigo. Los jefes resisten el control.
- Clima con efecto sobre los elementos (solo Elemental): lluvia/tormenta potencian agua y rayo y debilitan el fuego; sol potencia el fuego y debilita el hielo; nieve potencia el hielo, etc. Iconos de estado sobre los enemigos.
- Bloques: cada combo de x3 o más cambia el diseño de las fichas; las piezas que te reparte son cómodas al empezar y se vuelven más exigentes al acercarte a tu récord, y se mantienen exigentes si lo superas.
- tools/element-sim.js: simulación de balance elemento × tipo de ratón (con y sin clima).

## v2.3.1 — Ajustes
- Revivir en Bloques: 1.ª vez cuesta el 5% de tus puntos acumulados, 2.ª vez el 50%, y no hay 3.ª.
- Snake Experto bastante más lento (arranque 108→120 ms por paso y el tope de aceleración pasa de 59 a ~86 ms); Difícil también tiene piso más suave (~90 ms).

## v2.3.0 — Etapa 3: memoria, revivir y clima
- Memoria de partida: si sales a mitad de un juego (cambias de app, cierras la pestaña), queda guardado y al volver eliges "Continuar donde quedé" o "Partida nueva". Vale para Bloques, Tetris, Snake, Frutas, Burbujas y Aventura. La Defensa del Refugio también guarda la batalla ("Continuar batalla guardada"). Los Corredores se pausan solos.
- Revivir en Bloques: cuando no quedan movimientos puedes revivir (hasta 3 veces por partida) pagando el 5% de tus puntos acumulados; limpia las 2 filas y 2 columnas más llenas. Tu perfil muestra "Puntos acumulados".
- Bloques: 15 diseños de ficha que cambian cada vez que despejas el tablero.
- Clima: lluvia, tormenta, nieve, hojas de otoño, granizo, niebla y sol. En la Defensa cada oleada puede cambiar el clima y favorece o perjudica a los ratones según su afinidad (luz, agua, oscuridad, naturaleza); tormenta y granizo golpean al azar. Chip del clima en batalla (tócalo para ver el efecto). Aventura y Corredores 2D/3D cambian de clima mientras avanzas.
- Cualquier símbolo de recurso (barra, costos, apuesta, Árbol) te lleva al minijuego que lo da.

## v2.2.0 — Etapa B: ejército y campo
- 5 rarezas: Normal, Élite, Maestro, Real, Legendario (brillo y emblema propios). De fábrica, a más rareza: más fuerte, más queso y más tiempo para volver a colocar.
- Mejora dentro de la batalla: un ratón del mismo tipo puesto encima de otro lo sube de versión (hasta Real; Legendario solo con un Real encima).
- Fusión en el Cuartel con tiempo: 3 iguales dan 1 de la versión siguiente, ocupan un cupo y tardan (8 min a 3 h según rareza).
- 43 ratones (34 nuevos) con arquetipos: recolector, cuerpo a cuerpo, muro, tirador, artillería, niebla, curandero, aura, trampa, bomba.
- Recursos de campo 🧵 hilo, 🫧 burbujas, 🪵 leña, 💡 luz: los producen recolectores nuevos y los piden los ratones avanzados.
- 17 enemigos nuevos (corredor, acorazado, zapador, curandero, remendado, musgo, hielo, furioso, arquero, hechicero, acróbata, devorador, escudero, sigiloso…).
- Campo de 10×8; más enemigos y más vida.
- Jefe final cada 5 niveles: ocupa todas las filas y comparte una sola barra de vida.
- Comodín de limpieza de filas: 1, 2, 3, 4 o todas; el costo sube mucho con las filas y con cada uso (máx. 3).
- Cuartel y mazo con páginas para tantos ratones; tabla de las 5 versiones con imagen.
- Corredor 3D: primer obstáculo más pronto con el nuevo arranque lento.
- Botón de ayuda en la batalla.

## v2.1.1
- Defensa: cada ratón colocado usa una copia concreta (Real > Élite > Normal; cada copia da 3 puestos). Antes la mejor versión se aplicaba a todos.
- Cuartel: botón "¿Qué hace cada versión?" con vida, daño, costo y producción de Normal/Élite/Real; cupos rotulados ("vacío / entrena").
- Letras del Refugio más grandes (mínimo 11,5 px).
- Menú: Puerta y Refugio del mismo tamaño; Récords, Ajustes y Perfil alineados.
- El edificio "Ayuntamiento" pasa a llamarse Granja; "Hacienda" se mantiene para cada terreno con parcelas.
- Corredor 2D/3D: todas las dificultades parten a velocidad normal y aceleran gradualmente. Aventura: ruedan más lento.

## Principios
- Todos los números de la economía están en una tabla central (`src/js/22-refugio-balance.js`) y hay un simulador (`node tools/economy-sim.js`).
- Niveles hasta 20 (ayuntamiento, producciones, cuartel y entrenamiento de cada ratón). Lo primero es barato; luego todo crece de forma exponencial.
- Almacén limitado por el nivel del ayuntamiento/cuartel y tope diario suave por recurso (100 % hasta 90, luego 50 %, 20 %, 5 %): jugar todo el día un solo minijuego ya no rompe la economía.
- Si falta un recurso, los botones llevan a "🎮 Ir a jugar" el minijuego que lo da. Tocar cualquier recurso de arriba → "Quiero conseguir esto". También en la pestaña Recursos.
- Experiencia y nivel de jugador (más nivel = más espacios en el mazo y queso inicial).
- Acelerar con ✨ esencia (quita hasta el 50 % del tiempo restante; máximo 8 al día).

## Granja
- Las parcelas se COMPRAN (costo creciente). El ayuntamiento solo mejora producción y almacén.
- Producción por material (agua, semillas, comida, madera, tela): no puede superar el nivel del ayuntamiento.
- Se pueden comprar hasta 3 haciendas (cada una con su ayuntamiento, parcelas y producciones).
- Cultivos y pozo mucho más lentos al inicio; crecen aunque cierres el juego.

## Cuartel (antes Taller)
- Una tarjeta por ratón con un botón principal que cambia: Reclutar / Entrenar / Recoger. "Otra copia" y "Fusionar" son secundarios.
- Entrenar = sembrar: usa un cupo, tarda tiempo (se puede acelerar) y se recoge. Cupos y cuarteles extra se compran.
- Cada copia = 3 puestos en el campo de la Defensa (una Élite vale 3 copias y una Real 9, así fusionar no te quita puestos).

## Minijuegos
- Recompensa por tramos de puntaje (5 tramos) según el juego y la dificultad. Fácil rinde menos; experto más.
- Al terminar se ve el tramo logrado y cuánto falta para el siguiente.

## Defensa
- Más tiempo antes de la primera oleada y entre oleadas; las primeras oleadas no llenan todas las filas.
- El queso del campo solo se recoge si hay un Recolector en esa fila.
- Defiendes tus ayuntamientos: si pierdes, pierdes un % de recursos (con tope). Repetir un nivel paga la mitad.
- Dificultad sin techo (más enemigos y más fuertes; variantes élite desde el nivel 31). Premios de hito (Élite cada 5 niveles, Real cada 10).
- Se quitó cualquier mención a juegos externos en los textos.

## Árbol del Mundo
- Rocío: cada aporte devuelve recursos al instante aunque nadie más aporte.
- La barra se puede llenar varias veces: cambia de color, se marca x2, x3… y sube el multiplicador de recompensas.

## Datos
- Modo desarrollador `?dev=1`: no sube nada a Supabase (para probar sin llenar la base de perfiles).
- `docs/supabase_arbol_v2.0.sql` incluye la vista `tree_active`; `docs/supabase_limpieza_v2.1.sql` ayuda a borrar perfiles de prueba.

# Coraline v2.0.0 — Refugio rehecho (Granja, Taller, Defensa estilo PvZ, Árbol del Mundo)

## Bloques
- Combo por líneas simultáneas: limpiar 5 líneas da multiplicador x5 (antes x2). Etiquetas DOBLE/TRIPLE/…
- Todas las piezas existen en sus 4 orientaciones (45 formas generadas por rotación).
- Repartidor inteligente (búsqueda en haz): evita manos que obliguen a dejar huecos.
- Comodines 💡🔄🧩 como píldoras sobre la bandeja; ya no tapan Pausa ni silencio (arriba a la derecha).
- Bloques es ahora el modo inicial.

## Menú
- Orden: Bloques, Frutillas, Snake, Tetris, Burbujas, Aventura, Corredor 2D, Corredor 3D.
- Barra de recursos totales y cada juego muestra qué recurso da y para qué sirve.
- Al terminar una partida: "🎁 Para tu Refugio: +…".

## Refugio (reemplaza el ecosistema anterior)
- 7 recursos: agua, semillas, madera, tela, comida, componentes, esencia.
- Granja con mapa (ayuntamiento, pozo, hasta 9 parcelas), 4 cultivos, crecimiento por tiempo (también offline), sembrar requiere agua, animaciones al cosechar/sembrar/mejorar.
- Taller: 9 tipos de ratón × 3 variantes (Normal / Élite / Real), botones deshabilitados si faltan recursos, contador de ratones, entrenamiento Nv1–5 y fusión 3→1.
- Defensa estilo Plants vs Zombies: tablero 9×6, queso como economía, ratoneras de emergencia, oleadas visibles, apuestas, 30 niveles.
- Árbol del Mundo: aporte compartido (Supabase opcional, ver docs/supabase_arbol_v2.0.sql), niveles, bendición y cofres.
- Mercado bloqueado ("Próximamente").

# Coraline v1.9.1 — Reinicio total

## Reinicio para todos los jugadores
- Nueva época global de reinicio local: borra perfiles, scores locales, progreso, recursos/inventario y colas de scores anteriores en el navegador actualizado.
- Obliga a crear perfil con nombre (1–18 caracteres) antes de jugar; no permite cerrar el selector sin perfil.
- Incluye SQL separado para vaciar scores y perfiles remotos de Supabase (requiere ejecutarlo manualmente).
- Conserva ajustes de audio y conexión de Supabase.

# Coraline v1.9.0

## Restauración de Experto y balance
- Restablecida la cuarta dificultad (Experto) en selección y scores.
- Récords Expertos se conservan y no se reclasifican como Difícil.
- Experto añade presión gradual, pero no fuerza piezas imposibles.
- Block Blast: distribución de piezas específica de Experto, apertura menos congestionada y DFS sigue verificando la jugabilidad de cada mano.
- Los scores se muestran filtrados por dificultad; Supabase ya admite `experto` en el esquema SQL existente.
- Dificultad de minijuegos de tiempo, estrategia y supervivencia usa sus perfiles de cuarto nivel ya definidos, con ajustes de balance.
