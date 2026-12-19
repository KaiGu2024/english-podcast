// Store each excerpt once. Frequent edits only rewrite the smaller lesson record.
const archive=(()=>{
  let db;
  const entries=new Map();
  const idFor=(id,guid)=>JSON.stringify([id,guid]);
  const keyOf=ep=>idFor(ep.show.id,ep.guid);
  const warning='Offline save unavailable. Export your notes before leaving. · 未能离线保存';
  const ready=new Promise(resolve=>{
    let request;
    try { request=indexedDB.open('line-by-line.history',1); }
    catch { resolve(); return; }
    request.onupgradeneeded=()=>{
      request.result.createObjectStore('audio');
      request.result.createObjectStore('lessons');
    };
    request.onerror=request.onblocked=()=>resolve();
    request.onsuccess=()=>{
      const connection=request.result;
      const read=connection.transaction('lessons').objectStore('lessons').getAll();
      read.onerror=()=>resolve();
      read.onsuccess=()=>{
        for (const row of read.result) entries.set(keyOf(row),row);
        db=connection;
        resolve();
      };
    };
  });

  function lessonFor(ep) {
    const saved=entries.get(keyOf(ep));
    return saved ? structuredClone(saved.lesson) : null;
  }
  async function clipFor(id,guid) {
    await ready;
    const key=idFor(id,guid);
    if (!db || !entries.has(key)) return null;
    return new Promise(resolve=>{
      const get=db.transaction('audio').objectStore('audio').get(key);
      get.onerror=()=>resolve(null);
      get.onsuccess=()=>resolve(get.result);
    });
  }
  function save(ep,lesson,session) {
    if (ep.removed) return;
    const key=keyOf(ep);
    const previous=entries.get(key);
    const row={title:ep.title,show:ep.show,guid:ep.guid,published:ep.published,
      session,lesson:structuredClone(lesson),updated:Date.now(),size:ep.clip.size};
    const fail=()=>{
      if (ep===podcasts.current) $('saved').textContent=warning;
    };
    if (!db) return fail();
    try {
      const tx=db.transaction(previous?['lessons']:['audio','lessons'],'readwrite');
      if (!previous) tx.objectStore('audio').put(ep.clip,key);
      tx.objectStore('lessons').put(row,key);
      tx.onabort=fail;
      tx.oncomplete=()=>{
        entries.set(key,row);
        if (ep===podcasts.current) $('saved').textContent='Saved offline · 已离线保存';
      };
    } catch { fail(); }
  }
  async function restore(id,guid) {
    const active=media;
    const clip=await clipFor(id,guid);
    if (media!==active) return true;
    const row=entries.get(idFor(id,guid));
    if (!clip || !row) return false;
    podcasts.play({...row,clip});
    return true;
  }
  function remove(row) {
    if (!confirm('Remove this lesson, its audio, notes and captions from this browser? Vocabulary is kept.')) return;
    const key=keyOf(row);
    const active=podcasts.current;
    const matches=active && keyOf(active)===key;
    if (matches) active.removed=true;
    const tx=db.transaction(['audio','lessons'],'readwrite');
    for (const store of ['audio','lessons']) tx.objectStore(store).delete(key);
    tx.onabort=()=>{
      if (matches) active.removed=false;
      alert('Could not remove this lesson.');
    };
    tx.oncomplete=()=>{
      entries.delete(key);
      localStorage.removeItem(row.session);
      podcasts.forget(row.show.id,row.guid);
      if (matches && active===podcasts.current) {
        stopWork();
        sound.pause();
        if (media instanceof Blob) URL.revokeObjectURL(sound.src);
        sound.removeAttribute('src');
        sound.load();
        lesson=line=media=null;
        podcasts.display(null);
        $('library').classList.remove('loaded');
        $('player').hidden=$('subLabel').hidden=$('transcribe').hidden=true;
        $('title').textContent='What shall we listen to?';
        $('saved').textContent='';
        $('srt').hidden=true;
        $('lines').replaceChildren();
        say('');
      }
      list();
    };
  }
  function list() {
    const container=$('past');
    container.replaceChildren();
    if (!entries.size) container.textContent=db?'Start a podcast lesson to save it here.':'Browser storage unavailable.';
    for (const row of [...entries.values()].sort((a,b)=>b.updated-a.updated)) {
      const card=el('article','');
      const {lines,index}=row.lesson;
      const info=[row.show.name,new Date(row.updated).toLocaleDateString(),
        time(row.lesson.duration),'Line '+(index+1)+' / '+lines.length,
        lines.filter(x=>x.zh).length+' 中文',lines.filter(x=>x.note).length+' notes',
        (row.size/1e6).toFixed(1)+' MB'];
      const controls=el('div','');
      controls.className='row spread';
      const resume=el('button','Resume · 继续');
      resume.className='primary';
      resume.onclick=async ()=>{
        if (await restore(row.show.id,row.guid)) $('historyBox').close();
        else alert('The saved audio is unavailable.');
      };
      const del=el('button','Remove · 删除');
      del.onclick=()=>remove(row);
      controls.append(resume,del);
      card.append(el('strong',row.title),el('p',info.join(' · ')),controls);
      container.append(card);
    }
  }
  $('historyBtn').onclick=async ()=>{
    sound.pause();
    podcasts.cancel();
    await ready;
    list();
    $('historyBox').showModal();
  };
  return {save,restore,lessonFor,clipFor};
})();
