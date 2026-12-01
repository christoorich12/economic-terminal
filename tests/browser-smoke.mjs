import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[],privateRequests=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/(?:railway\.app|supabase\.co)/i.test(new URL(r.url()).hostname))privateRequests.push(r.url());});
 await page.goto('http://127.0.0.1:8000/terminal/',{waitUntil:'domcontentloaded'});
 await page.locator('#nav-user').filter({hasText:'DEMO'}).waitFor({timeout:15000});
 await page.locator('#wspTabBar').waitFor({state:'visible'});
 assert.equal(await page.locator('.nav-brand').textContent(),'FINANCIAL TERMINAL');
 assert.equal(await page.locator('#cmdIn,#mainSb,#pane-charts,.row-cmd').count(),0);
 assert.equal(await page.locator('.tk-lbl').textContent(),'DEMO');
 for(const id of ['dashboard','markets','options','macro','research','news','custom','portfolio']){
   const tab=page.locator('#wspTabsList [data-id="'+id+'"]');await tab.click();
   assert.ok(await tab.evaluate(el=>el.classList.contains('active')),id+' tab activates');
 }
 // Exercise the real CDN parser/sanitizer pair in the browser, not just mocks.
 const markdown = await page.evaluate(async () => {
   const {renderMarkdown} = await import('/terminal/research/research-markdown.js');
   const host = document.createElement('div');
   host.innerHTML = renderMarkdown('**safe** <img src=x onerror="alert(1)"><script>alert(1)</script> [unsafe](javascript:alert(1))');
   return {
     dependenciesLoaded: !!(window.marked && window.DOMPurify),
     formatted: host.querySelector('strong')?.textContent,
     scripts: host.querySelectorAll('script,iframe,object,embed').length,
     unsafeAttributes: [...host.querySelectorAll('*')].flatMap(el => [...el.attributes])
       .filter(attr => /^on/i.test(attr.name) || /^(?:javascript|vbscript):/i.test(attr.value)).length,
   };
 });
 assert.equal(markdown.dependenciesLoaded,true,'real markdown dependencies loaded');
 assert.equal(markdown.formatted,'safe');
 assert.equal(markdown.scripts,0);
 assert.equal(markdown.unsafeAttributes,0);
 assert.deepEqual(privateRequests,[]);assert.deepEqual(errors,[]);
}finally{await browser.close();}
