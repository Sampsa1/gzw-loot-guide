/* Loot map: area-level data only; never invent exact coordinates. */
const mapAreas=["Ban Pa","Blue Lagoon","Fort Narith","Ground Zero","Hunter's Paradise","Kiu Vongsa","Midnight Sapphire","Nam Thaven","Pha Lang","Pha Lang Airfield","Sawmill","Tiger Bay","YBL-1"];
const mapPanel=document.createElement("dialog");mapPanel.className="loot-map-dialog";mapPanel.setAttribute("aria-label","Loot map");document.body.append(mapPanel);
const mapButton=document.createElement("button");mapButton.type="button";mapButton.textContent="🗺 "+tr("Kartta","Map");mapButton.setAttribute("aria-haspopup","dialog");controls.append(mapButton);
function areaMatches(x,area){const source=lootSource(x).text;const usage=isKey(x)?keyUse(x):"";const norm=v=>v.toLowerCase().replace(/[^a-z0-9]/g,"");const a=norm(area);if(area==="Pha Lang")return /pha lang/i.test(source+" "+usage)&&!/pha lang airfield/i.test(source+" "+usage);return norm(source+" "+usage).includes(a);}
function openLootMap(item){
 mapPanel.replaceChildren();const head=document.createElement("div");head.className="loot-map-head";const title=document.createElement("h2");title.textContent=tr("Lamangin loot-kartta","Lamang loot map");const close=document.createElement("button");close.type="button";close.textContent="×";close.setAttribute("aria-label",tr("Sulje kartta","Close map"));close.onclick=()=>mapPanel.close();head.append(title,close);mapPanel.append(head);
 const note=document.createElement("p");note.textContent=tr("Zoomaa ja liiku kartalla suoraan tässä ikkunassa. Löytöpaikat ovat karttapalvelun tietoja; oppaan tarkkoja koordinaatteja ei ole vahvistettu.","Zoom and pan directly in this window. Map locations come from the map provider; exact guide coordinates are not verified.");mapPanel.append(note);
 const frame=document.createElement("iframe");frame.className="loot-map-frame";frame.title="Gray Zone Warfare – Lamang interactive map (Map Genie)";frame.loading="lazy";frame.src="https://mapgenie.io/gray-zone-warfare/maps/lamang?embed=light";frame.referrerPolicy="strict-origin-when-cross-origin";mapPanel.append(frame);
 const credit=document.createElement("p");credit.className="loot-map-credit";credit.textContent=tr("Interaktiivinen kartta: Map Genie. Kartan merkinnät tulevat karttapalvelusta; oman oppaan yhteiset merkinnät eivät vielä ole käytössä.","Interactive map by Map Genie. Markers come from the map provider; shared guide markers are not available yet.");mapPanel.append(credit);
 if(item){const p=document.createElement("p");p.textContent=tr("Tavara: ","Item: ")+item.name+" · "+lootSource(item).text;p.className="loot-map-item-source";mapPanel.append(p);}
 if(!mapPanel.open)mapPanel.showModal();
}
mapButton.onclick=()=>openLootMap();
mapPanel.addEventListener("click",e=>{if(e.target===mapPanel)mapPanel.close();});
