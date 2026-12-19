'use strict';
const $=id=>document.getElementById(id);
const sound=$('sound');
const say=text=>{ $('message').textContent=text; };
const pad=n=>String(Math.floor(n)).padStart(2,'0');
const time=s=>pad(s/60)+':'+pad(s%60);
const el=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const prefix='line-by-line.v1.';
const book=new Map(JSON.parse(localStorage.getItem(prefix+'book')||'[]'));
let media, session, lesson, line, repeats, worker;
function save() {
  const clip=podcasts.current && !podcasts.current.full;
  if (lesson && clip) archive.save(podcasts.current,lesson,session);
  try {
    localStorage.setItem(prefix+'book',JSON.stringify([...book]));
    if (lesson && !clip) localStorage.setItem(session,JSON.stringify(lesson));
  } catch { say('Browser storage is full or unavailable. Export your notes before leaving.'); }
}
function stopWork() {
  if (worker) { worker.terminate(); URL.revokeObjectURL(worker.url); }
  worker=null;
  $('transcribe').textContent='Transcribe · 转录';
}
function open(file,name,episode=null) {
  $('saved').textContent='';
  podcasts.display(episode);
  stopWork();
  sound.pause();
  if (media instanceof Blob) URL.revokeObjectURL(sound.src);
  sound.playbackRate=Number($('speed').value);
  media=file;
  session=prefix+'lesson.'+(episode ? episode.key : typeof file==='string' ? file.split('?')[0] : [name,file.size,file.lastModified].join('|'));
  lesson=line=null;
  $('player').hidden=$('subLabel').hidden=$('transcribe').hidden=true;
  $('lines').replaceChildren();
  $('library').classList.add('loaded');
  $('title').textContent=name;
  say('Opening…');
  sound.src=typeof file==='string' ? file : URL.createObjectURL(file);
}
$('audioFile').onchange=e=>{
  const file=e.target.files[0];
  if (file) open(file,file.name);
  e.target.value='';
};
$('link').onclick=()=>{
  const url=prompt('Direct HTTPS audio URL (MP3, M4A, WAV). The audio host will receive the request.');
  if (!url) return;
  try {
    const source=new URL(url);
    if (source.protocol!=='https:' || source.username || source.password) throw Error();
    open(source.href,source.pathname.split('/').pop() || source.hostname);
  } catch { say('Enter a valid HTTPS link to an audio file.'); }
};
sound.onerror=()=>say(podcasts.current ? 'This audio is unavailable. Try another lesson or open the show website.' :
  'Cannot play this recording. Try a local MP3 or WAV file.');
