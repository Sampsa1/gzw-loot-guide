const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch();
 const page=await browser.newPage();
 try{
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:4173');
  await page.waitForFunction(()=>/expanded database|laaja tietokanta/.test(document.querySelector('#count + p')?.textContent||''));
  const items=await page.evaluate(()=>catalog.map(x=>({name:x.name,image:x.image,price:x.price,buyer:buyer(x),grid:x.grid,quest:!!x.quest,hideout:x.use==='Building',key:isKey(x),source:lootSource(x).level})));
  const seen=new Set(),duplicates=[],invalid=[],images=new Map();
  for(const x of items){
   const key=x.name.trim().toLowerCase();
   if(seen.has(key))duplicates.push(x.name);seen.add(key);
   if(x.price!=null&&(!Number.isFinite(Number(x.price))||Number(x.price)<0))invalid.push(x.name);
   if(x.image){if(!images.has(x.image))images.set(x.image,[]);images.get(x.image).push(x.name);}
  }
  const broken=[],uncertain=[];let checked=0;
  const urls=[...images];
  for(let i=0;i<urls.length;i+=12){
   await Promise.all(urls.slice(i,i+12).map(async([url,names])=>{
    try{
     const response=await page.request.get(new URL(url,page.url()).href,{timeout:10000});
     const type=response.headers()['content-type']||'';
     if(response.ok()&&type.startsWith('image/'))checked++;
     else if([404,410].includes(response.status())||(response.ok()&&!type.startsWith('image/')))broken.push({names,url,status:response.status(),type});
     else uncertain.push({names,url,status:response.status(),type});
    }catch(e){uncertain.push({names,url,error:String(e)});}
   }));
  }
  const report={generated:new Date().toISOString(),total:items.length,duplicates,invalidPrices:invalid,images:{unique:images.size,verified:checked,missing:items.filter(x=>!x.image).map(x=>x.name),broken,uncertain},missingPrice:items.filter(x=>!x.key&&x.price==null).map(x=>x.name),missingBuyer:items.filter(x=>!x.key&&Number(x.price)>0&&!x.buyer).map(x=>x.name),missingGrid:items.filter(x=>!x.grid).map(x=>x.name),unverifiedLoot:items.filter(x=>/unverified|ei varmistettu/i.test(x.source||'')).map(x=>x.name),questItems:items.filter(x=>x.quest).length,hideoutItems:items.filter(x=>x.hideout).length,keyItems:items.filter(x=>x.key).length};
  fs.mkdirSync('audit',{recursive:true});fs.writeFileSync('audit/catalog-audit.json',JSON.stringify(report,null,2));
  const summary=Object.entries({Items:report.total,'Duplicate names':duplicates.length,'Invalid prices':invalid.length,'Verified image URLs':checked,'Missing images':report.images.missing.length,'Broken images':broken.length,'Image checks inconclusive':uncertain.length,'Missing prices':report.missingPrice.length,'Missing buyers':report.missingBuyer.length,'Missing grid sizes':report.missingGrid.length,'Quest items':report.questItems,'Hideout items':report.hideoutItems,'Keys':report.keyItems,'Unverified loot sources':report.unverifiedLoot.length}).map(([k,v])=>k+': '+v).join('\n');
  console.log(summary); for(const key of ['missingPrice','missingGrid','duplicates']) console.log(key+': '+report[key].slice(0,20).join(' | ')); console.log('missingImages: '+report.images.missing.slice(0,20).join(' | '));if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## Catalog audit\n\n```\n'+summary+'\n```\n');
  if(items.length<900||duplicates.length||invalid.length)process.exitCode=1;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
