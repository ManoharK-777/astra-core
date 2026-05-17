const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const session = require('express-session');
const { rateLimit } = require('express-rate-limit');
const path = require('path');

// Initialize Environment Variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'astracore_quantum_signature_key_2026';
const WEATHER_API_KEY = process.env.WEATHER_API_KEY;
const NEWS_API_KEY = process.env.NEWS_API_KEY;

// Keep track of backend analytics in memory
const systemAnalytics = {
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  errorCount: 0,
  latencies: [], // Rolling window of response latencies (ms)
  endpointHits: {},
  systemUptimeStart: Date.now(),
  statusTimeline: [], // Logs of recent system activities
};

// Log helper to push items into system timeline
function logSystemActivity(message, level = 'INFO') {
  const timestamp = new Date().toISOString();
  systemAnalytics.statusTimeline.push({ timestamp, message, level });
  if (systemAnalytics.statusTimeline.length > 50) {
    systemAnalytics.statusTimeline.shift();
  }
  console.log(`[${level}][${timestamp}] ${message}`);
}

logSystemActivity('Astra Core Core initialisation sequence active.');

// Setup global middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Setup Session Middleware
app.use(session({
  secret: process.env.SESSION_SECRET || 'core_session_pulse_secret',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set to true if deploying over HTTPS
}));

// Serves the static front-end assets
app.use(express.static(path.join(__dirname, 'public')));

// 1. Performance and Latency Tracking Middleware
app.use((req, res, next) => {
  systemAnalytics.totalRequests++;
  const start = process.hrtime();
  const route = req.method + ' ' + req.path;

  // Track Endpoint Hit Frequency
  systemAnalytics.endpointHits[route] = (systemAnalytics.endpointHits[route] || 0) + 1;

  // Monitor request completion
  res.on('finish', () => {
    const diff = process.hrtime(start);
    const durationMs = Math.round((diff[0] * 1e9 + diff[1]) / 1e6); // convert to milliseconds
    
    // Add to rolling latencies list (max 100 entries)
    systemAnalytics.latencies.push(durationMs);
    if (systemAnalytics.latencies.length > 100) {
      systemAnalytics.latencies.shift();
    }

    if (res.statusCode >= 400) {
      systemAnalytics.failedRequests++;
      systemAnalytics.errorCount++;
    } else {
      systemAnalytics.successfulRequests++;
    }
  });

  next();
});

// 2. Custom Overheat Rate Limiter (Firewall)
const sysOverheatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 150, // limit each IP to 150 requests per window
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => {
    systemAnalytics.errorCount++;
    logSystemActivity(`Rate limit breach attempt detected from host: ${req.ip}`, 'WARNING');
    res.status(429).json({
      status: 'OVERHEAT',
      errorCode: 429,
      timestamp: new Date().toISOString(),
      systemHealth: 'CRITICAL_LOAD',
      message: 'Astra Core temperature exceeded threshold. System rate-limit lockdown active.',
      cooldownRemainingMs: req.rateLimit.resetTime - Date.now()
    });
  }
});

// Apply rate limiter to all API endpoints
app.use('/api/', sysOverheatLimiter);

// Custom Axios Fetch with Exponential Backoff Retry mechanism
async function fetchWithRetry(url, options = {}, retries = 3, delay = 1000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      logSystemActivity(`Executing external sync on target: ${url} (Attempt ${attempt}/${retries})`);
      const response = await axios({ url, ...options, timeout: 5000 });
      return response.data;
    } catch (error) {
      logSystemActivity(`External network anomaly on ${url}: ${error.message}`, 'WARNING');
      if (attempt === retries) {
        throw error;
      }
      // Wait for backoff delay
      const backoffDelay = delay * Math.pow(2, attempt - 1);
      logSystemActivity(`Scheduling node reconnect in ${backoffDelay}ms...`);
      await new Promise(resolve => setTimeout(resolve, backoffDelay));
    }
  }
}

// 3. JWT Token Authentication Verification Middleware
function verifyAstraCoreToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    logSystemActivity('Access denied: Authentication signature missing.', 'WARNING');
    return res.status(401).json({
      status: 'ACCESS_DENIED',
      message: 'Cryptographic authorization token signature is missing.'
    });
  }

  jwt.verify(token, JWT_SECRET, (err, decodedUser) => {
    if (err) {
      logSystemActivity('Access denied: Authentication signature invalid.', 'WARNING');
      return res.status(403).json({
        status: 'SIGNATURE_INVALID',
        message: 'Decryption failed. Signature key does not match.'
      });
    }
    req.user = decodedUser;
    next();
  });
}

