// Place editor: coordinates are SVG/game coordinates, not image pixels.
const pm=$('placeMap'),ps=$('placeSelect'),svgNS='http://www.w3.org/2000/svg';
let places=[],selectedPlace=null,originalPlace=null,drag=null,zoom=1,cx=170,cy=147.5;
const bounds={left:110,right:220,top:115,bottom:170};
const terrain={x:435/4.9,y:285-920/5.2,width:800/4.9,height:400/5.2};
function node(tag,attrs={}){const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;}
pm.append(node('image',{href:'lamang-05-terrain.webp?v=f37851f5',...terrain,preserveAspectRatio:'none','pointer-events':'none'}));
const grid=node('g',{'pointer-events':'none'});pm.append(grid);
for(let x=110;x<=220;x++)grid.append(node('line',{class:x%10?'place-grid-minor':'place-grid-major',x1:x,x2:x,y1:115,y2:170,stroke:'#fff','stroke-opacity':x%10===0?'.24':x%5===0?'.18':'.10','stroke-width':x%10===0?'.12':'.06'}));
for(let y=115;y<=170;y++)grid.append(node('line',{class:y%10?'place-grid-minor':'place-grid-major',x1:110,x2:220,y1:y,y2:y,stroke:'#fff','stroke-opacity':y%10===0?'.24':y%5===0?'.18':'.10','stroke-width':y%10===0?'.12':'.06'}));
grid.append(node('rect',{x:110,y:115,width:110,height:55,fill:'none',stroke:'#fff','stroke-opacity':'.35','stroke-width':'.15'}));
const markerLayer=node('g');pm.append(markerLayer);
function clampView(){const w=160/zoom,h=75/zoom;cx=Math.max(90+w/2,Math.min(250-w/2,cx));cy=Math.max(110+h/2,Math.min(185-h/2,cy));}
function renderView(){clampView();const gridOpacity=Math.max(0,Math.min(1,(3.5-zoom)/2.5));grid.style.opacity=String(gridOpacity);grid.style.display=gridOpacity>0?'':'none';grid.querySelectorAll('.place-grid-minor').forEach(n=>n.style.display='none');pm.setAttribute('viewBox',`${cx-80/zoom} ${cy-37.5/zoom} ${160/zoom} ${75/zoom}`);drawPlaces();}
function drawPlaces(){markerLayer.replaceChildren();const sorted=[...places].sort((a,b)=>(a===selectedPlace)-(b===selectedPlace));for(const p of sorted){const g=node('g',{class:'place-marker'+(p===selectedPlace?' selected':''),'data-name':p.name,tabindex:'0',role:'button','aria-label':p.name});g.append(node('circle',{cx:p.x,cy:p.y,r:(p===selectedPlace?1.05:.55)/zoom}));const t=node('text',{x:p.x,y:p.y-1.6/zoom,'text-anchor':'middle',transform:`translate(${p.x} ${p.y-1.6/zoom}) scale(${1/zoom}) translate(${-p.x} ${-(p.y-1.6/zoom)})`});t.textContent=p.name;g.append(t,node('circle',{class:'hit',cx:p.x,cy:p.y,r:2.5/zoom}));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPlace(p);}});markerLayer.append(g);}}
function dirty(){return !!selectedPlace&&!!originalPlace&&(Math.abs(selectedPlace.x-originalPlace.x)>.0005||Math.abs(selectedPlace.y-originalPlace.y)>.0005);}
function syncEditor(){const p=selectedPlace;$('placeX').disabled=$('placeY').disabled=!p;$('placeX').value=p?p.x.toFixed(2):'';$('placeY').value=p?(285-p.y).toFixed(2):'';$('placeUndo').disabled=$('savePlace').disabled=!dirty();$('placeEditStatus').textContent=dirty()?'Tallentamattomia muutoksia':p?'Sijainti tallennettu':'';}
function selectPlace(p){if(dirty()&&!confirm('Hylätäänkö tallentamattomat muutokset?'))return false;if(dirty()){selectedPlace.x=originalPlace.x;selectedPlace.y=originalPlace.y;}selectedPlace=p;originalPlace=p?{x:p.x,y:p.y}:null;ps.value=p?p.name:'';drawPlaces();syncEditor();return true;}
async function loadPlaces(){places=await request('/rest/v1/loot_places?select=name,x,y&order=name.asc');ps.replaceChildren();for(const p of places){p.x=Number(p.x);p.y=Number(p.y);const o=document.createElement('option');o.value=p.name;o.textContent=p.name;ps.append(o);}selectPlace(places[0]||null);renderView();}
function point(e){const p=pm.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(pm.getScreenCTM().inverse());}
function movePlace(x,y){if(!selectedPlace)return;selectedPlace.x=Math.max(bounds.left,Math.min(bounds.right-.001,x));selectedPlace.y=Math.max(bounds.top+.001,Math.min(bounds.bottom,y));drawPlaces();syncEditor();}
function setZoom(next,x=cx,y=cy){const old=zoom;zoom=Math.max(1,Math.min(32,next));cx=x-(x-cx)*old/zoom;cy=y-(y-cy)*old/zoom;renderView();}
ps.onchange=()=>{const p=places.find(p=>p.name===ps.value);if(!selectPlace(p))ps.value=selectedPlace?.name||'';};
$('placeZoomIn').onclick=()=>setZoom(zoom*2);
$('placeZoomOut').onclick=()=>setZoom(zoom/2);
$('placeResetView').onclick=()=>{zoom=1;cx=170;cy=147.5;renderView();};
$('placeUndo').onclick=()=>{if(originalPlace)movePlace(originalPlace.x,originalPlace.y);};
for(const id of ['placeX','placeY'])$(id).onchange=()=>{const x=Number($('placeX').value),y=Number($('placeY').value);if(Number.isFinite(x)&&Number.isFinite(y))movePlace(x,285-y);};
pm.addEventListener('wheel',e=>{e.preventDefault();const p=point(e);setZoom(zoom*(e.deltaY<0?1.35:1/1.35),p.x,p.y);},{passive:false});
pm.addEventListener('pointerdown',e=>{if(e.button!==0&&e.button!==1)return;e.preventDefault();const p=point(e),marker=e.target.closest('.place-marker');if(marker&&e.button===0&&!e.shiftKey){const place=places.find(q=>q.name===marker.dataset.name);if(place!==selectedPlace&&!selectPlace(place))return;drag={type:'place',pointer:e.pointerId,offsetX:p.x-selectedPlace.x,offsetY:p.y-selectedPlace.y};}else if(e.button===1||e.shiftKey){drag={type:'pan',pointer:e.pointerId,start:p};}else if(selectedPlace){drag={type:'place',pointer:e.pointerId,offsetX:0,offsetY:0};movePlace(p.x,p.y);}if(drag)pm.setPointerCapture(e.pointerId);});
pm.addEventListener('pointermove',e=>{if(!drag||drag.pointer!==e.pointerId)return;const p=point(e);if(drag.type==='place')movePlace(p.x-drag.offsetX,p.y-drag.offsetY);else{cx+=drag.start.x-p.x;cy+=drag.start.y-p.y;renderView();}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])pm.addEventListener(event,e=>{if(drag&&drag.pointer===e.pointerId)drag=null;});
$('savePlace').onclick=async()=>{if(!dirty())return;const p=selectedPlace,button=$('savePlace');button.disabled=true;try{const result=await request('/rest/v1/loot_places?name=eq.'+encodeURIComponent(p.name),{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({x:+p.x.toFixed(3),y:+p.y.toFixed(3)})});if(!result.length)throw Error('Tallennus ei onnistunut.');originalPlace={x:p.x,y:p.y};syncEditor();msg(p.name+' tallennettu.');}catch(e){syncEditor();msg(e.message);}};
syncEditor();
