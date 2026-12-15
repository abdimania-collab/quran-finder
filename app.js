const micBtn = document.getElementById('micBtn');
const statusDiv = document.getElementById('status');
const resultBox = document.getElementById('resultBox');
const surahMeta = document.getElementById('surahMeta');
const arabicText = document.getElementById('arabicText');
const englishText = document.getElementById('englishText');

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
    resultBox.style.display = 'none';
  });

  recognition.onresult = async (event) => {
    const spokenWords = event.results[0][0].transcript;
    statusDiv.textContent = `Heard: "${spokenWords}" — Searching...`;
    await findAyah(spokenWords);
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

async function findAyah(query) {
  try {
    const cleanQuery = normalizeArabic(query);
    const apiBase = ['https:/', 'api.alquran.cloud', 'v1'].join('/');
    const searchUrl = `${apiBase}/search/${encodeURIComponent(cleanQuery)}/all/quran-simple-clean`;
    const response = await fetch(searchUrl);

    if (response.status === 404) {
      statusDiv.textContent = `Heard "${query}", couldn't find exact match. Try reciting 4–6 words.`;
      return;
    }

    const data = await response.json();

    if (data.code === 200 && data.data && data.data.matches.length > 0) {
      const match = data.data.matches[0];
      const surahNum = match.surah.number;
      const ayahNum = match.numberInSurah;

      const transUrl = `${apiBase}/ayah/${surahNum}:${ayahNum}/en.sahih`;
      const transRes = await fetch(transUrl);
      const transData = await transRes.json();

      surahMeta.textContent = `${match.surah.englishName} (${surahNum}:${ayahNum})`;
      arabicText.textContent = match.text;
      englishText.textContent = transData.data.text;
      resultBox.style.display = 'block';
      statusDiv.textContent = 'Match found!';
    } else {
      statusDiv.textContent = `Heard "${query}", couldn't find exact match. Try reciting 4–6 words.`;
    }
  } catch (error) {
    statusDiv.textContent = 'Error details: ' + error.message;
  }
}
