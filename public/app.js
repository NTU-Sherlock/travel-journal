const trip = window.TRIP;
const $ = (id) => document.getElementById(id);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const mapUrl = (query) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
const placeLink = (label, query) => `<a href="${mapUrl(query)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
const photoUrl = (id) => `/api/photos/file?key=${encodeURIComponent(id)}`;

let selected = 0;
let activeView = 'journey';
let memoryDay = null;
let photos = [];
let uploadPoint = null;
let dayEntries = {};
let allEntries = [];
let updatesState = 'loading';
function fieldNote(e){return `<article class="field-note-item"><h5>${esc(e.title)}</h5><p>${esc(e.detail)}</p></article>`;}
function matchingDecision(entry,item,day){
  if(entry.kind!=='discussion'&&entry.kind!=='actual')return false;
  // A confirmed dinner decision belongs with the existing actual dinner, not a second timeline row.
  if(day===1&&entry.title==='錦市場晚餐選擇')return item.title==='鳥貴族晚餐';
  return entry.title.trim()===item.title.trim();
}
function renderEventNotes(item,day){const matched=(dayEntries[day]||[]).filter(e=>matchingDecision(e,item,day));return matched.map(e=>`<div class="event-decision"><span>${e.kind==='discussion'?'選擇與原因':'實際紀錄'}</span><p>${esc(e.detail)}</p></div>`).join('');}
function renderUnmatchedDecisions(day,events){const entries=(dayEntries[day]||[]).filter(e=>e.kind==='actual'&&!events.some(item=>matchingDecision(e,item,day)));if(!entries.length)return '';return `<details class="field-notes-section field-notes-decisions"><summary>旅途現場筆記（${entries.length} 則）</summary><div class="field-notes-body">${entries.map(fieldNote).join('')}</div></details>`;}
function renderPlans(day){const entries=(dayEntries[day]||[]).filter(e=>e.kind==='planned');if(!entries.length)return '';return `<section class="field-notes-section field-notes-plans"><div class="field-notes-heading"><span>NEXT UP</span><h4>接下來的安排</h4></div><div class="field-notes-body">${entries.map(fieldNote).join('')}</div></section>`;}
function renderShopping(){
  const items=new Map();
  for(const entry of allEntries.filter(e=>e.kind==='shopping'))items.set(entry.title.trim(),entry);
  if(!items.size)return '';
  return `<section class="field-notes-section field-notes-shopping"><div class="field-notes-heading"><span>SHOPPING LIST</span><h4>旅程購物清單</h4><p>跨天集中整理，依旅伴與品項更新。</p></div><div class="field-notes-body shopping-grid">${Array.from(items.values()).map(fieldNote).join('')}</div></section>`;
}
function renderUpdatesAccess(day){return updatesState==='unauthenticated'?`<p class="day-time-notes"><a href="/signin-with-chatgpt?return_to=%2F%3Fview%3Djourney%26day%3D${day}" target="_top">以 ChatGPT 登入，查看旅伴專屬更新</a></p>`:'';}
async function loadDayUpdates(){try{const r=await fetch('/api/trip-updates?day=all',{credentials:'same-origin'});if(!r.ok){if(r.status===401){updatesState='unauthenticated';dayEntries={};allEntries=[];renderDay();}return;}const j=await r.json();allEntries=Array.isArray(j.entries)?j.entries:[];dayEntries={};for(const entry of allEntries){(dayEntries[entry.day]??=[]).push(entry);}updatesState='ready';renderDay();}catch{}}


function japanToday() {
  const parts = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
function activeDayIndex() {
  const today = japanToday();
  const dates = trip.days.map((day) => `2037-${day.date.replace('/','-')}`);
  const current = dates.indexOf(today);
  if (current >= 0) return current;
  if (today < dates[0]) return 0;
  return dates.length - 1;
}
function renderTabs() {
  $('day-tabs').innerHTML = trip.days.map((day,i)=>`<button class="day-tab" type="button" id="tab-${i}" role="tab" aria-controls="day-panel" aria-selected="${i===selected}" tabindex="${i===selected?'0':'-1'}" data-index="${i}"><strong>${esc(day.date)}</strong><small>DAY ${i+1} · ${esc(day.label)}</small></button>`).join('');
  $('day-tabs').querySelectorAll('.day-tab').forEach((button)=>button.addEventListener('click',()=>selectDay(Number(button.dataset.index))));
}
function photoCaption(photo) { return photo.event > 0 ? '旅途片刻' : '當日留影'; }
function renderDayPhotos(dayNumber) {
  const list=photos.filter((photo)=>photo.day===dayNumber);
  const thumbs=list.slice(-8).map((photo)=>`<button class="day-photo-thumb" type="button" data-photo-id="${esc(photo.id)}" aria-label="查看${esc(photoCaption(photo))}"><img src="${photoUrl(photo.id)}" alt="${esc(photoCaption(photo))}" loading="lazy"></button>`).join('');
  return `<section class="day-photo-pocket" aria-label="這一天的照片"><div class="day-photo-copy"><span>PHOTO NOTES　／　沿途收藏</span><p>選好日期，隨時把這一天的照片放進來。<br><a href="?view=memories#journal-root" data-view="memories" data-target="journal-root">用旅行代號新增剪影、問 dot</a></p></div><button type="button" class="add-photo day-add-photo" data-upload-day="${dayNumber}" data-upload-event="0">＋ 加入這一天的照片${list.length?` <span>(${list.length})</span>`:''}</button>${list.length?`<div class="day-photo-thumbs">${thumbs}</div>`:''}</section>`;
}
function renderEventTitle(item) {
  const firstPlace=item.places?.[0];
  if (item.mapUrl?.startsWith('https://')) return `<a href="${esc(item.mapUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.title)} ↗</a>`;
  return firstPlace ? placeLink(item.title,firstPlace[1]) : esc(item.title);
}
function renderExtraPlaces(item) {
  return item.places?.length>1 ? `<div class="event-places">沿途找找：${item.places.slice(1).map(([label,query])=>placeLink(label,query)).join('　')}</div>` : '';
}
function renderEventLinks(item) {
  const links=(item.webLinks||[]).filter(([,url])=>url.startsWith('https://'));
  return links.length ? `<div class="event-places">${links.map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`).join('　')}</div>` : '';
}
function renderMealNote(item) {
  if(!item.mealNote) return '';
  const places=(item.mealPlaces||[]).map(([label,query])=>({label,query,index:item.mealNote.indexOf(label)})).filter((place)=>place.index>=0).sort((a,b)=>a.index-b.index||b.label.length-a.label.length);
  let text='', end=0;
  for(const place of places){
    if(place.index<end) continue;
    text+=esc(item.mealNote.slice(end,place.index))+placeLink(place.label,place.query);
    end=place.index+place.label.length;
  }
  text+=esc(item.mealNote.slice(end));
  return `<div class="meal-note"><span class="meal-note-label">吃什麼</span><span>${text}</span></div>`;
}
function renderSpotGuide(item) {
  const guide=trip.guides?.[item.title];
  if(!guide && !item.story) return '';
  const source=guide?.source?.[1]?.startsWith('https://') ? `<a href="${esc(guide.source[1])}" target="_blank" rel="noopener noreferrer">資料來源：${esc(guide.source[0])} ↗</a>` : '';
  return `<details class="spot-guide"><summary><span class="spot-guide-leaf" aria-hidden="true"></span><span>${esc(guide?.hook||'翻開這段的小故事')}</span><span class="spot-guide-toggle" aria-hidden="true">＋</span></summary><div class="spot-guide-body">${item.story?`<p class="spot-guide-intro">${esc(item.story)}</p>`:''}${guide?`<p>${esc(guide.fact)}</p>`:''}${source?`<div class="spot-guide-source">${source}</div>`:''}</div></details>`;
}
function renderTicket(item) {
  const ticket = item.ticket;
  if (!ticket) return '';
  if (ticket.kind === 'boat') {
    return `<details class="trip-ticket" aria-label="保津川遊船票券存檔"><summary>查看保津川遊船票券存檔</summary><div class="trip-ticket-details-body"><p>${esc(ticket.date)} · ${esc(ticket.travellers)} · 原訂 ${esc(ticket.time)}</p><p>預約編號：<code>${esc(ticket.booking)}</code></p><div class="trip-ticket-files"><a href="${esc(ticket.mobilePdf)}" target="_blank" rel="noopener noreferrer">手機版 PDF ↗</a><a href="${esc(ticket.printPdf)}" target="_blank" rel="noopener noreferrer">列印版 PDF ↗</a></div></div></details>`;
  }
  return `<details class="trip-ticket" aria-label="嵐山小火車票券存檔"><summary>查看嵐山小火車票券存檔</summary><div class="trip-ticket-details-body"><p>${esc(ticket.train)} · ${esc(ticket.route)}</p><p>座位：${esc(ticket.seats)}</p><p>預約編號：<code>${esc(ticket.booking)}</code></p><div class="trip-ticket-files"><a href="${esc(ticket.mobilePdf)}" target="_blank" rel="noopener noreferrer">手機版 PDF ↗</a><a href="${esc(ticket.printPdf)}" target="_blank" rel="noopener noreferrer">列印版 PDF ↗</a></div></div></details>`;
}
function renderTimeNotes(day) {
  const notes=day.briefing||day.events.filter((item)=>item.fixed).map((item)=>({time:item.time,text:item.title}));
  if(!notes.length) return '';
  return `<section class="day-time-notes" aria-label="旅程留下的時間點"><div class="time-notes-head"><span>TRIP NOTES　／　旅程筆記</span><h4>這一天記下的時間點</h4></div><ul class="time-note-list">${notes.map((note)=>`<li class="time-note"><span class="time-note-leaf" aria-hidden="true"></span><strong class="time-note-time">${esc(note.time)}</strong><p>${esc(note.text)}${note.deadline?` <strong>${esc(note.deadline)}</strong> ${esc(note.after||'')}`:''}</p></li>`).join('')}</ul></section>`;
}

// Read-only day ledger: same authenticated API as the shared ledger, never a second ledger.
let dailyExpenseRecords=[];
let dailyExpenseState='loading';
let dailyExpenseRequest=0;
const prepaidDayForTitle=(title)=>/五條站/.test(title)?1:/京都站|小火車|保津川遊船/.test(title)?3:/梅田站/.test(title)?4:/卡丁車/.test(title)?5:/三宮站|Ishida 餐費/.test(title)?6:null;
function expenseRowsForDay(records,day,isoDate){
  const active=records.filter(r=>!r.deletedAt);
  return {actual:active.filter(r=>r.expenseDate===isoDate),prepaid:active.filter(r=>r.expenseDate<'2037-11-28'&&prepaidDayForTitle(r.title)===day)};
}
function dayMoney(amount,currency){return (currency==='TWD'?'NT$':'¥')+new Intl.NumberFormat('zh-TW',{maximumFractionDigits:2}).format(amount);}
function expenseGroupTotal(records,currency){return records.filter(r=>r.currency===currency).reduce((sum,r)=>sum+Math.round(Number(r.amount)*100),0)/100;}
function renderExpenseRecord(record,day,prepaid){
  const fam=globalThis.TripLedgerMath?.familyShares(record.shares)||[0,0];
  const payer=['Mia','Kai'].includes(record.payer)?'Mia 家':'Noah 家';
  const linked=photos.filter(p=>Boolean(record.id)&&p.expenseId===record.id);
  const linkedPhotos=linked.slice(0,4).map(p=>'<button type="button" class="day-photo-thumb" data-photo-id="'+esc(p.id)+'" aria-label="查看相關行程照片"><img src="'+photoUrl(p.id)+'" alt="相關行程照片" loading="lazy"></button>').join('');
  const details=globalThis.TripLedgerMath?.parseItemDetails(record.note,record.shares);
  const itemTable=details?'<div class="ledger-item-details"><table><caption>逐項分帳明細（含稅）</caption><thead><tr><th>品項</th><th>Mia 家</th><th>Noah 家</th></tr></thead><tbody>'+details.rows.map(row=>'<tr><th scope="row">'+esc(row.name)+'</th>'+row.amounts.map(v=>'<td>'+esc(v?dayMoney(v,record.currency):'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'';
  const note=details?details.note:record.note;
  return '<article class="day-expense-card"><div class="day-expense-top"><div><small>'+esc(prepaid?'行前預付 · '+record.expenseDate:payer+'先付')+'</small><h5>'+esc(record.title)+'</h5></div><strong>'+esc(dayMoney(record.amount,record.currency))+'</strong></div><div class="day-expense-split"><span>Mia 家 <b>'+esc(dayMoney(fam[0],record.currency))+'</b></span><span>Noah 家 <b>'+esc(dayMoney(fam[1],record.currency))+'</b></span></div>'+itemTable+(note?'<p class="day-expense-note">'+esc(note)+'</p>':'')+(linkedPhotos?'<div class="day-expense-photos"><small>消費照片</small><div>'+linkedPhotos+'</div></div>':'')+(record.id?'<button type="button" class="day-expense-upload" data-upload-day="'+day+'" data-upload-event="0" data-expense-id="'+esc(record.id)+'">＋ 補這筆消費照片</button>':'')+'</article>';
}
function renderDailyExpenses(day){
  const iso='2037-'+trip.days[day-1].date.replace('/','-');
  const head='<section class="day-expenses" aria-label="當日旅費與消費回憶"><div class="day-expense-heading"><div><span>DAILY EXPENSES ／ 消費回憶</span><h4>這一天的旅費</h4><p>與共同帳本即時同步，原幣顯示，依兩家實際分攤。</p></div><a href="?view=ledger" data-view="ledger">查看完整帳本</a></div>';
  if(dailyExpenseState==='loading')return head+'<p class="day-expense-empty" role="status">正在同步帳本…</p></section>';
  if(dailyExpenseState==='unauthenticated')return head+'<p class="day-expense-empty"><a href="/signin-with-chatgpt?return_to=%2F%3Fview%3Djourney%26day%3D'+day+'" target="_top">登入後查看共同旅費</a></p></section>';
  if(dailyExpenseState==='error')return head+'<p class="day-expense-empty" role="status">帳本暫時無法同步。<button type="button" data-refresh-day-expenses>重新讀取</button></p></section>';
  const groups=expenseRowsForDay(dailyExpenseRecords,day,iso);
  const totals=['TWD','JPY'].filter(c=>groups.actual.some(r=>r.currency===c)).map(c=>'<span>'+esc(dayMoney(expenseGroupTotal(groups.actual,c),c))+'</span>').join('');
  return head+'<div class="day-expense-summary"><span>當日入帳 '+groups.actual.length+' 筆</span><div>'+ (totals||'無共同支出紀錄')+'</div></div><div class="day-expense-grid">'+groups.actual.map(r=>renderExpenseRecord(r,day,false)).join('')+'</div>'+(groups.prepaid.length?'<div class="day-expense-prepaid"><h5>行前已預付（不重複計入當日小計）</h5><div class="day-expense-grid">'+groups.prepaid.map(r=>renderExpenseRecord(r,day,true)).join('')+'</div></div>':'')+'<p class="day-expense-footer">如有未登記的費用，請從共同帳本新增。消費與食物照片可加到本日相簿；請避開卡號、退稅碼及私人收據。</p></section>';
}
async function loadDailyExpenses(){
  const request=++dailyExpenseRequest;
  try{
    const r=await fetch('/api/expenses',{credentials:'same-origin',cache:'no-store'});
    if(request!==dailyExpenseRequest)return;
    if(!r.ok){dailyExpenseRecords=[];dailyExpenseState=r.status===401?'unauthenticated':'error';}
    else {const j=await r.json();if(request!==dailyExpenseRequest)return;dailyExpenseRecords=Array.isArray(j.expenses)?j.expenses:[];dailyExpenseState='ready';}
  }catch{if(request!==dailyExpenseRequest)return;dailyExpenseState='error';dailyExpenseRecords=[];}
  const el=$('daily-expenses-root');if(el)el.innerHTML=renderDailyExpenses(selected+1);
}
window.addEventListener('trip-ledger-changed',loadDailyExpenses);
window.addEventListener('focus',()=>{if(activeView==='journey')loadDailyExpenses();});

function renderDay() {
  const day = trip.days[selected];
  const rows = day.events.map((item,index)=>`<div class="timeline-row ${item.fixed?'fixed':''}"><div class="timeline-time">${esc(item.time)}</div><div class="timeline-body"><h4>${renderEventTitle(item)}</h4><p>${esc(item.detail)}</p>${renderTicket(item)}${renderMealNote(item)}${renderExtraPlaces(item)}${renderEventLinks(item)}${renderSpotGuide(item)}</div></div>`).join('');
  const hotel=trip.hotels.find((item)=>day.stay.includes(item.name));
  const stay=hotel ? placeLink(day.stay,hotel.place) : esc(day.stay);
  $('day-panel').setAttribute('aria-labelledby',`tab-${selected}`);
  $('day-panel').innerHTML = `<div class="day-hero"><div class="day-visual"><img src="images/${esc(day.photo)}" alt="${esc(day.photoAlt)}" loading="lazy"><span class="visual-label">${esc(day.visualLabel)}</span></div><div class="day-hero-copy"><div class="day-count">DAY ${String(selected+1).padStart(2,'0')}　/　${esc(day.date)}（${esc(day.weekday)}）　/　${esc(day.region)}</div><h3 class="day-title">${esc(day.title)}</h3><p class="day-teaser">${esc(day.teaser)}</p><div class="day-location">${esc(day.region)}</div></div></div>${renderUpdatesAccess(selected+1)}${renderTimeNotes(day)}<div class="day-content"><div class="timeline-wrap"><div class="content-label">ACTUAL ROUTE　／　走過的路線</div><div class="timeline">${rows}</div></div><aside class="day-side"><div class="side-block"><h4>那晚住哪裡</h4><p>${stay}</p></div><div class="day-actions"><button class="mini-btn" id="copy-day" type="button">複製這天的行程</button></div></aside></div><div class="day-pager" aria-label="切換日期"><button type="button" id="prev-day" ${selected===0?'disabled':''}>← <span>前一天</span></button><span>DAY ${String(selected+1).padStart(2,'0')} / ${String(trip.days.length).padStart(2,'0')}</span><button type="button" id="next-day" ${selected===trip.days.length-1?'disabled':''}><span>後一天</span> →</button></div>${renderDayPhotos(selected+1)}<div id="daily-expenses-root">${renderDailyExpenses(selected+1)}</div>`;
  $('copy-day').addEventListener('click',copyDay);
  $('prev-day').addEventListener('click',()=>changeDayFromPager(selected-1));
  $('next-day').addEventListener('click',()=>changeDayFromPager(selected+1));
}
function changeDayFromPager(index) {
  if (index < 0 || index >= trip.days.length) return;
  selectDay(index);
  $('day-tabs').scrollIntoView({behavior:'smooth',block:'start'});
}
function selectDay(index, focus=false) {
  selected=(index+trip.days.length)%trip.days.length;
  renderTabs();renderDay();loadDayUpdates(selected+1);loadDailyExpenses();
  if(focus) $(`tab-${selected}`).focus();
  const url = new URL(location.href);
  url.searchParams.set('view','journey');
  url.searchParams.set('day',String(selected+1));
  history.replaceState(null,'',url);
}
async function copyDay() {
  const day=trip.days[selected];
  const text=`Day ${selected+1}｜${day.date}（${day.weekday}）${day.region}\n${day.title}\n\n${day.events.map((e)=>`${e.time}  ${e.title}${e.detail?`｜${e.detail}`:''}`).join('\n')}\n\n住宿：${day.stay}`;
  const button=$('copy-day');
  try {await navigator.clipboard.writeText(text);button.textContent='已複製 ✓';setTimeout(()=>button.textContent='複製今日行程',1800)}
  catch {button.textContent='無法複製，請使用瀏覽器分享';setTimeout(()=>button.textContent='複製今日行程',2600)}
}
function showView(view,{updateUrl=true,scroll=true,target=null}={}) {
  if (!['before','journey','memories','food','ledger'].includes(view)) view='journey';
  if(view==='memories'&&activeView!=='memories')memoryDay=activeDayIndex()+1;
  activeView=view;
  document.querySelectorAll('[data-view-panel]').forEach((panel)=>{panel.hidden=panel.dataset.viewPanel!==view});
  document.querySelectorAll('.nav-view,.mobile-dock [data-view]').forEach((button)=>{
    if(button.dataset.view===view) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  if (updateUrl) {
    const url=new URL(location.href);
    url.searchParams.set('view',view);
    if(view==='journey') url.searchParams.set('day',String(selected+1));
    else url.searchParams.delete('day');
    url.hash=target ? `#${target}` : '';
    history.pushState(null,'',url);
  }
  if (scroll) requestAnimationFrame(()=>target ? $(target)?.scrollIntoView({behavior:'smooth',block:'start'}) : window.scrollTo({top:0,behavior:'smooth'}));
  if(view==='memories') {renderMemories();window.tripJournalRefresh?.();}
  if(view==='ledger') window.ledgerShow?.();
  if(view==='journey') loadDailyExpenses();
  if(view==='food') window.restaurantVoteShow?.();
}
function uploadMessage(message, error=false) {
  const status=$('upload-status');
  status.textContent=message;
  status.hidden=false;
  status.classList.toggle('error',error);
  clearTimeout(uploadMessage.timer);
  uploadMessage.timer=setTimeout(()=>{status.hidden=true},5000);
}
async function compressPhoto(file) {
  if(!file.type.startsWith('image/')) throw new Error('請選擇照片檔案');
  const source=URL.createObjectURL(file);
  try {
    const image=new Image();
    image.src=source;
    await image.decode();
    const scale=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    const blob=await new Promise((resolve)=>canvas.toBlob(resolve,'image/jpeg',.84));
    if(!blob) throw new Error('照片處理失敗');
    return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'});
  } catch {
    if(['image/jpeg','image/png','image/webp'].includes(file.type) && file.size<=10*1024*1024) return file;
    throw new Error('這張照片無法讀取，請改用 JPG、PNG 或 WebP');
  } finally {URL.revokeObjectURL(source)}
}
async function uploadFiles(files) {
  if(!uploadPoint) return;
  const point={...uploadPoint}; uploadPoint=null;
  if(files.length>8) uploadMessage('一次最多加入 8 張，已先處理前 8 張。');
  const subset=files.slice(0,8);
  let uploaded=0;
  for(const [index,file] of subset.entries()) {
    try {
      uploadMessage(`正在加入照片 ${index+1} / ${subset.length}…`);
      const compressed=await compressPhoto(file);
      if(compressed.size>10*1024*1024) throw new Error('單張照片須小於 10 MB');
      const form=new FormData();
      form.set('day',String(point.day));
      form.set('event',String(point.event));
      if(point.expenseId)form.set('expenseId',point.expenseId);
      form.set('file',compressed);
      const response=await fetch('/api/photos',{method:'POST',body:form,credentials:'same-origin'});
      const result=await response.json();
      if(!response.ok) throw new Error(result.error||'上傳失敗');
      photos.push(result.photo);
      uploaded++;
    } catch(error) {uploadMessage(`第 ${index+1} 張未加入：${error.message}`,true)}
  }
  if(uploaded) {renderDay();renderMemories();uploadMessage(`已收藏 ${uploaded} 張照片到旅程回憶。`)}
}
async function loadPhotos() {
  try {
    const response=await fetch('/api/photos',{credentials:'same-origin'});
    const result=await response.json();
    if(!response.ok) throw new Error(result.error||'無法讀取照片');
    photos=Array.isArray(result.photos)?result.photos:[];
    renderDay();renderMemories();
  } catch(error) {
    document.querySelector('.memory-status').textContent='照片暫時無法載入';
    $('memory-gallery').innerHTML=`<div class="album-empty"><p>${esc(error.message)}。請稍後重試。</p><button type="button" id="retry-photos" class="button dark-button">重新讀取</button></div>`;
    $('retry-photos').addEventListener('click',loadPhotos);
  }
}
async function deleteOpenPhoto() {
  const dialog=$('photo-dialog');
  const id=dialog.dataset.photoId;
  if(!id || !confirm('這張照片會從四人的相簿中移除，無法復原。確定刪除嗎？')) return;
  const button=$('delete-photo');
  button.disabled=true;
  button.textContent='正在刪除…';
  try {
    const response=await fetch('/api/photos',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id}),credentials:'same-origin'});
    const result=await response.json();
    if(!response.ok) throw new Error(result.error||'刪除失敗');
    photos=photos.filter((item)=>item.id!==id);
    dialog.close();
    delete dialog.dataset.photoId;
    $('dialog-photo').removeAttribute('src');
    renderDay();renderMemories();
    uploadMessage('照片已從旅程相簿移除。');
  } catch(error) {uploadMessage(error.message||'刪除失敗，請稍後重試。',true)}
  finally {button.disabled=false;button.textContent='刪除這張照片'}
}
function renderMemories() {
  const gallery=$('memory-gallery');
  if(memoryDay===null) memoryDay=activeDayIndex()+1;
  const selectedDay=trip.days[memoryDay-1];
  const count=photos.filter(p=>p.day===memoryDay).length;
  document.querySelector('.memory-status').textContent=`全旅程 ${photos.length} 張照片`;
  const tabs=trip.days.map((day,i)=>`<button class="memory-day-tab day-tab" type="button" data-memory-day="${i+1}" aria-pressed="${memoryDay===i+1}"><strong>${esc(day.date)}</strong><small>DAY ${i+1} · ${photos.filter(p=>p.day===i+1).length} 張</small></button>`).join('');
  const cards=photos.filter(p=>p.day===memoryDay).map(photo=>`<figure class="memory-photo"><button type="button" data-photo-id="${esc(photo.id)}" aria-label="查看${esc(photoCaption(photo))}的照片"><img src="${photoUrl(photo.id)}" alt="${esc(photoCaption(photo))}的照片" loading="lazy"></button><figcaption>${esc(photoCaption(photo))}</figcaption></figure>`).join('');
  gallery.innerHTML=`<div class="memory-day-toolbar"><div class="memory-day-strip" aria-label="選擇相簿日期">${tabs}</div><div class="memory-day-heading"><div><span>DAY ${memoryDay} ・ ${esc(selectedDay.date)}（${esc(selectedDay.weekday)}）</span><h3>${esc(selectedDay.label)}</h3><p>${count} 張照片</p></div><button type="button" class="mini-btn" data-upload-day="${memoryDay}" data-upload-event="0">＋ 新增照片</button></div></div>${cards?`<div class="album-grid memory-selected-grid">${cards}</div>`:'<div class="album-empty"><p>這一天還沒有照片，隨時可以加入。</p></div>'}`;
  const active=gallery.querySelector('[aria-pressed="true"]');if(active){const strip=active.parentElement;strip.scrollLeft=Math.max(0,active.offsetLeft-strip.offsetLeft-strip.clientWidth/2+active.clientWidth/2);}
  window.tripJournalSelectDay?.(memoryDay);
}
function handleGlobalClick(event) {
  if(event.target.closest('[data-refresh-day-expenses]')){loadDailyExpenses();return;}
  const dayButton=event.target.closest('[data-memory-day]');
  if(dayButton){memoryDay=Number(dayButton.dataset.memoryDay);renderMemories();return;}
  const photo=event.target.closest('[data-photo-id]');
  if(photo) {
    const item=photos.find((p)=>p.id===photo.dataset.photoId);
    if(!item) return;
    $('dialog-photo').src=photoUrl(item.id);
    $('dialog-photo').alt=`${photoCaption(item)}的照片`;
    $('dialog-caption').textContent=`DAY ${item.day} · ${photoCaption(item)}`;
    $('photo-dialog').dataset.photoId=item.id;
    $('photo-dialog').showModal();
    return;
  }
  const upload=event.target.closest('[data-upload-day]');
  if(upload) {
    uploadPoint={day:Number(upload.dataset.uploadDay),event:Number(upload.dataset.uploadEvent),expenseId:upload.dataset.expenseId||null};
    $('photo-input').click();
    return;
  }
  const nav=event.target.closest('[data-view]');
  if(nav) {
    event.preventDefault();
    if(nav.dataset.today==='true'){selected=activeDayIndex();renderTabs();renderDay();loadDayUpdates(selected+1);}
    showView(nav.dataset.view,{target:nav.dataset.target||null});
  }
}
function init() {
  const params=new URLSearchParams(location.search);
  const dayParam=Number(params.get('day'));
  selected=Number.isInteger(dayParam)&&dayParam>=1&&dayParam<=trip.days.length?dayParam-1:activeDayIndex();
  const memories=$('view-memories');const gallery=$('memory-gallery');const journal=$('journal-root');const stamp=memories.querySelector('.stamp-collection');const intro=memories.querySelector('.memory-intro-layout');
  if(intro){intro.querySelector('h2').textContent='旅行回憶';intro.querySelector('p').textContent='依日期瀏覽照片、旅途剪影。';}
  if(gallery&&journal)journal.before(gallery);
  if(stamp){$('view-before').append(stamp);}
  renderTabs();renderDay();window.renderPrep();renderMemories();loadDayUpdates(selected+1);
  const today=japanToday();
  const first='2037-11-28',last='2037-12-06';
  $('live-day').textContent=today<first?'旅程即將出發 · 先看看行程':today>last?'旅程已收進回憶裡':`日本時間 ${today.slice(5).replace('-','/')} · 旅途中`;
  const initialView=params.get('view')||'journey';
  showView(initialView,{updateUrl:false,scroll:false});
  document.addEventListener('click',handleGlobalClick);
  $('photo-input').addEventListener('change',(event)=>{const files=Array.from(event.target.files||[]);event.target.value='';if(files.length) uploadFiles(files)});
  $('close-photo').addEventListener('click',()=>$('photo-dialog').close());
  $('delete-photo').addEventListener('click',deleteOpenPhoto);
  $('photo-dialog').addEventListener('click',(event)=>{if(event.target===$('photo-dialog')) $('photo-dialog').close()});
  $('day-tabs').addEventListener('keydown',(event)=>{const move={ArrowRight:1,ArrowLeft:-1,ArrowDown:3,ArrowUp:-3}[event.key];if(move){event.preventDefault();selectDay(selected+move,true)}});
  window.addEventListener('popstate',()=>{const p=new URLSearchParams(location.search);const day=Number(p.get('day'));selected=Number.isInteger(day)&&day>=1&&day<=trip.days.length?day-1:activeDayIndex();renderTabs();renderDay();loadDayUpdates(selected+1);showView(p.get('view')||'journey',{updateUrl:false,scroll:false})});
  loadPhotos();
}
init();
