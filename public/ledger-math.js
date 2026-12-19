(function () {
  const people = ['Mia', 'Kai', 'Emma', 'Noah'];

  function toCents(value) {
    const raw = String(value);
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(raw)) return null;
    const [whole, fraction = ''] = raw.split('.');
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    return Number.isSafeInteger(cents) ? cents : null;
  }

  const fromCents = (cents) => cents / 100;

  function allocateEqual(amount, selected) {
    const indexes = selected.map((yes, index) => yes ? index : -1).filter((index) => index >= 0);
    const shares = [0, 0, 0, 0];
    const cents = toCents(amount);
    if (cents === null || cents < indexes.length || !indexes.length) return shares;
    const base = Math.floor(cents / indexes.length);
    let remainder = cents % indexes.length;
    for (const index of indexes) shares[index] = fromCents(base + (remainder-- > 0 ? 1 : 0));
    return shares;
  }

  function summarize(records, currency) {
    const rows = people.map((name) => ({ name, paid: 0, owed: 0, net: 0 }));
    let total = 0, count = 0;
    for (const record of records) {
      if (record.deletedAt || record.currency !== currency) continue;
      const payer = people.indexOf(record.payer);
      if (payer < 0 || !Array.isArray(record.shares) || record.shares.length !== 4) continue;
      const amountCents = toCents(record.amount);
      const shareCents = record.shares.map(toCents);
      if (amountCents === null || shareCents.some((share) => share === null)) continue;
      total += amountCents;
      count++;
      rows[payer].paid += amountCents;
      shareCents.forEach((share, index) => { rows[index].owed += share; });
    }
    rows.forEach((row) => { row.net = row.paid - row.owed; });
    rows.forEach((row) => { row.paid = fromCents(row.paid); row.owed = fromCents(row.owed); row.net = fromCents(row.net); });
    return { currency, total: fromCents(total), count, people: rows };
  }

  function summarizeFamilies(summary) {
    const families = [
      { name: 'Kai＋Mia', members: ['Kai','Mia'] },
      { name: 'Noah＋Emma', members: ['Noah','Emma'] },
    ];
    return { ...summary, people: families.map(({name,members}) => {
      const rows = summary.people.filter(row => members.includes(row.name));
      const paid = rows.reduce((sum,row) => sum + toCents(row.paid),0);
      const owed = rows.reduce((sum,row) => sum + toCents(row.owed),0);
      return {name, paid:fromCents(paid), owed:fromCents(owed), net:fromCents(paid-owed)};
    }) };
  }

  function suggestTransfers(summary) {
    const debtors = summary.people.filter((person) => person.net < 0).map((person) => ({ name: person.name, remaining: toCents(-person.net) }));
    const creditors = summary.people.filter((person) => person.net > 0).map((person) => ({ name: person.name, remaining: toCents(person.net) }));
    const transfers = [];
    let d = 0, c = 0;
    while (d < debtors.length && c < creditors.length) {
      const amount = Math.min(debtors[d].remaining, creditors[c].remaining);
      if (amount > 0) transfers.push({ from: debtors[d].name, to: creditors[c].name, amount: fromCents(amount) });
      debtors[d].remaining -= amount;
      creditors[c].remaining -= amount;
      if (debtors[d].remaining === 0) d++;
      if (creditors[c].remaining === 0) c++;
    }
    return transfers;
  }

  function familyShares(shares) {
    if (!Array.isArray(shares) || shares.length !== 4) return [0,0];
    const cents = shares.map(toCents);
    if (cents.some(value => value === null)) return [0,0];
    return [fromCents(cents[0]+cents[1]), fromCents(cents[2]+cents[3])];
  }

  // Explicit structured note rows only. Never infer item amounts from free text.
  function parseItemDetails(note, shares) {
    const match = String(note || '').match(/^明細:([^\n]+)(?:\n([\s\S]*))?$/);
    if (!match) return null;
    const rows = match[1].split(';').map(row => {
      const parts = row.split('|');
      if (parts.length !== 3 || !parts[0].trim()) return null;
      const a = toCents(parts[1]), b = toCents(parts[2]);
      if (a === null || b === null) return null;
      return {name:parts[0].trim(), amounts:[fromCents(a),fromCents(b)]};
    });
    if (!rows.length || rows.some(row => !row)) return null;
    const totals = [0,1].map(i => rows.reduce((sum,row) => sum + toCents(row.amounts[i]),0));
    const expected = familyShares(shares).map(toCents);
    if (totals.some((amount,i) => amount !== expected[i])) return null;
    return {rows, totals:totals.map(fromCents), note:match[2] || ''};
  }

  globalThis.TripLedgerMath = { people, toCents, fromCents, allocateEqual, summarize, summarizeFamilies, suggestTransfers, familyShares, parseItemDetails };
})();
