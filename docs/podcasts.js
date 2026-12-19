// Public publisher feeds. Keep the catalogue and the generated menu in sync.
const podcasts=(()=>{
  const shows=[
    {topic:'research',name:'Social Science Bites',id:524122804,
      feed:'https://rss.libsyn.com/shows/36131/destinations/92665.xml'},
    {topic:'research',name:'Speaking of Psychology',id:705934263,
      feed:'https://feeds.megaphone.fm/AMERICANPSYCHOLOGICALASSOCIATION9933181801'},
    {topic:'research',name:'EconTalk',id:135066958,
      feed:'https://feeds.simplecast.com/wgl4xEgL'},
    {topic:'research',name:'The Insightful Leader',id:294932425,
      feed:'https://feeds.libsyn.com/59519/rss'},
    {topic:'politics',name:'The Political Scene',id:268213039,
      feed:'https://feeds.megaphone.fm/CNE3630198409'},
    {topic:'politics',name:'The Dispatch Podcast',id:1493229344,
      feed:'https://feeds.megaphone.fm/DISPME9513417677'},
    {topic:'politics',name:'Why Is This Happening? with Chris Hayes',id:1382983397,
      feed:'https://feeds.simplecast.com/Ftpd36Dg'}
  ];
  const topic=$('topic'), menu=$('show'), start=$('surprise'), status=$('podStatus');
  const storage=prefix+'recent';
  let recent=JSON.parse(localStorage.getItem(storage)||'[]');
  let current=null, pending=null;
  function choices() {
    return shows.filter(s=>topic.value==='all' || topic.value===s.topic);
  }
  function updateMenu() {
    menu.replaceChildren(new Option('Any podcast',''));
    for (const show of choices()) menu.add(new Option(show.name,show.id));
    if (recent.length) {
      const group=document.createElement('optgroup');
      group.label='Resume a lesson';
      recent.forEach((entry,i)=>{
        if (choices().some(show=>show.id===entry.id))
          group.append(new Option(entry.title,'recent-'+i));
      });
      if (group.children.length) menu.append(group);
    }
    label();
  }
  function label() {
    start.textContent=pending ? 'Cancel · 取消' : menu.value.startsWith('recent-') ?
      'Resume lesson · 继续' : menu.value ? 'Play latest · 最新一期' : 'Random lesson · 随机精听';
  }
  function cancel() {
    pending?.abort();
    pending=null;
    menu.disabled=topic.disabled=false;
    status.textContent='';
    label();
  }
  function display(episode) {
    cancel();
    current=episode;
    $('source').hidden=$('episodeOptions').hidden=!episode;
    if (!episode) return;
    const date=new Date(episode.published).toLocaleDateString('en-US',{dateStyle:'medium'});
    $('source').textContent=episode.show.name+' · '+date+' · '+(episode.full?'Full episode':'Short lesson');
    $('publisher').href='https://podcasts.apple.com/us/podcast/id'+episode.show.id;
    $('full').textContent=episode.full?'Back to lesson':'Full episode';
  }
  function play(episode,full=false) {
    const savedLesson=full ? null : archive.lessonFor(episode);
    const key='podcast.'+episode.show.id+'.'+episode.guid+(full?'.full':'.clip');
    open(full?episode.url:episode.clip,episode.title,{...episode,full,key,savedLesson});
  }
  $('full').onclick=async ()=>{
    if (current.full || current.url) return play(current,!current.full);
    const target=current;
    status.textContent='Looking up full episode…';
    try {
      const list=await episodes(target.show,new AbortController().signal);
      if (current!==target) return;
      const match=list.find(ep=>ep.guid===target.guid);
      if (!match) throw Error();
      play({...current,url:match.url},true);
    } catch { if (current===target) status.textContent='Full episode unavailable. Your saved excerpt is still here.'; }
  };

  // Fetch only after a click. Never proxy streams or store publisher tracking URLs.
  async function episodes(show,signal) {
    const response=await fetch(show.feed,{cache:'no-cache',credentials:'omit',
      referrerPolicy:'no-referrer',signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])});
    if (!response.ok) throw Error('Feed unavailable');
    const doc=new DOMParser().parseFromString(await response.text(),'application/xml');
    const list=[];
    for (const item of doc.querySelectorAll('channel > item')) {
      const title=item.querySelector('title')?.textContent.trim();
      const published=Date.parse(item.querySelector('pubDate')?.textContent);
      const url=item.querySelector('enclosure')?.getAttribute('url');
      const type=item.getElementsByTagNameNS('*','episodeType')[0]?.textContent;
      const duration=item.getElementsByTagNameNS('*','duration')[0]?.textContent;
      if (!title || !Number.isFinite(published) || published>Date.now() ||
          type==='trailer' || (duration && seconds(duration)<300)) continue;
      if (!url?.startsWith('https://')) continue;
      let audio;
      try { audio=new URL(url); } catch { continue; }
      if (audio.username || audio.password) continue;
      const guid=item.querySelector('guid')?.textContent.trim() || published+'-'+title;
      list.push({show,title,published,url:audio.href,guid});
    }
    return list.sort((a,b)=>b.published-a.published);
  }

  // Fetch a small MP3 excerpt a few minutes into the episode. Starting inside
  // the stream omits file headers that describe the full recording's duration.
  async function excerpt(url,signal) {
    const response=await fetch(url,{headers:{Range:'bytes=3600000-5599999'},
      credentials:'omit',referrerPolicy:'no-referrer',
      signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
    if (response.status!==206 || Number(response.headers.get('content-length'))>2000000) {
      await response.body?.cancel();
      throw Error('No partial audio');
    }
    const data=await response.arrayBuffer();
    if (data.byteLength>2000000) throw Error('Unexpected response size');
    // Validate before replacing a working lesson. Decode also catches ad/error pages.
    const decoded=await new OfflineAudioContext(1,1,16000).decodeAudioData(data.slice(0));
    if (decoded.duration<15 || decoded.duration>600) throw Error('Invalid excerpt');
    return new Blob([data],{type:'audio/mpeg'});
  }

  async function discover() {
    if (pending) return cancel();
    const resumeEntry=menu.value.startsWith('recent-') ? recent[Number(menu.value.slice(7))] : null;
    if (resumeEntry && await archive.restore(resumeEntry.id,resumeEntry.guid)) return;
    if (!navigator.onLine) {
      status.textContent='Podcast lessons need internet. You can still open local audio.';
      return;
    }
    if (!automation.prepare(discover)) return;
    const selected=resumeEntry?.id || Number(menu.value);
    const pool=choices().filter(s=>!selected || s.id===selected);
    const request=pending=new AbortController();
    menu.disabled=topic.disabled=true;
    label();
    sound.pause();
    // In random mode avoid the last show if another one is available.
    for (let i=pool.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [pool[i],pool[j]]=[pool[j],pool[i]];
    }
    const previous=pool.findIndex(s=>s.id===recent[0]?.id);
    if (previous>=0) pool.push(...pool.splice(previous,1));
    for (const show of pool) {
      if (request.signal.aborted) return;
      status.textContent='Checking '+show.name+'…';
      try {
        const list=await episodes(show,request.signal);
        const limit=show.topic==='politics'?21:90;
        const latest=list.filter(ep=>Date.now()-ep.published<=limit*86400000).slice(0,3);
        // Prefer the newest unplayed episode, then the least recently played.
        const rank=ep=>recent.findIndex(r=>r.id===show.id && r.guid===ep.guid);
        const item=resumeEntry ? list.find(ep=>ep.guid===resumeEntry.guid) :
          selected ? latest[0] : latest.find(ep=>rank(ep)<0) || latest.sort((a,b)=>rank(b)-rank(a))[0];
        if (!item) throw Error('No recent episode');
        if (request.signal.aborted) return;
        status.textContent='Loading a short excerpt from '+show.name+'…';
        const stored=await archive.clipFor(item.show.id,item.guid);
        item.clip=stored || await excerpt(item.url,request.signal);
        if (request.signal.aborted) return;
        recent=[{id:show.id,guid:item.guid,title:item.title},
          ...recent.filter(r=>r.id!==show.id || r.guid!==item.guid)].slice(0,12);
        try { localStorage.setItem(storage,JSON.stringify(recent)); } catch {}
        updateMenu();
        if (selected && !resumeEntry) menu.value=String(selected);
        play(item);
        return;
      } catch {
        if (request.signal.aborted) return;
        // The next candidate is always inside the chosen topic.
      }
    }
    cancel();
    status.textContent=!navigator.onLine ? 'Podcast lessons need internet. You can still open local audio.' :
      'No playable episode found. Try a different podcast or check your connection.';
  }
  topic.onchange=updateMenu;
  menu.onchange=label;
  start.onclick=discover;
  updateMenu();
  function forget(id,guid) {
    recent=recent.filter(entry=>entry.id!==id || entry.guid!==guid);
    localStorage.setItem(storage,JSON.stringify(recent));
    updateMenu();
  }
  return {display,play,cancel,forget,get current(){return current;}};
})();
