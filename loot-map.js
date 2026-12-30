/* Independent, area-level Lamang map. Coordinates are illustrative, not verified spawns. */
const mapPanel=document.createElement("dialog");mapPanel.className="loot-map-dialog";mapPanel.setAttribute("aria-label","Loot map");document.body.append(mapPanel);
const mapButton=document.querySelector("#mapButton");mapButton.type="button";mapButton.textContent="🗺 "+tr("Kartta","Map");mapButton.setAttribute("aria-haspopup","dialog");controls.append(mapButton);
function openLootMap(item){
 mapPanel.replaceChildren();
 const head=document.createElement("div");head.className="loot-map-head";const title=document.createElement("h2");title.textContent=tr("Lamangin loot-kartta","Lamang loot map");const close=document.createElement("button");close.type="button";close.textContent="×";close.setAttribute("aria-label",tr("Sulje kartta","Close map"));close.onclick=()=>mapPanel.close();head.append(title,close);mapPanel.append(head);
 const note=document.createElement("p");note.textContent=tr("Vedä karttaa hiirellä tai sormella. Zoomaa hiiren rullalla tai painikkeilla.","Drag with a mouse or finger. Zoom with the wheel or buttons.");note.className='loot-map-note';
 const frame=document.createElement("div");frame.className="loot-map-frame";frame.classList.remove("terrain-unavailable");mapPanel.append(frame);
 const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","90 110 160 75");svg.setAttribute("role","img");svg.setAttribute("aria-label","Lamang coordinate grid");frame.append(svg);
 const terrain=document.createElementNS(ns,"image");terrain.setAttribute("href","lamang-05-terrain.webp?v=f37851f5");
 // Calibrated against visible Fort Narith, Tiger Bay and Midnight Sapphire terrain features.
 terrain.setAttribute("x",String(435/4.9));terrain.setAttribute("y",String(285-920/5.2));terrain.setAttribute("width",String(800/4.9));terrain.setAttribute("height",String(400/5.2));terrain.setAttribute("preserveAspectRatio","none");terrain.classList.add("loot-map-terrain");terrain.addEventListener("error",()=>{terrain.remove();frame.classList.add("terrain-unavailable");note.textContent=tr("Maastokuva ei latautunut. Alla on vain koordinaattiruudukko – avaa vertailukartta sivun alareunasta.","Terrain image failed to load. Only the coordinate grid is shown; open the comparison map below.");});svg.append(terrain);
 let cx=170,cy=147.5,zoom=1;
 // Game grid: X east, Y north. SVG Y grows south; terrain bounds are fixed.
 const gameToMap=(x,y)=>({x,y:285-y});
 const mapToGame=(x,y)=>({x,y:285-y});
 const inMap=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=110&&x<=220&&y>=115&&y<=170;
 const width=()=>160/zoom,height=()=>75/zoom;
 const visibleMarkers=[];
 function clamp(){cx=Math.max(90+width()/2,Math.min(250-width()/2,cx));cy=Math.max(110+height()/2,Math.min(185-height()/2,cy));}
 function render(){hideHover();clamp();svg.setAttribute("viewBox",`${cx-width()/2} ${cy-height()/2} ${width()} ${height()}`);gridLayer.querySelectorAll(".loot-map-grid-minor").forEach(n=>n.style.display=zoom>=2?"":"none");gridLayer.querySelectorAll(".loot-map-grid-label-10").forEach(n=>n.style.display=zoom>=2?"":"none");gridLayer.querySelectorAll(".loot-map-grid-label-5").forEach(n=>n.style.display=zoom>=4?"":"none");for(const m of visibleMarkers){m.node.setAttribute("transform",`translate(${m.x} ${m.y}) scale(${1/zoom})`);}if(typeof updateDraft==="function")updateDraft();const labels=svg.querySelector(".loot-map-places");if(labels)labels.style.display=zoom>=4?"none":"";}
 function el(tag,attrs){const node=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node;}
 // The terrain extends beyond the playable game grid. Keep the grid inside
 // the same game-coordinate bounds used for finds and coordinate selection.
 const grid={left:110,right:220,top:gameToMap(110,170).y,bottom:gameToMap(110,115).y};
 const gridLayer=el("g",{class:"loot-map-grid","pointer-events":"none"});svg.append(gridLayer);
 // One game-grid cell per unit. Minor lines appear only after zooming.
 for(let x=grid.left+1;x<grid.right;x++){
  if(x%10===0)continue;
  gridLayer.append(el("line",{class:"loot-map-grid-minor",x1:x,x2:x,y1:grid.top,y2:grid.bottom,stroke:"currentColor","stroke-opacity":x%5===0?".20":".12","stroke-width":x%5===0?".12":".06",style:"display:none"}));
 }
 for(let gy=116;gy<170;gy++){
  if(gy%10===0)continue;
  const y=gameToMap(110,gy).y;
  gridLayer.append(el("line",{class:"loot-map-grid-minor",x1:grid.left,x2:grid.right,y1:y,y2:y,stroke:"currentColor","stroke-opacity":gy%5===0?".20":".12","stroke-width":gy%5===0?".12":".06",style:"display:none"}));
 }
 for(let x=grid.left;x<=grid.right;x+=10){
  gridLayer.append(el("line",{x1:x,x2:x,y1:grid.top,y2:grid.bottom,stroke:"currentColor","stroke-opacity":".12","stroke-width":".12"}));
  const t=el("text",{x:x+.3,y:grid.top+1.6,"font-size":"1.1",fill:"currentColor","fill-opacity":".75"});t.textContent=x;gridLayer.append(t);
 }
 for(let gy=120;gy<=170;gy+=10){
  const y=gameToMap(110,gy).y;
  gridLayer.append(el("line",{x1:grid.left,x2:grid.right,y1:y,y2:y,stroke:"currentColor","stroke-opacity":".12","stroke-width":".12"}));
  const t=el("text",{class:"loot-map-grid-y-label",x:grid.left+.4,y:y+.8,"font-size":"1.1",fill:"currentColor","fill-opacity":".75"});t.textContent=gy;gridLayer.append(t);
 }
 // Local labels remain visible when the outer grid labels are off-screen.
 for(let x=115;x<220;x+=5){
  for(let gy=120;gy<170;gy+=5){
   const major=x%10===0&&gy%10===0;
   const t=el("text",{class:major?"loot-map-grid-label-10":"loot-map-grid-label-5",x:x+.15,y:gameToMap(x,gy).y+.65,"font-size":major?".8":".65",fill:"currentColor","fill-opacity":".85",stroke:"none",style:"display:none"});t.textContent=x+","+gy;gridLayer.append(t);
  }
 }
 gridLayer.append(el("rect",{x:grid.left,y:grid.top,width:grid.right-grid.left,height:grid.bottom-grid.top,fill:"none",stroke:"currentColor","stroke-opacity":".18","stroke-width":".12"}));
 const status=document.createElement("p");status.className="loot-map-item-source";
 const placeLayer=el("g",{class:"loot-map-places","aria-hidden":"true","pointer-events":"none"});svg.append(placeLayer);
 // Place positions are shared with the admin editor.
 fetch("https://qvrbpziwqbuquuegrdbs.supabase.co/rest/v1/loot_places?select=name,x,y",{headers:{apikey:"sb_publishable_UXLH8XU6GYkwD45bD-snqQ_D-4QuQGu"}}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(rows=>{for(const p of rows){const t=el("text",{x:p.x,y:p.y,"text-anchor":"middle",class:"loot-map-place"});t.textContent=p.name;placeLayer.append(t);}}).catch(()=>{});

 const markerLayer=el("g",{});svg.append(markerLayer);
 const hoverInfo=document.createElement("div");hoverInfo.className="loot-map-hover";hoverInfo.hidden=true;frame.append(hoverInfo);
 function hideHover(){hoverInfo.hidden=true;}
 function showHover(row){hoverInfo.replaceChildren();const strong=document.createElement("strong");strong.textContent=row.item_name;const small=document.createElement("small");small.textContent="X "+row.x+" · Y "+(285-row.y);hoverInfo.append(strong,small);const p=svg.createSVGPoint();p.x=row.x;p.y=row.y;const q=p.matrixTransform(svg.getScreenCTM());const rect=frame.getBoundingClientRect();hoverInfo.style.left=Math.max(70,Math.min(rect.width-70,q.x-rect.left))+"px";hoverInfo.style.top=Math.max(40,q.y-rect.top-18)+"px";hoverInfo.hidden=false;}
 let adding=false, requestId=0;
 const api="https://qvrbpziwqbuquuegrdbs.supabase.co/rest/v1/loot_reports";
 const key="sb_publishable_UXLH8XU6GYkwD45bD-snqQ_D-4QuQGu";
 const headers={apikey:key};
 const reportInfo=document.createElement("p");reportInfo.className="loot-map-status";reportInfo.setAttribute("role","status");frame.after(reportInfo);
 const detail=document.createElement("section");detail.className="loot-map-detail";detail.hidden=true;detail.setAttribute("aria-label",tr("Löytöpaikan tiedot","Find details"));const detailTitle=document.createElement("strong"),detailNotes=document.createElement("span"),detailClose=document.createElement("button");detailClose.type="button";detailClose.textContent="×";detailClose.setAttribute("aria-label",tr("Sulje tiedot","Close details"));detailClose.onclick=()=>{detail.hidden=true;};detail.append(detailTitle,detailNotes,detailClose);frame.after(detail);
 const catalogToggle=document.createElement("button");catalogToggle.type="button";catalogToggle.textContent=tr("Näytä katalogin löytöpaikat","Show catalog locations");catalogToggle.setAttribute("aria-pressed","false");
 const catalogMarkers=[];const catalogMarkerKeys=new Set();for(const x of catalog){const source=exactLootSources[x.name];if(!source)continue;const text=source[lang==="en"?1:0];for(const m of text.matchAll(/\((\d{2,3}),\s*(\d{2,3})\)/g)){const gx=Number(m[1]),gy=Number(m[2]);if(!inMap(gx,gy))continue;const k=x.name+":"+gx+":"+gy;if(catalogMarkerKeys.has(k))continue;catalogMarkerKeys.add(k);catalogMarkers.push({item_name:x.name,...gameToMap(gx,gy),notes:tr("Katalogin lähdevihje, ei taattu löytöpaikka: ","Catalog source hint, not a guaranteed spawn: ")+text,catalogHint:true});}}
 catalogToggle.onclick=()=>{const enabled=catalogToggle.getAttribute("aria-pressed")!=="true";catalogToggle.setAttribute("aria-pressed",String(enabled));catalogToggle.textContent=enabled?tr("Piilota katalogin löytöpaikat","Hide catalog locations"):tr("Näytä katalogin löytöpaikat","Show catalog locations");loadReports();};
 const addReport=document.createElement("button");addReport.type="button";addReport.textContent=tr("+ Lisää löytöpaikka","+ Add find");
 function message(t){reportInfo.textContent=t;}
 async function loadReports(){
 const id=++requestId;hideHover();markerLayer.replaceChildren();visibleMarkers.length=0;detail.hidden=true;
 message(tr("Ladataan löytöpaikkoja…","Loading finds…"));
 try{const u=new URL(api);u.searchParams.set("select","id,item_name,x,y,notes");u.searchParams.set("status","eq.approved");u.searchParams.set("order","id.asc");if(choices.value)u.searchParams.set("item_name","eq."+choices.value);const res=await fetch(u,{headers});if(!res.ok)throw Error();let rows=await res.json();if(id!==requestId)return;if(catalogToggle.getAttribute("aria-pressed")==="true")rows.push(...catalogMarkers.filter(m=>!choices.value||m.item_name===choices.value));rows=rows.filter(m=>inMap(Number(m.x),Number(m.y)));
 for(const row of rows){const label=row.item_name+(row.notes?" — "+row.notes:"");const g=el("g",{class:"loot-map-marker",tabindex:"0",role:"button","aria-label":label});const pin=el("path",{d:"M0 0 C-.35-.5 -1.65-1.6 -1.65-2.7 A1.65 1.65 0 1 1 1.65-2.7 C1.65-1.6 .35-.5 0 0 Z",fill:row.catalogHint?"#73bde0":"#f4c84b",stroke:"#20251d","stroke-width":".28","stroke-linejoin":"round","pointer-events":"all"});const dot=el("circle",{cx:0,cy:-2.7,r:.55,fill:"#20251d","pointer-events":"none"});pin.setAttribute("transform","scale(.65)");dot.setAttribute("transform","scale(.65)");g.append(pin,dot);g.addEventListener("pointerenter",()=>{if(!adding)showHover(row);});g.addEventListener("pointerleave",hideHover);g.addEventListener("focus",()=>{if(!adding)showHover(row);});g.addEventListener("blur",hideHover);const t=el("title",{});t.textContent=label;g.append(t);const show=()=>{detailTitle.textContent=row.item_name;detailNotes.textContent=row.notes||tr("Ei lisätietoja.","No additional details.");detail.hidden=false;};g.addEventListener("pointerdown",e=>{if(!adding)e.stopPropagation();});g.addEventListener("click",e=>{if(adding)return;e.stopPropagation();show();});g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();show();}});markerLayer.append(g);visibleMarkers.push({node:g,x:row.x,y:row.y});}
 render();message(rows.length?rows.length+tr(" löytöpaikkaa — keltainen: hyväksytty, sininen: katalogivihje."," locations — yellow: approved, blue: catalog hint."):tr("Ei hyväksyttyjä löytöpaikkoja.","No approved finds."));
 }catch{if(id===requestId)message(tr("Löytöpaikkoja ei voitu ladata. Tietokanta pitää ensin ottaa käyttöön.","Could not load finds. The database must be set up first."));}
 }

 const form=document.createElement("form");form.className="loot-map-detail loot-map-report-form";form.hidden=true;
 const formTitle=document.createElement("strong");formTitle.textContent=tr("Lisää löytöpaikka","Add find");
 const coords=document.createElement("span");
 const field=document.createElement("textarea");field.maxLength=300;field.rows=3;field.placeholder=tr("Rakennus, laatikko tai muu lisätieto…","Building, container or other details…");
 const itemLabel=document.createElement("span");
 const cancel=document.createElement("button");cancel.type="button";cancel.textContent=tr("Peruuta","Cancel");
 const submit=document.createElement("button");submit.type="submit";submit.textContent=tr("Lähetä hyväksyttäväksi","Submit for approval");
 const actions=document.createElement("div");actions.className="loot-map-report-actions";actions.append(cancel,submit);form.append(formTitle,itemLabel,coords,field,actions);frame.after(form);
 let draft=null,draftName="",dragging=false,ignoreClick=false;
 const preview=el("g",{class:"loot-map-marker",style:"display:none"});const previewPin=el("path",{d:"M0 0 C-.35-.5 -1.65-1.6 -1.65-2.7 A1.65 1.65 0 1 1 1.65-2.7 C1.65-1.6 .35-.5 0 0 Z",fill:"#fff",stroke:"#20251d","stroke-width":".28"});const previewHit=el("circle",{cx:0,cy:-2.2,r:3.4,fill:"transparent","pointer-events":"all"});preview.append(previewPin,previewHit);svg.append(preview);
 function updateDraft(){if(!draft){preview.style.display="none";return;}preview.style.display="";preview.setAttribute("transform",`translate(${draft.x} ${draft.y}) scale(${1/zoom})`);coords.textContent="X: "+draft.x.toFixed(2)+" · Y: "+(285-draft.y).toFixed(2);}
 function clearDraft(){draft=null;adding=false;form.hidden=true;preview.style.display="none";addReport.setAttribute("aria-pressed","false");}
 function point(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const m=svg.getScreenCTM();if(!m)return null;const q=p.matrixTransform(m.inverse());const game=mapToGame(q.x,q.y);return gameToMap(Math.max(110,Math.min(219.999,game.x)),Math.max(115.001,Math.min(170,game.y)));}
 addReport.onclick=()=>{if(!choices.value){message(tr("Valitse ensin tavara.","Select an item first."));return;}if(adding){clearDraft();return;}draftName=choices.value;adding=true;addReport.setAttribute("aria-pressed","true");detail.hidden=true;message(tr("Zoomaa ensin ja klikkaa oikeaa karttaruutua. Voit siirtää merkkiä ennen lähettämistä. Maastokuvan kohdistus on likimääräinen.","Click the map. You can drag the marker before submitting."));};
 cancel.onclick=()=>{clearDraft();message("");};
 preview.addEventListener("pointerdown",e=>{if(!draft)return;e.preventDefault();e.stopImmediatePropagation();dragging=true;preview.setPointerCapture(e.pointerId);});
 preview.addEventListener("pointermove",e=>{if(!dragging)return;e.stopImmediatePropagation();draft=point(e);updateDraft();});
 function endDrag(e){if(!dragging)return;dragging=false;ignoreClick=true;e.stopImmediatePropagation();}
 preview.addEventListener("pointerup",endDrag);preview.addEventListener("pointercancel",endDrag);preview.addEventListener("lostpointercapture",()=>{dragging=false;});
 let start=null;
 svg.addEventListener("pointerdown",e=>{start={x:e.clientX,y:e.clientY};});
 svg.addEventListener("click",e=>{if(ignoreClick){ignoreClick=false;return;}if(!adding||!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return;const q=point(e);if(!q)return;draft=q;draftName=choices.value||draftName;itemLabel.textContent=draftName;field.value="";form.hidden=false;updateDraft();field.focus();});
 form.onsubmit=async e=>{e.preventDefault();if(!draft)return;submit.disabled=true;cancel.disabled=true;message(tr("Tallennetaan…","Saving…"));try{const res=await fetch(api,{method:"POST",headers:{...headers,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({item_name:draftName,x:+draft.x.toFixed(3),y:+draft.y.toFixed(3),notes:field.value.trim()})});if(!res.ok)throw Error();clearDraft();message(tr("Ilmoitus lähetetty! Se näkyy hyväksynnän jälkeen.","Report submitted! It will appear after approval."));}catch{message(tr("Tallennus epäonnistui. Yritä uudelleen.","Save failed. Please try again."));}finally{submit.disabled=false;cancel.disabled=false;}};
 function changeZoom(next,px,py){const old=zoom;zoom=Math.max(1,Math.min(32,next));const rect=svg.getBoundingClientRect();const fx=px==null?.5:Math.max(0,Math.min(1,(px-rect.left)/rect.width));const fy=py==null?.5:Math.max(0,Math.min(1,(py-rect.top)/rect.height));cx+=(fx-.5)*(160/old-width());cy+=(fy-.5)*(75/old-height());render();}
 const pointers=new Map();let pinch=null;
 svg.addEventListener("wheel",e=>{e.preventDefault();changeZoom(zoom*Math.exp(-e.deltaY*.002),e.clientX,e.clientY);},{passive:false});
 svg.addEventListener("pointerdown",e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});svg.setPointerCapture(e.pointerId);if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y)};}});
 svg.addEventListener("pointermove",e=>{const prev=pointers.get(e.pointerId);if(!prev)return;const scale=svg.getScreenCTM()?.a||svg.getBoundingClientRect().width/width();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const [a,b]=[...pointers.values()];const distance=Math.hypot(a.x-b.x,a.y-b.y);if(pinch&&pinch.distance>0)changeZoom(zoom*distance/pinch.distance,(a.x+b.x)/2,(a.y+b.y)/2);pinch={distance};}else{cx-=(e.clientX-prev.x)/scale;cy-=(e.clientY-prev.y)/scale;render();}});
 function release(e){pointers.delete(e.pointerId);pinch=null;}
 for(const event of ["pointerup","pointercancel","lostpointercapture"])svg.addEventListener(event,release);
 const bar=document.createElement("div");bar.className="loot-map-zoom";for(const [label,action] of [["+",()=>changeZoom(zoom*2)],["−",()=>changeZoom(zoom/2)],[tr("Palauta","Reset"),()=>{cx=170;cy=147.5;zoom=1;render();}]]){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=action;bar.append(b);}const search=document.createElement("input");search.type="search";search.className="loot-map-search";search.placeholder=tr("Hae tavaraa…","Search items…");const choices=document.createElement("select");choices.className="loot-map-choices";choices.setAttribute("aria-label",tr("Valitse tavara","Select item"));const all=document.createElement("option");all.value="";all.textContent=tr("Kaikki tavarat","All items");choices.append(all);const fill=()=>{const term=search.value.trim().toLowerCase();choices.replaceChildren(all);for(const x of catalog.filter(x=>x.name.toLowerCase().includes(term)).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,1000)){const o=document.createElement("option");o.value=x.name;o.textContent=x.name;choices.append(o);}};fill();if(item&&[...choices.options].some(o=>o.value===item.name))choices.value=item.name;search.addEventListener("input",()=>{fill();if(search.value&&choices.options.length>1)choices.selectedIndex=1;loadReports();});choices.addEventListener("change",()=>{status.textContent=choices.value?tr("Valittu: ","Selected: ")+choices.value:tr("Ei valittua tavaraa","No item selected");loadReports();});const toolbar=document.createElement("div");toolbar.className="loot-map-toolbar";toolbar.append(bar,search,choices,catalogToggle,addReport);frame.before(toolbar);
 status.textContent=item?tr("Tavara: ","Item: ")+item.name+" · "+lootSource(item).text:tr("Maastokartta","Terrain map");status.classList.add('loot-map-status');
 /*reference.className="loot-map-reference";const summary=document.createElement("summary");summary.textContent=tr("Virallinen maastokuvan esikatselu","Official terrain image preview");const image=document.createElement("img");image.src="https://gzw.madfinger.games/cms/03_content_09_Map_In_Game_8e809cb7fe/03_content_09_Map_In_Game_8e809cb7fe.jpg";image.alt="MADFINGER Games Lamang map";image.loading="lazy";reference.append(summary,image);mapPanel.append(reference); */
 const disclaimer=document.createElement("p");disclaimer.className="loot-map-credit";disclaimer.textContent=tr("MADFINGER Games 0.5 -maastokuva. Ruudukon kohdistus on likimääräinen. Ilmoita pelikartan ruutu ja rakennus tai huone lisätiedoissa.","GZWarfare / MADFINGER Games 0.5 terrain. No verified loot markers yet.");
 const source=document.createElement("a");source.href="https://gzwarfare.com/karta/";source.target="_blank";source.rel="noopener noreferrer";source.textContent=tr("Vertaa: GZWarfaren maastokartta","Compare: GZWarfare terrain map");
 render();if(!mapPanel.open)mapPanel.showModal();loadReports();
}
mapButton.onclick=()=>openLootMap();
mapPanel.addEventListener("click",e=>{if(e.target===mapPanel)mapPanel.close();});
