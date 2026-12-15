const micBtn = document.getElementById('micBtn');
const textInput = document.getElementById('textInput');
const searchBtn = document.getElementById('searchBtn');
const qariSelect = document.getElementById('qariSelect');
const themeBtn = document.getElementById('themeBtn');
const statusDiv = document.getElementById('status');
const resultsContainer = document.getElementById('resultsContainer');

const apiBase = ['https:/', 'api.alquran.cloud', 'v1'].join('/');
const audioCdn = ['https:/', 'cdn.islamic.network', 'quran', 'audio', '128'].join('/');

// Dark mode initialization & toggle
if (localStorage.getItem('quranFinderTheme') === 'dark') {
  document.body.classList.add('dark');
  themeBtn.textContent = '☀️ Light';
}

themeBtn.addEventListener('click', () => {
  const isDark = document.body.classList.toggle('dark');
  themeBtn.textContent = isDark ? '☀️ Light' : '🌙 Dark';
  localStorage.setItem('quranFinderTheme', isDark ? 'dark' : 'light');
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
  statusDiv.textContent = "Voice search unavailable in this browser — use the text search bar above.";
  micBtn.disabled = true;
} else {
  const recognition = new SpeechRecognition();
  recognition.lang = 'ar-SA';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  micBtn.addEventListener('click', () => {
    recognition.start();
    micBtn.classList.add('listening');
    micBtn.textContent = '🛑 Listening...';
    statusDiv.textContent = 'Recite clearly into your phone mic...';
    resultsContainer.innerHTML = '';
  });

  recognition.onresult = async (event) => {
    const spokenWords = event.results[0][0].transcript;
    textInput.value = spokenWords;
    statusDiv.textContent = `Heard: "${spokenWords}" — Searching...`;
    await findAyahs(spokenWords);
  };

  recognition.onspeechend = () => {
    recognition.stop();
    resetButton();
  };

  recognition.onerror = (event) => {
    statusDiv.textContent = `Error: ${event.error}. Make sure Chrome has microphone permission.`;
    resetButton();
  };
}

function resetButton() {
  micBtn.classList.remove('listening');
  micBtn.textContent = '🎤 Start Listening';
}

searchBtn.addEventListener('click', () => {
  const query = textInput.value.trim();
  if (query) {
    statusDiv.textContent = `Searching for "${query}"...`;
    resultsContainer.innerHTML = '';
    findAyahs(query);
  }
});

textInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchBtn.click();
});

qariSelect.addEventListener('change', () => {
  const selectedQari = qariSelect.value;
  document.querySelectorAll('.result-card').forEach((card) => {
    const globalAyah = card.dataset.globalAyah;
    const audioEl = card.querySelector('audio');
    if (globalAyah && audioEl) {
      audioEl.src = `${audioCdn}/${selectedQari}/${globalAyah}.mp3`;
    }
  });
});

function normalizeArabic(text) {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'ء')
    .replace(/ئ/g, 'ء')
    .replace(/ة/g, 'ه')
    .trim();
}

function scoreMatch(verseText, queryWords, isArabic) {
  const cleanVerse = isArabic ? normalizeArabic(verseText) : verseText.toLowerCase();
  let score = 0;
  queryWords.forEach((word) => {
    if (cleanVerse.includes(word)) score += 1;
  });
  return score;
}

async function queryApi(searchPhrase, edition) {
  const searchUrl = `${apiBase}/search/${encodeURIComponent(searchPhrase)}/all/${edition}`;
  const response = await fetch(searchUrl);
  if (response.status === 404) return [];
  const data = await response.json();
  return (data.code === 200 && data.data && data.data.matches) ? data.data.matches : [];
}

async function fetchAyahDetails(reference) {
  const url = `${apiBase}/ayah/${reference}/editions/quran-simple-clean,en.sahih`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.code === 200 && data.data && data.data.length === 2) {
    const ar = data.data[0];
    const en = data.data[1];
    return {
      globalNumber: ar.number,
      surahName: ar.surah.englishName,
      surahNum: ar.surah.number,
      ayahNum: ar.numberInSurah,
      totalAyahs: ar.surah.numberOfAyahs,
      juz: ar.juz,
      page: ar.page,
      arabic: ar.text,
      english: en.text
    };
  }
  return null;
}

