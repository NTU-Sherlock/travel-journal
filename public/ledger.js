(function () {
  const { people, toCents, fromCents, allocateEqual, summarize, summarizeFamilies, suggestTransfers, familyShares, parseItemDetails } = globalThis.TripLedgerMath;
  const root = document.getElementById('ledger-root');
  if (!root) return;
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  const number = (amount) => {
    const cents = toCents(Math.abs(amount)) ?? 0;
    return new Intl.NumberFormat('zh-TW', { useGrouping: true, minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(fromCents(cents));
  };
  const money = (amount, currency) => `${amount < 0 ? '−' : ''}${currency === 'TWD' ? 'NT$' : '¥'}${number(amount)}`;
  const balance = (amount) => `${amount > 0 ? '+' : amount < 0 ? '−' : ''}${number(amount)}`;
  const today = () => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone:'Asia/Tokyo', year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(new Date());
    const value = (type) => parts.find((part) => part.type === type)?.value;
    return `${value('year')}-${value('month')}-${value('day')}`;
  };
  let records = [];
  let editing = null;
  let initialized = false;
  let loading = false;

  function page() {
    root.innerHTML = `<section class="ledger-section"><div class="section-wrap ledger-wrap">
      <div class="ledger-heading"><div><div class="section-label">04　／　FOUR FRIENDS, TWO CURRENCIES</div><h2>旅費，兩家一起算。</h2><p>誰先付、幫誰付，都留一筆。兩家分別合併結算，台幣與日圓各自算；四人原始分攤保留。</p></div><span class="ledger-stamp" aria-hidden="true">帳</span></div>
      <div id="ledger-status" class="ledger-status" role="status" aria-live="polite"></div>
      <div id="ledger-summary" class="ledger-summary"></div>
      <div class="ledger-columns"><section class="ledger-paper ledger-entry" aria-labelledby="ledger-form-title">
        <span class="ledger-overline">WRITE IT DOWN　／　記下一筆</span><h3 id="ledger-form-title">新增旅費</h3>
        <form id="ledger-form"><div class="ledger-form-grid">
          <label class="ledger-field"><span>日期</span><input name="expenseDate" type="date" required></label>
          <label class="ledger-field"><span>項目</span><input name="title" type="text" maxlength="80" placeholder="例如：京都飯店訂金" required></label>
          <label class="ledger-field"><span>幣別</span><select name="currency"><option value="TWD">台幣 TWD</option><option value="JPY">日圓 JPY</option></select></label>
          <label class="ledger-field"><span>金額</span><input name="amount" type="number" inputmode="decimal" min="0.01" max="100000000" step="0.01" placeholder="0.00" required></label>
          <label class="ledger-field ledger-field-full"><span>誰先墊付？</span><select name="payer" required><option value="">請選擇旅伴</option>${people.map((name) => `<option value="${name}">${name}</option>`).join('')}</select></label>
        </div><fieldset class="ledger-beneficiaries"><legend>這筆是幫誰付的？</legend><p>勾選要分攤的旅伴；若墊付者也有自己的份，記得把自己勾進來。</p><div class="ledger-person-grid">${people.map((name, index) => `<label><input type="checkbox" name="beneficiary" value="${index}"><span>${name}</span></label>`).join('')}</div></fieldset>
        <fieldset class="ledger-split"><legend>怎麼分這筆？</legend><label><input type="radio" name="splitMode" value="equal" checked> 平均分攤</label><label><input type="radio" name="splitMode" value="custom"> 指定每人金額</label></fieldset>
        <div id="ledger-share-inputs" class="ledger-share-inputs"></div><p id="ledger-share-preview" class="ledger-share-preview">先選金額與受益旅伴，就會看到每人的份額。</p>
        <label class="ledger-field ledger-field-full"><span>備註（可不填）</span><textarea name="note" maxlength="240" rows="2" placeholder="訂單、房型或想提醒大家的事"></textarea></label>
        <div class="ledger-form-actions"><button id="ledger-submit" type="submit">加入帳本 ↗</button><button id="ledger-cancel" type="button" hidden>取消編輯</button></div><p id="ledger-form-status" role="status" aria-live="polite"></p>
        </form></section>
        <section class="ledger-paper ledger-records" aria-labelledby="ledger-records-title"><div class="ledger-records-heading"><div><span class="ledger-overline">THE SHARED NOTEBOOK　／　共同帳本</span><h3 id="ledger-records-title">每一筆，都有來由。</h3></div><button id="ledger-refresh" type="button">更新紀錄 ↻</button></div>
          <div id="ledger-list" class="ledger-list"></div><details id="ledger-removed" class="ledger-removed"><summary>已移除的紀錄</summary><div id="ledger-removed-list"></div></details>
        </section></div>
      <div class="ledger-footnote">✳ 金額可記到小數點後兩位。帳本保留原始分攤值；兩家最後如何進位、付款，由旅伴共同確認。</div>
    </div></section>`;
    form().querySelector('[name=expenseDate]').value = today();
    root.addEventListener('click', onClick);
    form().addEventListener('submit', save);
    form().addEventListener('change', onFormChange);
    form().addEventListener('input', onFormInput);
    document.getElementById('ledger-cancel').addEventListener('click', clearForm);
    document.getElementById('ledger-refresh').addEventListener('click', load);
    initialized = true;
  }

  const form = () => document.getElementById('ledger-form');
  const field = (name) => form().querySelector(`[name="${name}"]`);
  const selected = () => [...form().querySelectorAll('[name=beneficiary]')].map((input) => input.checked);
  const splitMode = () => form().querySelector('[name=splitMode]:checked').value;

  function currentShares() {
    const amount = Number(field('amount').value);
    const beneficiaries = selected();
    if (splitMode() === 'equal') return allocateEqual(amount, beneficiaries);
    return people.map((_, index) => beneficiaries[index] ? Number(form().querySelector(`[name="share-${index}"]`)?.value || 0) : 0);
  }

  function renderShares() {
    const beneficiaries = selected();
    const container = document.getElementById('ledger-share-inputs');
    if (splitMode() === 'custom') {
      const current = people.map((_, index) => form().querySelector(`[name="share-${index}"]`)?.value || '');
      container.innerHTML = people.map((name, index) => beneficiaries[index] ? `<label class="ledger-field"><span>${name} 的份額</span><input name="share-${index}" type="number" inputmode="decimal" min="0.01" step="0.01" value="${escape(current[index])}" placeholder="0.00"></label>` : '').join('');
    } else container.innerHTML = '';
    previewShares();
  }

  function previewShares() {
    const amountCents = toCents(field('amount').value);
    const beneficiaries = selected();
    const preview = document.getElementById('ledger-share-preview');
    if (amountCents === null || amountCents < 1 || !beneficiaries.some(Boolean)) {
      preview.textContent = '先選金額與受益旅伴，就會看到每人的份額。';
      return;
    }
    if (amountCents < beneficiaries.filter(Boolean).length) {
      preview.textContent = '金額不足以讓每位勾選的旅伴至少分攤 0.01。';
      return;
    }
    const shares = currentShares();
    const shareCents = shares.map(toCents);
    if (shareCents.some((share) => share === null)) {
      preview.textContent = '每人的份額最多輸入到小數點後兩位。';
      return;
    }
    const totalCents = shareCents.reduce((sum, share) => sum + share, 0);
    const parts = shares.map((n, index) => beneficiaries[index] ? `${people[index]} ${money(n, field('currency').value)}` : null).filter(Boolean);
    const difference = amountCents - totalCents;
    preview.textContent = `${parts.join(' · ')}${splitMode() === 'custom' && difference ? `　｜　${difference > 0 ? '還差' : '多了'} ${money(fromCents(Math.abs(difference)), field('currency').value)}` : ''}`;
  }

  function onFormChange(event) {
    if (event.target.matches('[name=beneficiary],[name=splitMode]')) renderShares();
    else if (event.target.matches('[name=currency]')) previewShares();
  }

  function onFormInput(event) {
    if (event.target.matches('[name=amount]')) renderShares();
    else if (event.target.matches('[name^=share-]')) previewShares();
  }

  function status(message, error = false) {
    const el = document.getElementById('ledger-status');
    el.textContent = message;
    el.classList.toggle('error', error);
  }

  function formStatus(message, error = false) {
    const el = document.getElementById('ledger-form-status');
    el.textContent = message;
    el.classList.toggle('error', error);
  }

  async function api(method, body) {
    const response = await fetch('/api/expenses', { method, credentials:'same-origin', headers: body ? { 'Content-Type':'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
    let data;
    try { data = await response.json(); }
    catch { throw new Error('網站暫時無法讀取記帳資料'); }
    if (!response.ok) throw new Error(data.error || '記帳資料暫時無法更新');
    if(method!=='GET') window.dispatchEvent(new Event('trip-ledger-changed'));
    return data;
  }

  async function load() {
    if (loading) return;
    loading = true;
    status('正在讀取四人的共同帳本…');
    try {
      records = (await api('GET')).expenses || [];
      render();
      status(`已同步 ${records.filter((record) => !record.deletedAt).length} 筆紀錄。`);
    } catch (error) { status(`${error.message}，請按「更新紀錄」重試。`, true); if(error.message.includes("登入")){const el=document.getElementById("ledger-status"); const link=document.createElement("a");link.href="/signin-with-chatgpt?return_to=%2F%3Fview%3Dledger";link.target="_top";link.textContent=" 使用 ChatGPT 登入";el.appendChild(link);} }
    finally { loading = false; }
  }

  function render() {
    const summaryRoot = document.getElementById('ledger-summary');
    const twd = summarize(records, 'TWD');
    const jpy = summarize(records, 'JPY');
    const tone = (amount) => amount > 0 ? 'credit' : amount < 0 ? 'owing' : '';
    const familyTwd = summarizeFamilies(twd);
    const familyJpy = summarizeFamilies(jpy);
    const transferText = (summary) => {
      const transfers = suggestTransfers(summary);
      return transfers.length ? transfers.map(({from,to,amount}) => `<strong>${from} 付給 ${to}：${money(amount,summary.currency)}</strong>`).join(' · ') : '兩家已平衡';
    };
    const rows = (a,b) => a.people.map((taiwan,index) => {
      const japan = b.people[index];
      return `<details class="ledger-person-row"><summary><strong>${taiwan.name}</strong><em class="${tone(taiwan.net)}">${balance(taiwan.net)}</em><em class="${tone(japan.net)}">${balance(japan.net)}</em></summary><div class="ledger-person-breakdown"><p><b>台幣</b> 已墊 ${money(taiwan.paid,'TWD')} · 應分攤 ${money(taiwan.owed,'TWD')}</p><p><b>日圓</b> 已墊 ${money(japan.paid,'JPY')} · 應分攤 ${money(japan.owed,'JPY')}</p></div></details>`;
    }).join('');
    summaryRoot.innerHTML = `<section class="ledger-summary-card" aria-label="兩家共同帳本">
      <div class="ledger-book-heading"><span class="ledger-overline">TWO FAMILIES ／ TWO CURRENCIES</span><h3>兩家淨額結算</h3><p>Kai＋Mia 與 Noah＋Emma，各自合併付款與分攤。不必夫妻間互相轉帳。</p></div>
      <div class="ledger-totals"><div><span>台幣 TWD</span><strong>${money(twd.total,'TWD')}</strong><small>${twd.count} 筆</small></div><div><span>日圓 JPY</span><strong>${money(jpy.total,'JPY')}</strong><small>${jpy.count} 筆</small></div></div>
      <div class="ledger-settlement"><p>台幣｜${transferText(familyTwd)}</p><p>日圓｜${transferText(familyJpy)}</p></div>
      <div class="ledger-balance-labels"><span>家庭</span><span>台幣餘額</span><span>日圓餘額</span></div>
      <div class="ledger-balance-list">${rows(familyTwd,familyJpy)}</div>
      <p class="ledger-balance-help">已墊付減應分攤。<span class="credit">正數可收回</span>，<span class="owing">負數需支付</span>。不同幣別不互抵。</p>
      <details class="ledger-original-people"><summary>查看四人的原始付款及分攤</summary><div class="ledger-balance-labels"><span>旅伴</span><span>台幣餘額</span><span>日圓餘額</span></div><div class="ledger-balance-list">${rows(twd,jpy)}</div></details>
    </section>`;
    const active = records.filter((record) => !record.deletedAt);
    document.getElementById('ledger-list').innerHTML = active.length ? active.map(card).join('') : '<div class="ledger-empty">帳本還是空白。上方填好第一筆，就會一起出現在這裡。</div>';
    const removed = records.filter((record) => record.deletedAt);
    const removedDetails = document.getElementById('ledger-removed');
    removedDetails.hidden = !removed.length;
    removedDetails.querySelector('summary').textContent = `已移除的紀錄（${removed.length}）`;
    document.getElementById('ledger-removed-list').innerHTML = removed.map((record) => `<div class="ledger-removed-row"><span>${escape(record.title)} · ${money(record.amount, record.currency)}</span><button type="button" data-ledger-restore="${escape(record.id)}">還原</button></div>`).join('');
  }

  function card(record) {
    const families = familyShares(record.shares);
    const labels = ['Mia 家','Noah 家'];
    const parsed = parseItemDetails(record.note,record.shares);
    const amounts = values => values.map(v => `<td>${v ? money(v, record.currency) : '—'}</td>`).join('');
    const table = parsed ? `<div class="ledger-item-details"><table><caption>逐項分帳明細（含稅）</caption><thead><tr><th scope="col">品項</th><th scope="col">Mia 家</th><th scope="col">Noah 家</th></tr></thead><tbody>${parsed.rows.map(row=>`<tr><th scope="row">${escape(row.name)}</th>${amounts(row.amounts)}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">合計</th>${amounts(parsed.totals)}</tr></tfoot></table></div>` : '';
    const note = parsed ? parsed.note : record.note;
    return `<article class="ledger-record"><div class="ledger-record-head"><span><b class="ledger-currency-tag">${record.currency}</b>${escape(record.expenseDate)}　/　${escape(record.payer)} 先付</span><strong>${money(record.amount, record.currency)}</strong></div><h4>${escape(record.title)}</h4><div class="ledger-family-shares">${families.map((value,i)=>`<div><span>${labels[i]}</span><strong>${money(value,record.currency)}</strong></div>`).join('')}</div>${table}${note ? `<p class="ledger-record-note">${escape(note)}</p>` : ''}<div class="ledger-record-actions"><button type="button" data-ledger-edit="${escape(record.id)}">修改</button><button type="button" data-ledger-remove="${escape(record.id)}">移除</button></div></article>`;
  }

  function clearForm() {
    editing = null;
    form().reset();
    field('expenseDate').value = today();
    document.getElementById('ledger-form-title').textContent = '新增旅費';
    document.getElementById('ledger-submit').textContent = '加入帳本 ↗';
    document.getElementById('ledger-cancel').hidden = true;
    formStatus('');
    renderShares();
  }

  function editRecord(id) {
    const record = records.find((row) => row.id === id && !row.deletedAt);
    if (!record) return;
    editing = record;
    field('expenseDate').value = record.expenseDate;
    field('title').value = record.title;
    field('currency').value = record.currency;
    field('amount').value = record.amount;
    field('payer').value = record.payer;
    field('note').value = record.note;
    form().querySelectorAll('[name=beneficiary]').forEach((input, index) => { input.checked = record.shares[index] > 0; });
    form().querySelector('[name=splitMode][value=custom]').checked = true;
    renderShares();
    record.shares.forEach((amount, index) => { const input = form().querySelector(`[name="share-${index}"]`); if (input) input.value = amount; });
    previewShares();
    document.getElementById('ledger-form-title').textContent = '修改這筆旅費';
    document.getElementById('ledger-submit').textContent = '儲存修改 ↗';
    document.getElementById('ledger-cancel').hidden = false;
    formStatus('修改會同步更新四人的共同帳本。');
    document.querySelector('.ledger-entry').scrollIntoView({ behavior:'smooth', block:'start' });
  }

  async function save(event) {
    event.preventDefault();
    const amountCents = toCents(field('amount').value);
    const beneficiaries = selected();
    const shares = currentShares();
    if (amountCents === null || amountCents < 1 || amountCents > 10_000_000_000) return formStatus('請輸入大於 0、最多兩位小數的金額。', true);
    if (!beneficiaries.some(Boolean)) return formStatus('請勾選至少一位「幫誰付」的旅伴。', true);
    if (amountCents < beneficiaries.filter(Boolean).length) return formStatus('金額不足以讓每位勾選的旅伴至少分攤 0.01。', true);
    const shareCents = shares.map(toCents);
    if (shareCents.some((share) => share === null)) return formStatus('每人的份額最多輸入到小數點後兩位。', true);
    if (beneficiaries.some((yes, index) => yes && shareCents[index] < 1)) return formStatus('每位勾選的旅伴都需要分攤至少 0.01。', true);
    if (shareCents.reduce((sum, share) => sum + share, 0) !== amountCents) return formStatus('四人的份額加起來必須等於這筆總額。', true);
    const payload = { expenseDate:field('expenseDate').value, title:field('title').value.trim(), currency:field('currency').value, amount:fromCents(amountCents), payer:field('payer').value, shares:shareCents.map(fromCents), note:field('note').value.trim() };
    if (!payload.title || !payload.payer || !payload.expenseDate) return formStatus('請填好日期、項目和墊付者。', true);
    const submit = document.getElementById('ledger-submit');
    submit.disabled = true;
    formStatus('正在同步紀錄…');
    try {
      await api(editing ? 'PUT' : 'POST', editing ? { ...payload, id:editing.id, expectedUpdatedAt:editing.updatedAt } : payload);
      clearForm();
      await load();
      status('這筆旅費已同步到四人的帳本。');
    } catch (error) { formStatus(error.message, true); }
    finally { submit.disabled = false; }
  }

  async function onClick(event) {
    const edit = event.target.closest('[data-ledger-edit]');
    if (edit) { editRecord(edit.dataset.ledgerEdit); return; }
    const remove = event.target.closest('[data-ledger-remove]');
    if (remove) {
      if (!confirm('要把這筆紀錄從目前帳本移除嗎？之後仍可在「已移除的紀錄」還原。')) return;
      try { await api('DELETE', { id:remove.dataset.ledgerRemove }); await load(); status('紀錄已移除，可從下方還原。'); }
      catch (error) { status(error.message, true); }
      return;
    }
    const restore = event.target.closest('[data-ledger-restore]');
    if (restore) {
      try { await api('PATCH', { id:restore.dataset.ledgerRestore, action:'restore' }); await load(); status('紀錄已還原。'); }
      catch (error) { status(error.message, true); }
    }
  }

  window.ledgerShow = () => { if (!initialized) page(); load(); };
  if (document.getElementById('view-ledger') && !document.getElementById('view-ledger').hidden) window.ledgerShow();
})();
