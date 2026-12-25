'use strict';
(() => {
  const config = window.EVENT_CONFIG;
  const $ = id => document.getElementById(id);
  const body = document.body;
  const stage = $('stage');
  const notes = $('notes-panel');
  const enabled = config.features.notes;
  const mobile = matchMedia('(max-width:760px)');
  let player, frame, ready, key, marks, position;
  let api, theater = false, sidebar = true;
  const replay = () => body.dataset.state === 'on-demand';
  const time = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');
  const pressed = (id, value) => $(id).setAttribute('aria-pressed', String(value));
  function layout() {
    body.classList.toggle('theater', theater);
    $('side').hidden = theater || !sidebar;
    pressed('panel', !$('side').hidden);
    pressed('write', !notes.hidden);
    pressed('wide', theater);
  }
  $('write').hidden = !enabled;
  $('write').onclick = () => {
    theater = false;
    notes.hidden = !notes.hidden;
    layout();
    if (!notes.hidden) $('notes').focus();
  };
  $('panel').onclick = () => {
    sidebar = $('side').hidden;
    theater = false;
    layout();
    if (sidebar && mobile.matches) $('side').scrollIntoView();
  };
  $('wide').onclick = () => {
    theater = !theater;
    notes.hidden = true;
    layout();
    if (theater) stage.scrollIntoView({block:'center'});
  };
  $('width').oninput = e => body.style.setProperty('--rail', e.target.value + 'px');
  $('full').hidden = !document.fullscreenEnabled;
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch { notify('Fullscreen unavailable'); }
  };
  $('help').onclick = () => $('keys').showModal();
  const shortcuts = {n:'write', t:'wide', s:'panel', f:'full', b:'mark', '?':'help'};
  document.addEventListener('keydown', e => {
    if (body.dataset.state === 'upcoming' || e.repeat || e.metaKey || e.altKey || e.ctrlKey || document.querySelector('dialog[open]') ||
        e.target.matches('input,textarea,select,[contenteditable]')) return;
    if (e.key === 'Escape') {
      theater = false;
      sidebar = true;
      notes.hidden = true;
      layout();
    }
    const control = $(shortcuts[e.key.toLowerCase()]);
    if (control && !control.hidden) control.click();
  });
  function notify(message) {
    $('elapsed').textContent = message;
  }
  window.addEventListener('offline', () => notify('Offline'));
  window.addEventListener('online', () => notify('Back online'));
  function save() {
    try { localStorage.setItem(key, JSON.stringify({marks, position})); }
    catch { notify('Session only · storage unavailable'); }
  }
  function draw() {
    $('marks').replaceChildren();
    $('erase').hidden = !marks.length;
    for (const second of marks) {
      const button = document.createElement('button');
      button.className = 'text-button';
      button.textContent = time(second);
      button.onclick = () => window.seekReplay(second);
      $('marks').append(button);
    }
  }
  window.seekReplay = second => {
    if (!ready) return false;
    player.seekTo(second, true);
    return true;
  };
  $('erase').onclick = () => {
    if (!confirm('Clear all bookmarks for this recording?')) return;
    marks = [];
    save();
    draw();
  };
  $('mark').onclick = () => {
    const second = Math.floor(player.getCurrentTime());
    if (!marks.includes(second)) marks.push(second);
    marks.sort((a,b) => a-b);
    save();
    draw();
    theater = false;
    notes.hidden = false;
    layout();
  };
  $('stamp').onclick = () => {
    const input = $('notes');
    input.setRangeText('[' + time(Math.floor(player.getCurrentTime())) + '] ', input.selectionStart, input.selectionEnd, 'end');
    input.dispatchEvent(new Event('input'));
    input.focus();
  };
  function connect(target) {
    if (frame !== target || !target.isConnected) return;
    player = new YT.Player(target, {events:{
      onReady(event) {
        if (event.target !== player) return;
        ready = true;
        $('mark').hidden = $('moments').hidden = !enabled;
        $('resume').hidden = position < 5 || position >= player.getDuration() - 5;
        $('resume').textContent = 'Resume ' + time(position);
        const saved = position;
        $('resume').onclick = () => {
          window.seekReplay(saved);
          $('resume').hidden = true;
        };
      }
    }});
  }
  function reset() {
    ready = false;
    const previous = player;
    player = null;
    previous?.destroy();
    frame = stage.querySelector('iframe');
    theater = false;
    sidebar = true;
    notes.hidden = true;
    layout();
    notify('');
    $('mark').hidden = $('moments').hidden = $('resume').hidden = true;
    if (!frame || !replay()) return;
    key = 'halchemy:replay:' + config.event.id + ':' + new URL(frame.src).pathname;
    marks = [];
    position = 0;
    try {
      const data = JSON.parse(localStorage.getItem(key) || '{}');
      if (Array.isArray(data.marks)) marks = data.marks.filter(Number.isSafeInteger);
      if (Number.isSafeInteger(data.position)) position = data.position;
    } catch { notify('No saved replay data'); }
    if (new URL(frame.src).searchParams.get('start') !== '0') position = 0;
    draw();
    if (window.YT?.Player) connect(frame);
    else if (!api) {
      window.onYouTubeIframeAPIReady = () => { if (frame && replay()) connect(frame); };
      api = document.createElement('script');
      api.src = 'https://www.youtube.com/iframe_api';
      document.head.append(api);
    }
  }
  new MutationObserver(reset).observe(stage, {childList:true});
  reset();
  window.addEventListener('pagehide', () => {
    if (ready) save();
  });
  setInterval(() => {
    if (body.dataset.state === 'live' && navigator.onLine) {
      const elapsed = Math.floor((Date.now() - Date.parse(config.status.startsAt))/1000);
      notify(elapsed >= 0 ? time(elapsed) + ' since start' : '');
    }
    if (ready && player.getPlayerState() === 1) {
      position = Math.floor(player.getCurrentTime());
      if (position % 5 === 0) save();
    }
  },1000);
})();
