const micBtn = document.getElementById('micBtn'), textInput = document.getElementById('textInput'), searchBtn = document.getElementById('searchBtn');
const surahSelect = document.getElementById('surahSelect'), qariSelect = document.getElementById('qariSelect'), themeBtn = document.getElementById('themeBtn');
const statusDiv = document.getElementById('status'), resultsContainer = document.getElementById('resultsContainer');

const api = ['https:/', 'api.alquran.cloud', 'v1'].join('/');
const cdn = ['https:/', 'cdn.islamic.network', 'quran', 'audio', '128'].join('/');

if (localStorage.getItem('quranFinderTheme') === 'dark') { document.body.classList.add('dark'); themeBtn.textContent = '☀️ Light'; }
themeBtn.onclick = function() {
  const d = document.body.classList.toggle('dark');
  themeBtn.textContent = d ? '☀️ Light' : '🌙 Dark';
  localStorage.setItem('quranFinderTheme', d ? 'dark' : 'light');
};

fetch(api + '/surah').then(function(r) { return r.json(); }).then(function(d) {
  (d.data || new Array()).forEach(function(s) {
    const opt = document.createElement('option');
    opt.value = s.number;
    opt.textContent = s.number + '. ' + s.englishName + ' (' + s.name + ')';
    surahSelect.appendChild(opt);
  });
});

surahSelect.onchange = async function() {
  const num = surahSelect.value;
  if (!num) return;
  statusDiv.textContent = 'Loading full Surah...';
  resultsContainer.innerHTML = '';
  try {
    const r = await fetch(api + '/surah/' + num + '/editions/quran-uthmani,en.sahih');
    const d = await r.json();
    const arList = d.data[0].ayahs, enList = d.data[1].ayahs, sName = d.data[0].englishName;
    arList.forEach(function(a, i) {
      renderCard({ global: a.number, sName: sName, sNum: Number(num), aNum: a.numberInSurah, total: arList.length, juz: a.juz, page: a.page, ar: a.text, en: enList[i].text });
    });
    statusDiv.textContent = sName + ' — ' + arList.length + ' verses';
  } catch (e) { statusDiv.textContent = 'Error loading Surah.'; }
};
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!SR) { micBtn.disabled = true; }
else {
  const rec = new SR(); rec.lang = 'ar-SA';
  micBtn.onclick = function() { rec.start(); micBtn.classList.add('listening'); micBtn.textContent = '🛑 Listening...'; statusDiv.textContent = 'Recite clearly...'; resultsContainer.innerHTML = ''; };
  rec.onresult = function(e) { const w = e.results[0][0].transcript; textInput.value = w; statusDiv.textContent = 'Heard: "' + w + '"...'; findAyahs(w); };
  rec.onspeechend = function() { rec.stop(); micBtn.classList.remove('listening'); micBtn.textContent = '🎤 Start Listening'; };
  rec.onerror = function() { micBtn.classList.remove('listening'); micBtn.textContent = '🎤 Start Listening'; };
}

searchBtn.onclick = function() { const q = textInput.value.trim(); if (q) { surahSelect.value = ''; statusDiv.textContent = 'Searching...'; resultsContainer.innerHTML = ''; findAyahs(q); } };
textInput.onkeydown = function(e) { if (e.key === 'Enter') searchBtn.click(); };
qariSelect.onchange = function() {
  document.querySelectorAll('.card').forEach(function(c) {
    const a = c.querySelector('audio');
    if (c.dataset.g && a) a.src = cdn + '/' + qariSelect.value + '/' + c.dataset.g + '.mp3';
  });
};

function norm(t) { return t.replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/[ؤئ]/g, 'ء').replace(/ة/g, 'ه').trim(); }
async function qApi(p, ed) { const r = await fetch(api + '/search/' + encodeURIComponent(p) + '/all/' + ed); if (r.status === 404) return new Array(); const d = await r.json(); return (d.data && d.data.matches) || new Array(); }

function renderCard(it) {
  const card = document.createElement('div'); card.className = 'card'; card.dataset.g = it.global;
  const title = it.sName + ' (' + it.sNum + ':' + it.aNum + ')';
  card.innerHTML = '<div class="chead"><div><div class="meta">' + title + '</div><div class="subm">Juz ' + it.juz + ' • Page ' + it.page + '</div></div><button class="nbtn">📋 Copy</button></div><div class="ar" dir="rtl">' + it.ar + '</div><div class="en">' + it.en + '</div><audio controls preload="none" src="' + cdn + '/' + qariSelect.value + '/' + it.global + '.mp3"></audio>';
  card.querySelector('.nbtn').onclick = function() { navigator.clipboard.writeText(title + '\n\n' + it.ar + '\n\n"' + it.en + '"'); this.textContent = '✔️'; };
  resultsContainer.appendChild(card);
}

async function findAyahs(q) {
  const isAr = /[\u0600-\u06FF]/.test(q), cq = isAr ? norm(q) : q.trim().toLowerCase(), ed = isAr ? 'quran-simple-clean' : 'en.sahih';
  let m = await qApi(cq, ed);
  if (!m.length) {
    const w = cq.split(/\s+/).filter(function(x) { return x.length > 2; });
    for (let s = 3; s >= 2 && !m.length; s--) for (let i = 0; i <= w.length - s; i++) { m = await qApi(w.slice(i, i + s).join(' '), ed); if (m.length) break; }
  }
  if (!m.length) { statusDiv.textContent = 'No match found for "' + q + '".'; return; }
  const qw = cq.split(/\s+/);
  m.sort(function(a, b) {
    const sa = qw.filter(function(w) { return (isAr ? norm(a.text) : a.text.toLowerCase()).includes(w); }).length;
    const sb = qw.filter(function(w) { return (isAr ? norm(b.text) : b.text.toLowerCase()).includes(w); }).length;
    return sb - sa;
  });
  resultsContainer.innerHTML = '';
  for (let i = 0; i < Math.min(10, m.length); i++) {
    const r = await fetch(api + '/ayah/' + m[i].surah.number + ':' + m[i].numberInSurah + '/editions/quran-uthmani,en.sahih');
    const d = await r.json();
    renderCard({ global: d.data[0].number, sName: d.data[0].surah.englishName, sNum: d.data[0].surah.number, aNum: d.data[0].numberInSurah, juz: d.data[0].juz, page: d.data[0].page, ar: d.data[0].text, en: d.data[1].text });
  }
  statusDiv.textContent = 'Found ' + m.length + ' matching verse' + (m.length > 1 ? 's' : '') + ':';
}
