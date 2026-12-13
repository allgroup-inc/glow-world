// 元が取れる目安と、たくさん売れたときの利益の目安(2026-12-13。AI点検2回目を反映: 未入力・異常値は計算しない/グラフの点の言い方)
(() => {
  const $ = (id) => document.getElementById(id);
  if (!$('tedomo')) return;
  const yen = (v) => Math.round(v).toLocaleString('ja-JP');
  // 未入力・数字でない・マイナスは null(計算しない)。0 はそのまま 0 として扱う
  // 上限: 金額は1,000万円まで、販売数は10万個まで(それより大きいと入力のまちがいとみなす)。販売数は整数だけ
  const val = (id, max, int) => { const t = String($(id).value).trim(); if (t === '') return null; const v = Number(t); if (!Number.isFinite(v) || v < 0 || v > max) return null; if (int && !Number.isInteger(v)) return null; return v; };
  const feeOf = (n) => (n <= 0 ? 0 : [0, 20000, 35000, 50000, 60000, 70000][Math.min(n, 5)] + Math.max(0, n - 5) * 14000);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };
  function draw(net, pages, fee, units) {
    const svg = $('td-svg'); while (svg.firstChild) svg.removeChild(svg.firstChild);
    const W = 640, H = 300, x0 = 64, y0 = 16, pw = W - x0 - 30, ph = H - y0 - 40, xmax = Math.max(100, Math.ceil(units / 20) * 20);
    const vals = [-fee, pages * net * xmax - fee, pages * net * units - fee];
    let ymax = Math.max(10000, ...vals), ymin = Math.min(-10000, ...vals);
    const pad = (ymax - ymin) * 0.08; ymax += pad; ymin -= pad;
    const X = (x) => x0 + pw * x / xmax, Y = (y) => y0 + ph * (ymax - y) / (ymax - ymin);
    svg.appendChild(el('rect', { x: x0, y: y0, width: pw, height: Math.max(0, Y(0) - y0), fill: 'rgba(46,125,79,.08)' }));
    svg.appendChild(el('rect', { x: x0, y: Y(0), width: pw, height: Math.max(0, y0 + ph - Y(0)), fill: 'rgba(185,80,47,.08)' }));
    for (let x = 0; x <= xmax; x += xmax / 5) {
      svg.appendChild(el('line', { x1: X(x), y1: y0, x2: X(x), y2: y0 + ph, stroke: 'var(--color-border)', 'stroke-width': 1 }));
      svg.appendChild(el('text', { x: X(x), y: y0 + ph + 22, 'font-size': 13, 'text-anchor': 'middle', fill: 'var(--color-muted)' }, x + '個'));
    }
    const step = Math.pow(10, Math.floor(Math.log10(Math.max(1, ymax - ymin)))) / 2;
    for (let y = Math.ceil(ymin / step) * step; y <= ymax; y += step) {
      svg.appendChild(el('text', { x: x0 - 8, y: Y(y) + 4, 'font-size': 12, 'text-anchor': 'end', fill: 'var(--color-muted)' }, (y / 10000).toLocaleString('ja-JP', { maximumFractionDigits: 1 }) + '万'));
    }
    svg.appendChild(el('line', { x1: x0, y1: Y(0), x2: x0 + pw, y2: Y(0), stroke: 'var(--color-navy)', 'stroke-width': 2 }));
    if (net > 0) {
      svg.appendChild(el('line', { x1: X(0), y1: Y(-fee), x2: X(xmax), y2: Y(pages * net * xmax - fee), stroke: 'var(--color-red)', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      const be = fee / (pages * net);
      if (be <= xmax) {
        svg.appendChild(el('circle', { cx: X(be), cy: Y(0), r: 7, fill: 'var(--color-navy)' }));
        svg.appendChild(el('text', { x: be > xmax * 0.5 ? X(be) - 10 : X(be) + 10, y: Y(0) + 22, 'font-size': 14, 'font-weight': 700, 'text-anchor': be > xmax * 0.5 ? 'end' : 'start', fill: 'var(--color-navy)' }, (pages > 1 ? '1ページ約' + Math.ceil(be) + '個(合計' + Math.ceil(fee / net) + '個)' : Math.ceil(be) + '個') + 'で元が取れる'));
      }
      svg.appendChild(el('circle', { cx: X(units), cy: Y(pages * net * units - fee), r: 6, fill: '#fff', stroke: 'var(--color-red)', 'stroke-width': 3 }));
    }
  }
  function update() {
    const price = val('td-price', 1e7), cost = val('td-cost', 1e7), ship = val('td-ship', 1e7), unitsV = val('td-units-num', 1e5, true);
    const pages = Number($('td-pages').value) || 1;
    const missing = [price, cost, ship, unitsV].some((v) => v === null);
    $('td-need').hidden = !missing;
    $('td-out').hidden = missing;
    if (missing) return;
    const units = unitsV;
    const net = price * 0.8 - cost - ship, fee = feeOf(pages);
    $('td-net').textContent = yen(net);
    $('td-fee').textContent = yen(fee);
    $('td-be').textContent = net > 0 ? yen(Math.ceil(fee / net)) : '—';
    $('td-be1').textContent = net > 0 ? yen(Math.ceil(fee / pages / net)) : '—';
    $('td-total').textContent = yen(pages * units);
    const month = pages * net * units - fee;
    $('td-month').textContent = (month > 0 ? '+' : '') + yen(month);
    $('td-year').textContent = (month > 0 ? '+' : '') + yen(month * 12);
    $('tedomo').querySelector('.td-hand').classList.toggle('minus', month < 0);
    $('td-warn').hidden = net > 0;
    $('td-chartwrap').hidden = net <= 0;
    if (net > 0) draw(net, pages, fee, units);
  }
  const DEF = { 'td-price': 4125, 'td-cost': 2000, 'td-ship': 300, 'td-pages': '1', 'td-units': 20, 'td-units-num': 20 };
  ['td-price', 'td-cost', 'td-ship', 'td-pages'].forEach((id) => $(id).addEventListener('input', update));
  $('td-units').addEventListener('input', () => { $('td-units-num').value = $('td-units').value; update(); });
  // つまみは0〜100個が基本。数字の欄に100個より多く入れたときは、つまみの右はしもその数まで広げる
  $('td-units-num').addEventListener('input', () => { const v = val('td-units-num', 1e5, true); if (v !== null) { $('td-units').max = Math.max(100, v); $('td-units').value = v; } update(); });
  $('td-reset').addEventListener('click', () => { $('td-units').max = 100; for (const k in DEF) $(k).value = DEF[k]; update(); });
  update();
})();