function renderCardContent(card, item) {
  const selectedQari = qariSelect.value;
  card.dataset.globalAyah = item.globalNumber;
  card.dataset.surahNum = item.surahNum;
  card.dataset.ayahNum = item.ayahNum;
  card.dataset.totalAyahs = item.totalAyahs;

  const title = `${item.surahName} (${item.surahNum}:${item.ayahNum})`;

  card.innerHTML = `
    <div class="card-header">
      <div>
        <div class="surah-meta">${title}</div>
        <div class="sub-meta">Juz ${item.juz} • Page ${item.page}</div>
      </div>
      <div class="nav-btns">
        <button class="nav-btn copy-btn">📋 Copy</button>
        <button class="nav-btn prev-btn" ${item.ayahNum <= 1 ? 'disabled' : ''}>← Prev</button>
        <button class="nav-btn next-btn" ${item.ayahNum >= item.totalAyahs ? 'disabled' : ''}>Next →</button>
      </div>
    </div>
    <p class="arabic-text" dir="rtl">${item.arabic}</p>
    <p class="english-text">${item.english}</p>
    <audio controls preload="none" src="${audioCdn}/${selectedQari}/${item.globalNumber}.mp3"></audio>
  `;

  const copyBtn = card.querySelector('.copy-btn');
  copyBtn.addEventListener('click', async () => {
    const shareText = `${title}\n\n${item.arabic}\n\n"${item.english}"`;
    try {
      await navigator.clipboard.writeText(shareText);
      copyBtn.textContent = '✔️ Copied';
      setTimeout(() => { copyBtn.textContent = '📋 Copy'; }, 1500);
    } catch {
      statusDiv.textContent = 'Could not copy automatically.';
    }
  });

  card.querySelector('.prev-btn').addEventListener('click', () => navigateAyah(card, -1));
  card.querySelector('.next-btn').addEventListener('click', () => navigateAyah(card, 1));
}

async function navigateAyah(card, delta) {
  const surahNum = parseInt(card.dataset.surahNum, 10);
  const targetAyah = parseInt(card.dataset.ayahNum, 10) + delta;
  const totalAyahs = parseInt(card.dataset.totalAyahs, 10);

  if (targetAyah < 1 || targetAyah > totalAyahs) return;

  const metaEl = card.querySelector('.surah-meta');
  metaEl.textContent = 'Loading...';

  const updated = await fetchAyahDetails(`${surahNum}:${targetAyah}`);
  if (updated) {
    renderCardContent(card, updated);
  }
}

async function findAyahs(query) {
  try {
    const isArabic = /[\u0600-\u06FF]/.test(query);
    const cleanQuery = isArabic ? normalizeArabic(query) : query.trim().toLowerCase();
    const edition = isArabic ? 'quran-simple-clean' : 'en.sahih';

    let allMatches = await queryApi(cleanQuery, edition);
    let usedFallback = false;

    if (allMatches.length === 0) {
      const words = cleanQuery.split(/\s+/).filter(w => w.length > 2);
      for (let size = 3; size >= 2 && allMatches.length === 0; size--) {
        for (let i = 0; i <= words.length - size; i++) {
          const chunk = words.slice(i, i + size).join(' ');
          const chunkMatches = await queryApi(chunk, edition);
          if (chunkMatches.length > 0) {
            allMatches = chunkMatches;
            usedFallback = true;
            break;
          }
        }
      }
    }

    if (allMatches.length > 0) {
      const queryWords = cleanQuery.split(/\s+/).filter(w => w.length > 1);
      allMatches.sort((a, b) => scoreMatch(b.text, queryWords, isArabic) - scoreMatch(a.text, queryWords, isArabic));

      const topMatches = allMatches.slice(0, 10);

      const cardsData = await Promise.all(
        topMatches.map((match) => fetchAyahDetails(`${match.surah.number}:${match.numberInSurah}`))
      );

      resultsContainer.innerHTML = '';
      cardsData.filter(Boolean).forEach((item) => {
        const card = document.createElement('div');
        card.className = 'result-card';
        renderCardContent(card, item);
        resultsContainer.appendChild(card);
      });

      const totalCount = allMatches.length;
      const prefix = usedFallback ? 'Best match first — found' : 'Found';
      statusDiv.textContent = totalCount > 10
        ? `${prefix} top 10 of ${totalCount} verses:`
        : `${prefix} ${totalCount} matching verse${totalCount > 1 ? 's' : ''}:`;
    } else {
      statusDiv.textContent = `Couldn't find a match for "${query}". Try different keywords.`;
    }
  } catch (error) {
    statusDiv.textContent = 'Error details: ' + error.message;
  }
}
