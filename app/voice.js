/* Voice: a microphone in the line you can type into, and a voice that reads the answer and the headline. Off until you press. Where the browser cannot do it, nothing appears. */
(function () {
  'use strict';
  const A = window.OHA, form = document.getElementById('ask'), field = document.getElementById('askI'), out = document.getElementById('askO'); if (!A || !form || !field) return;
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition, syn = window.speechSynthesis || null, SVG = p => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`; let on = false, voice = null, rec = null, live = false, last = '', t0 = 0;
  try { on = localStorage.getItem('openhours.voice') === '1'; } catch (e) { /* optional */ }

  // ---- which voice: a natural British woman first, then a natural English-speaking woman. No robot voices: then it stays silent ----------------------------
  const BAD = /espeak|compact|eloquence|novelty|whisper|zarvox|trinoids|festival|mbrola|pico/i, MAN = /\b(ryan|thomas|george|daniel|oliver|arthur|noah|alfie|elliot|ethan|guy|davis|tony|jason|andrew|brian|christopher|eric|roger|steffan|william|liam|male)\b/i;
  const GB = [/sonia/i, /libby/i, /maisie/i, /(abbi|bella|hollie|olivia).*natural/i, /natural/i, /serena/i, /google uk english female/i, /kate/i, /stephanie/i, /martha/i, /hazel/i, /susan/i], EN = [/(ava|emma|jenny|aria|michelle|natasha|clara|emily|molly|leah).*natural/i, /natural/i, /samantha|karen|moira|tessa|fiona/i, /google us english/i];
  function choose() { if (!syn) return null; let L = []; try { L = syn.getVoices() || []; } catch (e) { return null; } L = L.filter(v => v && /^en[-_]?/i.test(v.lang || '') && !BAD.test(v.name) && (!MAN.test(v.name) || /female/i.test(v.name))); const uk = L.filter(v => /^en[-_](gb|uk)/i.test(v.lang)); for (const [S, R] of [[uk, GB], [L, EN]]) for (const r of R) { const v = S.find(q => r.test(q.name)); if (v) return v; } return null; }
  const can = () => !!(voice || (voice = choose())) && typeof window.SpeechSynthesisUtterance === 'function';
  const words = t => String(t).replace(/<[^>]*>/g, ' ').replace(/\s*·\s*/g, '. ').replace(/(\d+)-hour/g, '$1 hour').replace(/\$(\d[\d,.]*) (million|billion|trillion)/g, '$1 $2 dollars').replace(/\$(\d[\d,]*(\.\d+)?)/g, '$1 dollars').replace(/−(?=\d)/g, 'minus ').replace(/[–—→]/g, ', ').replace(/\bCO2\b/g, 'C O 2').replace(/\s+/g, ' ').trim();
  // says a text aloud. Long texts go in sentences, because some browsers stop after a quarter of a minute. An empty text stops the voice
  function speak(t) { try { if (!syn) return false; syn.cancel(); t = words(t || ''); if (!t || !can()) return false; const L = t.match(/[^.!?]+[.!?]*\s*/g) || [t], B = []; for (const s of L) { if (B.length && (B[B.length - 1] + s).length < 180) B[B.length - 1] += s; else B.push(s); } for (const s of B) { const u = new SpeechSynthesisUtterance(s.trim()); u.voice = voice; u.lang = voice.lang; u.rate = .98; syn.speak(u); } return true; } catch (e) { return false; } }
  A.speak = speak; Object.defineProperty(A, 'canSpeak', { get: () => { try { return can(); } catch (e) { return false; } } });

  // ---- the two buttons -------------------------------------------------------------------------------------------------------------------------------------
  const make = (id, svg, title) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'vb'; b.innerHTML = svg; b.title = title; b.setAttribute('aria-label', title); b.setAttribute('aria-pressed', 'false'); form.append(b); return b; }, size = () => { form.dataset.vb = form.querySelectorAll('.vb').length; };
  let mic = null, ear = null; const say = t => { if (A.said) A.said(t); };
  if (Rec) {
    mic = make('askM', SVG('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'), 'Speak. Your browser may send the sound to its maker to turn it into words'); size();
    const end = () => { live = false; mic.setAttribute('aria-pressed', 'false'); field.placeholder = field.dataset.ph || field.placeholder; };
    mic.addEventListener('click', () => {
      if (live) { try { rec.stop(); } catch (e) { end(); } return; } try { if (syn) syn.cancel(); rec = new Rec(); rec.lang = 'en-US'; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false; } catch (e) { mic.remove(); size(); return; } let done = '';
      rec.onresult = e => { let t = '', fin = false; for (let i = 0; i < e.results.length; i++) { t += e.results[i][0].transcript; fin = fin || e.results[i].isFinal; } field.value = t.replace(/\s+/g, ' ').replace(/[.!]\s*$/, '').trim(); if (fin) done = field.value; };
      rec.onerror = e => { const k = e && e.error; end(); if (k === 'not-allowed' || k === 'service-not-allowed') say('The microphone is blocked. Allow it in the browser, or type.'); else if (k === 'network') say('Turning speech into words needs the internet here. You can type instead.'); else if (k === 'no-speech') say('I heard nothing. Press and try again.'); };
      rec.onend = () => { end(); if (!done) return; field.value = done; if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); };
      try { field.dataset.ph = field.dataset.ph || field.placeholder; field.value = ''; field.placeholder = 'Listening. Say a town, a job or a what-if'; rec.start(); live = true; mic.setAttribute('aria-pressed', 'true'); } catch (e) { end(); }
    });
  }
  function toggle() { if (ear) { ear.setAttribute('aria-pressed', on); ear.title = on ? 'Reading aloud. Press to stop' : 'Read it to me'; ear.setAttribute('aria-label', ear.title); } }
  function offer() { if (ear || !can()) return; ear = make('askR', SVG('<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.500a8 8 0 0 1 0 11"/>'), 'Read it to me'); size(); toggle(); ear.addEventListener('click', () => { on = !on; try { localStorage.setItem('openhours.voice', on ? '1' : '0'); } catch (e) { /* optional */ } toggle(); if (on) { last = ''; page(0); } else speak(''); }); }
  try { offer(); if (syn && syn.addEventListener) syn.addEventListener('voiceschanged', () => { voice = choose() || voice; offer(); }); } catch (e) { /* no voice here */ }

  // ---- when it reads: the answer under the line, and the headline of a page that has just opened ---------------------------------------------------------------
  const busy = () => !on || !can() || document.hidden || document.body.classList.contains('touring') || document.body.classList.contains('hi'), WAIT = /working out|running the model|thinking|asking|…$/i;
  const headline = () => { const s = document.querySelector('main > section:not([hidden])'); if (!s) return ''; if (A.view === 'core') { const q = ['kPlace', 'kBig', 'kUnit'].map(i => (document.getElementById(i) || {}).textContent || ''); return q.join(' ').trim(); } const h = s.querySelector('#yH, h2, h1'); return h ? h.innerText || h.textContent : ''; };
  let turn = 0; function page(wait) { const me = ++turn; let was = '', n = 0; const look = () => { if (me !== turn || busy()) return; const t = headline().trim(); n++; if ((!t || t !== was || WAIT.test(t)) && n < 24) { was = t; return setTimeout(look, 350); } if (Date.now() - t0 < 2500 || !t || t === last || WAIT.test(t)) return; last = t; speak(t); }; setTimeout(look, wait == null ? 700 : wait); }
  addEventListener('hashchange', () => { if (on) page(); });
  if (window.MutationObserver && out) new MutationObserver(() => { const t = out.textContent.trim(); if (!t || busy() || WAIT.test(t) || /microphone|I heard nothing/.test(t)) return; t0 = Date.now(); speak(t); }).observe(out, { childList: true, characterData: true, subtree: true });
  addEventListener('keydown', e => { if (e.key === 'Escape' && syn && syn.speaking) syn.cancel(); });
})();
