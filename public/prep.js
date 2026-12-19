/* 出發前：每台裝置自己的準備進度。旅行事實仍以 data.js 為準。 */
(() => {
  const tasks = [
    {id:'passport',group:'準備重要旅行文件',icon:'✦',title:'護照準備',detail:'確認護照的到期時間與姓名，並且收進你的重要文件袋中！'},
    {id:'flight',group:'準備重要旅行文件',icon:'✦',title:'航班確認',detail:'存好電子機票與訂位代號，或是下載相應的航空公司 App，隨時確認當日的航班資訊、行李額度。'},
    {id:'outbound-checkin',group:'準備重要旅行文件',icon:'✦',title:'完成去程航班報到',detail:'查看航空公司的報到通知。線上報到後存好登機證，當天依指示辦理托運與文件查驗。'},
    {id:'bookings',group:'準備重要旅行文件',icon:'✦',title:'收齊預約憑證',detail:'把住宿、交通和活動的憑證收進自己的手機，另存一份離線備份。'},
    {id:'insurance',group:'準備重要旅行文件',icon:'✦',title:'安排旅遊保障',detail:'買張旅平險或旅遊不便險保單吧！'},
    {id:'visitjapan',group:'準備重要旅行文件',icon:'✦',title:'找時間填寫日本入境資料',detail:'出發前查看 Visit Japan Web 的最新流程。若要使用，先備妥護照、航班與入境後聯絡地址。',link:['Visit Japan Web','https://www.vjw.digital.go.jp/'],hotel:{name:window.TRIP?.hotels?.[0]?.name||'第一晚住宿',english:'示範行程僅標示住宿區域',address:'請依訂房確認信填寫完整地址',phone:'請依確認信填寫飯店電話'}},
    {id:'license',group:'駕照特別任務',icon:'↗',title:'找到台灣駕照正本',detail:'參加 Street Kart 的駕駛者，確認台灣駕照在有效期內，旅行時隨身攜帶正本。'},
    {id:'translation',group:'駕照特別任務',icon:'↗',title:'取得合格的日文譯本',detail:'提早辦理駕照日文譯本，確認譯本由日本認可的單位製作。與駕照正本一起帶上。',link:['日本警察廳駕駛文件說明','https://www.npa.go.jp/english/bureau/traffic/document/r8_followtherules_en01.pdf']},
    {id:'network',group:'旅途補給',icon:'◌',title:'準備網路',detail:'準備好 eSIM、實體網路卡或漫遊方案。'},
    {id:'cash',group:'旅途補給',icon:'◌',title:'準備一點日圓現金',detail:'準備些日圓現金，預防緊急情況使用！'},
    {id:'cards',group:'旅途補給',icon:'◌',title:'帶一張可以在國外使用的信用卡',detail:'確認信用卡可在海外使用，準備一種備援付款方式，記下遺失時的客服資訊。'},
    {id:'transport',group:'旅途補給',icon:'◌',title:'準備交通卡或在手機上安裝',detail:'準備好交通卡，或是在手機上安裝日本的交通卡喔！'},
    {id:'weather',group:'行李準備',icon:'⌁',title:'準備所需衣物',detail:'若打算在京都與神戶各洗一次衣服，建議帶 4–5 套上衣、內衣與襪子，2–3 件下身，再加保暖層。出發前依天氣預報調整。'},
    {id:'shoes',group:'行李準備',icon:'⌁',title:'選一雙好走的鞋',detail:'挑已經穿習慣的鞋，為京都坡道與城市步行留足舒適度。'},
    {id:'outer',group:'行李準備',icon:'⌁',title:'準備禦寒或防潑水的衣物',detail:'請為保津川遊船與戶外移動準備輕便外層，雨衣、雨鞋或其他需要的物品。'},
    {id:'medicine',group:'行李準備',icon:'⌁',title:'整理個人藥品',detail:'帶足慣用藥、處方或相關資料。必要藥品放隨身包，先確認目的地規定。'},
    {id:'power',group:'行李準備',icon:'⌁',title:'檢查充電隊伍',detail:'手機充電器、線材、轉接頭與行動電源逐一確認。攜帶方式請先查閱航空公司的規定。'},
    {id:'toiletries',group:'行李準備',icon:'⌁',title:'補齊日用小物',detail:'眼鏡或隱形眼鏡、保養用品、衛生用品、折傘等，依個人需求準備。'},
    {id:'luggage',group:'行李準備',icon:'⌁',title:'查一下行李規則',detail:'核對托運與手提額度、液體與禁限物品規定。回程也留一些空間。'},
    {id:'photos',group:'行李準備',icon:'⌁',title:'替回憶留點空間',detail:'清出手機容量、整理相機記憶卡。旅途中的照片就能直接放進「回憶」。'},
    {id:'splitbill',group:'旅途補給',icon:'◌',title:'找好自己的分工定位！',detail:'四人各認領一項。會計掌握花費和分帳，攝影負責拍照，領路人查交通，美食家找餐廳。'},
    {id:'backup',group:'準備重要旅行文件',icon:'✦',title:'替重要文件留備份',detail:'護照、保單與重要預約的影本或電子備份分開存放。敏感文件只分享給需要的人。'},
    {id:'home',group:'行李準備',icon:'⌁',title:'準備出門啦！',detail:'確認門窗、電器、垃圾，以及寵物或植物的照顧安排，出門時就少一件掛心事。'},
    {id:'waiting',group:'行李準備',icon:'⌁',title:'準備候機小包',detail:'隨身包放面紙、筆、少量點心與空水壺。通過安檢後再裝水。'},
  ];
  const night = [
    {id:'checkin',title:'複查航班與報到結果',detail:'查看最新航班資訊，確認大家都保存了報到結果或登機證。'},
    {id:'airport',title:'算好到機場的路',detail:'明早 08:00 在桃園機場出境大廳集合。確認航廈、出門時間與交通備案。'},
    {id:'charge',title:'把電子設備充飽',detail:'手機、相機與行動電源充電。電子票券、地圖與網路方案也先下載。'},
    {id:'alarm',title:'設兩個鬧鐘',detail:'和旅伴互相提醒。睡前再確認護照與隨身包已放在門口。'},
    {id:'weight',title:'行李最後一秤',detail:'對照航空公司額度，收妥液體與易碎物，留出回程空間。'},
  ];
  const checked = [
    {id:'clothes',title:'衣物與保暖層'}, {id:'rain',title:'防風／防潑水外套'},
    {id:'toiletbag',title:'符合托運規定的盥洗用品'}, {id:'spare',title:'備用鞋襪與旅行小物'}
  ];
  const carry = [
    {id:'passport',title:'護照、機票與必要憑證'}, {id:'driver',title:'台灣駕照正本＋日文譯本（駕駛者）'},
    {id:'phone',title:'手機、錢包、現金與卡片'}, {id:'battery',title:'行動電源、充電線與必要藥品'}
  ];
  const departure = [
    {id:'leave',time:'出門前',title:'最後一次口袋檢查',detail:'護照、手機、錢包、駕照與譯本（駕駛者）都在身上。確認航廈和方向。'},
    {id:'meet',time:'08:00',title:'在桃園機場出境大廳集合',detail:'提早查好航廈和報到櫃檯，找一個大家都看得到的地標碰面。'},
    {id:'check',time:'集合後',title:'報到、托運與安檢',detail:'依航空公司與機場現場指示辦理。再確認登機門和登機時間。'},
    {id:'network',time:'候機時',title:'讓日本網路準備好',detail:'確認 eSIM／SIM／漫遊設定。若使用 Visit Japan Web，也檢查入境資料是否填妥、確認畫面能開啟。記得補水、吃點東西。'},
    {id:'board',time:'登機前',title:'準備飛往關西',detail:'再看一次航班動態，依登機證與現場公告前往登機門。'}
  ];
  const storeKey='travel-journal-demo-2037-prep-v1';
  let done={};
  try {done=JSON.parse(localStorage.getItem(storeKey)||'{}')||{}} catch {done={}}
  const e=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const earlyIds=tasks.map(x=>x.id);
  const eveIds=[...night.map(x=>'night-'+x.id),...checked.map(x=>'checked-'+x.id),...carry.map(x=>'carry-'+x.id)];
  const dayIds=departure.map(x=>'day-'+x.id);
  const stampKinds=[
    {id:'maple',label:'楓葉',source:'準備重要旅行文件'},
    {id:'ginkgo',label:'銀杏',source:'駕照特別任務'},
    {id:'oak',label:'櫟葉',source:'旅途補給'},
    {id:'cherry',label:'櫻葉',source:'行李準備'}
  ];
  const stampType=(item,prefix='')=>{
    if(prefix==='night-'||prefix==='checked-'||prefix==='carry-')return 'cherry';
    if(prefix==='day-')return 'maple';
    return ({'準備重要旅行文件':'maple','駕照特別任務':'ginkgo','旅途補給':'oak','行李準備':'cherry'})[item.group]||'maple';
  };
  const stampLeaf=(type)=>`<span class="seal-leaf" aria-hidden="true"></span>`;
  const fmt=(d)=>new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).reduce((a,p)=>(a[p.type]=p.value,a),{});
  const today=()=>{const p=fmt(new Date());return `${p.year}-${p.month}-${p.day}`};
  const dayNum=(s)=>{const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)/86400000};
  const link=(item)=>item.link?`<a class="quest-source" href="${e(item.link[1])}" target="_blank" rel="noopener noreferrer">${e(item.link[0])} ↗</a>`:'';
  const flightInfo=(item)=>{
    if(item.id!=='flight'||!Array.isArray(window.TRIP?.flights))return '';
    const tickets=window.TRIP.flights.map((flight,index)=>`<article class="flight-ticket"><div class="flight-ticket-head"><span>${e(flight.date)} · ${index?'回程':'去程'}</span><strong>${e(flight.name)}</strong></div><div class="flight-ticket-route">${e(flight.route)}</div><div class="flight-ticket-airport">${e(flight.airline)} · ${e(flight.terminal)}</div><p>${e(flight.reminder)}</p></article>`).join('');
    return `<details class="flight-board fold-note" data-note="flight"><summary class="fold-note-summary"><span>FLIGHT NOTES　／　航班資訊</span><span class="fold-note-arrow" aria-hidden="true">＋</span></summary><div class="fold-note-body">${tickets}<div class="flight-board-footer"><p>這是示範行程。實際時間、航廈和行李額度請以電子機票和當日公告為準。</p></div></div></details>`;
  };
  const hotelInfo=(item)=>item.hotel?`<details class="entry-hotel fold-note" data-note="hotel"><summary class="fold-note-summary"><span>11/28 第一晚住宿資訊</span><span class="fold-note-arrow" aria-hidden="true">＋</span></summary><div class="fold-note-body"><span class="entry-hotel-eyebrow">入境資料參考</span><strong>${e(item.hotel.name)}</strong><small>${e(item.hotel.english)}</small><dl><div><dt>地址</dt><dd>${e(item.hotel.address)}</dd></div><div><dt>電話</dt><dd>${e(item.hotel.phone)}</dd></div></dl></div></details>`:'';
  const laundryInfo=(item)=>item.id==='weather'?`<details class="laundry-note fold-note" data-note="laundry"><summary class="fold-note-summary"><span>飯店洗衣小抄</span><span class="fold-note-arrow" aria-hidden="true">＋</span></summary><div class="fold-note-body"><p><strong>京都與神戶</strong>預計各洗一次衣服。訂房時查一下自助洗衣設備和開放時間，也可以先找附近的投幣洗衣店。</p><p><strong>出門前</strong>收進行李箱前，記得留點時間把衣物烘乾。</p></div></details>`:'';
  function quest(item,prefix='') {
    const id=prefix+item.id, yes=!!done[id];
    const type=stampType(item,prefix);
    return `<li class="quest ${yes?'is-done':''}"><div class="quest-row"><span class="quest-text"><strong>${e(item.title)}</strong>${item.detail?`<small>${e(item.detail)}</small>`:''}</span><button class="quest-mark leaf-${type} ${yes?'stamped':''}" type="button" data-quest="${e(id)}" aria-pressed="${yes}" aria-label="${e((yes?'取消':'蓋上')+item.title+'的葉子章')}">${stampLeaf(type)}</button></div>${flightInfo(item)}${hotelInfo(item)}${laundryInfo(item)}${link(item)}</li>`;
  }
  function renderAlbum(){
    const date=today();
    const entries=[...tasks.map(item=>({id:item.id,type:stampType(item)}))];
    if(date>='2037-11-27'){
      for(const [items,prefix] of [[night,'night-'],[checked,'checked-'],[carry,'carry-']]){
        entries.push(...items.map(item=>({id:prefix+item.id,type:stampType(item,prefix)})));
      }
    }
    if(date>='2037-11-28')entries.push(...departure.map(item=>({id:'day-'+item.id,type:stampType(item,'day-')})));
    document.getElementById('stamp-album').innerHTML=stampKinds.map(kind=>{
      const leaves=entries.filter(item=>item.type===kind.id);
      const count=leaves.filter(item=>done[item.id]).length;
      return `<article class="album-card leaf-${kind.id} ${count?'has-stamp':'is-empty'}"><span class="album-seal" aria-hidden="true">${stampLeaf(kind.id)}<span class="album-seal-word">KANSAI · 2037</span></span><div class="album-copy"><strong>${e(kind.label)}</strong><span>${e(kind.source)}</span><small>${count} / ${leaves.length} 枚已收集</small></div></article>`;
    }).join('');
  }
  function renderProgress() {
    const date=today();
    const available=[...earlyIds,...(date>='2037-11-27'?eveIds:[]),...(date>='2037-11-28'?dayIds:[])];
    const count=available.filter(id=>done[id]).length,total=available.length;
    const bar=document.getElementById('prep-progress-fill');
    bar.style.width=`${Math.round(count/total*100)}%`;
    document.getElementById('prep-progress-text').textContent=`${count} / ${total} 項任務完成`;
    const left=dayNum('2037-11-28')-dayNum(date);
    document.getElementById('prep-countdown').textContent=left>0?`距離出發還有 ${left} 天`:left===0?'今天，出發！':'旅程已經展開';
  }
  function renderLists() {
    const order=['準備重要旅行文件','駕照特別任務','旅途補給','行李準備'];
    const groups=document.getElementById('prep-groups');
    const previous=[...groups.querySelectorAll('.quest-group')];
    const open=previous.length?previous.map(group=>group.open):[true,false,false,false];
    const openNotes=new Set([...groups.querySelectorAll('.fold-note[open]')].map(note=>note.dataset.note));
    groups.innerHTML=order.map((group,i)=>{const list=tasks.filter(t=>t.group===group),count=list.filter(t=>done[t.id]).length;return `<details class="quest-group" ${open[i]?'open':''}><summary><span class="group-index">0${i+1}</span><span><strong>${e(group)}</strong><small>${count} / ${list.length} 完成</small></span><span class="group-arrow">＋</span></summary><ul>${list.map(t=>quest(t)).join('')}</ul></details>`}).join('');
    for(const note of groups.querySelectorAll('.fold-note'))note.open=openNotes.has(note.dataset.note);
    document.getElementById('night-routine').innerHTML=night.map(t=>quest(t,'night-')).join('');
    document.getElementById('checked-list').innerHTML=checked.map(t=>quest(t,'checked-')).join('');
    document.getElementById('carry-list').innerHTML=carry.map(t=>quest(t,'carry-')).join('');
    document.getElementById('departure-list').innerHTML=departure.map(t=>`<li class="departure-stop"><span class="stop-time">${e(t.time)}</span><div><h3>${e(t.title)}</h3><p>${e(t.detail)}</p><button class="quest-mark leaf-maple ${done['day-'+t.id]?'stamped':''}" type="button" data-quest="day-${e(t.id)}" aria-pressed="${!!done['day-'+t.id]}" aria-label="${e((done['day-'+t.id]?'取消':'蓋上')+t.title+'的楓葉章')}">${stampLeaf('maple')}</button></div></li>`).join('');
  }
  function setFutureChapters(date) {
    const eve=document.getElementById('departure-eve');
    const day=document.getElementById('departure-day');
    eve.open=date==='2037-11-27';
    day.open=date==='2037-11-28';
    document.getElementById('eve-status').textContent=date<'2037-11-27'?'11/27了嗎？打開這裡看前一日的準備工作！':date==='2037-11-27'?'今天的任務':'可回顧';
    document.getElementById('day-status').textContent=date<='2037-11-28'?'正在前往機場的路上嗎？打開這裡看現在要注意什麼！':'打開這裡回顧前往機場的提醒！';
  }
  function render(){renderProgress();renderAlbum();renderLists()}
  let lastDate=today();
  window.renderPrep=()=>{render();setFutureChapters(lastDate)};
  document.addEventListener('visibilitychange',()=>{
    const date=today();
    if(document.visibilityState==='visible'&&date!==lastDate){lastDate=date;render();setFutureChapters(date)}
  });
  document.addEventListener('click',ev=>{const button=ev.target.closest('[data-quest]');if(!button)return;const id=button.dataset.quest;done[id]=!done[id];try{localStorage.setItem(storeKey,JSON.stringify(done))}catch{}render()});
})();