/* ==================================================
   🔑 OAUTH AUTHENTICATION ROUTERS
   ================================================== */

// Biometric Bypass endpoint (Demo Mode Login)
app.post('/api/auth/bypass', (req, res) => {
  const { username, biometricSignature } = req.body;
  
  if (!username) {
    return res.status(400).json({ status: 'ERROR', message: 'Biometric profile node must include user credential.' });
  }

  logSystemActivity(`Initializing Biometric Bypass Protocol for user: ${username}`, 'SECURITY');
  
  // Create cybernetic user node
  const cyberUser = {
    username: username.trim(),
    role: 'Platform Commander',
    nodeLevel: 'L4_CLEARANCE',
    biometricRef: biometricSignature || 'BIO_SECURE_F7381_MERIDIAN',
    loginMethod: 'BIOMETRIC_BYPASS',
    authDate: new Date().toISOString()
  };

  // Sign JWT
  const token = jwt.sign(cyberUser, JWT_SECRET, { expiresIn: '6h' });

  logSystemActivity(`Biometric Bypass approved. Encryption Token dispatched for ${username}.`, 'SECURITY');

  res.json({
    status: 'AUTHORIZED',
    message: 'Biometric override accepted. JWT Signature created.',
    token,
    user: cyberUser
  });
});

// OAuth Redirect Triggers (Real + Fallback modes)
app.get('/api/auth/google', (req, res) => {
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.get('host');
  const redirectUri = `${protocol}://${host}/api/auth/callback/google`;

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    logSystemActivity('Google OAuth initiated. Redirecting to Google Consent Screen...');
    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?` + 
      `client_id=${encodeURIComponent(process.env.GOOGLE_CLIENT_ID)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent('profile email')}` +
      `&state=astra_core_google_auth`;
    res.redirect(googleAuthUrl);
  } else {
    logSystemActivity('Google credentials not found in env. Executing simulated Google login redirect.', 'WARNING');
    // Simulated successful login for development out-of-the-box
    const mockUser = {
      username: 'Google_Core_Node',
      role: 'Platform Administrator',
      nodeLevel: 'L3_RESTRICTED',
      biometricRef: 'GGL_AUTH_SIMULATED',
      loginMethod: 'GOOGLE_OAUTH',
      authDate: new Date().toISOString()
    };
    const token = jwt.sign(mockUser, JWT_SECRET, { expiresIn: '6h' });
    res.redirect(`/index.html?token=${token}&method=Google_Simulated`);
  }
});

app.get('/api/auth/github', (req, res) => {
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.get('host');
  const redirectUri = `${protocol}://${host}/api/auth/callback/github`;

  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    logSystemActivity('GitHub OAuth initiated. Redirecting to GitHub Consent Screen...');
    const githubAuthUrl = `https://github.com/login/oauth/authorize?` +
      `client_id=${encodeURIComponent(process.env.GITHUB_CLIENT_ID)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${encodeURIComponent('user')}` +
      `&state=astra_core_github_auth`;
    res.redirect(githubAuthUrl);
  } else {
    logSystemActivity('GitHub credentials not found in env. Executing simulated GitHub login redirect.', 'WARNING');
    // Simulated successful login for development out-of-the-box
    const mockUser = {
      username: 'GitHub_Core_Node',
      role: 'Senior System Architect',
      nodeLevel: 'L4_CLEARANCE',
      biometricRef: 'GTHB_AUTH_SIMULATED',
      loginMethod: 'GITHUB_OAUTH',
      authDate: new Date().toISOString()
    };
    const token = jwt.sign(mockUser, JWT_SECRET, { expiresIn: '6h' });
    res.redirect(`/index.html?token=${token}&method=GitHub_Simulated`);
  }
});

