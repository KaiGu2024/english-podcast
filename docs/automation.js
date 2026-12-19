// Automatic processing is scoped to podcast excerpts and unedited Whisper output.
const automation=(()=>{
  const key=prefix+'podcastMode';
  let mode=localStorage.getItem(key);
  let onReady, active, translator;
  const enabled=()=>!!mode && mode!=='manual';
  const bilingual=()=>mode==='online' || mode==='local';
  const options=$('options');
  function configure(callback) {
    onReady=callback;
    $('mode').value=mode || 'local';
    $('apply').textContent=callback?'Start · 开始学习':'Save · 保存';
    options.showModal();
  }
  $('preferences').onclick=()=>configure(null);
  $('dismiss').onclick=()=>options.close();
  $('apply').onclick=()=>{
    stop();
    mode=$('mode').value;
    try { localStorage.setItem(key,mode); } catch {}
    options.close();
    if (bilingual()) warmup();
    if (onReady) onReady();
    else if (podcasts.current && !podcasts.current.full && lesson) {
      if (!enabled() && worker) {
        stopWork();
        say('Manual mode. Press Play to listen.');
      } else if (enabled() && !worker && !lesson.lines.some(x=>x.en||x.zh||x.star||x.note)) {
        transcribe(true);
      } else fill();
    }
  };
  function prepare(callback) {
    if (!mode) { configure(callback); return false; }
    if (bilingual()) warmup();
    return true;
  }
  // Creating a browser language pack can require a recent user gesture.
  function warmup() {
    if (!translator) {
      const pair={sourceLanguage:'en',targetLanguage:'zh'};
      translator=(async ()=>{
        if (!window.Translator || await Translator.availability(pair)==='unavailable') return null;
        return Translator.create(pair);
      })().catch(()=>null);
    }
    return translator;
  }
  // A blocked language pack download may never settle. Let the lesson continue
  // while keeping the original download available for a later retry.
  async function local(en) {
    let timer;
    const timeout=new Promise(resolve=>{ timer=setTimeout(()=>resolve(''),12000); });
    const attempt=warmup().then(async engine=>{
      if (engine) return (await engine.translate(en)).trim();
      translator=null;
      return '';
    }).catch(()=>{translator=null;return '';});
    try { return await Promise.race([attempt,timeout]); }
    finally { clearTimeout(timer); }
  }
  async function remote(en,signal) {
    const timeout=AbortSignal.timeout(15000);
    const response=await fetch('https://api.mymemory.translated.net/get?'+
      new URLSearchParams({q:en,langpair:'en|zh-CN'}),{referrerPolicy:'no-referrer',
      credentials:'omit',signal:signal?AbortSignal.any([signal,timeout]):timeout});
    if (!response.ok) throw Error('Translation service unavailable');
    const data=await response.json();
    const text=data.responseData?.translatedText?.trim();
    if (+data.responseStatus!==200 || data.quotaFinished || !text) throw Error('No translation');
    return text;
  }
  function stop() {
    active?.abort();
    active=null;
    $('batch').hidden=true;
  }
  function pending(item) { return item.generated && item.en && !item.zh; }
  async function fill() {
    stop();
    if (!bilingual() || !lesson || !podcasts.current || podcasts.current.full) return;
    const queue=lesson.lines.filter(pending);
    if (!queue.length) return;
    const task=active=new AbortController();
    const started=lesson;
    const valid=()=>task===active && lesson===started;
    const status=$('batchText'), retry=$('retry');
    $('batch').hidden=false;
    retry.textContent='Stop · 停止';
    retry.onclick=()=>{
      if (valid()) {
        task.abort();
        finish('Paused · 已暂停');
      }
    };
    function finish(message) {
      if (!valid()) return;
      active=null;
      status.textContent=message;
      retry.textContent='Retry · 继续翻译';
      retry.onclick=fill;
      retry.hidden=!lesson.lines.some(pending);
    }
    retry.hidden=false;
    let device=true;
    for (const [i,item] of queue.entries()) {
      if (!valid()) return;
      if (!pending(item)) continue;
      const en=item.en;
      status.textContent='Translating · 翻译中 '+(i+1)+' / '+queue.length;
      let text=device ? await local(en) : '';
      if (!valid()) return;
      if (!pending(item) || item.en!==en) continue;
      if (!text) {
        device=false;
        if (mode!=='online') {
          return finish('Local translator not ready. Retry or enable online translation in settings. · 本机翻译未就绪，可重试或开启在线翻译。');
        }
        status.textContent='MyMemory · 在线翻译 '+(i+1)+' / '+queue.length;
        try {
          text=await remote(en,task.signal);
        } catch {
          return finish('Online translation unavailable. Completed lines are saved. · 网络或额度受限，可稍后继续。');
        }
      }
      if (!valid()) return;
      if (!pending(item) || item.en!==en) continue;
      item.zh=text;
      save();
      if (item===line && $('chinese').checked) $('zh').textContent=text;
      transcript();
    }
    finish('Bilingual captions ready · 双语字幕已生成');
  }
  return {prepare,enabled,stop,fill,local,remote};
})();
