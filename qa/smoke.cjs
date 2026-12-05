const playwright=require('playwright');const engine=process.env.BROWSER||'chromium';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{const browser=await playwright[engine].launch({headless:true});try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve('index.html')).href);for(let i=0;i<4;i++){await page.evaluate(i=>station(i),i);await page.locator('#lab').waitFor();assert.equal(await page.locator('#quiz fieldset').count(),5);console.log('Station',i+1,'loaded');}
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


await page.evaluate(()=>home());assert.equal(await page.locator('.station-grid article').count(),6);
await page.evaluate(()=>unitTwo());assert.equal(await page.locator('.station-grid article button').count(),4);
await page.evaluate(()=>resolutionLab());await page.selectOption('#u2res','128');assert.match(await page.locator('#u2info').innerText(),/16384/);
await page.locator('textarea').first().fill('Test Auflösung');
await page.evaluate(()=>storageLab());await page.selectOption('#spreset','1920,1080');assert.match(await page.locator('#sresult').innerText(),/6\.220\.800 Byte/);await page.locator('#sw').fill('0');assert.match(await page.locator('#sresult').innerText(),/ganze Zahlen/);await page.locator('#sw').fill('800');await page.locator('#sh').fill('600');
await page.evaluate(()=>formatLab());for(const motif of ['graphic','gradient']){await page.selectOption('#fmotif',motif);await page.waitForFunction(()=>document.querySelectorAll('#fresults img').length===3&&[...document.querySelectorAll('#fresults img')].every(i=>i.complete&&i.naturalWidth===128));const types=await page.evaluate(async()=>Promise.all([...document.querySelectorAll('#fresults img')].map(async i=>{const c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').drawImage(i,0,0);return i.naturalHeight})));assert.deepEqual(types,[128,128,128]);}
await page.evaluate(()=>{formatLab();unitTwo();formatLab()});await page.waitForFunction(()=>document.querySelectorAll('#fresults img').length===3&&[...document.querySelectorAll('#fresults img')].every(i=>i.complete&&i.naturalWidth===128));
await page.evaluate(()=>compressionLab());await page.locator('#rleinput').fill('01010101');assert.match(await page.locator('#rleout').innerText(),/16 Byte/);await page.locator('#rleinput').fill('abc');assert.match(await page.locator('#rleout').innerText(),/Nullen oder Einsen/);await page.locator('#rleinput').fill('111100');assert.match(await page.locator('#rleout').innerText(),/\(4,1\).*\(2,0\)/);await page.waitForFunction(()=>document.querySelector('#cresult').textContent.includes('JPEG-Datei'));
for(let i=0;i<4;i++){for(const n of [3,4]){await page.evaluate(i=>{delete progress['ue2-'+i];[resolutionLab,storageLab,formatLab,compressionLab][i]()},i);await page.evaluate(({i,n})=>{const el=document.getElementById(ue2QuizId(i));el.querySelectorAll('fieldset').forEach((f,j)=>{const q=ue2Bank(i).find(q=>q[0]===f.querySelector('legend').textContent);[...f.querySelectorAll('input')].find(o=>j<n?o.value===q[1]:o.value!==q[1]).click()});el.querySelector('button').click()},{i,n});assert.equal(await page.evaluate(i=>!!progress['ue2-'+i],i),n===4);}}
const combined=await page.evaluate(()=>{captureLearning();return JSON.parse(JSON.stringify(learning))});assert.equal(Object.keys(combined.stations).length,8);
await page.reload();for(let i=0;i<4;i++){await page.evaluate(i=>[resolutionLab,storageLab,formatLab,compressionLab][i](),i);assert.deepEqual(await page.evaluate(i=>readUE2Lab(i),i),combined.stations['ue2-'+i].lab);assert.deepEqual(await page.evaluate(i=>document.getElementById(ue2QuizId(i)).wpQuizState(),i),combined.stations['ue2-'+i].quizzes.quiz);}
assert.deepEqual(await page.evaluate(s=>cleanState(s),combined),combined);
await page.evaluate(()=>review());await page.click('#revMix');assert.equal(await page.locator('#revQuestions fieldset').count(),10);await page.locator('#revQuestions button').click();assert.match(await page.locator('#revQuestions [role=status]').innerText(),/0 von 10/);
await page.evaluate(()=>notes());assert.match(await page.locator('main').innerText(),/Lernzettel · UE 2/);await page.evaluate(()=>glossary());assert.match(await page.locator('main').innerText(),/Glossar · UE 2/);
console.log('UE2 navigation, experiments, challenge thresholds, persistence and review passed');


await page.evaluate(()=>home());const full=await page.evaluate(()=>JSON.parse(JSON.stringify(learning)));
const dp=page.waitForEvent('download');await page.click('#saveAllLearning');const file=await dp;const fullExport=JSON.parse(await fs.readFile(await file.path(),'utf8'));assert.deepEqual(fullExport,full);
const fresh=await browser.newPage();fresh.on('pageerror',e=>errors.push(e.message));await fresh.goto(pathToFileURL(path.resolve('index.html')).href);
async function loadFile(obj){fresh.once('dialog',d=>d.accept());await fresh.locator('#globalLearningFile').setInputFiles({name:'learning.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))});await fresh.waitForFunction(()=>document.querySelector('#globalLearningStatus').textContent==='Lernstand geladen.');}
await loadFile(fullExport);assert.deepEqual(await fresh.evaluate(()=>learning),fullExport);await fresh.reload();assert.deepEqual(await fresh.evaluate(()=>learning),fullExport);
for(let i=0;i<4;i++){await fresh.evaluate(i=>station(i),i);assert.deepEqual(await fresh.evaluate(()=>document.querySelector('#lab').wpState()),fullExport.stations['ue1-'+i].lab);await fresh.evaluate(i=>[resolutionLab,storageLab,formatLab,compressionLab][i](),i);assert.deepEqual(await fresh.evaluate(i=>readUE2Lab(i),i),fullExport.stations['ue2-'+i].lab);}
await fresh.evaluate(()=>home());await loadFile(exported);assert.deepEqual(await fresh.evaluate(()=>learning),exported);await fresh.reload();assert.deepEqual(await fresh.evaluate(()=>learning),exported);
await fresh.evaluate(()=>{localStorage.removeItem(stateKey);localStorage.setItem('wp8-ue1',JSON.stringify({0:true,2:true}))});await fresh.reload();assert.deepEqual(await fresh.evaluate(()=>progress),{0:true,2:true});
await fresh.evaluate(()=>{resolutionLab();const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===stateKey)throw new DOMException('Simulated quota','QuotaExceededError');return original.call(this,k,v)}});
await fresh.selectOption('#u2res','128');const fallback=fresh.waitForEvent('download');await fresh.click('#saveAllLearning');const backup=JSON.parse(await fs.readFile(await (await fallback).path(),'utf8'));assert.equal(backup.stations['ue2-0'].lab.u2res,'128');assert.match(await fresh.locator('#globalLearningStatus').innerText(),/Browserspeicher nicht verfügbar/);await fresh.close();
console.log('Combined file export/import, UE1 migration and simulated quota fallback passed on '+engine);


const output=path.resolve('qa-artifacts',engine);await fs.mkdir(output,{recursive:true});
for(const width of [375,768,1280]){
 await page.setViewportSize({width,height:900});
 const views=[['home',()=>home()],['ue1',()=>unitOne()],['ue2',()=>unitTwo()],['pixel',()=>station(0)],['rgb',()=>station(1)],['zoom',()=>station(2)],['object',()=>station(3)],['resolution',()=>resolutionLab()],['storage',()=>storageLab()],['format',()=>formatLab()],['compression',()=>compressionLab()],['notes',()=>notes()],['glossary',()=>glossary()],['review',()=>review()]];
 for(const [name,fn] of views){await page.evaluate(fn);if(name==='format')await page.waitForFunction(()=>document.querySelectorAll('#fresults img').length===3&&[...document.querySelectorAll('#fresults img')].every(i=>i.complete&&i.naturalWidth>0));if(name==='compression')await page.waitForFunction(()=>document.querySelector('#cresult').textContent.includes('JPEG-Datei'));await page.screenshot({path:path.join(output,name+'-'+width+'.png'),fullPage:true});const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&e.getBoundingClientRect().width>0).slice(0,15).map(e=>({tag:e.tagName,id:e.id,cls:String(e.className),right:Math.round(e.getBoundingClientRect().right),text:e.textContent.slice(0,80)}))}));assert.ok(layout.scroll<=width+1,'Overflow '+name+' '+width+' '+JSON.stringify(layout));}
}
await page.evaluate(()=>notes());await page.emulateMedia({media:'print'});assert.equal(await page.locator('header').isVisible(),false);assert.match(await page.locator('main').innerText(),/Lernzettel · UE 2/);await page.screenshot({path:path.join(output,'notes-print.png'),fullPage:true});if(engine==='chromium')await page.pdf({path:path.join(output,'lernzettel.pdf'),preferCSSPageSize:true,printBackground:true});await page.emulateMedia({media:'screen'});
await page.evaluate(()=>{window.print=()=>{window.testPrintUnit=document.querySelector('main').dataset.printUnit}});
for(const [label,mode] of [['UE 1 drucken','1'],['UE 2 drucken','2'],['UE 3 drucken','3'],['Alle Lernzettel drucken','all']]){
 await page.getByRole('button',{name:label,exact:true}).click();
 assert.equal(await page.evaluate(()=>window.testPrintUnit),mode);
 await page.evaluate(mode=>document.querySelector('main').dataset.printUnit=mode,mode);
 await page.emulateMedia({media:'print'});
 for(const i of ['1','2','3']){const group=page.locator('[data-note-unit="'+i+'"]');assert.equal(await group.count(),i==='1'?5:1);for(const a of await group.all())assert.equal(await a.isVisible(),mode==='all'||mode===i);}
 assert.equal(await page.locator('main article:visible').count(),mode==='1'?5:mode==='all'?7:1);
 assert.equal(await page.getByRole('heading',{name:'Lernzettel · UE 2',exact:true}).isVisible(),(mode==='2'||mode==='all'));
 assert.equal(await page.getByRole('heading',{name:'Pixellabor',exact:true}).isVisible(),(mode==='1'||mode==='all'));
 if(engine==='chromium')await page.pdf({path:path.join(output,'lernzettel-'+mode+'.pdf'),preferCSSPageSize:true,printBackground:true});
 await page.emulateMedia({media:'screen'});
}
await page.evaluate(()=>delete document.querySelector('main').dataset.printUnit);
console.log('Three print selections verified on '+engine);
console.log('Responsive layout checks and visual artifacts generated on '+engine);


for(let i=0;i<8;i++){
 await page.evaluate(i=>i<4?station(i):[resolutionLab,storageLab,formatLab,compressionLab][i-4](),i);
 const nav=page.getByRole('navigation',{name:'Abschnitte dieser Lernstation'});
 assert.equal(await nav.count(),1);
 for(const label of ['Einstieg','Grundlagenwissen','Experimentieren','Übungsaufgaben','Challenge','Merkwissen','Lernzielkontrolle']){
  const b=nav.getByRole('button',{name:label,exact:true});assert.equal(await b.count(),1,'Missing '+label+' station '+i);
  await b.focus();await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.textContent.trim()),label==='Einstieg'?'Warum lerne ich das?':i===7&&label==='Experimentieren'?'Experimentieren – verlustfrei':label);
  assert.ok(await b.evaluate(e=>e.getBoundingClientRect().height>=44));
 }
 const back=page.getByRole('button',{name:'↑ Zur Abschnittsauswahl',exact:true});await back.focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Einstieg');
 await page.emulateMedia({media:'print'});assert.equal(await nav.isVisible(),false);await page.emulateMedia({media:'screen'});
}
console.log('Keyboard section navigation verified for eight stations on '+engine);


 // Keyboard interaction: fresh context avoids restored experiment settings.
 const kb=await browser.newPage();await kb.goto(pathToFileURL(path.resolve('index.html')).href);
 async function key(sel,k){await kb.locator(sel).focus();await kb.keyboard.press(k)}
 await kb.evaluate(()=>station(0));const pixel=kb.locator('#pixelboard button').first();const before=await pixel.getAttribute('aria-pressed');await pixel.focus();await kb.keyboard.press('Space');assert.notEqual(await pixel.getAttribute('aria-pressed'),before);assert.equal(await pixel.evaluate(e=>e===document.activeElement),true);
 await kb.evaluate(()=>station(1));const rgb=kb.locator('#lab input[type=range]').first();await rgb.focus();await kb.keyboard.press('Home');await kb.keyboard.press('ArrowRight');assert.equal(await rgb.inputValue(),'1');
 await kb.evaluate(()=>station(2));const smooth=kb.locator('#zsmooth');const checked=await smooth.isChecked();await key('#zsmooth','Space');assert.equal(await smooth.isChecked(),!checked);
 await kb.evaluate(()=>station(3));await kb.selectOption('#omode','creative');const count=await kb.evaluate(()=>document.querySelector('#lab').wpState().objects.length);await key('#oadd','Enter');assert.equal(await kb.evaluate(()=>document.querySelector('#lab').wpState().objects.length),count+1);
 await kb.evaluate(()=>resolutionLab());await key('#u2res','End');await kb.keyboard.press('Tab');assert.equal(await kb.locator('#u2res').inputValue(),'128');assert.match(await kb.locator('#u2info').innerText(),/16384/);
 await kb.evaluate(()=>storageLab());await key('#sw','ControlOrMeta+a');await kb.keyboard.type('800');assert.equal(await kb.locator('#sw').inputValue(),'800');
 await kb.evaluate(()=>formatLab());await key('#fmotif','End');await kb.keyboard.press('Tab');assert.equal(await kb.locator('#fmotif').inputValue(),'gradient');await kb.waitForFunction(()=>document.querySelectorAll('#fresults img').length===3&&[...document.querySelectorAll('#fresults img')].every(i=>i.complete&&i.naturalWidth>0));
 await kb.evaluate(()=>compressionLab());await key('#rleinput','ControlOrMeta+a');await kb.keyboard.type('111100');assert.match(await kb.locator('#rleout').innerText(),/\(4,1\).*\(2,0\)/);await key('#cquality','End');assert.equal(await kb.locator('#cquality').inputValue(),'100');
 await kb.close();console.log('Representative keyboard interactions verified in all eight labs on '+engine);