sound.onloadedmetadata=()=>{
  const duration=sound.duration;
  if (!Number.isFinite(duration) || duration<=0 || duration>86400) {
    return say('Choose a finite audio file up to 24 hours long.');
  }
  // A publisher may change the ad mix or bitrate. Preserve earlier notes if
  // a new stream has a different duration instead of overwriting its lesson.
  if (podcasts.current) session+='.'+Math.round(duration);
  lesson=podcasts.current?.savedLesson || JSON.parse(localStorage.getItem(session)||'null');
  if (!lesson || (!podcasts.current && lesson.duration!==duration)) {
    const lines=Array.from({length:Math.ceil(duration/8)},(_,i)=>({
      start:i*8,end:Math.min(i*8+8,duration),en:'',zh:''
    }));
    lesson={lines,index:0,duration};
  }
  $('player').hidden=$('subLabel').hidden=$('transcribe').hidden=false;
  const episode=podcasts.current;
  $('transcribe').hidden=!!episode?.full;
  if (episode) {
    say(episode.full ? 'Full episode. Switch to the short lesson for on-device transcription.' :
      lesson.lines.some(item=>item.en) ? 'Tap any word in the current line for a definition.' :
      'Choose Transcribe to turn this excerpt into timed English sentences.');
  } else say('Add SRT/VTT captions or transcribe a local file. Tap any word in the current line.');
  $('stars').checked=false;
  select(lesson.index,!!episode);
};
function transcript() {
  const frag=document.createDocumentFragment();
  lesson.lines.forEach((item,i)=>{
    if ($('stars').checked && !item.star) return;
    const text=$('english').checked && item.en ? item.en : 'Clip '+(i+1);
    const button=el('button',(item.star?'★ ':'')+time(item.start)+'  '+text);
    button.setAttribute('aria-current',i===lesson.index);
    button.onclick=()=>select(i,true);
    frag.append(button);
  });
  $('lines').replaceChildren(frag);
  const current=$('lines').querySelector('[aria-current=true]');
  if (current) $('lines').scrollTop=current.offsetTop-$('lines').offsetTop;
}
function render() {
  $('position').textContent='LINE '+(lesson.index+1)+' / '+lesson.lines.length;
  $('star').textContent=line.star?'★ Starred':'☆ Star';
  $('note').value=line.note||'';
  $('sentence').replaceChildren();
  if (!$('english').checked || !line.en) {
    $('sentence').textContent=$('english').checked?'Listen and add a line':'Listen closely…';
  } else {
    for (const token of line.en.split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/g)) {
      if (/^[A-Za-z]/.test(token)) {
        const word=el('button',token);
        word.onclick=()=>lookup(token);
        $('sentence').append(word);
      } else $('sentence').append(token);
    }
  }
  $('zh').textContent=$('chinese').checked?line.zh:'';
  $('translate').disabled=!line.en || !$('english').checked;
  transcript();
  progress();
}
function select(index,play=false) {
  sound.pause();
  lesson.index=index;
  line=lesson.lines[index];
  repeats=0;
  sound.currentTime=line.start;
  $('seek').max=line.end-line.start;
  $('prev').disabled=index===0;
  $('next').disabled=index===lesson.lines.length-1;
  save(); render();
  if (play) resume();
}
$('prev').onclick=()=>select(lesson.index-1,true);
$('next').onclick=()=>select(lesson.index+1,true);
$('play').onclick=()=>sound.paused?resume():sound.pause();
$('speed').onchange=()=>{ sound.playbackRate=Number($('speed').value); };
$('loops').onchange=()=>{ repeats=0; progress(); };
$('seek').oninput=e=>{ sound.currentTime=line.start+e.target.valueAsNumber; progress(); };
$('star').onclick=()=>{ line.star=!line.star; save(); render(); };
$('stars').onchange=()=>{ if (lesson) transcript(); };
$('english').onchange=$('chinese').onchange=render;
$('note').oninput=e=>{ line.note=e.target.value; save(); };
$('edit').onclick=()=>{
  sound.pause();
  $('enText').value=line.en; $('zhText').value=line.zh;
  $('editor').showModal();
};
$('cancel').onclick=()=>$('editor').close();
$('editForm').onsubmit=e=>{
  e.preventDefault();
  line.en=$('enText').value.trim(); line.zh=$('zhText').value.trim();
  $('editor').close(); save(); render();
};
function resume() {
  if (sound.currentTime>=line.end-.01 || sound.currentTime<line.start-.01) {
    sound.currentTime=line.start;
    repeats=0;
  }
  sound.playbackRate=Number($('speed').value);
  sound.play().catch(error=>{ if(error.name!=='AbortError') say('Tap Play to resume.'); });
}
function progress() {
  $('seek').value=sound.currentTime-line.start;
  $('time').textContent=time(sound.currentTime)+' / '+time(sound.duration);
  $('repeat').textContent='Loop '+(repeats+1)+' / '+(Number($('loops').value)||'∞');
}
function boundary() {
  if (!line || sound.seeking || (sound.paused && !sound.ended)) return;
  progress();
  if (sound.currentTime<line.end-.012 && !sound.ended) return;
  const loops=Number($('loops').value);
  if (!loops || repeats+1<loops) {
    repeats++;
    sound.currentTime=line.start;
    resume();
  } else if ($('auto').checked && lesson.index<lesson.lines.length-1) {
    select(lesson.index+1,true);
  } else {
    sound.pause();
    sound.currentTime=line.start;
    repeats=0;
    progress();
  }
}
setInterval(boundary,35);
sound.onended=boundary;
sound.onplay=()=>{ $('play').textContent='Ⅱ Pause'; };
sound.onpause=()=>{ $('play').textContent='▶ Play'; };

