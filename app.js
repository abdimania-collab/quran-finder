<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Quran Finder</title>
  <style>
    :root {
      --bg: #f9fafb;
      --card-bg: #ffffff;
      --text: #111827;
      --subtext: #374151;
      --muted: #6b7280;
      --accent: #047857;
      --accent-soft: #ecfdf5;
      --accent-border: #a7f3d0;
      --border: #d1d5db;
    }
    body.dark {
      --bg: #0f172a;
      --card-bg: #1e293b;
      --text: #f8fafc;
      --subtext: #cbd5e1;
      --muted: #94a3b8;
      --accent: #10b981;
      --accent-soft: #064e3b;
      --accent-border: #065f46;
      --border: #334155;
    }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      max-width: 600px;
      margin: 24px auto;
      padding: 0 16px 40px;
      text-align: center;
      background: var(--bg);
      color: var(--text);
      transition: background 0.2s, color 0.2s;
    }
    .top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    h1 {
      margin: 0;
      font-size: 26px;
    }
    .theme-btn {
      background: var(--card-bg);
      color: var(--text);
      border: 1px solid var(--border);
      padding: 6px 12px;
      font-size: 13px;
      border-radius: 999px;
      cursor: pointer;
    }
    .controls-box {
      display: flex;
      flex-direction: column;
      gap: 12px;
      align-items: center;
      margin-bottom: 16px;
    }
    button.primary-btn {
      background: #047857;
      color: white;
      border: none;
      padding: 14px 28px;
      font-size: 16px;
      border-radius: 999px;
      cursor: pointer;
      width: 100%;
      max-width: 280px;
    }
    button.listening {
      background: #dc2626;
    }
    .search-row {
      display: flex;
      gap: 8px;
      width: 100%;
    }
    .search-row input {
      flex: 1;
      padding: 10px 14px;
      font-size: 16px;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: var(--card-bg);
      color: var(--text);
      outline: none;
    }
    .search-row input:focus {
      border-color: var(--accent);
    }
    .search-row button {
      background: #047857;
      color: white;
      border: none;
      padding: 10px 18px;
      font-size: 15px;
      border-radius: 999px;
      cursor: pointer;
    }
    .qari-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 14px;
      color: var(--subtext);
    }
    select {
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--card-bg);
      font-size: 14px;
      color: var(--text);
    }
    #status {
      margin: 12px 0;
      color: var(--muted);
      font-size: 14px;
    }
    #resultsContainer {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-top: 16px;
    }
    .result-card {
      padding: 18px;
      background: var(--card-bg);
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      text-align: left;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 10px;
      gap: 8px;
    }
    .surah-meta {
      font-weight: 600;
      color: var(--accent);
      font-size: 15px;
    }
    .sub-meta {
      font-size: 12px;
      color: var(--muted);
      margin-top: 2px;
    }
    .nav-btns {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    .nav-btn {
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid var(--accent-border);
      padding: 4px 9px;
      font-size: 12px;
      border-radius: 6px;
      cursor: pointer;
    }
    .nav-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .arabic-text {
      font-size: 25px;
      line-height: 1.8;
      text-align: right;
      margin: 10px 0;
      color: var(--text);
    }
    .english-text {
      font-size: 15px;
      line-height: 1.6;
      color: var(--subtext);
      margin-bottom: 12px;
    }
    audio {
      width: 100%;
      height: 36px;
      margin-top: 4px;
    }
  </style>
</head>
<body>
  <div class="top-bar">
    <h1>Quran Finder</h1>
    <button id="themeBtn" class="theme-btn">🌙 Dark</button>
  </div>

  <div class="controls-box">
    <button id="micBtn" class="primary-btn">🎤 Start Listening</button>

    <div class="search-row">
      <input type="text" id="textInput" placeholder="Type Arabic or English words..." />
      <button id="searchBtn">Search</button>
    </div>

    <div class="qari-row">
      <label for="qariSelect">Reciter:</label>
      <select id="qariSelect">
        <option value="ar.alafasy">Mishary Alafasy</option>
        <option value="ar.husary">Al-Husary</option>
        <option value="ar.minshawi">Al-Minshawi</option>
        <option value="ar.abdulbasitmurattal">Abdul Basit</option>
      </select>
    </div>
  </div>

  <div id="status">Tap the mic to recite or type a search above</div>
  <div id="resultsContainer"></div>

  <script src="app.js"></script>
</body>
</html>
