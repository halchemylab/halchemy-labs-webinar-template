/* Development-only, dependency-free DOM harness. Not shipped to attendees. */
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
const source = fs.readFileSync(path.join(root,'app.js'),'utf8');
function boot({remote, state='auto', now='2027-01-01T18:00:00Z', edit=()=>{}, storage=new Map(), blocked=false}={}) {
  const ids = new Map(), all = new Set(), downloads=[], clipboard=[], blobs=[], timers=[];
  class Element {
    constructor(tag='div', attrs={}) {this.tagName=tag;this.attrs={...attrs};this.dataset={};this.listeners={};this.children=[];this.value='';this.textContent='';this.hidden=false;this._html='';this.classList={add:()=>{},remove:()=>{},toggle:()=>{}};Object.entries(attrs).forEach(([k,v])=>{if(k.startsWith('data-'))this.dataset[k.slice(5)]=v;});if(attrs.id)ids.set(attrs.id,this);all.add(this);}
    set innerHTML(s){this.children.forEach(el=>{all.delete(el);if(el.attrs.id)ids.delete(el.attrs.id);});this.children=[];this._html=s;const re=/<([\w-]+)\b([^>]*)>/g;let m;while((m=re.exec(s))){const attrs={};for(const a of m[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g))attrs[a[1]]=a[2]??'';const el=new Element(m[1],attrs);this.children.push(el);}}
    get innerHTML(){return this._html;}
    get innerText(){return this.textContent || this._html.replace(/<[^>]*>/g,'');}
    querySelectorAll(selector){return this.children.filter(el=>selector==='button'?el.tagName==='button':selector==='img'?el.tagName==='img':(el.attrs.class||'').split(' ').includes(selector.slice(1)));}
    querySelector(s){return this.querySelectorAll(s)[0]||null;}
    addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
    async fire(type,extra={}){for(const fn of this.listeners[type]||[])await fn({target:this,key:'',preventDefault(){},...extra});}
    setAttribute(k,v){this.attrs[k]=String(v);}getAttribute(k){return this.attrs[k];}
    append(el){this.children.push(el);}prepend(el){this.children.unshift(el);}remove(){}replaceWith(){}
    click(){if(this.tagName==='a')downloads.push({href:this.href,name:this.download});return this.fire('click');}
    focus(){document.activeElement=this;}select(){this.selected=true;}showModal(){this.open=true;}
  }
  for(const m of html.matchAll(/<([\w-]+)[^>]*\bid="([^"]+)"[^>]*>/g))new Element(m[1],{id:m[2]});
  const document={getElementById:id=>ids.get(id),querySelectorAll:s=>[...all].filter(el=>(el.attrs.class||'').split(' ').includes(s.slice(1))),createElement:t=>new Element(t),body:new Element('body'),documentElement:new Element('html')};
  document.documentElement.style={setProperty(){}};
  const realDate=Date;let clock=+new realDate(now);
  class FakeDate extends realDate{constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
  const localStorage={getItem:k=>{if(blocked)throw Error('blocked');return storage.get(k)||null;},setItem:(k,v)=>{if(blocked)throw Error('blocked');storage.set(k,String(v));},removeItem:k=>storage.delete(k)};
  class FakeURL extends URL{static createObjectURL(b){blobs.push(b);return 'blob:test';}static revokeObjectURL(){}}
  const context={window:{addEventListener(){}},document,Date:FakeDate,Intl,URL:FakeURL,URLSearchParams,TextEncoder,Blob,localStorage,navigator:{clipboard:{writeText:async t=>clipboard.push(t)}},location:{href:'https://example.org/repository/'},matchMedia:()=>({matches:false}),setTimeout:()=>0,clearTimeout(){},setInterval:fn=>timers.push(fn)};
  if (remote) {
    context.window.location = {protocol:'https:'};
    context.fetch = async url => ({ok:url === 'status.json', json:async () => remote});
  }
  vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'config.js'),'utf8'),context);
  const config=context.window.EVENT_CONFIG;config.status.override=state;edit(config);vm.runInContext(source,context);
  return {ids,config,document,storage,clipboard,downloads,blobs,tick:time=>{clock=+new realDate(time);timers.forEach(fn=>fn());},$:id=>ids.get(id)};
}
let checks=0;function check(name,fn){return Promise.resolve().then(fn).then(()=>{checks++;console.log('PASS '+name);});}
(async()=>{
 await check('host updates require a matching event, valid state and automatic mode', async () => {
   const eventId = boot().config.event.id;
   const remote = {eventId, override:'live'};
   const active = boot({remote});
   const other = boot({remote:{...remote,eventId:'another-event'}});
   const invalid = boot({remote:{...remote,override:'constructor'}});
   const manual = boot({remote,state:'ended'});
   const disabled = boot({remote,edit:c=>c.features.syncStatus=false});
   await new Promise(resolve=>setImmediate(resolve));
   assert.equal(active.document.body.dataset.state,'live');
   assert.equal(manual.document.body.dataset.state,'ended');
   for (const t of [other, invalid, disabled]) assert.equal(t.document.body.dataset.state,'upcoming');
 });
 await check('share copies the repository URL when native sharing is unavailable', async () => {
   const t = boot();
   await t.$('share').click();
   assert.deepEqual(t.clipboard,['https://example.org/repository/']);
 });
 await check('all five manual states and safe missing integrations',()=>{for(const state of ['upcoming','starting-soon','live','ended','on-demand']){const t=boot({state});assert.equal(t.document.body.dataset.state,state);assert(!t.$('stage').innerHTML.includes('href=""'));assert(!t.$('stage').innerHTML.includes('<iframe'));assert(t.$('bottom-actions').innerHTML.includes('disabled'));assert.equal(t.$('demo-controls').hidden,true);}});
 await check('schedule boundaries and broadcast confirmation',()=>{const t=boot();assert.equal(t.document.body.dataset.state,'upcoming');t.tick('2027-01-10T18:00:00Z');assert.equal(t.document.body.dataset.state,'starting-soon');t.config.status.broadcastConfirmed=true;t.tick('2027-01-10T18:00:01Z');assert.equal(t.document.body.dataset.state,'live');t.tick('2027-01-10T18:30:00Z');assert.equal(t.document.body.dataset.state,'ended');});
 await check('recording confirmation and availability gate',()=>{const t=boot({now:'2027-01-11T00:00:00Z',edit:c=>c.status.replayAvailableAt='2027-01-12T00:00:00Z'});assert.equal(t.document.body.dataset.state,'ended');t.config.status.recordingReady=true;t.tick('2027-01-11T01:00:00Z');assert.equal(t.document.body.dataset.state,'ended');t.tick('2027-01-12T00:00:00Z');assert.equal(t.document.body.dataset.state,'on-demand');});
 await check('manual live override survives scheduled end',()=>assert.equal(boot({state:'live',now:'2028-01-01T00:00:00Z'}).document.body.dataset.state,'live'));
 await check('countdown clamps at zero and ticks',()=>{const t=boot({now:'2027-01-10T17:59:59Z'});assert.equal(t.$('cd-seconds').textContent,'01');t.tick('2027-01-10T18:00:00Z');assert.equal(t.document.body.dataset.state,'starting-soon');const forced=boot({state:'upcoming',now:'2028-01-01T00:00:00Z'});assert.equal(forced.$('cd-days').textContent,'00');assert.equal(forced.$('cd-seconds').textContent,'00');});
 await check('demo controls require configuration',async()=>{const t=boot({edit:c=>c.features.demoMode=true});assert.equal(t.$('demo-controls').hidden,false);t.$('demo-state').value='ended';await t.$('demo-state').fire('change');assert.equal(t.document.body.dataset.state,'ended');const p=boot();p.$('demo-state').value='live';await p.$('demo-state').fire('change');assert.equal(p.document.body.dataset.state,'upcoming');});
 await check('live tab order, clicks, arrow keys and replay removes participation',async()=>{const t=boot({state:'live'});assert.deepEqual(t.$('tabs').querySelectorAll('button').map(b=>b.dataset.tab),['participate','speaker','resources']);await t.$('tab-speaker').fire('click');assert(t.$('tab-content').innerHTML.includes('Henry Pai'));await t.$('tabs').fire('keydown',{key:'ArrowRight'});assert.equal(t.$('tab-resources').getAttribute('aria-selected'),'true');await t.$('tabs').fire('keydown',{key:'Home'});assert.equal(t.$('tab-participate').getAttribute('aria-selected'),'true');const r=boot({state:'on-demand'});assert(!r.$('tabs').innerHTML.includes('Participate'));assert(!r.$('tab-content').innerHTML.includes('Open Slido'));});
 await check('notes save, restore, isolate, copy, download and clear confirmation',async()=>{const t=boot();t.$('notes').value='Private idea\nSecond line';await t.$('notes').fire('input');assert.equal(boot({storage:t.storage}).$('notes').value,'Private idea\nSecond line');assert.equal(boot({storage:t.storage,edit:c=>c.event.id='different-event'}).$('notes').value,'');await t.$('notes-copy').fire('click');assert.equal(t.clipboard[0],'Private idea\nSecond line');await t.$('notes-download').fire('click');assert.equal(t.downloads[0].name,'halchemy-webinar-demo-2027-notes.txt');assert((await t.blobs[0].text()).includes('Private idea\nSecond line'));await t.$('notes-clear').fire('click');assert(t.$('clear-dialog').open);t.$('clear-dialog').returnValue='cancel';await t.$('clear-dialog').fire('close');assert(t.$('notes').value);t.$('clear-dialog').returnValue='clear';await t.$('clear-dialog').fire('close');assert.equal(t.$('notes').value,'');assert.equal(t.storage.has('halchemy:notes:halchemy-webinar-demo-2027'),false);});
 await check('reopening clear dialog resets its previous confirmation',async()=>{const t=boot();t.$('clear-dialog').returnValue='clear';t.$('notes').value='Keep on Escape';await t.$('notes-clear').fire('click');assert.equal(t.$('clear-dialog').returnValue,'cancel');await t.$('clear-dialog').fire('close');assert.equal(t.$('notes').value,'Keep on Escape');});
 await check('blocked storage degrades without exceptions',async()=>{const t=boot({blocked:true});assert.equal(t.$('notes-status').textContent,'Storage unavailable');t.$('notes').value='Keep me';await t.$('notes').fire('input');assert(t.$('notes-status').textContent.includes('Not saved'));});
 await check('light and dark theme preferences persist',async()=>{const t=boot();assert.equal(t.document.documentElement.dataset.theme,'light');await t.$('theme-toggle').fire('click');assert.equal(t.document.documentElement.dataset.theme,'dark');assert.equal(boot({storage:t.storage}).document.documentElement.dataset.theme,'dark');});
 await check('calendar export contains correct UTC dates and CRLF',async()=>{const t=boot();await t.$('download-ics').fire('click');const ics=await t.blobs[0].text();assert(ics.includes('DTSTART:20270110T180000Z\r\n'));assert(ics.includes('DTEND:20270110T183000Z\r\n'));assert(ics.includes('URL:https://example.org/repository/'));assert(ics.endsWith('END:VCALENDAR\r\n'));assert(ics.split('\r\n').every(line=>Buffer.byteLength(line)<=75));});
 await check('video fallback, reused replay ID, separate replay ID and chapter seeks',async()=>{const t=boot({state:'on-demand',edit:c=>c.integrations.youtubeLiveId='abcdefghijk'});assert(t.$('stage').innerHTML.includes('youtube-nocookie.com/embed/abcdefghijk'));assert(t.$('stage').innerHTML.includes('Watch on YouTube'));const chapter=t.$('tab-content').querySelectorAll('.chapter')[1];await chapter.fire('click');assert(t.$('stage').innerHTML.includes('start=180'));assert(boot({state:'on-demand',edit:c=>{c.integrations.youtubeLiveId='abcdefghijk';c.integrations.youtubeReplayId='12345678901';}}).$('stage').innerHTML.includes('embed/12345678901'));});
 await check('unsafe URLs are rejected and event text escaped',()=>{const t=boot({edit:c=>{c.integrations.registrationUrl='javascript:alert(1)';c.event.title='<script>bad</script>';c.resources.presentation.url='/wrong-root.pdf';}});assert(t.$('stage').innerHTML.includes('disabled'));assert(!t.$('stage').innerHTML.includes('javascript:'));assert(t.$('bottom-actions').innerHTML.includes('disabled'));assert.equal(t.$('event-title').textContent,'<script>bad</script>');});
 await check('invalid schedule degrades safely',()=>{const t=boot({edit:c=>c.status.startsAt='invalid'});assert.equal(t.$('date-label').textContent,'Date to be confirmed');assert(!t.$('stage').innerHTML.includes('download-ics'));});
 console.log(`\n${checks} checks passed.`);
})().catch(err=>{console.error(err);process.exitCode=1;});
