const micBtn = document.getElementById('micBtn');
const statusDiv = document.getElementById('status');
const resultsContainer = document.getElementById('resultsContainer');

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
  statusDiv.textContent = "Please open this link in Google Chrome on your Android phone.";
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

function normalizeArabic(text) {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'ء')
    .replace(/ئ/g, 'ء')
    .trim();
}

async function findAyahs(query) {
  try {
    const cleanQuery = normalizeArabic(query);
    const apiBase = ['https:/', 'api.alquran.cloud', 'v1'].join('/');
    const audioBase = ['https:/', 'cdn.islamic.network', 'quran', 'audio', '128', 'ar.alafasy'].join('/');

    const searchUrl = `${apiBase}/search/${encodeURIComponent(cleanQuery)}/all/quran-simple-clean`;
    const response = await fetch(searchUrl);

    if (response.status === 404) {
      statusDiv.textContent = `Heard "${query}", couldn't find exact match. Try reciting 4–6 words.`;
      return;
    }

    const data = await response.json();

    if (data.code === 200 && data.data && data.data.matches.length > 0) {
      const allMatches = data.data.matches;
      const topMatches = allMatches.slice(0, 10);

      const cardsData = await Promise.all(
        topMatches.map(async (match) => {
          const surahNum = match.surah.number;
          const ayahNum = match.numberInSurah;
          const transUrl = `${apiBase}/ayah/${surahNum}:${ayahNum}/en.sahih`;
          const transRes = await fetch(transUrl);
          const transData = await transRes.json();

          return {
            meta: `${match.surah.englishName} (${surahNum}:${ayahNum})`,
            arabic: match.text,
            english: transData.data.text,
            audioUrl: `${audioBase}/${match.number}.mp3`
          };
        })
      );

      resultsContainer.innerHTML = '';
      cardsData.forEach((item) => {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.innerHTML = `
          <div class="surah-meta">${item.meta}</div>
          <p class="arabic-text" dir="rtl">${item.arabic}</p>
          <p class="english-text">${item.english}</p>
          <audio controls preload="none" src="${item.audioUrl}"></audio>
        `;
        resultsContainer.appendChild(card);
      });

      const totalCount = allMatches.length;
      statusDiv.textContent = totalCount > 10
        ? `Showing top 10 of ${totalCount} matching verses:`
        : `Found ${totalCount} matching verse${totalCount > 1 ? 's' : ''}:`;
    } else {
      statusDiv.textContent = `Heard "${query}", couldn't find exact match. Try reciting 4–6 words.`;
    }
  } catch (error) {
    statusDiv.textContent = 'Error details: ' + error.message;
  }
}
