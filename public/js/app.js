/* ==================================================
   ⚙️ ASTRA CORE FRONTEND COMMAND ENGINE
   ================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Global States
  let sessionTimerInterval = null;
  let analyticsInterval = null;
  let systemLogsCached = [];
  let exchangeRates = {};

  // DOM Elements
  const bootOverlay = document.getElementById('boot-overlay');
  const bootProgressFill = document.getElementById('boot-progress-fill');
  const bootLoadPercent = document.getElementById('boot-load-percent');
  const bootLog = document.getElementById('boot-log');

  const loginScreen = document.getElementById('login-screen');
  const fingerprintScan = document.getElementById('fingerprint-scan');
  const scanStatusText = document.getElementById('scan-status-text');
  const bypassForm = document.getElementById('bypass-form');
  const usernameInput = document.getElementById('username-input');

  const dashboardScreen = document.getElementById('dashboard-screen');
  const headerUsername = document.getElementById('header-username');
  const headerAvatar = document.getElementById('header-avatar');
  const userNodeClearance = document.getElementById('user-node-clearance');
  const tokenSignaturePreview = document.getElementById('token-signature-preview');
  const sessionTimer = document.getElementById('session-timer');
  const cpuLoadBar = document.getElementById('cpu-load-bar');
  const btnPurgeData = document.getElementById('btn-purge-data');

  // Terminal Widgets
  const terminalScreenOutput = document.getElementById('terminal-screen-output');
  const terminalInputCommand = document.getElementById('terminal-input-command');
  const rotatingInsightText = document.getElementById('rotating-insight-text');
  const rotatingInsightAuthor = document.getElementById('rotating-insight-author');

  // Weather Widgets
  const weatherCitySelect = document.getElementById('weather-city-select');
  const btnSyncWeather = document.getElementById('btn-sync-weather');
  const weatherMatrixPanel = document.getElementById('weather-matrix-panel');

  // GitHub Widgets
  const githubUserSearchInput = document.getElementById('github-user-search-input');
  const btnScanGithub = document.getElementById('btn-scan-github');
  const githubScannerOutput = document.getElementById('github-scanner-output');

  // Currency Converter Widgets
  const currencyBaseInput = document.getElementById('currency-base-input');
  const currencyTargetTag = document.getElementById('currency-target-tag');
  const currencyConvertedVal = document.getElementById('currency-converted-val');
  const currencyRatesList = document.getElementById('currency-rates-list');

  // Intelligence Feed Widgets
  const intelligenceArticlesContainer = document.getElementById('intelligence-articles-container');

  // Analytics HUD Widgets
  const analyticsLatencyVal = document.getElementById('analytics-latency-val');
  const analyticsStabilityVal = document.getElementById('analytics-stability-val');
  const analyticsTotalVal = document.getElementById('analytics-total-val');
  const analyticsErrorsVal = document.getElementById('analytics-errors-val');
  const rateHeatPercentVal = document.getElementById('rate-heat-percent-val');
  const overheatGaugeBar = document.getElementById('overheat-gauge-bar');
  const overheatLockdownWarning = document.getElementById('overheat-lockdown-warning');

  // Modal Nodes
  const articleModal = document.getElementById('article-modal');
  const modalCloseBtn = document.getElementById('btn-close-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalSource = document.getElementById('modal-source');
  const modalImage = document.getElementById('modal-image');
  const modalDate = document.getElementById('modal-date');
  const modalDescription = document.getElementById('modal-description');
  const modalLinkBtn = document.getElementById('modal-link-btn');

  /* ==================================================
     🎞️ BOOT-UP SEQUENCE SIMULATION
     ================================================== */
  
  const bootLogs = [
    { text: "⚡ ESTABLISHING QUANTUM FIREWALL INTERLACE...", type: "info" },
    { text: "🧬 INITIALISING BIOMETRIC REGISTER CORE...", type: "info" },
    { text: "📡 SYNCHRONISING SECURE PROXY ROUTING LAYER...", type: "info" },
    { text: "🔒 MINTING JWT CRYPTOGRAPHIC HANDSHAKE KEY...", type: "info" },
    { text: "📊 BOOTING IN-MEMORY PERFORMANCE TRACKER...", type: "success" },
    { text: "☁️ ALIGNING ATMOSPHERIC DATA MATRIX NODES...", type: "info" },
    { text: "📰 FETCHING LIVE INTEL RSS BROADCAST FEEDS...", type: "info" },
    { text: "🛡️ SHIELD SYSTEMS OVERHEAT METER - NOMINAL STATE...", type: "success" },
    { text: "🚀 ASTRA CORE CORE READY. INITIATION COMPLETED.", type: "success" }
  ];

  let currentBootLogIndex = 0;
  
  function triggerBootSequence() {
    const logInterval = 300; // print log line every 300ms
    const totalTime = logInterval * bootLogs.length;
    let elapsed = 0;

    const printLog = setInterval(() => {
      if (currentBootLogIndex < bootLogs.length) {
        appendBootLog(bootLogs[currentBootLogIndex].text, bootLogs[currentBootLogIndex].type);
        currentBootLogIndex++;
      }
    }, logInterval);

    const progressTimer = setInterval(() => {
      elapsed += 50;
      const pct = Math.min(100, Math.round((elapsed / totalTime) * 100));
      bootProgressFill.style.width = `${pct}%`;
      bootLoadPercent.textContent = pct < 10 ? '0' + pct : pct;

      if (pct >= 100) {
        clearInterval(printLog);
        clearInterval(progressTimer);
        setTimeout(completeBootSequence, 600);
      }
    }, 50);
  }

  function appendBootLog(text, type = "info") {
    const line = document.createElement('div');
    line.className = `boot-log-line ${type}`;
    line.innerHTML = `&gt; ${text}`;
    bootLog.appendChild(line);
    bootLog.scrollTop = bootLog.scrollHeight;
  }

  function completeBootSequence() {
    bootOverlay.classList.add('hidden');
    
    // Check if OAuth redirected containing token or error status
    const urlParams = new URLSearchParams(window.location.search);
    const oauthToken = urlParams.get('token');
    const authMethod = urlParams.get('method');
    const oauthError = urlParams.get('error');

    if (oauthToken) {
      localStorage.setItem('astra_jwt_token', oauthToken);
      // Clean query params
      window.history.replaceState({}, document.title, window.location.pathname);
      appendTerminalLog(`OAuth Handshake with ${authMethod || 'Provider'} verified. Secure JWT decrypted.`, 'text-blue');
      launchDashboard();
    } else {
      // Show normal login screen
      loginScreen.classList.remove('hidden');
      if (oauthError) {
        appendTerminalLog(`OAuth handshake rejected by provider: ${oauthError.replace(/_/g, ' ')}`, 'text-red');
        scanStatusText.textContent = `AUTHENTICATION FAILURE: ${oauthError.replace(/_/g, ' ')}`;
        scanStatusText.style.color = "var(--threat-high)";
      }
    }
  }

  /* ==================================================
     🔑 AUTHENTICATION & BIOMETRIC GATEWAY
     ================================================== */
  
  let biometricVerified = false;

  // Fingerprint Scanner Hover / Click simulation
  fingerprintScan.addEventListener('click', () => {
    biometricVerified = false;
    scanStatusText.textContent = "BIOMETRIC SHIELD DETECTED. PROCESSING PULSE...";
    scanStatusText.style.color = "var(--neon-gold)";
    fingerprintScan.style.transform = "scale(0.95)";
    
    setTimeout(() => {
      biometricVerified = true;
      scanStatusText.textContent = "BIOMETRICS APPROVED. SYSTEM INTERLOCK RELEASED.";
      scanStatusText.style.color = "var(--threat-low)";
      fingerprintScan.style.transform = "scale(1)";
      // Pre-fill default username in input to prompt bypass
      if (!usernameInput.value) {
        usernameInput.value = "COMMANDER_CORE";
      }
    }, 1500);
  });

  // Submit Cryptographic bypass login form
  bypassForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = usernameInput.value.trim();
    if (!username) return;

    if (!biometricVerified) {
      scanStatusText.textContent = "ACCESS REFUSED: SCAN BIOMETRICS TO CONFIRM ID FIRST.";
      scanStatusText.style.color = "var(--threat-high)";
      // Add a visual shake to the scan circle
      const scanCircle = document.querySelector('.scanner-circle');
      scanCircle.style.animation = "shake 0.3s";
      setTimeout(() => scanCircle.style.animation = "", 300);
      return;
    }

    try {
      scanStatusText.textContent = "AUTHORISING JWT OVERRIDE SEQUENCE...";
      
      const response = await fetch('/api/auth/bypass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, biometricSignature: 'BIO_OVERRIDE_L4_VERIFIED' })
      });

      const data = await response.json();

      if (data.status === 'AUTHORIZED') {
        localStorage.setItem('astra_jwt_token', data.token);
        appendTerminalLog(`Biometric Bypass authorized for user profile: ${username}`, 'text-blue');
        loginScreen.classList.add('hidden');
        launchDashboard();
      } else {
        scanStatusText.textContent = `OVERRIDE ANOMALY: ${data.message}`;
        scanStatusText.style.color = "var(--threat-high)";
      }
    } catch (err) {
      scanStatusText.textContent = "CONNECTION ERROR: CORE UNRESPONSIVE.";
      scanStatusText.style.color = "var(--threat-high)";
    }
  });

  // OAuth redirects triggers
  document.getElementById('btn-oauth-google').addEventListener('click', () => {
    scanStatusText.textContent = "DELEGATING GOOGLE HANDSHAKE ROUTE...";
    scanStatusText.style.color = "var(--neon-gold)";
    window.location.href = '/api/auth/google';
  });

  document.getElementById('btn-oauth-github').addEventListener('click', () => {
    scanStatusText.textContent = "DELEGATING GITHUB HANDSHAKE ROUTE...";
    scanStatusText.style.color = "var(--neon-gold)";
    window.location.href = '/api/auth/github';
  });

  /* ==================================================
     💎 CORE DASHBOARD CONTROLLER
     ================================================== */

  async function launchDashboard() {
    dashboardScreen.classList.remove('hidden');
    
    // Check JWT signature & profile details
    const token = localStorage.getItem('astra_jwt_token');
    if (!token) {
      purgeSession();
      return;
    }

    try {
      const response = await fetch('/api/auth/status', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();

      if (data.status === 'AUTHENTICATED') {
        // Set profile HUD detail values
        headerUsername.textContent = data.user.username;
        userNodeClearance.textContent = data.user.nodeLevel;
        tokenSignaturePreview.textContent = `JWT.${token.slice(-12)}`;
        
        // Randomise CPU bar value for visual dashboard aesthetics
        setInterval(() => {
          const load = Math.round(18 + Math.random() * 25);
          cpuLoadBar.style.width = `${load}%`;
        }, 3000);

        // Run live timer ticker
        initSessionTimer();
        
        // Kick off widgets syncing
        syncAllWidgets();

        // System Performance Analytics polling (every 4 seconds)
        analyticsInterval = setInterval(syncSystemAnalytics, 4000);

      } else {
        purgeSession();
      }
    } catch (err) {
      appendTerminalLog("Access warning: Local decrypt signature verification timed out. Working offline.", "text-red");
    }
  }

  function initSessionTimer() {
    let secs = 0;
    if (sessionTimerInterval) clearInterval(sessionTimerInterval);

    sessionTimerInterval = setInterval(() => {
      secs++;
      const h = Math.floor(secs / 3600);
      const m = Math.floor((secs % 3600) / 60);
      const s = secs % 60;
      sessionTimer.textContent = `${h < 10 ? '0' + h : h}:${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
    }, 1000);
  }

  btnPurgeData.addEventListener('click', () => {
    appendTerminalLog("Triggering cryptographic purge core dump sequence...", "text-red");
    purgeSession();
  });

  function purgeSession() {
    localStorage.removeItem('astra_jwt_token');
    if (sessionTimerInterval) clearInterval(sessionTimerInterval);
    if (analyticsInterval) clearInterval(analyticsInterval);
    
    dashboardScreen.classList.add('hidden');
    loginScreen.classList.remove('hidden');
    scanStatusText.textContent = "CRYPTO SHIELDS DECRYPTED. SECURITY LEVEL CLEAR.";
    scanStatusText.style.color = "var(--quantum-blue)";
    biometricVerified = false;
    usernameInput.value = "";
  }

  /* ==================================================
     🔄 WIDGETS DATA SYNCHRONISATION
     ================================================== */

  function syncAllWidgets() {
    syncWeather("London");
    syncGitHubScanner("torvalds");
    syncFinancialPulse();
    syncIntelligenceFeed();
    syncSystemAnalytics();
    syncAIInsightQuote();
  }

  // 1. Weather Proxy sync
  async function syncWeather(city) {
    const weatherContainer = document.getElementById('weather-matrix-panel');
    const token = localStorage.getItem('astra_jwt_token');
    
    // Setup skeleton
    weatherContainer.innerHTML = `
      <div class="skeleton-widget">
        <div class="skeleton-line skeleton-title"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line"></div>
      </div>
    `;

    try {
      const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();

      if (data.status === 'SUCCESS') {
        document.getElementById('weather-source-text').textContent = data.source === 'LIVE_OPENWEATHER' ? 'LIVE' : 'SYNTH';
        
        // Render beautiful grid panel weather details
        weatherContainer.innerHTML = `
          <div class="weather-hero-row">
            <div class="weather-loc-box">
              <span class="weather-loc-name">${data.city}</span>
              <span class="weather-loc-country">SECTOR_${data.country}</span>
            </div>
            <div class="weather-temp-box">
              <span class="weather-temp-num">${data.temp}</span>
              <span class="weather-temp-unit">&deg;C</span>
            </div>
          </div>

          <div class="weather-stats-grid">
            <div class="weather-stat-tile">
              <div class="w-tile-val">${data.condition}</div>
              <div class="w-tile-label">ATMOSPHERE STATUS</div>
            </div>
            <div class="weather-stat-tile">
              <div class="w-tile-val">${data.humidity}%</div>
              <div class="w-tile-label">RELATIVE HUMIDITY</div>
            </div>
            <div class="weather-stat-tile">
              <div class="w-tile-val">${data.windSpeed} m/s</div>
              <div class="w-tile-label">WIND VECTOR FORCE</div>
            </div>
            <div class="weather-stat-tile">
              <div class="w-tile-val">${data.holographicVisibility}/100</div>
              <div class="w-tile-label">HOLO VISIBILITY</div>
            </div>
          </div>

          <!-- Dynamic SVG Temperature sparkline visualization -->
          <div class="weather-climate-graph-box">
            <span class="climate-graph-title">QUANTUM TEMP FREQUENCY DESCRIPTOR</span>
            <svg viewBox="0 0 320 60" style="width: 100%; height: 50px;">
              <!-- Grid line markers -->
              <line x1="0" y1="30" x2="320" y2="30" stroke="rgba(0, 217, 255, 0.1)" stroke-dasharray="2,2"/>
              <line x1="0" y1="15" x2="320" y2="15" stroke="rgba(0, 217, 255, 0.05)" stroke-dasharray="2,2"/>
              <!-- Glowing HSL path -->
              <path d="M0,45 Q40,${45 - data.temp} 80,30 T160,25 T240,${40 - data.temp} T320,35" fill="none" stroke="var(--quantum-blue)" stroke-width="2"/>
              <!-- Pulse dots -->
              <circle cx="80" cy="30" r="3" fill="var(--neon-gold)"/>
              <circle cx="240" cy="${40 - data.temp}" r="3" fill="var(--quantum-blue)"/>
            </svg>
          </div>
        `;
        appendTerminalLog(`Successfully synced weather readings for target sector: ${data.city}.`, 'text-blue');
      } else {
        weatherContainer.innerHTML = `<div class="text-red">Error querying atmospheric vectors.</div>`;
      }
    } catch (err) {
      weatherContainer.innerHTML = `<div class="text-red">Failed to establish sync with external weather nodes.</div>`;
    }
  }

  btnSyncWeather.addEventListener('click', () => {
    syncWeather(weatherCitySelect.value);
  });

  weatherCitySelect.addEventListener('change', () => {
    syncWeather(weatherCitySelect.value);
  });

  // 2. GitHub Activity Scanner Sync
  async function syncGitHubScanner(username) {
    const gitContainer = document.getElementById('github-scanner-output');
    const token = localStorage.getItem('astra_jwt_token');

    gitContainer.innerHTML = `
      <div class="skeleton-widget">
        <div class="skeleton-avatar"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line"></div>
      </div>
    `;

    try {
      const res = await fetch(`/api/github/${encodeURIComponent(username)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();

      if (data.status === 'SUCCESS') {
        const profile = data.profile;
        
        let reposHtml = '';
        if (data.repositories && data.repositories.length > 0) {
          reposHtml = `<div class="git-repos-list">`;
          data.repositories.forEach(repo => {
            reposHtml += `
              <a href="${repo.url}" target="_blank" class="git-repo-item">
                <div class="repo-title-row">
                  <span class="repo-name">${repo.name}</span>
                  <span class="repo-stars">★ ${repo.stars}</span>
                </div>
                <div class="repo-desc">${repo.description}</div>
              </a>
            `;
          });
          reposHtml += `</div>`;
        } else {
          reposHtml = `<div class="text-blue font-mono" style="font-size: 0.65rem">No active repositories returned.</div>`;
        }

        gitContainer.innerHTML = `
          <div class="git-profile-header">
            <img src="${profile.avatar}" class="git-avatar" alt="Avatar">
            <div class="git-meta">
              <span class="git-name">${profile.name}</span>
              <span class="git-username">@${profile.username}</span>
            </div>
          </div>

          <div class="git-bio">"${profile.bio}"</div>

          <div class="git-stats-row">
            <div class="git-stat-pill">
              <div class="git-stat-val">${profile.publicRepos}</div>
              <div class="git-stat-lbl">REPOSITORIES</div>
            </div>
            <div class="git-stat-pill">
              <div class="git-stat-val">${profile.followers}</div>
              <div class="git-stat-lbl">FOLLOWERS</div>
            </div>
            <div class="git-stat-pill">
              <div class="git-stat-val">${data.activityPulse}%</div>
              <div class="git-stat-lbl">INTELLIGENCE RATE</div>
            </div>
          </div>

          ${reposHtml}
        `;
        appendTerminalLog(`Successfully completed cyber scanner on GitHub Node: ${username}`, 'text-blue');
      } else {
        gitContainer.innerHTML = `<div class="text-red">User node not found in registry.</div>`;
      }
    } catch (err) {
      gitContainer.innerHTML = `<div class="text-red">Diagnostic scanner failed to bridge GitHub API.</div>`;
    }
  }

  btnScanGithub.addEventListener('click', () => {
    const user = githubUserSearchInput.value.trim();
    if (user) syncGitHubScanner(user);
  });

  // 3. Financial Currency Rates Sync
  async function syncFinancialPulse() {
    const token = localStorage.getItem('astra_jwt_token');

    try {
      const res = await fetch('/api/currency', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();

      if (data.status === 'SUCCESS') {
        exchangeRates = data.rates;
        renderCurrencyList(data);
        calculateCurrencyConversion();
        appendTerminalLog("Live Financial index ticker sync complete.", "text-blue");
      }
    } catch (err) {
      currencyRatesList.innerHTML = `<div class="text-red">Error bridging secure market desk rates.</div>`;
    }
  }

  function renderCurrencyList(data) {
    currencyRatesList.innerHTML = '';
    
    Object.keys(data.rates).forEach(cur => {
      const rate = data.rates[cur];
      const sparklineData = data.sparklines[cur] || [1, 1, 1, 1, 1, 1, 1, 1, 1];
      
      // Map currency sparkline into points for beautiful inline SVG sparks
      const minVal = Math.min(...sparklineData);
      const maxVal = Math.max(...sparklineData);
      const range = maxVal - minVal || 1;
      
      let svgPoints = '';
      const step = 70 / (sparklineData.length - 1);
      
      sparklineData.forEach((val, idx) => {
        const x = idx * step;
        // inverse Y so higher rates are mapped higher on the grid
        const y = 18 - ((val - minVal) / range * 14);
        svgPoints += `${x},${y} `;
      });

      const row = document.createElement('div');
      row.className = 'rate-row-item';
      row.innerHTML = `
        <div class="rate-pair">USD / ${cur}</div>
        <div class="rate-volatility-spark">
          <svg>
            <polyline points="${svgPoints}" fill="none" stroke="var(--quantum-blue)" stroke-width="1"/>
          </svg>
        </div>
        <div class="rate-val-box">
          <span class="rate-current-num">${rate}</span>
        </div>
      `;

      // Select target cur on row click
      row.addEventListener('click', () => {
        currencyTargetTag.textContent = cur;
        calculateCurrencyConversion();
      });

      currencyRatesList.appendChild(row);
    });
  }

  function calculateCurrencyConversion() {
    const baseVal = parseFloat(currencyBaseInput.value);
    const targetCur = currencyTargetTag.textContent;
    const rate = exchangeRates[targetCur];

    if (isNaN(baseVal) || !rate) {
      currencyConvertedVal.textContent = '--';
      return;
    }

    currencyConvertedVal.textContent = (baseVal * rate).toFixed(3);
  }

  currencyBaseInput.addEventListener('input', calculateCurrencyConversion);

  // 4. Intelligence Feed Sync (Live News)
  async function syncIntelligenceFeed() {
    const token = localStorage.getItem('astra_jwt_token');

    try {
      const res = await fetch('/api/news', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();

      if (data.status === 'SUCCESS') {
        renderIntelligenceArticles(data.articles);
        appendTerminalLog("Live intelligence streams connected and loaded.", "text-blue");
      }
    } catch (err) {
      intelligenceArticlesContainer.innerHTML = `<div class="text-red">Fatal: could not decrypt feed.</div>`;
    }
  }

  function renderIntelligenceArticles(articles) {
    intelligenceArticlesContainer.innerHTML = '';

    articles.forEach((art, idx) => {
      const tile = document.createElement('div');
      tile.className = 'news-feed-tile';
      tile.innerHTML = `
        <div class="news-img-col">
          <img src="${art.urlToImage}" class="news-img" alt="Intelligence Image">
        </div>
        <div class="news-content-col">
          <div class="news-tile-source">${art.sourceName}</div>
          <div class="news-tile-title">${art.title}</div>
          <div class="news-tile-desc">${art.description}</div>
        </div>
      `;

      // Add 3D Tilt hover simulation on mousemove
      tile.addEventListener('mousemove', (e) => {
        const rect = tile.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const xc = rect.width / 2;
        const yc = rect.height / 2;
        const angleX = (yc - y) / 10;
        const angleY = (x - xc) / 20;
        tile.style.transform = `perspective(500px) rotateX(${angleX}deg) rotateY(${angleY}deg) translateY(-2px)`;
      });

      tile.addEventListener('mouseleave', () => {
        tile.style.transform = 'perspective(500px) rotateX(0deg) rotateY(0deg) translateY(0px)';
      });

      // Expand Modal on click
      tile.addEventListener('click', () => {
        openArticleModal(art);
      });

      intelligenceArticlesContainer.appendChild(tile);
    });
  }

  function openArticleModal(art) {
    modalTitle.textContent = art.title;
    modalSource.textContent = art.sourceName.toUpperCase();
    modalImage.style.backgroundImage = `url('${art.urlToImage}')`;
    
    const date = new Date(art.publishedAt);
    modalDate.textContent = `PUBLISHED BY INTELLIGENCE CORE: ${date.toLocaleString()}`;
    modalDescription.textContent = art.description;
    modalLinkBtn.href = art.url;

    articleModal.classList.remove('hidden');
  }

  modalCloseBtn.addEventListener('click', () => articleModal.classList.add('hidden'));
  articleModal.addEventListener('click', (e) => {
    if (e.target === articleModal) articleModal.classList.add('hidden');
  });

  // 5. System Performance & Real-time Server Analytics Sync
  async function syncSystemAnalytics() {
    const token = localStorage.getItem('astra_jwt_token');

    try {
      const res = await fetch('/api/analytics', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();

      if (data.status === 'SUCCESS') {
        const metrics = data.metrics;
        
        // Update metric values in HUD panel
        analyticsLatencyVal.textContent = `${metrics.avgLatencyMs} ms`;
        analyticsStabilityVal.textContent = `${metrics.systemStability}%`;
        analyticsTotalVal.textContent = metrics.totalCalls;
        analyticsErrorsVal.textContent = `${metrics.errRate}%`;
        
        rateHeatPercentVal.textContent = `${metrics.overheatPercentage}%`;
        overheatGaugeBar.style.width = `${metrics.overheatPercentage}%`;

        // Highlight colors for overheat bar levels
        if (metrics.overheatPercentage > 85) {
          overheatGaugeBar.style.backgroundColor = "var(--threat-high)";
          overheatLockdownWarning.classList.remove('hidden');
        } else if (metrics.overheatPercentage > 50) {
          overheatGaugeBar.style.backgroundColor = "var(--neon-gold)";
          overheatLockdownWarning.classList.add('hidden');
        } else {
          overheatGaugeBar.style.backgroundColor = "var(--quantum-blue)";
          overheatLockdownWarning.classList.add('hidden');
        }

        // Output system proxy logs directly into terminal
        if (data.systemLogs) {
          data.systemLogs.forEach(log => {
            if (!systemLogsCached.includes(log.timestamp)) {
              systemLogsCached.push(log.timestamp);
              
              let styleClass = 'text-blue';
              if (log.level === 'SUCCESS') styleClass = 'text-green';
              if (log.level === 'WARNING' || log.level === 'SECURITY') styleClass = 'text-gold';
              if (log.level === 'ERROR') styleClass = 'text-red';
              
              const cleanTime = log.timestamp.split('T')[1].split('.')[0];
              appendTerminalLog(`[${cleanTime}][REST_DAEMON][${log.level}] ${log.message}`, styleClass);
            }
          });
          // cap logs cache size
          if (systemLogsCached.length > 100) systemLogsCached.shift();
        }
      }
    } catch (err) {
      appendTerminalLog("Analytics monitor alert: Connection dropped to Express metrics daemon.", "text-red");
    }
  }

  // 6. AI Insight terminal Quote Sync
  async function syncAIInsightQuote() {
    const token = localStorage.getItem('astra_jwt_token');

    try {
      const res = await fetch('/api/quotes', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();

      if (data.status === 'SUCCESS') {
        rotatingInsightText.textContent = `"${data.insight.quote}"`;
        rotatingInsightAuthor.textContent = `- ${data.insight.author}`;
      }
    } catch (err) {
      // ignore silently, keeping fallback
    }
  }

  // Rotate quotes every 15 seconds
  setInterval(syncAIInsightQuote, 15000);

  /* ==================================================
     ⌨️ INTERACTIVE CLI COMMAND TERMINAL PARSER
     ================================================== */

  function appendTerminalLog(message, styleClass = '') {
    const line = document.createElement('div');
    line.className = `terminal-line ${styleClass}`;
    line.textContent = message;
    terminalScreenOutput.appendChild(line);
    terminalScreenOutput.scrollTop = terminalScreenOutput.scrollHeight;
  }

  terminalInputCommand.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const rawCommand = terminalInputCommand.value.trim();
      terminalInputCommand.value = '';

      if (!rawCommand) return;

      appendTerminalLog(`SYS_SH@ASTRA_CORE:~$ ${rawCommand}`, 'text-white');
      parseCommand(rawCommand);
    }
  });

  function parseCommand(cmdText) {
    const parts = cmdText.split(' ');
    const baseCmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');

    switch (baseCmd) {
      case '/help':
        appendTerminalLog("---------------------------------------------", "text-gold");
        appendTerminalLog("AVAILABLE FIREWALL SHELL INTERFACE COMMANDS:", "text-gold");
        appendTerminalLog("/help                      - List active platform command tags.", "text-blue");
        appendTerminalLog("/weather <city>             - Alter weather widget target sector coordinates.", "text-blue");
        appendTerminalLog("/scan <github_user>        - Scan GitHub registry node contributions.", "text-blue");
        appendTerminalLog("/status                    - Query real-time dashboard health metrics.", "text-blue");
        appendTerminalLog("/sysinfo                   - View host process hardware configuration.", "text-blue");
        appendTerminalLog("/clear                     - Purge active shell terminal backlogs.", "text-blue");
        appendTerminalLog("---------------------------------------------", "text-gold");
        break;

      case '/weather':
        if (!arg) {
          appendTerminalLog("Command error: Missing target coordinate node name. Usage: /weather london", "text-red");
        } else {
          appendTerminalLog(`Executing atmospheric realignments for Sector: ${arg}...`, "text-blue");
          syncWeather(arg);
        }
        break;

      case '/scan':
        if (!arg) {
          appendTerminalLog("Command error: Missing GitHub identity signature. Usage: /scan torvalds", "text-red");
        } else {
          appendTerminalLog(`Configuring diagnostic scanner on target profile node: ${arg}...`, "text-blue");
          syncGitHubScanner(arg);
        }
        break;

      case '/status':
        appendTerminalLog("ASTRA CORE SECURITY CORE REPORT:", "text-gold");
        appendTerminalLog(`- Clearance Node: ${userNodeClearance.textContent}`, "text-blue");
        appendTerminalLog(`- Session Clock: ${sessionTimer.textContent}`, "text-blue");
        appendTerminalLog(`- CPU Matrix Load: ${cpuLoadBar.style.width}`, "text-blue");
        appendTerminalLog(`- Total API Requests: ${analyticsTotalVal.textContent}`, "text-blue");
        break;

      case '/sysinfo':
        appendTerminalLog("HOST ENVIRONMENT METADATA:", "text-gold");
        appendTerminalLog(`- Architecture: v8 Javascript Engine`, "text-blue");
        appendTerminalLog(`- Server Host: Node.js + Express REST Daemon`, "text-blue");
        appendTerminalLog(`- Encryption: JSON Web Token Security Interlock`, "text-blue");
        appendTerminalLog(`- Response Middleware: Custom Exponential Retry Helper`, "text-blue");
        break;

      case '/clear':
        terminalScreenOutput.innerHTML = '';
        appendTerminalLog("Terminal logs backlog successfully purged. Awaiting next command...", "text-blue");
        break;

      default:
        appendTerminalLog(`Command rejected: '${baseCmd}' is invalid in this secure shell environment. Type /help to view commands.`, "text-red");
        break;
    }
  }

  /* ==================================================
     🚀 LAUNCH SYSTEM ENGINE
     ================================================== */
  
  // Start the preloading boot sequence!
  triggerBootSequence();
});
