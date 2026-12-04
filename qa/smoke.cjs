const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{const browser=await chromium.launch({headless:true});try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve('index.html')).href);for(let i=0;i<4;i++){await page.evaluate(i=>station(i),i);await page.locator('#lab').waitFor();assert.equal(await page.locator('#quiz fieldset').count(),5);console.log('Station',i+1,'loaded');}
await page.evaluate(()=>station(0));await page.selectOption('#dimension','4');assert.equal(await page.locator('#pixelboard button').count(),16);const bits=(await page.locator('#binary').innerText()).replace(/\s/g,'');for(let i=0;i<bits.length;i++)if(bits[i]==='1')await page.locator('#pixelboard button').nth(i).click();await page.click('#pixelcheck');assert.match(await page.locator('#pixelstatus').innerText(),/richtig gelöst/);
await page.evaluate(()=>station(1));await page.selectOption('#rgbmode','code');for(let i=0;i<8;i++){assert.ok(await page.locator('#rgbmission').innerText());await page.click('#rgbnext');}
await page.evaluate(()=>station(2));await page.selectOption('#zres','64');assert.match(await page.locator('#zinfo').innerText(),/4096/);
await page.evaluate(()=>station(3));await page.selectOption('#omode','creative');await page.click('#oadd');await page.click('#oadd');await page.click('#ocheck');assert.match(await page.locator('#ostatus').innerText(),/Mindestens drei/);
await page.evaluate(()=>notes());assert.match(await page.locator('main').innerText(),/Lernzettel/);await page.evaluate(()=>glossary());assert.match(await page.locator('main').innerText(),/Glossar/);
// Challenge thresholds using the public practice question bank.
for(let n=0;n<=5;n++){
 await page.evaluate(()=>{activeLearning=null;localStorage.removeItem('wp8-ue1');localStorage.removeItem(stateKey);learning={version:1,stations:{},passed:{}};progress={};station(0)});
 await page.evaluate(n=>{document.querySelectorAll('#quiz fieldset').forEach((f,j)=>{const q=data[0].questions.find(q=>q[0]===f.querySelector('legend').textContent);const opts=[...f.querySelectorAll('input')];opts.find(o=>j<n?o.value===q[1]:o.value!==q[1]).click()})},n);
 await page.locator('#quiz button').click();
 assert.match(await page.locator('#quiz [role=status]').innerText(),new RegExp(n+' von 5 richtig'));
 assert.equal(await page.evaluate(()=>!!progress[0]),n>=4);
}
await page.reload();assert.equal(await page.evaluate(()=>!!progress[0]),true);
for(const width of [375,768,1280]){
 await page.setViewportSize({width,height:900});
 for(let i=0;i<4;i++){await page.evaluate(i=>station(i),i);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow station '+i+' width '+width);}
}
await page.evaluate(()=>notes());await page.emulateMedia({media:'print'});assert.equal(await page.locator('header').isVisible(),false);await page.emulateMedia({media:'screen'});

await page.evaluate(()=>station(0));await page.selectOption('#mode','free');await page.selectOption('#dimension','4');await page.locator('#pixelboard button').nth(3).click();await page.locator('#pixelanswer').fill('0001000000000000');await page.locator('#quiz input').first().check();
const snapshot=await page.evaluate(()=>{captureLearning();return JSON.stringify(learning.stations['ue1-0'])});
await page.evaluate(()=>station(1));await page.evaluate(()=>station(0));assert.equal(await page.evaluate(()=>{captureLearning();return JSON.stringify(learning.stations['ue1-0'])}),snapshot);
await page.reload();await page.evaluate(()=>station(0));assert.equal(await page.evaluate(()=>{captureLearning();return JSON.stringify(learning.stations['ue1-0'])}),snapshot);
await page.evaluate(()=>station(1));await page.selectOption('#rgbmode','creative');await page.locator('#rgbname').fill('Testfarbe');await page.click('#rgbadd');
await page.evaluate(()=>station(2));await page.selectOption('#zres','64');await page.locator('#zsmooth').check();
await page.evaluate(()=>station(3));await page.selectOption('#omode','creative');await page.click('#oadd');await page.click('#oadd');
const all=await page.evaluate(()=>{captureLearning();return JSON.parse(JSON.stringify(learning))});
for(let i=0;i<4;i++){await page.evaluate(i=>station(i),i);assert.deepEqual(await page.evaluate(()=>document.querySelector('#lab').wpState()),all.stations['ue1-'+i].lab)}
const downloadPromise=page.waitForEvent('download');await page.click('#saveAllLearning');const download=await downloadPromise;assert.equal(download.suggestedFilename(),'WP8-Lernstand.json');const fs=require('node:fs/promises');const exported=JSON.parse(await fs.readFile(await download.path(),'utf8'));assert.deepEqual(exported,all);
const other=await browser.newPage();other.on('pageerror',e=>errors.push(e.message));await other.goto(pathToFileURL(path.resolve('index.html')).href);other.once('dialog',d=>d.accept());await other.locator('#globalLearningFile').setInputFiles({name:'state.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});await other.waitForFunction(()=>document.querySelector('#globalLearningStatus').textContent==='Lernstand geladen.');assert.deepEqual(await other.evaluate(()=>learning),exported);
await other.locator('#globalLearningFile').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{bad')});await other.waitForFunction(()=>document.querySelector('#globalLearningStatus').textContent.startsWith('Import abgelehnt'));assert.deepEqual(await other.evaluate(()=>learning),exported);
other.once('dialog',d=>d.dismiss());await other.locator('#globalLearningFile').setInputFiles({name:'empty.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,stations:{},passed:{}}))});await other.waitForTimeout(150);assert.deepEqual(await other.evaluate(()=>learning),exported);
await other.evaluate(()=>learningPanel());other.once('dialog',d=>d.accept());await other.click('#clearLearning');assert.deepEqual(await other.evaluate(()=>learning.stations),{});await other.reload();assert.deepEqual(await other.evaluate(()=>learning.stations),{});await other.close();
console.log('Learning state round-trip tests passed');

assert.deepEqual(errors,[]);console.log('Smoke tests passed');}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
