'use strict';
(() => {
  const c = window.EVENT_CONFIG;
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const states = { upcoming: 'Upcoming', 'starting-soon': 'Starting soon', live: 'Live now', ended: 'Event ended', 'on-demand': 'On-demand' };
  let currentState = '', activeTab = '', preview = 'auto', toastTimer;
  const start = new Date(c.status.startsAt), end = new Date(c.status.endsAt);
  const validSchedule = Number.isFinite(+start) && Number.isFinite(+end) && end > start;
  const duration = validSchedule ? Math.round((end - start) / 60000) : null;
  const storageKey = `halchemy:notes:${c.event.id}`;
  // Only HTTPS/HTTP links and relative local paths are accepted, never executable URLs.
  function safeUrl(value, local = false) {
    if (typeof value !== 'string' || !value.trim()) return '';
    const raw = value.trim();
    if (/^(https?:)\/\//i.test(raw)) { try { const u = new URL(raw); return u.username || u.password ? '' : u.href; } catch { return ''; } }
    if (local && !/^(?:[a-z][a-z\d+.-]*:|[\\/#?])/i.test(raw) && !raw.includes('\\')) return raw;
    return '';
  }
  function action(label, url, { local = false, secondary = false, unavailable = 'Not yet available', extra = '' } = {}) {
    const href = safeUrl(url, local), classes = `button${secondary ? ' secondary' : ''}`;
    return href ? `<a class="${classes}" href="${esc(href)}" target="_blank" rel="noopener noreferrer" ${extra}>${esc(label)}</a>` : `<button class="${classes}" disabled title="${esc(unavailable)}">${esc(label)} <span aria-label="unavailable">· pending</span></button>`;
  }
  function resolveState(now = Date.now()) {
    if (c.features.demoMode && preview in states) return preview;
    if (c.status.override in states) return c.status.override;
    if (!validSchedule) return 'upcoming';
    if (now < +start) return 'upcoming';
    if (now < +end) return c.status.broadcastConfirmed ? 'live' : 'starting-soon';
    const replayAt = c.status.replayAvailableAt ? Date.parse(c.status.replayAvailableAt) : +end;
    return c.status.recordingReady && Number.isFinite(replayAt) && now >= replayAt ? 'on-demand' : 'ended';
  }
  function showToast(message) { clearTimeout(toastTimer); $('toast').textContent = message; $('toast').hidden = false; toastTimer = setTimeout(() => $('toast').hidden = true, 4000); }
  function download(content, filename, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function dateStamp(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  function calendarLink() {
    const q = new URLSearchParams({ action: 'TEMPLATE', text: c.event.title, dates: `${dateStamp(start)}/${dateStamp(end)}`, details: `${c.event.subtitle}\n\n${location.href.split('#')[0]}`, ctz: c.status.timeZone });
    return `https://calendar.google.com/calendar/render?${q}`;
  }
  const icsEscape = v => String(v).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  function calendarDownload() {
    // RFC 5545 folding counts UTF-8 octets and uses CRLF line endings.
    const fold = line => { const lines = []; let part = '', length = 0; for (const char of line) { const size = new TextEncoder().encode(char).length; if (length + size > 75) { lines.push(part); part = ' '; length = 1; } part += char; length += size; } lines.push(part); return lines.join('\r\n'); };
    const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Halchemy Events//Webinar//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${icsEscape(c.event.id)}@halchemy-events`,`DTSTAMP:${dateStamp(new Date())}`,`DTSTART:${dateStamp(start)}`,`DTEND:${dateStamp(end)}`,`SUMMARY:${icsEscape(c.event.title)}`,`DESCRIPTION:${icsEscape(c.event.subtitle)}`,`URL:${icsEscape(location.href.split('#')[0])}`,'END:VEVENT','END:VCALENDAR'];
    download(lines.map(fold).join('\r\n') + '\r\n', 'webinar.ics', 'text/calendar;charset=utf-8');
  }
  function calendarHtml() { return c.features.calendar && validSchedule ? `<div class="calendar-actions"><span>Add to calendar</span><a href="${esc(calendarLink())}" target="_blank" rel="noopener noreferrer">Google Calendar</a><button id="download-ics">Download .ics</button></div>` : ''; }
  function videoId() { const id = currentState === 'on-demand' ? c.integrations.youtubeReplayId || c.integrations.youtubeLiveId : c.integrations.youtubeLiveId; return /^[\w-]{11}$/.test(id || '') ? id : ''; }
  function renderVideo(seconds = 0) {
    const id = videoId(); if (!id) return false;
    $('stage').classList.add('has-video');
    $('stage').innerHTML = `<div class="video-frame"><iframe title="${esc(currentState === 'live' ? 'Live webinar' : 'Webinar recording')}" src="https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&rel=0&playsinline=1&start=${Math.max(0, Math.floor(seconds))}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><a class="video-fallback" href="https://www.youtube.com/watch?v=${id}&t=${Math.max(0,Math.floor(seconds))}s" target="_blank" rel="noopener noreferrer">Playback trouble? Watch on YouTube</a>`;
    return true;
  }
  function renderStage() {
    $('stage').classList.remove('has-video');
    if (['live','on-demand'].includes(currentState) && renderVideo()) return;
    let heading, description, body = '', tag = '';
    if (currentState === 'upcoming') {
      heading = 'Join ' + c.speaker.name; description = c.speaker.title;
      body = `<div id="countdown" class="countdown" aria-label="Time until the webinar"><div><strong id="cd-days">00</strong><small>Days</small></div><div><strong id="cd-hours">00</strong><small>Hours</small></div><div><strong id="cd-minutes">00</strong><small>Minutes</small></div><div><strong id="cd-seconds">00</strong><small>Seconds</small></div></div><div class="stage-actions">${action('Register · '+c.event.price, c.integrations.registrationUrl)}</div>${!safeUrl(c.integrations.registrationUrl) ? '<p class="availability">Registration link will be added here.</p>' : ''}${calendarHtml()}`;
    } else if (currentState === 'starting-soon') {
      heading = 'You’re in the right place.'; description = 'The webinar will begin shortly. Settle in, explore the agenda, and get ready to join the conversation.';
      body = '<p class="availability">Waiting for the host to confirm the broadcast. This page updates automatically.</p>';
    } else if (currentState === 'ended') {
      heading = 'Thank you for being part of it.'; description = 'The live session has ended. Your ideas and feedback help shape what comes next.';
      body = `<div class="stage-actions">${action('Share your feedback', c.integrations.surveyUrl)}${action('Download slides', c.resources.presentation.url, {local:true,secondary:true})}</div><p class="availability">The recording is being prepared. Come back to this same URL for the replay.</p>`;
    } else {
      tag = '<span class="placeholder-tag">Video connection pending</span>';
      heading = currentState === 'live' ? 'The conversation is live.' : 'Great ideas, on your schedule.';
      description = currentState === 'live' ? 'The host has marked this session live. The YouTube video connection has not been configured yet.' : 'The event is available on-demand. The recording video connection has not been configured yet.';
      body = '<p class="availability">A YouTube player will appear here when a valid video ID is supplied.</p>';
    }
    $('stage').innerHTML = `<div class="stage-content"><div class="stage-kicker">${esc(c.company.product)} / ${esc(c.event.price)} webinar</div>${tag}<h2>${esc(heading)}</h2><p class="stage-description">${esc(description)}</p>${body}</div>`;
    $('download-ics')?.addEventListener('click', calendarDownload);
    updateCountdown();
  }
  function updateCountdown() {
    if (!$('countdown')) return;
    const remaining = validSchedule ? Math.max(0, Math.ceil((+start - Date.now()) / 1000)) : 0;
    const values = [Math.floor(remaining/86400),Math.floor(remaining%86400/3600),Math.floor(remaining%3600/60),remaining%60];
    ['days','hours','minutes','seconds'].forEach((unit,i) => $('cd-'+unit).textContent = String(values[i]).padStart(2,'0'));
  }
  function speakerHtml() {
    const s = c.speaker, photo = safeUrl(s.photo, true);
    return `${photo ? `<img class="speaker-avatar" src="${esc(photo)}" alt="${esc(s.name)}">` : `<div class="speaker-avatar" aria-label="Speaker initials">${esc(s.initials)}</div><p class="photo-note">Speaker photograph to be added</p>`}<h2>${esc(s.name)}</h2><p class="speaker-title">${esc(s.title)}</p><p>${esc(s.specialty)}</p>${s.bio.map(p=>`<p>${esc(p)}</p>`).join('')}${action('Professional profile', s.professionalUrl, {secondary:true})}`;
  }
  function resourceHtml() {
    return `<h2>Your resource library</h2><p>Useful ideas don’t end with the session.</p>${[c.resources.presentation,...c.resources.documents,...c.resources.links].map((r,i)=>`<div class="resource-card"><span aria-hidden="true">${i===0?'PDF':'LINK'}</span><div>${safeUrl(r.url,true)?`<a href="${esc(safeUrl(r.url,true))}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a>`:`<strong>${esc(r.title)}</strong>`}<small>${esc(r.detail)}${safeUrl(r.url,true)?'':' · Coming soon'}</small></div></div>`).join('')}<p class="info-note">Resources open in a new tab. You can save files from your browser.</p>`;
  }
  function engagementHtml() {
    const e = c.integrations.engagement, qr = safeUrl(e.qrImage,true);
    return `<h2>Be part of the conversation.</h2><p>Ask a question. Share a perspective. Help shape what comes next.</p><div class="qr-box">${qr?`<img src="${esc(qr)}" alt="Scan to open ${esc(e.name)} participation">`:'<div class="qr-placeholder"><span class="qr-glyph" aria-hidden="true">▦</span>Event QR code<br>will appear here</div>'}</div><div class="event-code">${esc(e.name)} event code: <strong>${esc(e.code || 'Pending')}</strong></div>${action('Open '+e.name,e.url,{extra:'style="width:100%"'})}<ol class="instruction-list"><li>Scan the QR code or open ${esc(e.name)} in a new tab.</li><li>Answer live polls and share your perspective.</li><li>Submit questions for the speaker’s Q&amp;A.</li></ol><p class="info-note">Participation takes place on ${esc(e.name)}. Keep this page open to continue watching.</p>`;
  }
  function aboutHtml() { return `<h2>A new way to webinar.</h2>${c.event.description.map(p=>`<p>${esc(p)}</p>`).join('')}<h3>The session, at a glance</h3><p>${esc(duration ?? '—')} minutes · ${esc(c.event.language)} · ${esc(c.event.price)}</p><h3>Agenda</h3><ol class="agenda">${c.agenda.map(a=>`<li><time>${esc(a.time)}</time>${esc(a.title)}</li>`).join('')}</ol>`; }
  function takeawaysHtml() { return `<h2>Ideas to take forward.</h2><p>Revisit the session and put these insights to work.</p><ul class="takeaways">${c.takeaways.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>${c.features.chapters && c.chapters.length ? `<h3>Jump to a chapter</h3>${c.chapters.map(ch=>`<button class="chapter" data-seconds="${Math.max(0,Math.floor(Number(ch.seconds)||0))}" ${videoId()?'':'disabled title="Recording connection pending"'}><time>${Math.floor(ch.seconds/60)}:${String(ch.seconds%60).padStart(2,'0')}</time><span>${esc(ch.title)}</span></button>`).join('')}`:''}`; }
  function tabsForState() { return currentState==='live' ? [['participate','Participate'],['speaker','Speaker'],['resources','Resources']] : currentState==='on-demand' ? [['takeaways','Takeaways'],['speaker','Speaker'],['resources','Resources']] : [['about','Overview'],['speaker','Speaker'],['resources','Resources']]; }
  function renderTab(id, focus = false) {
    activeTab = id;
    document.querySelectorAll('.tab').forEach(t=> {const selected=t.dataset.tab===id;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;});
    const content = $('tab-content'); content.setAttribute('aria-labelledby','tab-'+id);
    content.innerHTML = ({participate:engagementHtml,speaker:speakerHtml,resources:resourceHtml,about:aboutHtml,takeaways:takeawaysHtml}[id])();
    content.scrollTop=0;
    content.querySelectorAll('.chapter').forEach(btn=>btn.addEventListener('click',()=>{if (!window.seekReplay?.(Number(btn.dataset.seconds))) renderVideo(Number(btn.dataset.seconds));showToast('Recording moved to '+btn.innerText.replace(/\s+/g,' '));}));
    guardImages(content); if(focus) $('tab-'+id).focus();
  }
  function guardImages(root) { root.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>{const p=document.createElement('span');p.className='qr-placeholder';p.textContent='Image unavailable — please use the details below.';img.replaceWith(p);},{once:true})); }
  function render() {
    const next = resolveState(); if (next === currentState) return;
    currentState = next; document.body.dataset.state = next;
    $('event-status').textContent=states[next];$('event-status').dataset.state=next;
    renderStage();
    const tabs = tabsForState(); if(!tabs.some(([id])=>id===activeTab)) activeTab=tabs[0][0];
    $('tabs').innerHTML=tabs.map(([id,label])=>`<button id="tab-${id}" class="tab" role="tab" data-tab="${id}" aria-controls="tab-content" aria-selected="false" tabindex="-1">${label}</button>`).join('');
    $('tabs').querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>renderTab(btn.dataset.tab)));
    renderTab(activeTab);
    $('bottom-actions').innerHTML=action('Download slides',c.resources.presentation.url,{local:true,secondary:true})+action('Share feedback',c.integrations.surveyUrl,{secondary:true});
    const replay = next==='on-demand';
    $('session-summary').hidden=!(replay&&c.features.consultation);
    $('session-summary').innerHTML=replay&&c.features.consultation?`<h2>${esc(c.event.consultationTitle)}</h2><p>${esc(c.event.consultationText)}</p>${action('Schedule a complimentary consultation',c.integrations.bookingUrl)}`:'';
    $('notes-panel').hidden=!c.features.notes;
    $('main').classList.toggle('with-consultation',replay&&c.features.consultation);
  }
  function setTheme(theme) {
    document.documentElement.dataset.theme=theme;
    document.documentElement.style.setProperty('--accent',theme==='dark'?c.company.accentDark:c.company.accentLight);
    $('theme-toggle').setAttribute('aria-label',`Switch to ${theme==='dark'?'light':'dark'} mode`);
    $('theme-toggle').setAttribute('aria-pressed',String(theme==='dark'));
  }
  $('company-name').textContent=c.company.name;$('product-name').textContent=c.company.product;
  const companyUrl=safeUrl(c.company.website);if(companyUrl){$('brand').href=companyUrl;$('brand').target='_blank';$('brand').rel='noopener noreferrer';}
  if(safeUrl(c.company.logo,true)){const img=document.createElement('img');img.src=safeUrl(c.company.logo,true);img.alt=c.company.name;$('brand').prepend(img);$('brand').querySelector('.brand-mark').hidden=true;img.addEventListener('error',()=>{img.remove();$('brand').querySelector('.brand-mark').hidden=false;});}
  document.title=`${c.event.title} | ${c.company.product}`;
  $('page-description').setAttribute('content',c.event.subtitle);
  $('event-title').textContent=c.event.title;$('event-subtitle').textContent=c.event.subtitle;
  $('event-meta').textContent=`${duration??'—'} MIN · ${c.event.language.toUpperCase()} · ${c.event.price.toUpperCase()}`;
  if(validSchedule){try{$('date-label').textContent=new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:c.status.timeZone}).format(start);$('time-label').textContent=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZoneName:'short',timeZone:c.status.timeZone}).format(start)+(c.event.tentative?' · Tentative':'');}catch{$('date-label').textContent='Date to be confirmed';$('time-label').textContent='Check the configured timezone';}}else{$('date-label').textContent='Date to be confirmed';}
  if (validSchedule && Intl.DateTimeFormat().resolvedOptions().timeZone !== c.status.timeZone) {
    $('local-time').textContent = 'Your time · ' + new Intl.DateTimeFormat(undefined, {
      month:'short', day:'numeric', hour:'numeric', minute:'2-digit', timeZoneName:'short'
    }).format(start);
  }
  $('share').addEventListener('click', async () => {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({title:c.event.title, url});
      else {
        await navigator.clipboard.writeText(url);
        showToast('Event link copied');
      }
    } catch (error) {
      if (error.name !== 'AbortError') window.prompt('Copy the event link', url);
    }
  });
  $('footer-brand').textContent=`© ${new Date().getFullYear()} ${c.company.name} · ${c.company.product}`;
  if(c.company.support){$('support').textContent='Need help? '+c.company.support;}
  $('sidebar-footer-text').textContent=`Powered by ${c.company.product}`;
  let theme;try{theme=localStorage.getItem('halchemy:theme');}catch{}setTheme(theme==='dark'||theme==='light'?theme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
  $('theme-toggle').addEventListener('click',()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';setTheme(theme);try{localStorage.setItem('halchemy:theme',theme);}catch{}});
  $('demo-controls').hidden=!c.features.demoMode;
  $('demo-state').addEventListener('change',e=>{if(!c.features.demoMode)return;preview=e.target.value;render();});
  $('tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=tabsForState();const i=tabs.findIndex(([id])=>id===activeTab);const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;renderTab(tabs[n][0],true);});
  let canStore = true;
  try{$('notes').value=localStorage.getItem(storageKey)||'';$('notes-status').textContent=$('notes').value?'Saved on this device':'Ready to write';}catch{canStore=false;$('notes-status').textContent='Storage unavailable';$('notes-privacy').textContent='Browser storage is unavailable. Download your notes before leaving.';}
  function saveNotes(){try{localStorage.setItem(storageKey,$('notes').value);canStore=true;$('notes-status').textContent='Saved on this device';}catch{canStore=false;$('notes-status').textContent='Not saved — download a copy';$('notes-privacy').textContent='Browser storage is unavailable or full. Download before leaving.';}}
  $('notes').addEventListener('input',saveNotes);
  $('notes-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('notes').value);showToast('Notes copied to clipboard.');}catch{$('notes').focus();$('notes').select();showToast('Use Ctrl+C or Command+C to copy the selected notes.');}});
  const filename=String(c.event.id).replace(/[^a-z0-9_-]/gi,'-')+'-notes.txt';
  $('notes-download').addEventListener('click',()=>{download(`${c.event.title}\n${c.speaker.name}\n\n${$('notes').value}`,filename,'text/plain;charset=utf-8');showToast('Notes download started.');});
  $('notes-clear').addEventListener('click',()=>{$('clear-dialog').returnValue='cancel';$('clear-dialog').showModal();});
  $('clear-dialog').addEventListener('close',()=>{if($('clear-dialog').returnValue==='clear'){$('notes').value='';try{localStorage.removeItem(storageKey);$('notes-status').textContent='Notes cleared';}catch{$('notes-status').textContent='Storage unavailable';}showToast('Notes cleared.');}});
  window.addEventListener('beforeunload',e=>{if(!canStore&&$('notes').value){e.preventDefault();e.returnValue='';}});
  if (c.status.override === 'auto' && c.features.syncStatus && window.location?.protocol.startsWith('http')) {
    const poll = async () => {
      if (document.hidden) return setTimeout(poll, 30000);
      try {
        const response = await fetch('status.json', {cache:'no-store'});
        if (!response.ok) throw new Error('Status unavailable');
        const update = await response.json();
        if (update.eventId === c.event.id && (typeof update.override === 'string' && Object.hasOwn(states, update.override) || update.override === 'auto')) {
          c.status.override = update.override;
          render();
        }
      } catch {
        if (currentState === 'starting-soon') showToast('Checking for host updates again shortly');
      } finally {
        setTimeout(poll, 30000);
      }
    };
    poll();
  }
  render();setInterval(()=>{render();updateCountdown();},1000);
})();
