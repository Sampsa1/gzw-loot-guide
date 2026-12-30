const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch();
  const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
  async function ready(page) {
    await page.goto(base);
    await page.waitForFunction(() => /expanded database|laaja tietokanta/.test(document.querySelector('#count + p').textContent));
    assert.match(await page.locator('#count + p').innerText(), /1[,.]?0\d{2,}|9\d{2}/);
  }
  async function suite(viewport) {
    const context = await browser.newContext({viewport});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await ready(page);
    const cards = page.locator('#items article');
    const theme = page.getByRole('button',{name:'Tumma teema'});
    await page.locator('summary').click();
    const originalBackground=await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor);
    await theme.click();
    assert.notEqual(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),originalBackground);
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await page.addInitScript(() => { const append=Element.prototype.append; Element.prototype.append=function(...args){if(this.id==='items' && !window.firstCatalogCount)window.firstCatalogCount=document.querySelector('#count').textContent;return append.apply(this,args);}; });
    await page.reload();
    await ready(page);
    assert.match(await page.evaluate(()=>window.firstCatalogCount), /1[,.]?0\d{2,}|9\d{2}/);
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await page.locator('summary').click();
    await page.getByRole('button',{name:'Nykyinen teema'}).click();
    assert.equal(await cards.count(), 48);
    const seen=new Set(), broken=[];
    for(let n=0;n<100;n++){
      const records=await cards.evaluateAll(nodes=>nodes.map(a=>({name:a.querySelector('h2').textContent,price:!!a.querySelector('.price'),img:a.querySelector('img')?.src||null})));
      for(const x of records){assert.ok(!seen.has(x.name),`Duplicate: ${x.name}`);seen.add(x.name);assert.ok(x.name.trim());}
      if(await page.locator('#next').isDisabled())break;
      await page.locator('#next').click();
    }
    assert.ok(seen.size>=900,`Only ${seen.size} items audited`);
    await page.locator('#prev').click();
    while(!(await page.locator('#prev').isDisabled()))await page.locator('#prev').click();
    console.log(`Audited ${seen.size} catalog items (${viewport.width}px)`);
    const first = await cards.first().locator('h2').innerText();
    await page.locator('#next').click();
    assert.notEqual(await cards.first().locator('h2').innerText(), first);
    await page.locator('#prev').click();
    assert.equal(await cards.first().locator('h2').innerText(), first);

    await page.locator('#q').fill('Graphics Card');
    assert.equal(await cards.count(), 1);
    assert.equal(await cards.first().locator('h2').innerText(), 'Graphics Card');
    await cards.first().click();
    const dialog = page.locator('dialog[open]');
    assert.equal(await dialog.isVisible(), true);
    assert.match(await dialog.innerText(), /Graphics Card/);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog[open]').count(), 0);

    await cards.first().locator('.favorite-star').click();
    await page.locator('#clearSearch').click();
    await page.locator('#favorites').click();
    assert.equal(await cards.count(), 1);
    assert.equal(await cards.first().locator('h2').innerText(), 'Graphics Card');
    await page.reload();
    await ready(page);
    await page.locator('#favorites').click();
    assert.equal(await cards.count(), 1);
    await page.locator('#favorites').click();
    await page.locator('#q').fill('no-such-item-zzzz');
    assert.equal(await cards.count(), 0);
    await page.locator('#clearSearch').click();

    await page.getByRole('button', {name:'Tehtävätavarat'}).click();
    assert.ok(await cards.count() > 0);
    assert.equal(await cards.first().locator('.quest-line').count(), 2);
    await page.getByRole('button', {name:'Tehtävätavarat'}).click();
    await page.locator('select:has(option[value="hideout"])').selectOption('hideout');
    assert.ok(await cards.count() > 0);
    await page.locator('select:has(option[value="hideout"])').selectOption('');
    await page.locator('select:has(option[value="price"])').selectOption('slot');
    assert.ok((await cards.first().locator('.meta').allTextContents()).some(t=>t.includes('Arvo / ruutu')));
    await page.locator('select:has(option[value="price"])').selectOption('price');
    const prices = await cards.locator('.price').allTextContents();
    assert.ok(prices.length > 1);
    if(!(await page.locator('details.settings').evaluate(e=>e.open))) await page.locator('details.settings summary').click();
    await page.getByRole('button', {name:'Vaihda kieleksi englanti'}).click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    await page.locator('#q').fill('Wood');
    const wood=cards.filter({has:page.getByRole('heading',{name:'Wood',exact:true})});
    assert.equal(await wood.count(), 1);
    assert.match(await wood.innerText(), /Hideout total: 7/);
    const progress = wood.locator('.progress-button');
    assert.equal(await progress.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=92&&r.height<48&&getComputedStyle(e).whiteSpace==='nowrap';}),true,'Progress button must fit on one line');
    await progress.click();
    assert.equal(await wood.locator('strong').innerText(), 'MARKED COMPLETE');
    await page.route('**/rest/v1/loot_reports?*',route=>route.fulfill({json:[{id:1,item_name:'Test pin',x:165,y:142.5,notes:'Test'}]}));
    await page.locator('button[aria-haspopup="dialog"]').filter({hasText:/Kartta|Map/}).click();
    const map=page.locator('.loot-map-dialog');
    assert.equal(await map.isVisible(),true);
    const mapFrame=map.locator('svg');
    assert.equal(await mapFrame.count(),1);
    const terrain=mapFrame.locator('image');
    const imageResponse=await page.request.get(new URL(await terrain.getAttribute('href'),base).href);
    assert.equal(imageResponse.ok(),true,'Local terrain image must be available');
    await terrain.evaluate(e=>new Promise((resolve,reject)=>{const img=new Image();img.onload=resolve;img.onerror=reject;img.src=e.getAttribute('href');}));
    const pin=mapFrame.locator('.loot-map-marker path').first();
    await pin.waitFor({state:'visible'});
    const pinBox=await pin.boundingBox();
    const px=pinBox.x+pinBox.width/2, py=pinBox.y+pinBox.height*.38;
    assert.equal(await page.evaluate(({x,y})=>!!document.elementFromPoint(x,y).closest('.loot-map-marker'),{x:px+pinBox.width,y:py}),false,'Outside pin must not hit marker');
    await page.mouse.click(px+pinBox.width,py);
    assert.equal(await map.getByRole('region',{name:'Find details'}).isVisible(),false);
    await page.mouse.click(px,py);
    assert.equal(await map.getByRole('region',{name:'Find details'}).isVisible(),true,'Visible pin must be clickable');
    await page.unroute('**/rest/v1/loot_reports?*');
    assert.equal(await mapFrame.evaluate(e=>e.getBoundingClientRect().height>0),true);
    const initialView=await mapFrame.getAttribute('viewBox');
    await map.getByRole('button',{name:'+',exact:true}).click();
    assert.notEqual(await mapFrame.getAttribute('viewBox'),initialView);
    await map.getByRole('button',{name:/Reset|Palauta/}).click();
    const bounds=await mapFrame.boundingBox();
    await page.mouse.move(bounds.x+bounds.width*.75,bounds.y+bounds.height*.5);
    await page.mouse.wheel(0,-300);
    const wheelView=await mapFrame.getAttribute('viewBox');
    assert.notEqual(wheelView,initialView);
    assert.ok(Number(wheelView.split(' ')[0])+Number(wheelView.split(' ')[2])/2>165,'Wheel zoom should move toward cursor');
    await map.getByRole('button',{name:/Reset|Palauta/}).click();
    assert.equal(await mapFrame.getAttribute('viewBox'),initialView);
    await map.getByRole('button',{name:'Close map'}).click();
    await wood.click();
    await page.getByRole('button',{name:'🗺 View on map'}).click();
    assert.equal(await map.isVisible(),true);
    await map.getByRole('button',{name:'Close map'}).click();
    await page.reload();
    await ready(page);
    await page.locator('#q').fill('Wood');
    assert.equal(await wood.locator('.progress-button').getAttribute('aria-pressed'), 'true');
    await wood.locator('.progress-button').click();
    assert.match(await page.locator('#q').getAttribute('placeholder'), /Search/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'Horizontal overflow');
    assert.deepEqual(errors, []);
    await context.close();
  }
  try {
    await suite({width:1280,height:800});
    await suite({width:390,height:844});
    console.log('Desktop and mobile Chromium tests passed.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
