// Biaya satu paket: harga (dikali tamu jika per tamu) + biaya tambahan.
export function itemCost(pkg, guests) {
  const base = pkg.price_type === 'per_tamu' ? pkg.price * (guests || 0) : pkg.price;
  return base + (pkg.extra_cost || 0);
}

// items: baris scenario_items dengan packages(*, vendors(event_id)).
export function summarize(items, events, mainBudget, reservePct) {
  const rows = events.map((event) => ({ event, subtotal: 0, count: 0 }));
  const payers = { perempuan: 0, 'laki-laki': 0, belum: 0 };
  for (const it of items) {
    const row = rows.find((r) => r.event.id === it.packages.vendors.event_id);
    if (!row) continue;
    const cost = itemCost(it.packages, row.event.guests);
    row.subtotal += cost;
    row.count += 1;
    payers[it.payer] = (payers[it.payer] || 0) + cost;
  }
  const mainSubtotal = rows.filter((r) => r.event.in_main_budget).reduce((s, r) => s + r.subtotal, 0);
  const reserve = Math.round((mainBudget * reservePct) / 100);
  const mainTotal = mainSubtotal + reserve;
  return { rows, payers, mainSubtotal, reserve, mainTotal, remaining: mainBudget - mainTotal, over: mainTotal > mainBudget };
}
