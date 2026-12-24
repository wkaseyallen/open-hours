/* Share: a picture of your place with your eight decisions, a link that opens the same plan, and your film as a video file. Everything is made on this computer. */
(function () {
  'use strict';
  const A = window.OHA, { S, $, fx } = A, R = A.room, PL = window.OHPlaces, T = A.t; if (!R) return;
  const place = () => $('rmP').textContent, LIT = '#f4fbff';
  // 1200 by 630: the size that messages and social media show
  function card() {
    const w = 1200, h = 630, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), st = A.stage, o = R.now || {}; x.fillStyle = '#030507'; x.fillRect(0, 0, w, h);
    if (st) { st.render(0); const a = st.cv.width, b = st.cv.height, wide = a / b > w / h, sw = wide ? b * w / h : a, sh = wide ? b : a * h / w; try { x.drawImage(st.cv, (a - sw) / 2, Math.max(0, (b - sh) * .2), sw, sh, 0, 0, w, h); } catch (e) { /* no picture */ } }
    let g = x.createLinearGradient(0, 0, w * .72, 0); g.addColorStop(0, '#030507e8'); g.addColorStop(1, '#03050700'); x.fillStyle = g; x.fillRect(0, 0, w, h); g = x.createLinearGradient(0, h * .45, 0, h); g.addColorStop(0, '#03050700'); g.addColorStop(.55, '#030507d0'); g.addColorStop(1, '#030507'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const t = (s, X, Y, f, col, al) => { x.font = f; x.fillStyle = col; x.textAlign = al || 'left'; x.fillText(s, X, Y); }, big = $('rmN').textContent, rtl = document.dir === 'rtl';
    t(place(), 60, 92, '600 40px Barlow,sans-serif', '#fff'); t(big, 54, o.date ? 280 : 236, `500 ${o.date ? 220 : 130}px BarlowC,Barlow,sans-serif`, '#ffb020'); x.font = '500 27px Barlow,sans-serif'; { const W = $('rmU').textContent.split(' '); let l = '', y = o.date ? 326 : 288; for (const q of W) { if (x.measureText(l + q).width > 430) { t(l.trim(), 60, y, '500 27px Barlow,sans-serif', '#fff'); l = ''; y += 34; } l += q + ' '; } t(l.trim(), 60, y, '500 27px Barlow,sans-serif', '#fff'); }
    const D = R.DECK.filter(d => !d.us || A.isUS(S.place)), bw = 92, gap = 40, x0 = 60, y0 = 566; D.forEach((d, i) => { const X = x0 + i * (bw + gap), v = R.v[R.DECK.indexOf(d)]; x.strokeStyle = v ? '#fff' : '#ffffff60'; x.lineWidth = 1.5; x.strokeRect(X, y0 - 84, bw, 84); for (let f = 0; f < 3; f++) for (let k = 0; k < 4; k++) { x.fillStyle = v > f ? LIT : '#ffffff18'; x.shadowColor = '#d9f0ff'; x.shadowBlur = v > f ? 10 : 0; x.fillRect(X + 9 + k * 19.5, y0 - 20 - f * 27, 14, 13); } x.shadowBlur = 0; });
    x.fillStyle = '#ffffff50'; x.fillRect(0, y0, w, 1); t('wkaseyallen.github.io/open-hours', 60, 605, '500 22px Barlow,sans-serif', '#c3d0d6'); t(`Open Hours ${A.E.version}`, w - 60, 605, '500 22px Barlow,sans-serif', '#8fa1aa', 'right'); if (rtl) x.textAlign = 'left'; return c;
  }
  const blob = c => new Promise(r => c.toBlob(r, 'image/jpeg', .9)), save = (b, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }, file = e => `Open Hours ${place().replace(/[^\p{L}\p{N} ]/gu, '')}${R.now && R.now.date ? ' ' + R.now.date : ''}.${e}`; A.saveBlob = save;
  let pic = null; R.share = async () => {
    const d = $('shD'); pic = await blob(card()); const im = $('shI'); if (im.src) URL.revokeObjectURL(im.src); im.src = URL.createObjectURL(pic); im.alt = `${place()}: ${$('rmN').textContent} ${$('rmU').textContent}`; $('shL').value = R.link(); $('shS').hidden = !(navigator.canShare && navigator.canShare({ files: [new File([pic], 'a.jpg', { type: 'image/jpeg' })] })); if (!d.open) d.showModal();
  };
  document.addEventListener('click', async e => { const b = e.target.closest('[data-sh]'); if (!b) return; const k = b.dataset.sh; if (k === 'copy') A.copy($('shL').value, b); if (k === 'pic') save(pic, file('jpg')); if (k === 'send') { try { await navigator.share({ title: 'Open Hours', text: `${place()}: ${$('rmN').textContent} ${$('rmU').textContent}`, url: $('shL').value, files: [new File([pic], file('jpg'), { type: 'image/jpeg' })] }); } catch (x) { /* closed */ } } if (k === 'close') $('shD').close(); });
  R.card = card; R.file = file;
})();