function seconds(s) {
  return s.replace(',','.').split(':').reduce((n,v)=>n*60+Number(v),0);
}
function captions(raw) {
  const result=[];
  for (const block of raw.replace(/\r/g,'').split(/\n[ \t]*\n/)) {
    const match=block.match(/^([\d:]+[.,]\d+)\s*-->\s*([\d:]+[.,]\d+)[^\n]*\n([\s\S]+)/m);
    if (!match) continue;
    const text=match[3].replace(/<[^>]*>/g,'').trim().split('\n');
    const chinese=s=>/[\u3400-\u9fff]/.test(s);
    result.push({start:seconds(match[1]),end:seconds(match[2]),
      en:text.filter(s=>!chinese(s)).join(' '),zh:text.filter(chinese).join(' ')});
  }
  return result;
}
function replaceLines(lines) {
  lines=lines.map(item=>({...item,end:Math.min(item.end,lesson.duration)}))
    .filter(item=>item.start>=0 && item.start<item.end && (item.en||item.zh))
    .sort((a,b)=>a.start-b.start);
  if (!lines.length) return say('No usable lines found. Try a different file.');
  if (lesson.lines.some(x=>x.en||x.zh||x.star||x.note) &&
      !confirm('Replace the current transcript, notes and stars? Cancel to export first.')) return say('Kept existing lines.');
  lesson.lines=lines;
  $('stars').checked=false;
  select(0);
  say(lines.length+' lines ready. Tap any word in the current line for a definition.');
}
$('subFile').onchange=async e=>{
  const file=e.target.files[0], previous=lesson;
  e.target.value='';
  if (!file) return;
  stopWork();
  const raw=await file.text();
  if (previous===lesson) replaceLines(captions(raw));
};
// Run model loading and inference off the UI thread, including in the HTML download.
async function transcriber() {
  self.onmessage=async ({data})=>{
    try {
      const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js');
      env.allowLocalModels=false;
      env.backends.onnx.wasm.numThreads=1;
      const pipe=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny.en',{
        dtype:'q8',device:'wasm',
        progress_callback:event=>{
          if(event.status==='progress' && event.total>1000000)
            postMessage({message:'Downloading '+event.file+' · '+Math.round(event.progress)+'%'});
        }
      });
      postMessage({message:'Transcribing locally… This can take several minutes.'});
      const result=await pipe(data,{return_timestamps:'word',chunk_length_s:30,stride_length_s:5});
      postMessage({chunks:result.chunks});
    } catch (error) { postMessage({error:String(error)}); }
  };
}
function sentences(chunks) {
  const lines=[];
  let current=null;
  for (const {text,timestamp:[start,end]} of chunks) {
    if (!text.trim()) continue;
    if (!current) current={start:start??lines.at(-1)?.end??0,en:'',zh:''};
    current.en+=text;
    current.end=end??lesson.duration;
    if (/[.!?]["']?$/.test(text.trim()) || current.end-current.start>=12) {
      lines.push(current);
      current=null;
    }
  }
  if (current) lines.push(current);
  return lines.map(item=>({...item,en:item.en.trim()}));
}
$('transcribe').onclick=async ()=>{
  if (worker) { stopWork(); return say('Transcription cancelled.'); }
  if (!(media instanceof Blob)) return say('Download the audio and open it as a local file for transcription.');
  if (lesson.duration>1200) return say('For on-device transcription choose a clip up to 20 minutes or import subtitles.');
  if (!confirm('Load Whisper Tiny English from Hugging Face and jsDelivr (about 65 MB on first use)? Audio stays on this device. Use short clips on phones.')) return;
  sound.pause();
  const source=new Blob(['('+transcriber.toString()+')()'],{type:'text/javascript'});
  const url=URL.createObjectURL(source);
  const task=worker=new Worker(url);
  task.url=url;
  $('transcribe').textContent='Cancel · 取消';
  say('Preparing audio and loading the speech model…');
  function fail(error) {
    if (task!==worker) return;
    console.warn(error);
    stopWork();
    say('Transcription unavailable. Check your connection, try a shorter file, or add SRT/VTT subtitles.');
  }
  task.onerror=fail;
  task.onmessage=({data})=>{
    if (task!==worker) return;
    if (data.error) return fail(data.error);
    if (data.message) return say(data.message);
    stopWork();
    replaceLines(sentences(data.chunks||[]));
  };
  try {
    const context=new OfflineAudioContext(1,1,16000);
    const audio=await context.decodeAudioData(await media.arrayBuffer());
    if (task!==worker) return;
    const samples=new Float32Array(audio.length);
    for(let i=0;i<audio.numberOfChannels;i++) {
      const channel=audio.getChannelData(i);
      for(let j=0;j<audio.length;j++) samples[j]+=channel[j]/audio.numberOfChannels;
    }
    task.postMessage(samples,[samples.buffer]);
  } catch(error) { fail(error); }
};

let translator;
$('translate').onclick=async ()=>{
  sound.pause();
  const target=line;
  const {en,zh}=target;
  if (zh && !confirm('Replace this Chinese line?')) return;
  let result;
  $('translate').disabled=true;
  try {
    const pair={sourceLanguage:'en',targetLanguage:'zh'};
    if ('Translator' in window && await Translator.availability(pair)!=='unavailable') {
      say('Preparing on-device translation. Your browser may download a language pack.');
      translator ||= await Translator.create(pair);
      result=await translator.translate(en);
    }
  } catch { translator=null; }
  try {
    if (!result && target===line) {
      if (!confirm('Local translation is unavailable. Send this line to MyMemory for online translation?\n\n'+en)) {
        return say('Translation cancelled.');
      }
      say('Translating…');
      const response=await fetch('https://api.mymemory.translated.net/get?'+
        new URLSearchParams({q:en,langpair:'en|zh-CN'}),{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
      const data=await response.json();
      if (!response.ok || +data.responseStatus!==200 || data.quotaFinished) throw Error();
      result=data.responseData.translatedText;
    }
    if (target===line && target.en===en && target.zh===zh && result) {
      target.zh=result;
      $('chinese').checked=true;
      save(); render();
      say('Translation saved. Use Edit line to correct it.');
    }
  } catch { say('Translation unavailable. Add Chinese with Edit line or import bilingual captions.'); }
  finally { $('translate').disabled=!line?.en || !$('english').checked; }
};
function lookup(token) {
  sound.pause();
  const word=token.toLowerCase().replaceAll('’',"'");
  const forms=[word,word.replace(/'s$/,''),word.replace(/ies$/,'y'),word.replace(/s$/,''),
    word.replace(/(es|ed|ing)$/,''),word.replace(/(ed|ing)$/,'e'),word.replace(/(.)\1(ing|ed)$/,'$1')];
  const base=forms.find(w=>Object.hasOwn(words,w));
  const meaning=base ? words[base].filter(Boolean).join(' · ') : 'Outside the offline glossary';
  $('term').textContent=word+(base && base!==word?' → '+base:'');
  $('meaning').textContent=meaning;
  $('saveWord').textContent=book.has(word)?'Remove word':'Save word';
  $('saveWord').onclick=()=>{
    if (book.has(word)) book.delete(word);
    else book.set(word,meaning);
    save(); showBook();
  };
  $('word').showModal();
}
function showBook() {
  $('book').replaceChildren(...Array.from(book,([word,meaning])=>{
    const row=el('p','');
    const button=el('button',word);
    button.onclick=()=>lookup(word);
    row.append(button,meaning);
    return row;
  }));
}
showBook();
$('export').onclick=()=>{
  const text=['# '+(lesson?$('title').textContent:'Notebook'),''];
  if (lesson) for (const item of lesson.lines) {
    text.push('## '+time(item.start)+(item.star?' ★':''),'',item.en,'',item.zh,'',item.note||'','');
  }
  text.push('## Vocabulary','');
  for (const [word,meaning] of book) text.push('- **'+word+'** '+meaning);
  const a=el('a','Download');
  a.href=URL.createObjectURL(new Blob([text.join('\n')],{type:'text/markdown;charset=utf-8'}));
  a.download='listening-notes.md';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
