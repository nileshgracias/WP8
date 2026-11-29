const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{const browser=await chromium.launch({headless:true});try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve('index.html')).href);for(let i=0;i<4;i++){await page.evaluate(i=>station(i),i);await page.locator('#lab').waitFor();assert.equal(await page.locator('#quiz fieldset').count(),5);console.log('Station',i+1,'loaded');}
await page.evaluate(()=>station(0));await page.selectOption('#dimension','4');assert.equal(await page.locator('#pixelboard button').count(),16);const bits=(await page.locator('#binary').innerText()).replace(/\s/g,'');for(let i=0;i<bits.length;i++)if(bits[i]==='1')await page.locator('#pixelboard button').nth(i).click();await page.click('#pixelcheck');assert.match(await page.locator('#pixelstatus').innerText(),/richtig gelöst/);
await page.evaluate(()=>station(1));await page.selectOption('#rgbmode','code');for(let i=0;i<8;i++){assert.ok(await page.locator('#rgbmission').innerText());await page.click('#rgbnext');}
await page.evaluate(()=>station(2));await page.selectOption('#zres','64');assert.match(await page.locator('#zinfo').innerText(),/4096/);
await page.evaluate(()=>station(3));await page.selectOption('#omode','creative');await page.click('#oadd');await page.click('#oadd');await page.click('#ocheck');assert.match(await page.locator('#ostatus').innerText(),/Mindestens drei/);
await page.evaluate(()=>notes());assert.match(await page.locator('main').innerText(),/Lernzettel/);await page.evaluate(()=>glossary());assert.match(await page.locator('main').innerText(),/Glossar/);assert.deepEqual(errors,[]);console.log('Smoke tests passed');}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
