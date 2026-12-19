// Run node pack.cjs first. Uses Playwright and local Chrome, no publisher or AI traffic.
const {chromium,devices}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const url=pathToFileURL(path.resolve(__dirname,'../dist/Line-by-Line.html')).href;
const audio=Buffer.alloc(44+18*16000*2);
audio.write('RIFF');
audio.writeUInt32LE(audio.length-8,4);
audio.write('WAVEfmt ',8);
audio.writeUInt32LE(16,16);
audio.writeUInt16LE(1,20);
audio.writeUInt16LE(1,22);
audio.writeUInt32LE(16000,24);
audio.writeUInt32LE(32000,28);
audio.writeUInt16LE(2,32);
audio.writeUInt16LE(16,34);
audio.write('data',36);
audio.writeUInt32LE(audio.length-44,40);

async function check(browser,mobile) {
  const page=await browser.newPage({...mobile?devices['Pixel 7']:{},locale:'en-US'});
  const errors=[], sent=[];
  page.on('pageerror',err=>errors.push(String(err)));
  page.setDefaultTimeout(8000);
  await page.addInitScript(()=>{
    Object.defineProperty(window,'Translator',{value:undefined});
    window.Worker=class {
      postMessage(){
        this.onmessage({data:{chunks:[
          {text:'Good morning.',timestamp:[0,7]},
          {text:'Good evening.',timestamp:[7,15]}
        ]}});
      }
      terminate(){}
    };
  });
  const headers={'access-control-allow-origin':'*'};
  await page.route(/^https:/,async route=>{
    const target=new URL(route.request().url());
    if (target.host==='api.mymemory.translated.net') {
      sent.push(target.searchParams.get('q'));
      if (sent.length===2) return route.fulfill({status:429,headers});
      return route.fulfill({headers,json:{responseStatus:200,responseData:{translatedText:sent.length===1?'早安':'晚上好'}}});
    }
    if (target.host==='example.org') return route.fulfill({status:206,headers,body:audio});
    return route.fulfill({headers,contentType:'application/xml',body:
      '<rss><channel><item><title>Test</title><guid>test</guid><pubDate>'+
      new Date(Date.now()-60000).toUTCString()+'</pubDate><enclosure url="https://example.org/audio"/></item></channel></rss>'});
  });
  await page.goto(url);
  await page.click('#surprise');
  assert.equal(await page.inputValue('#mode'),'local');
  await page.click('#apply');
  await page.waitForFunction(()=>$('batchText').textContent.includes('本机翻译未就绪'));
  await page.evaluate(()=>sound.pause());
  assert.deepEqual(sent,[]);
  await page.fill('#note','Private note');
  await page.click('#preferences');
  await page.selectOption('#mode','online');
  await page.click('#apply');
  await page.waitForFunction(()=>$('batchText').textContent.includes('额度'));
  assert.equal(await page.locator('#lines .translation').count(),1);
  await page.click('#retry');
  await page.waitForFunction(()=>$('lines').querySelectorAll('.translation').length===2);
  assert.deepEqual(sent,['Good morning.','Good evening.','Good evening.']);
  const [file]=await Promise.all([page.waitForEvent('download'),page.click('#srt')]);
  const srt=fs.readFileSync(await file.path(),'utf8');
  assert.match(srt,/00:00:07,000 --> 00:00:15,000\r\nGood evening\.\r\n晚上好/);
  assert(!srt.includes('Private note'));
  await page.context().setOffline(true);
  await page.reload();
  await page.click('#historyBtn');
  await page.click('#past .primary');
  await page.waitForFunction(()=>lesson && sound.currentTime>0);
  assert.equal(await page.inputValue('#note'),'Private note');
  assert.equal(await page.locator('#lines .translation').count(),2);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(sent.length,3);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(mobile?'Mobile emulation':'Desktop','passed');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try { await check(browser,false); await check(browser,true); }
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
