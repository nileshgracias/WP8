const { chromium, firefox, webkit } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL}=require('node:url');
const engine=process.env.BROWSER||'chromium';
(async()=>{
 const browser=await ({chromium,firefox,webkit})[engine].launch();
 const output=path.resolve('qa-artifacts',engine);
 await fs.mkdir(output,{recursive:true});
 const reports=[];
 try{
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 const views=[['home',()=>home()],['ue1',()=>unitOne()],['ue2',()=>unitTwo()],['pixel',()=>station(0)],['rgb',()=>station(1)],['zoom',()=>station(2)],['object',()=>station(3)],['resolution',()=>resolutionLab()],['storage',()=>storageLab()],['format',()=>formatLab()],['compression',()=>compressionLab()],['notes',()=>notes()],['glossary',()=>glossary()],['review',()=>review()]];
 for(const width of [1280,375]){
 await page.setViewportSize({width,height:900});
 for(const [name,open] of views){
 await page.evaluate(open);
 if(name==='format')await page.waitForFunction(()=>document.querySelectorAll('#fresults img').length===3&&[...document.querySelectorAll('#fresults img')].every(i=>i.complete&&i.naturalWidth>0));
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 if(reports.length===0){
 await page.evaluate(()=>{const b=document.createElement('button');b.id='axe-sanity';document.querySelector('main').append(b)});
 const probe=await page.evaluate(()=>axe.run(document,{runOnly:{type:'rule',values:['button-name']}}));
 if(!probe.violations.some(r=>r.id==='button-name'&&r.nodes.some(n=>n.target.includes('#axe-sanity'))))throw Error('axe sanity check failed');
 await page.evaluate(()=>document.querySelector('#axe-sanity').remove());
 }
 const result=await page.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
 const summary={name,width,violations:result.violations,incomplete:result.incomplete,passes:result.passes.map(r=>r.id)};
 reports.push(summary);
 console.log(name,width,'violations:',result.violations.map(r=>r.id+':'+r.nodes.length).join(', ')||'none','manual:',result.incomplete.map(r=>r.id+':'+r.nodes.length).join(', ')||'none','passed rules:',result.passes.length);
 for(const r of result.incomplete)for(const n of r.nodes)console.log('MANUAL',r.id,JSON.stringify(n.target),n.failureSummary||'');
 if(!result.passes.length)throw Error('No applicable passing rules');
 }
 }
 }finally{await fs.writeFile(path.join(output,'accessibility.json'),JSON.stringify({engine,reports},null,2));await browser.close()}
 const count=reports.reduce((n,r)=>n+r.violations.length,0);
 console.log('Accessibility audit:',reports.length,'views,',count,'rule violations (counted per view)');
 if(count||reports.length!==28)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
