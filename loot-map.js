/* Independent, area-level Lamang map. Coordinates are illustrative, not verified spawns. */
const mapPanel=document.createElement("dialog");mapPanel.className="loot-map-dialog";mapPanel.setAttribute("aria-label","Loot map");document.body.append(mapPanel);
const mapButton=document.createElement("button");mapButton.type="button";mapButton.textContent="🗺 "+tr("Kartta","Map");mapButton.setAttribute("aria-haspopup","dialog");controls.append(mapButton);
function openLootMap(item){
 mapPanel.replaceChildren();
 const head=document.createElement("div");head.className="loot-map-head";const title=document.createElement("h2");title.textContent=tr("Lamangin loot-kartta","Lamang loot map");const close=document.createElement("button");close.type="button";close.textContent="×";close.setAttribute("aria-label",tr("Sulje kartta","Close map"));close.onclick=()=>mapPanel.close();head.append(title,close);mapPanel.append(head);
 const note=document.createElement("p");note.textContent=tr("Vedä karttaa hiirellä tai sormella. Zoomaa hiiren rullalla tai painikkeilla.","Drag with a mouse or finger. Zoom with the wheel or buttons.");mapPanel.append(note);
 const frame=document.createElement("div");frame.className="loot-map-frame";frame.classList.remove("terrain-unavailable");mapPanel.append(frame);
 const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","110 115 110 55");svg.setAttribute("role","img");svg.setAttribute("aria-label","Lamang coordinate grid");frame.append(svg);
 const terrain=document.createElementNS(ns,"image");terrain.setAttribute("href","lamang-05-terrain.webp?v=f37851f5");terrain.setAttribute("x","110");terrain.setAttribute("y","115");terrain.setAttribute("width","110");terrain.setAttribute("height","55");terrain.setAttribute("preserveAspectRatio","xMidYMid meet");terrain.classList.add("loot-map-terrain");terrain.addEventListener("error",()=>{terrain.remove();frame.classList.add("terrain-unavailable");note.textContent=tr("Maastokuva ei latautunut. Alla on vain koordinaattiruudukko – avaa vertailukartta sivun alareunasta.","Terrain image failed to load. Only the coordinate grid is shown; open the comparison map below.");});svg.append(terrain);
 let cx=165,cy=142.5,zoom=1,drag=null;
 const width=()=>110/zoom,height=()=>55/zoom;
 function clamp(){cx=Math.max(110+width()/2,Math.min(220-width()/2,cx));cy=Math.max(115+height()/2,Math.min(170-height()/2,cy));}
 function render(){clamp();svg.setAttribute("viewBox",`${cx-width()/2} ${cy-height()/2} ${width()} ${height()}`);}
 function el(tag,attrs){const node=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node;}
 for(let x=110;x<=215;x+=10){svg.append(el("line",{x1:x,x2:x,y1:115,y2:170,stroke:"currentColor","stroke-opacity":".25","stroke-width":".2"}));const t=el("text",{x:x+2,y:118,"font-size":"1.8",fill:"currentColor"});t.textContent=x;svg.append(t);}
 for(let y=115;y<=170;y+=10){svg.append(el("line",{x1:110,x2:220,y1:y,y2:y,stroke:"currentColor","stroke-opacity":".25","stroke-width":".2"}));const t=el("text",{x:111,y:y-1,"font-size":"1.8",fill:"currentColor"});t.textContent=285-y;svg.append(t);}
 const status=document.createElement("p");status.className="loot-map-item-source";
 function changeZoom(next,px,py){const old=zoom;zoom=Math.max(1,Math.min(32,next));const rect=svg.getBoundingClientRect();const fx=px==null?.5:Math.max(0,Math.min(1,(px-rect.left)/rect.width));const fy=py==null?.5:Math.max(0,Math.min(1,(py-rect.top)/rect.height));cx+=(fx-.5)*(110/old-width());cy+=(fy-.5)*(55/old-height());render();}
 const pointers=new Map();let pinch=null;
 svg.addEventListener("wheel",e=>{e.preventDefault();changeZoom(zoom*Math.exp(-e.deltaY*.002),e.clientX,e.clientY);},{passive:false});
 svg.addEventListener("pointerdown",e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});svg.setPointerCapture(e.pointerId);if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y)};}});
 svg.addEventListener("pointermove",e=>{const prev=pointers.get(e.pointerId);if(!prev)return;const rect=svg.getBoundingClientRect();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const [a,b]=[...pointers.values()];const distance=Math.hypot(a.x-b.x,a.y-b.y);if(pinch&&pinch.distance>0)changeZoom(zoom*distance/pinch.distance,(a.x+b.x)/2,(a.y+b.y)/2);pinch={distance};}else{cx-=(e.clientX-prev.x)*width()/rect.width;cy-=(e.clientY-prev.y)*height()/rect.height;render();}});
 function release(e){pointers.delete(e.pointerId);pinch=null;}
 for(const event of ["pointerup","pointercancel","lostpointercapture"])svg.addEventListener(event,release);
 const bar=document.createElement("div");bar.className="loot-map-zoom";for(const [label,action] of [["+",()=>changeZoom(zoom*2)],["−",()=>changeZoom(zoom/2)],[tr("Palauta","Reset"),()=>{cx=165;cy=142.5;zoom=1;render();}]]){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=action;bar.append(b);}mapPanel.append(bar);
 status.textContent=item?tr("Tavara: ","Item: ")+item.name+" · "+lootSource(item).text:tr("Maastokartta","Terrain map");mapPanel.append(status);
 /*reference.className="loot-map-reference";const summary=document.createElement("summary");summary.textContent=tr("Virallinen maastokuvan esikatselu","Official terrain image preview");const image=document.createElement("img");image.src="https://gzw.madfinger.games/cms/03_content_09_Map_In_Game_8e809cb7fe/03_content_09_Map_In_Game_8e809cb7fe.jpg";image.alt="MADFINGER Games Lamang map";image.loading="lazy";reference.append(summary,image);mapPanel.append(reference); */
 const disclaimer=document.createElement("p");disclaimer.className="loot-map-credit";disclaimer.textContent=tr("GZWarfare / MADFINGER Games 0.5 -maastokuva. Ei vielä varmistettuja loot-merkintöjä.","GZWarfare / MADFINGER Games 0.5 terrain. No verified loot markers yet.");mapPanel.append(disclaimer);
 const source=document.createElement("a");source.href="https://gzwarfare.com/karta/";source.target="_blank";source.rel="noopener noreferrer";source.textContent=tr("Vertaa: GZWarfaren maastokartta","Compare: GZWarfare terrain map");mapPanel.append(source);
 render();if(!mapPanel.open)mapPanel.showModal();
}
mapButton.onclick=()=>openLootMap();
mapPanel.addEventListener("click",e=>{if(e.target===mapPanel)mapPanel.close();});
