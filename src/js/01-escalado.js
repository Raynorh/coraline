/* ================= ESCALADO ================= */
// RS = resolución interna del lienzo: se ajusta al tamaño real en pantalla (y a pantallas retina) para que todo se vea nítido.
let RS=1;
function fit(){const s=Math.min(innerWidth/W,innerHeight/H);stage.style.transform='scale('+s+')';
 const want=Math.max(1,Math.min(3,Math.round(s*(window.devicePixelRatio||1)*2)/2));if(want!==RS||cv.width!==Math.round(W*want)){RS=want;cv.width=Math.round(W*RS);cv.height=Math.round(H*RS);}
 stage.style.left=(innerWidth-W*s)/2+'px';stage.style.top=(innerHeight-H*s)/2+'px';}
addEventListener('resize',fit);fit();