// OAuth Callback handlers (Real exchanges)
app.get('/api/auth/callback/google', async (req, res) => {
  const { code, error } = req.query;
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.get('host');
  const redirectUri = `${protocol}://${host}/api/auth/callback/google`;

  if (error) {
    logSystemActivity(`Google OAuth callback error reported: ${error}`, 'ERROR');
    return res.redirect(`/index.html?error=Google_OAuth_Declined`);
  }

  if (!code) {
    logSystemActivity('Google callback error: Code parameter missing.', 'ERROR');
    return res.redirect(`/index.html?error=Missing_Auth_Code`);
  }

  try {
    logSystemActivity('Exchanging authorization code for Google Access Token...');
    const tokenResponse = await axios.post('https://oauth2.googleapis.com/token', {
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code'
    });

    const { access_token } = tokenResponse.data;
    
    logSystemActivity('Fetching Google User details using access token...');
    const userResponse = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` }
    });

    const googleUser = userResponse.data;
    logSystemActivity(`Google identity verified successfully. User: ${googleUser.email}`, 'SECURITY');

    const cyberUser = {
      username: googleUser.name ? googleUser.name.replace(/\s+/g, '_') : googleUser.email.split('@')[0],
      role: 'Google Core User',
      nodeLevel: 'L3_RESTRICTED',
      biometricRef: `GGL_UID_${googleUser.id.slice(-8)}`,
      loginMethod: 'GOOGLE_OAUTH_REAL',
      authDate: new Date().toISOString()
    };

    const token = jwt.sign(cyberUser, JWT_SECRET, { expiresIn: '6h' });
    res.redirect(`/index.html?token=${token}&method=Google_OAuth`);
  } catch (err) {
    logSystemActivity(`Google Token Exchange or API fetch failed: ${err.message}`, 'ERROR');
    res.redirect(`/index.html?error=Google_Exchange_Failure`);
  }
});

app.get('/api/auth/callback/github', async (req, res) => {
  const { code, error } = req.query;
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.get('host');
  const redirectUri = `${protocol}://${host}/api/auth/callback/github`;

  if (error) {
    logSystemActivity(`GitHub OAuth callback error reported: ${error}`, 'ERROR');
    return res.redirect(`/index.html?error=GitHub_OAuth_Declined`);
  }

  if (!code) {
    logSystemActivity('GitHub callback error: Code parameter missing.', 'ERROR');
    return res.redirect(`/index.html?error=Missing_Auth_Code`);
  }

  try {
    logSystemActivity('Exchanging authorization code for GitHub Access Token...');
    const tokenResponse = await axios.post('https://github.com/login/oauth/access_token', {
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri
    }, {
      headers: { Accept: 'application/json' }
    });

    const { access_token } = tokenResponse.data;
    
    logSystemActivity('Fetching GitHub User details using access token...');
    const userResponse = await axios.get('https://api.github.com/user', {
      headers: { Authorization: `token ${access_token}` }
    });

    const githubUser = userResponse.data;
    logSystemActivity(`GitHub identity verified successfully. User: ${githubUser.login}`, 'SECURITY');

    const cyberUser = {
      username: githubUser.login,
      role: 'GitHub Core User',
      nodeLevel: 'L4_CLEARANCE',
      biometricRef: `GTHB_UID_${String(githubUser.id).slice(-8)}`,
      loginMethod: 'GITHUB_OAUTH_REAL',
      authDate: new Date().toISOString()
    };

    const token = jwt.sign(cyberUser, JWT_SECRET, { expiresIn: '6h' });
    res.redirect(`/index.html?token=${token}&method=GitHub_OAuth`);
  } catch (err) {
    logSystemActivity(`GitHub Token Exchange or API fetch failed: ${err.message}`, 'ERROR');
    res.redirect(`/index.html?error=GitHub_Exchange_Failure`);
  }
});

// Check auth status
app.get('/api/auth/status', verifyAstraCoreToken, (req, res) => {
  res.json({
    status: 'AUTHENTICATED',
    user: req.user
  });
});

/* ==================================================
   🌐 EXTERNAL API INTEGRATIONS (PROXIED & SECURED)
   ================================================== */

// 1. Weather API Proxy
app.get('/api/weather', async (req, res) => {
  const city = req.query.city || 'London';
  
  if (WEATHER_API_KEY) {
    try {
      const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${WEATHER_API_KEY}`;
      const data = await fetchWithRetry(url);
      
      return res.json({
        status: 'SUCCESS',
        source: 'LIVE_OPENWEATHER',
        timestamp: new Date().toISOString(),
        city: data.name,
        country: data.sys.country,
        temp: data.main.temp,
        tempMin: data.main.temp_min,
        tempMax: data.main.temp_max,
        humidity: data.main.humidity,
        windSpeed: data.wind.speed,
        condition: data.weather[0].main,
        description: data.weather[0].description,
        holographicVisibility: Math.min(100, Math.round(data.visibility / 100))
      });
    } catch (err) {
      logSystemActivity(`OpenWeather fetch failed. Activating high-fidelity climate synthetic backup.`, 'ERROR');
    }
  }

  // High-fidelity fallback / simulated data
  const mockWeatherProfiles = {
    london: { temp: 14.5, humidity: 82, wind: 4.8, condition: 'Drizzle', desc: 'holographic neural mist' },
    tokyo: { temp: 21.0, humidity: 55, wind: 3.1, condition: 'Clear', desc: 'neon ambient clarity' },
    newyork: { temp: 18.2, humidity: 67, wind: 7.2, condition: 'Cloudy', desc: 'cyber atmospheric layers' },
    delhi: { temp: 34.6, humidity: 41, wind: 2.5, condition: 'Sunny', desc: 'solar photon intensity' },
    sydney: { temp: 16.8, humidity: 74, wind: 5.9, condition: 'Windy', desc: 'constellation air streams' }
  };

  const key = city.toLowerCase().replace(/[^a-z]/g, '');
  const profile = mockWeatherProfiles[key] || {
    temp: 20.0 + (Math.random() * 10 - 5),
    humidity: 60 + Math.round(Math.random() * 20 - 10),
    wind: 5.0 + (Math.random() * 4 - 2),
    condition: 'Atmospheric Pulsing',
    desc: 'Quantum weather anomaly'
  };

  // Dynamic additions to simulate ticking live data
  profile.temp = parseFloat((profile.temp + (Math.random() * 0.4 - 0.2)).toFixed(1));
  profile.wind = parseFloat((profile.wind + (Math.random() * 0.2 - 0.1)).toFixed(1));

  res.json({
    status: 'SUCCESS',
    source: 'SYNTHETIC_MATRIX_BACKUP',
    timestamp: new Date().toISOString(),
    city: city.charAt(0).toUpperCase() + city.slice(1),
    country: 'NX',
    temp: profile.temp,
    tempMin: profile.temp - 2,
    tempMax: profile.temp + 2,
    humidity: profile.humidity,
    windSpeed: profile.wind,
    condition: profile.condition,
    description: profile.desc,
    holographicVisibility: 98
  });
});

// 2. GitHub Activity Scanner Proxy
app.get('/api/github/:username', async (req, res) => {
  const username = req.params.username;
  
  try {
    logSystemActivity(`Scanning GitHub Profile: ${username}`);
    const userUrl = `https://api.github.com/users/${encodeURIComponent(username)}`;
    
    // We add standard user agent so GitHub API doesn't deny requests
    const headers = { 'User-Agent': 'AstraCore-AI-Platform' };
    
    const profile = await fetchWithRetry(userUrl, { headers });
    
    const reposUrl = `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=5`;
    const repos = await fetchWithRetry(reposUrl, { headers });

    // Format metrics and map repository data
    const scanData = {
      status: 'SUCCESS',
      source: 'LIVE_GITHUB_REST',
      timestamp: new Date().toISOString(),
      profile: {
        username: profile.login,
        avatar: profile.avatar_url,
        name: profile.name || profile.login,
        bio: profile.bio || 'Node has omitted custom descriptions.',
        publicRepos: profile.public_repos,
        followers: profile.followers,
        following: profile.following,
        blog: profile.blog || 'N/A',
        location: profile.location || 'Orbiting Server Hub',
      },
      repositories: repos.map(r => ({
        name: r.name,
        stars: r.stargazers_count,
        forks: r.forks_count,
        language: r.language || 'CyberScript',
        url: r.html_url,
        description: r.description || 'No description logged in repository data node.'
      })),
      activityPulse: Math.min(100, Math.round((profile.public_repos * 4) + (profile.followers * 1.5)))
    };

    res.json(scanData);
  } catch (err) {
    logSystemActivity(`GitHub API scan anomaly for user ${username}. Launching dummy mock diagnostic.`, 'WARNING');
    
    // Provide a beautiful synthetic cyberpunk simulation profile if user not found or rate limited
    res.json({
      status: 'SUCCESS',
      source: 'SYNTHETIC_MATRIX_BACKUP',
      timestamp: new Date().toISOString(),
      profile: {
        username: username,
        avatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&h=150&q=80',
        name: username.toUpperCase() + ' // CORE',
        bio: 'Quantum core administrator. Managing distributed holographic architectures.',
        publicRepos: 42,
        followers: 1337,
        following: 108,
        blog: 'core.astra.io',
        location: 'Sector 7, Neo-Tokyo',
      },
      repositories: [
        { name: 'quantum-neural-net', stars: 256, forks: 48, language: 'JavaScript', url: '#', description: 'Self-healing synaptic network routing scripts.' },
        { name: 'holographic-grid-css', stars: 128, forks: 12, language: 'CSS', url: '#', description: 'Advanced CRT scanline layers and depth blur nodes.' },
        { name: 'biometric-handshake-bypass', stars: 512, forks: 94, language: 'C++', url: '#', description: 'L4 firewall override decrypter protocols.' },
        { name: 'astra-core-express-server', stars: 64, forks: 8, language: 'JavaScript', url: '#', description: 'High-speed REST API data hub and response timers.' }
      ],
      activityPulse: 89
    });
  }
});

// 3. Live Intelligence Feed (News Proxy)
app.get('/api/news', async (req, res) => {
  if (NEWS_API_KEY) {
    try {
      const url = `https://newsapi.org/v2/top-headlines?category=technology&language=en&pageSize=6&apiKey=${NEWS_API_KEY}`;
      const data = await fetchWithRetry(url);
      
      if (data.articles && data.articles.length > 0) {
        return res.json({
          status: 'SUCCESS',
          source: 'LIVE_NEWS_API',
          timestamp: new Date().toISOString(),
          articles: data.articles.map(art => ({
            title: art.title,
            description: art.description || 'System intelligence has collected this data node.',
            sourceName: art.source.name,
            url: art.url,
            publishedAt: art.publishedAt,
            urlToImage: art.urlToImage || 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80'
          }))
        });
      }
    } catch (err) {
      logSystemActivity('News API fetch error. Deploying galactic synthetic briefings.', 'ERROR');
    }
  }

  // Futuristic intelligence feed backup
  res.json({
    status: 'SUCCESS',
    source: 'SYNTHETIC_MATRIX_BACKUP',
    timestamp: new Date().toISOString(),
    articles: [
      {
        title: 'Astra AI Core Achieves Self-healing Quantum Supremacy',
        description: 'Astra Core development teams confirm their central neural mainframe successfully corrected 99.8% of subatomic processing anomalies automatically.',
        sourceName: 'ASTRA CORE WIRE',
        url: '#',
        publishedAt: new Date().toISOString(),
        urlToImage: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80'
      },
      {
        title: 'Global Solar Photon Surge Causes Satellite Orbital Realignments',
        description: 'An unexpected solar radiation release from Sector 9 has triggered autonomous shields in telecommunication nodes.',
        sourceName: 'COSMIC MATRIX WING',
        url: '#',
        publishedAt: new Date(Date.now() - 3600000).toISOString(),
        urlToImage: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=600&q=80'
      },
      {
        title: 'Distributed Cyber-Node Grid Secures Biometric Firewall Standard',
        description: 'L4 security commands release updated crypt-handshake algorithms, drastically limiting unauthorized network penetration rates globally.',
        sourceName: 'CYBER SECURITY GRID',
        url: '#',
        publishedAt: new Date(Date.now() - 7200000).toISOString(),
        urlToImage: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80'
      },
      {
        title: 'Quantum Financial Ticker Displays Extreme Volatility',
        description: 'The global electronic exchange system experiences automated node corrections as AI networks adjust currency models.',
        sourceName: 'ASTRA CORE MARKET MONITOR',
        url: '#',
        publishedAt: new Date(Date.now() - 14400000).toISOString(),
        urlToImage: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=600&q=80'
      }
    ]
  });
});

// 4. Financial Pulse (Currency API Proxy & Simulations)
app.get('/api/currency', (req, res) => {
  // We simulate live fluctuating rates for multiple currencies compared to USD
  // Add minor variations to rates to show they are live-updated on the dashboard
  const baseRates = {
    EUR: 0.92,
    GBP: 0.79,
    JPY: 155.45,
    INR: 83.35,
    CAD: 1.36
  };

  const currentRates = {};
  const sparks = {};

  Object.keys(baseRates).forEach(cur => {
    // Introduce dynamic fluctuation: +/- 0.15% per call
    const fluctuationPercent = (Math.random() * 0.3 - 0.15) / 100;
    currentRates[cur] = parseFloat((baseRates[cur] * (1 + fluctuationPercent)).toFixed(4));
    
    // Generate a mini sparkline array of recent simulated hourly trends (10 values)
    const trend = [];
    let price = baseRates[cur];
    for (let i = 0; i < 8; i++) {
      price = price * (1 + (Math.random() * 0.4 - 0.2) / 100);
      trend.push(parseFloat(price.toFixed(3)));
    }
    trend.push(currentRates[cur]);
    sparks[cur] = trend;
  });

  res.json({
    status: 'SUCCESS',
    source: 'LIVE_SYNTHETIC_MARKET',
    timestamp: new Date().toISOString(),
    baseCurrency: 'USD',
    rates: currentRates,
    sparklines: sparks,
    volatilityIndex: parseFloat((Math.random() * 2 + 1.2).toFixed(2)) + '%'
  });
});

// 5. Quotes API (Tactical AI Insight Terminal Logs)
app.get('/api/quotes', (req, res) => {
  const quantumInsights = [
    { quote: "Technology is best when it brings people together in distributed cryptographic safety.", author: "Astra Core V1" },
    { quote: "The future belongs to the architectures that self-heal before the anomaly becomes a core break.", author: "Synthesizer AI" },
    { quote: "Data is the quantum electricity powering the neural constellations of modern humanity.", author: "Platform Architect" },
    { quote: "Reality is merely a highly complex projection rendered by carbon-based processing units.", author: "Cyber Philosopher" },
    { quote: "To override a firewall, one must not fight the grid; one must become the harmonic pulse.", author: "Decryptor Command" },
    { quote: "In the depth of Void Black code, the Neon Gold stars represent compiling truths.", author: "Astra Core Sentinel" }
  ];

  const randomIdx = Math.floor(Math.random() * quantumInsights.length);
  
  res.json({
    status: 'SUCCESS',
    timestamp: new Date().toISOString(),
    insight: quantumInsights[randomIdx],
    systemUptime: Math.round((Date.now() - systemAnalytics.systemUptimeStart) / 1000)
  });
});

// 6. Analytics API (Request Analytics & System Logs HUD)
app.get('/api/analytics', (req, res) => {
  const uptime = Math.round((Date.now() - systemAnalytics.systemUptimeStart) / 1000);
  
  // Calculate average latency
  const sumLatencies = systemAnalytics.latencies.reduce((a, b) => a + b, 0);
  const avgLatency = systemAnalytics.latencies.length > 0
    ? Math.round(sumLatencies / systemAnalytics.latencies.length)
    : 12; // default fallback

  res.json({
    status: 'SUCCESS',
    timestamp: new Date().toISOString(),
    metrics: {
      uptimeSeconds: uptime,
      totalCalls: systemAnalytics.totalRequests,
      successCalls: systemAnalytics.successfulRequests,
      failCalls: systemAnalytics.failedRequests,
      errRate: systemAnalytics.totalRequests > 0 
        ? parseFloat(((systemAnalytics.failedRequests / systemAnalytics.totalRequests) * 100).toFixed(2))
        : 0.00,
      avgLatencyMs: avgLatency,
      systemStability: Math.max(88, 100 - (systemAnalytics.errorCount * 2)),
      overheatPercentage: Math.min(100, Math.round((systemAnalytics.totalRequests % 150) / 1.5))
    },
    endpointHits: systemAnalytics.endpointHits,
    systemLogs: systemAnalytics.statusTimeline.slice(-15) // send last 15 system logs
  });
});

/* ==================================================
   🚀 SERVER DEPLOYMENT BOOT SEQUENCE
   ================================================== */

app.listen(PORT, () => {
  logSystemActivity(`Astra Core Mainframe activated successfully.`, 'SUCCESS');
  logSystemActivity(`HTTP Node listening on port ${PORT} [NODE_ENV=production].`, 'SUCCESS');
  logSystemActivity(`Rate limiter active. Threshold limit: 150 calls/15m.`, 'SUCCESS');
  logSystemActivity(`Biometric authentication override available for Guest Terminals.`, 'SECURITY');
});
