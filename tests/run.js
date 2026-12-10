// Pruebas estáticas: build reproducible, sintaxis JS, referencias a assets, secciones y funciones esperadas.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

cp.execFileSync('node', [path.join(root, 'tools/build.js')], { stdio: 'ignore' });
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const js = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));

const tmp = path.join(root, 'dist/_syntax.js'); fs.writeFileSync(tmp, js);
try { cp.execFileSync('node', ['--check', tmp], { stdio: 'pipe' }); ok(true, 'sintaxis JS válida'); }
catch (e) { ok(false, 'sintaxis JS: ' + e.stderr); }
fs.unlinkSync(tmp);

ok(!/@asset:/.test(html), 'no quedan marcadores @asset sin resolver');
const srcJs = fs.readdirSync(path.join(root, 'src/js')).filter(f => f.endsWith('.js'));
const assets = [...srcJs.map(f => fs.readFileSync(path.join(root, 'src/js', f), 'utf8')).join('').matchAll(/@asset:([\w\/.\-]+)/g)].map(m => m[1]);
ok(assets.length >= 8 && assets.every(a => fs.existsSync(path.join(root, 'assets', a))), 'todos los assets referenciados existen (' + assets.length + ')');
for (const a of assets) ok(fs.readFileSync(path.join(root, 'assets', a)).slice(0, 3).toString() === 'ID3' || fs.readFileSync(path.join(root, 'assets', a))[0] === 0xff, 'MP3 válido: ' + a);
const fns = (js.match(/\bfunction\s+\w+/g) || []).length;
ok(fns >= 100, 'funciones declaradas: ' + fns);
ok(/const VERSION='v\d+\.\d+\.\d+'/.test(js), 'VERSION presente: ' + (js.match(/VERSION='([^']+)'/) || [])[1]);

const blocks = fs.readFileSync(path.join(root, 'src/js/09-juego-bloques.js'), 'utf8');
ok((blocks.match(/\[\[0,0\]\]/g)||[]).length>0 && /const BSHAPES=/.test(blocks) && blocks.includes('bNormalizeCells'), 'Bloques: catálogo de piezas ampliado y normalización de figuras');
ok(blocks.includes('if(++nodes>12000){exhausted=true;return false;}') && blocks.includes('if(exhausted)return false;'), 'Bloques: búsqueda DFS con límite explícito sin falsa solvencia');
ok(/B_START=\[0,0,8,6\]/.test(blocks)&&/B_EASY=/.test(blocks)&&/B_FAMILIES/.test(blocks)&&/bPlan/.test(blocks), 'Bloques: familias con 4 rotaciones, repartidor inteligente y apertura calibrada');
ok(/bShapeJokers=1/.test(blocks) && /bUseShapeJoker/.test(blocks) && /bChooseShape/.test(blocks), 'Bloques: comodín de sustitución de forma');
const diffSrc=fs.readFileSync(path.join(root,'src/js/05-estado.js'),'utf8');
ok(/DIFF_KEYS=\['facil','normal','dificil','experto'\]/.test(diffSrc) && /experto:\{n:'Experto'/.test(diffSrc) && /cor_diff_v4/.test(diffSrc), 'Dificultad: cuatro niveles y migración que conserva Experto');
const scoresSrc=fs.readFileSync(path.join(root,'src/js/14-puntajes.js'),'utf8');ok(/experto:'Experto'/.test(scoresSrc)&&! /e\.diff==='experto'[^;]*dificil/.test(scoresSrc), 'Scores: Experto permanece separado y se identifica correctamente');
const selSrc=fs.readFileSync(path.join(root,'src/js/08-seleccion.js'),'utf8');ok(/\['de','Experto','experto'\]/.test(selSrc)&&/id==='de'/.test(selSrc), 'UI: Experto disponible en selección');
const panelSrc=fs.readFileSync(path.join(root,'src/js/16-ui-paneles.js'),'utf8');ok(/'all','facil','normal','dificil','experto'/.test(panelSrc), 'Scores: filtro de Experto en rankings');
const refSrc=['23-refugio-datos','24-refugio-dibujo','25-refugio-granja','26-refugio-taller','27-refugio-defensa','28-refugio-arbol','29-refugio-hub'].map(f=>fs.readFileSync(path.join(root,'src/js',f+'.js'),'utf8')).join('\n');
ok(/function farmPlant/.test(refSrc)&&/function tallerCraft/.test(refSrc)&&/function defStart/.test(refSrc)&&/function treeGive/.test(refSrc)&&/Próximamente/.test(refSrc), 'Refugio v2: granja, taller, defensa PvZ, árbol y mercado bloqueado');


const base = path.join(root, 'original/index.html');
if (process.env.EXPECT_ORIGINAL === '1') ok(html === fs.readFileSync(base, 'utf8'), 'build idéntico al original byte a byte');
console.log(fails ? '\n' + fails + ' fallo(s)' : '\nTodo OK');
process.exit(fails ? 1 : 0);
