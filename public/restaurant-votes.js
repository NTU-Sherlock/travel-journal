(()=>{
const root=document.getElementById('restaurant-vote-root');if(!root)return;
const rows=[
{id:'uwosei',group:'tonight',name:'うを勢 総本店',kind:'厚切握壽司',score:'3.54',count:653,price:'¥3,000–4,000 起',hours:'12/3 16:30–22:00（LO21:15）',dish:'特上握壽司、穴子、明石鯛（依供應）',why:'傳統手握，魚料厚；熱門可能排隊。',q:'うを勢 総本店 神戸',url:'https://tabelog.com/hyogo/A2801/A280101/28000343/',photo:''},
{id:'ito',group:'tonight',name:'すし食堂 ito',kind:'江戶前／創意壽司',score:'3.47',count:229,price:'¥2,000–3,000 起（評論均消 ¥4,000–5,000）',hours:'12/3 11:30–22:30（LO22:00）',dish:'握壽司、生魚片、トロたく',why:'小份單點、二樓座位，適合四人。',q:'すし食堂 ito 神戸三宮',url:'https://tabelog.com/hyogo/A2801/A280101/28061227/',photo:''},
{id:'nanao',group:'tonight',name:'鮨ななお',kind:'精緻職人壽司',score:'3.54',count:356,price:'¥6,000–8,000（評論均消）',hours:'12/3 17:00–22:30（LO22:00）',dish:'旬魚握壽司、煮穴子、赤醋飯',why:'2026 食べログ Hot Restaurant；旬魚與赤醋飯、江戶前及關西手法，全席禁菸。',q:'鮨ななお 神戸三宮',url:'https://tabelog.com/hyogo/A2801/A280101/28050443/',photo:''},
{id:'yamayoshi',group:'lunch',name:'炭焼あなご やま義',kind:'姬路穴子飯',score:'3.49',count:989,price:'¥2,200–2,900',hours:'12/4 11:00–20:00',dish:'上あなごめし ¥2,500、三味穴子飯 ¥2,900',why:'蒸、炭燒穴子一碗吃到；全席禁菸。',q:'炭焼あなご やま義 姫路',url:'https://tabelog.com/hyogo/A2805/A280501/28034320/',photo:''},
{id:'tamagoya',group:'lunch',name:'たまごや',kind:'雞蛋飯專門',score:'3.47',count:267,price:'¥1,000–2,000',hours:'12/4 11:00–17:00',dish:'卵かけご飯（生蛋拌飯）',why:'姬路城門外，現金、不接受訂位、全席禁菸；若避免生蛋，可選其他餐點。',q:'たまごや 姫路城',url:'https://tabelog.com/hyogo/A2805/A280501/28014985/',photo:''},
{id:'ekisoba',group:'lunch',name:'まねきのえきそば 上り店',kind:'車站名物',score:'3.48',count:496,price:'¥1,000 以下',hours:'12/4 06:00–23:00',dish:'天ぷらえきそば',why:'中華麵＋日式高湯，月台站著吃，適合趕行程，全席禁菸。',q:'まねきのえきそば 姫路駅 上り',url:'https://tabelog.com/hyogo/A2805/A280501/28049150/',photo:''},
{id:'kikusui',group:'lunch',name:'菊水 桜町本店',kind:'明石旬魚職人壽司',score:'3.62',count:116,price:'¥2,000–3,999',hours:'12/4 11:00–14:00',dish:'明石鯛、穴子、午間握壽司',why:'1950年創業，明石當季魚料、全席禁菸。',q:'菊水 桜町本店 明石',url:'https://tabelog.com/hyogo/A2804/A280401/28000669/',photo:''},
{id:'kupu',group:'bbq',name:'焼肉ホルモン こぷ',kind:'三田勢戶牛／百名店',score:'3.62',count:212,price:'¥6,000–8,000 起',hours:'12/4 17:30–23:00',dish:'和牛ハラミ、牛舌、赤身',why:'全席禁菸；非牛主餐、四人座位仍待核實。',q:'焼肉ホルモン こぷ 三宮',url:'https://tabelog.com/hyogo/A2801/A280101/28066225/',photo:''},
{id:'ishida-hanare',group:'bbq',name:'炭焼肉 石田屋 Hanare',kind:'神戶牛／百名店',score:'3.61',count:358,price:'¥6,000–8,000 起，可能更高',hours:'12/4 17:00–22:30',dish:'上ロース、和牛赤身、烤蔬菜',why:'全席禁菸、50席；非牛主餐仍待核實。',q:'炭焼肉 石田屋 Hanare 神戸',url:'https://tabelog.com/hyogo/A2801/A280101/28028299/',photo:''}
];
const groups={
tonight:{date:'12/3 四・晚餐',title:'神戶｜海鮮壽司',brief:'中午已吃神戶牛鐵板燒，今晚換旬魚、單點輕鬆吃，逛完元町回三宮再泡湯。'},
lunch:{date:'12/4 五・午餐',title:'姬路／明石｜地方名物',brief:'上午姬路城、好古園，下午明石海峽大橋與 Outlet。前幾天多次吃拉麵，優先穴子飯或明石海鮮；時間緊才吃車站麵。'},
bbq:{date:'12/4 五・晚餐',title:'神戶｜和牛燒肉候選',brief:'逛完 Outlet 回三宮，想體驗自己烤和牛而非鐵板燒；中午已有神戶牛經驗，不必追高價。非牛餐點、四人席待確認，若大家不想再吃牛就不選。'}
};const fits={
uwosei:'離元町／三宮均近，厚切魚料、單點控制份量；中午已花較高預算，今晚兼顧品質與價格。',
ito:'不必再吃完整高價套餐；可依各人食量點餐，若うを勢排隊超過15分鐘即轉這間。',
nanao:'原本晚餐規劃；想再享受精緻職人壽司才選，價格比另兩間高。',
yamayoshi:'在姬路上午景點結束後直接吃，當地炭燒穴子飯和前幾天的拉麵不同。吃完再往明石。',
tamagoya:'靠城門，若要趕下午車程又想省錢很方便；不吃生蛋就改穴子飯。',
ekisoba:'時間不足時才選，車站月台即可吃，不需繞路；但已吃多次麵，優先在地穴子飯。',
kikusui:'原本13:00明石魚市場行程的午餐選擇；若姬路不先吃，來這裡品嚐明石鯛和穴子。若今晚已吃壽司，姬路穴子飯更有變化。',
kupu:'若四人仍想吃烤肉，與今天料理師鐵板燒不同，回三宮不用額外搭車；不吃牛者需先確認有足夠選項。',
'ishida-hanare':'較多座位，Outlet 回三宮後適合四人坐下；若午間神戶牛已滿足，不必再花相似預算。'
};
const blank=()=>({yes:0,maybe:0,no:0,mine:null});
let totals={},group=null,busy=false,ok=false;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const navigate=q=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(q)+'&travelmode=walking';
const $=id=>document.getElementById(id);
root.innerHTML='<div class="rv-heading"><span class="section-label">FOOD / 四人共識</span><h2>下一餐，大家一起選。</h2><p>先選接下來的一餐，再幫每間店投票。每人每間一票，可以重選。</p></div><div class="rv-meals" id="rv-meals">'+Object.entries(groups).map(([k,v])=>'<button type="button" class="rv-meal" data-meal="'+k+'" aria-pressed="false"><span>'+esc(v.date)+'</span><strong>'+esc(v.title)+'</strong><small>'+rows.filter(r=>r.group===k).length+' 間候選 ・ 查看投票 →</small></button>').join('')+'</div><section id="rv-detail" hidden><div class="rv-context"><b id="rv-context-title"></b><p id="rv-context-text"></p></div><div class="rv-controls"><button type="button" id="rv-refresh">更新票數</button><span id="rv-status" role="status" aria-live="polite"></span></div><div id="rv-list" class="rv-list"></div></section>';
function render(){
if(!group)return;const ranked=rows.filter(r=>r.group===group).sort((a,b)=>{const x=totals[a.id]||blank(),y=totals[b.id]||blank();return x.no-y.no||(y.yes+y.maybe)-(x.yes+x.maybe)||y.yes-x.yes||Number(b.score)-Number(a.score)});
$('rv-list').innerHTML=ranked.map((r,i)=>{const v=totals[r.id]||blank();const n=v.yes+v.maybe+v.no;return '<article class="rv-card"><div class="rv-photo">'+(r.photo?'<a href="'+esc(r.url)+'dtlphotolst/" target="_blank" rel="noopener noreferrer"><img loading="lazy" referrerpolicy="no-referrer" src="'+esc(r.photo)+'" alt="'+esc(r.name)+' 真實餐點照片"></a>':'<a class="rv-photo-link" href="'+esc(r.url)+'dtlphotolst/" target="_blank" rel="noopener noreferrer">查看真實店家照片<br><small>食べログ照片集</small></a>')+'</div><div class="rv-body"><div class="rv-top"><span>'+esc(r.kind)+'</span><b>食べログ '+r.score+' · '+r.count+' 則</b></div><h3>'+esc(r.name)+'</h3><strong>'+esc(r.price)+'</strong><p>'+esc(r.hours)+'</p><p><b>推薦：</b>'+esc(r.dish)+'</p><p><b>大家推薦：</b>'+esc(r.why)+'</p><p class="rv-fit"><b>為什麼適合我們：</b>'+esc(fits[r.id])+'</p><div class="rv-summary">'+(n===0?'尚無投票':(i===0&&v.no===0?'目前共識最高｜':'')+'已投 '+n+'/4 人 · '+v.yes+' 有興趣 · '+v.maybe+' 可考慮 · '+v.no+' 沒興趣')+'</div><div class="rv-buttons">'+[['yes','有興趣'],['maybe','可考慮'],['no','沒興趣']].map(([k,t])=>'<button type="button" data-id="'+r.id+'" data-choice="'+k+'" aria-pressed="'+(v.mine===k)+'" '+(!ok||busy?'disabled':'')+'>'+t+'</button>').join('')+'</div><div class="rv-links"><a href="'+navigate(r.q)+'" target="_blank" rel="noopener noreferrer">Google Maps 導航</a><a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">菜單與來源</a></div></div></article>'}).join('');
}
async function load(vote){if(busy)return;busy=true;render();try{const res=await fetch('/api/restaurant-votes',{method:vote?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:vote?{'Content-Type':'application/json'}:{},body:vote?JSON.stringify(vote):undefined});const data=await res.json();if(!res.ok)throw new Error(data.error||'無法載入票數');totals=data.totals||{};ok=true;$('rv-status').textContent=vote?'投票已儲存，所有旅伴都能看到':'票數已同步 · 只有本人可以修改自己的票';}catch(e){$('rv-status').textContent=e.message;ok=false;}finally{busy=false;render();}}
$('rv-meals').addEventListener('click',e=>{const b=e.target.closest('button[data-meal]');if(!b)return;group=b.dataset.meal;for(const x of $('rv-meals').querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));$('rv-context-title').textContent=groups[group].title;$('rv-context-text').textContent=groups[group].brief;$('rv-detail').hidden=false;render();load();});$('rv-refresh').onclick=()=>load();root.addEventListener('click',e=>{const btn=e.target.closest('button[data-choice]');if(btn&&ok&&!busy)load({id:btn.dataset.id,choice:btn.dataset.choice});});
root.addEventListener('error',e=>{if(e.target.tagName==='IMG'){const a=e.target.parentElement;a.classList.add('rv-photo-link');a.textContent='查看真實店家照片（食べログ）';}},true);window.restaurantVoteShow=()=>{if(group)load()};setInterval(()=>{if(group&&!document.hidden&&root.offsetParent!==null&&!busy)load()},12000);
})();
