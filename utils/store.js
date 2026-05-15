const fs   = require('fs');
const path = require('path');

const CONFIGS_FILE  = path.join(__dirname, '../data/configs.json');
const PENDING_FILE  = path.join(__dirname, '../data/pending.json');

function readJSON(file) {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {}
  return {};
}

function writeJSON(file, data) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
  } catch (e) {
    console.warn('⚠️ Zapis pliku nieudany:', e.message);
  }
}

// ── Konfiguracje paneli weryfikacji ───────────────────────────────────────
let configs = readJSON(CONFIGS_FILE);

function saveConfig(id, cfg)  { configs[id] = cfg; writeJSON(CONFIGS_FILE, configs); }
function getConfig(id)        { return configs[id] || null; }

// ── Oczekujące OAuth state (tymczasowe, w pamięci + plik) ─────────────────
let pending = {};

function savePending(state, data) {
  pending[state] = data;
}

function getPending(state) {
  const entry = pending[state];
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    delete pending[state];
    return null;
  }
  return entry;
}

function deletePending(state) {
  delete pending[state];
}

// Co 5 minut czyść przeterminowane stany
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of Object.entries(pending)) {
    if (now > v.expiresAt) delete pending[k];
  }
}, 5 * 60 * 1000);

module.exports = { saveConfig, getConfig, savePending, getPending, deletePending };