const privacy=await browser.newPage();const external=[];privacy.on('request',r=>{if(/^https?:/i.test(r.url()))external.push(r.url())});await privacy.goto(pathToFileURL(path.resolve('index.html')).href);for(let i=0;i<8;i++){await privacy.evaluate(i=>i<4?station(i):[resolutionLab,storageLab,formatLab,compressionLab][i-4](),i);if(i===6)await privacy.waitForFunction(()=>document.querySelectorAll('#fresults img').length===3);if(i===7)await privacy.waitForFunction(()=>document.querySelector('#cresult').textContent.includes('JPEG-Datei'));}await privacy.evaluate(()=>privacyInfo());assert.deepEqual(external,[]);assert.match(await privacy.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content'),/connect-src 'none'/);await privacy.close();console.log('No external HTTP requests during eight lab visits and privacy view on '+engine);

{
const u3=await browser.newPage();const errs=[],net=[];u3.on('pageerror',e=>errs.push(e.message));u3.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});await u3.goto(pathToFileURL(path.resolve('index.html')).href);
await u3.evaluate(()=>unitThree());await u3.locator('.station-grid button').first().click();for(const shape of ['rect','circle','triangle']){await u3.selectOption('#form3shape',shape);await u3.click('#form3add')}await u3.click('#form3check');assert.match(await u3.locator('#form3feedback').innerText(),/Drei unterschiedliche/);
await u3.evaluate(()=>attributeLab3());await u3.evaluate(()=>{for(const [id,v] of Object.entries({a3w:160,a3h:80,a3x:40,a3y:60,a3color:'#ff0000',a3opacity:.5})){const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}});await u3.click('#a3check');assert.match(await u3.locator('#a3feedback').innerText(),/Alle Zielwerte/);
await u3.evaluate(()=>typeLab3());await u3.fill('#t3value','-20');await u3.click('#t3apply');assert.match(await u3.locator('#t3feedback').innerText(),/unzulässig/);await u3.selectOption('#t3attr','width');await u3.selectOption('#t3type','Integer');await u3.fill('#t3value','200');await u3.locator('#t3apply').focus();await u3.keyboard.press('Enter');assert.match(await u3.locator('#t3feedback').innerText(),/Gültiger Wert übernommen/);assert.match(await u3.locator('#t3current').innerText(),/Breite: 200/);
await u3.evaluate(()=>constructLab3());await u3.fill('#k3name','Testmotiv');for(const shape of ['rect','circle','triangle','rect','circle']){await u3.selectOption('#k3shape',shape);await u3.click('#k3add')}await u3.evaluate(()=>{for(const [id,v] of Object.entries({k3size:80,k3color:'#ff0000'})){const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}});await u3.click('#k3back');await u3.click('#k3check');assert.match(await u3.locator('#k3feedback').innerText(),/Mindestanforderungen erfüllt/);const snapshot3=await u3.evaluate(()=>JSON.stringify(m.wp3State()));await u3.reload();await u3.evaluate(()=>constructLab3());assert.equal(await u3.evaluate(()=>JSON.stringify(m.wp3State())),snapshot3);assert.equal(await u3.evaluate(()=>progress['ue3-3']),true);await u3.evaluate(()=>formLab3());assert.equal(await u3.locator('#form3svg > *').count(),3);await u3.evaluate(()=>typeLab3());assert.match(await u3.locator('#t3current').innerText(),/Breite: 200/);await u3.evaluate(()=>review());await u3.getByRole('button',{name:'UE 3',exact:true}).click();assert.equal(await u3.locator('#revQuestions fieldset').count(),10);assert.deepEqual(errs,[]);assert.deepEqual(net,[]);await u3.evaluate(()=>constructLab3());const state3=await u3.evaluate(()=>{captureLearning();return JSON.stringify(learning)});const transfer3=await browser.newPage();await transfer3.goto(pathToFileURL(path.resolve('index.html')).href);await transfer3.evaluate(async raw=>{window.confirm=()=>true;await importAllLearning(new File([raw],'WP8-Lernstand.json',{type:'application/json'}))},state3);await transfer3.evaluate(()=>constructLab3());assert.equal(await transfer3.evaluate(()=>JSON.stringify(m.wp3State())),snapshot3);await transfer3.close();for(let i=0;i<4;i++){await u3.evaluate(i=>[formLab3,attributeLab3,typeLab3,constructLab3][i](),i);for(const width of [375,1280]){await u3.setViewportSize({width,height:900});assert.ok(await u3.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'UE3 overflow '+i+' '+width);await u3.screenshot({path:path.join(output,'ue3-'+i+'-'+width+'.png'),fullPage:true})}}console.log('UE3 transfer and responsive checks passed on '+engine);await u3.close();console.log('UE3 lab, persistence, review and network checks passed on '+engine);
}
assert.deepEqual(errors,[]);console.log('Smoke tests passed');}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
