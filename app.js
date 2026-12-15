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
    .replace(/ة/g, 'ه')
    .trim();
}

async function queryApi(searchPhrase, apiBase) {
  const searchUrl = `${apiBase}/search/${encodeURIComponent(searchPhrase)}/all/quran-simple-clean`;
  const response = await fetch(searchUrl);
  if (response.status === 404) return [];
  const data = await response.json();
  return (data.code === 200 && data.data && data.data.matches) ? data.data.matches : [];
}

async function findAyahs(query) {
  try {
    const cleanQuery = normalizeArabic(query);
    const apiBase = ['https:/', 'api.alquran.cloud', 'v1'].join('/');
    const audioBase = ['https:/', 'cdn.islamic.network', 'quran', 'audio', '128', 'ar.alafasy'].join('/');

    let allMatches = await queryApi(cleanQuery, apiBase);
    let usedFallback = false;

    // Fallback: if full phrase fails, try shorter 3-word and 2-word chunks
    if (allMatches.length === 0) {
      const words = cleanQuery.split(/\s+/).filter(w => w.length > 2);
      for (let size = 3; size >= 2 && allMatches.length === 0; size--) {
        for (let i = 0; i <= words.length - size; i++) {
          const chunk = words.slice(i, i + size).join(' ');
          const chunkMatches = await queryApi(chunk, apiBase);
          if (chunkMatches.length > 0) {
            allMatches = chunkMatches;
            usedFallback = true;
            break;
          }
        }
      }
    }

    if (allMatches.length > 0) {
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
      const prefix = usedFallback ? 'Closest match' : 'Found';
      statusDiv.textContent = totalCount > 10
        ? `${prefix}: showing top 10 of ${totalCount} verses:`
        : `${prefix} ${totalCount} matching verse${totalCount > 1 ? 's' : ''}:`;
    } else {
      statusDiv.textContent = `Heard "${query}", couldn't find a match. Try reciting 4–6 words clearly.`;
    }
  } catch (error) {
    statusDiv.textContent = 'Error details: ' + error.message;
  }
}
