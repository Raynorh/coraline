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
