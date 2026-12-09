// Server-only DeepL integration. The API key is deliberately never sent to
// the browser. Failed translations fall back to the original text.
const storage = require('./persistentState');
const operationsStore = require('./operationsStore');

let cache = {};
let cooldownUntil = 0;
let lastRateLimitLogAt = 0;
let health = { requests:0, translated:0, failures:0, rateLimits:0, lastError:null, lastErrorAt:null, lastSuccessAt:null };

async function bootstrap() {
  cache = await storage.load('translations.json', {});
}

function enabled() {
  return Boolean(process.env.DEEPL_API_KEY) && operationsStore.store().featureFlags?.deepl !== false;
}

const TARGETS = { en: 'EN-US', cs: 'CS' };

async function translate(text, targetLanguage) {
  const source = String(text || '');
  if (!source || !TARGETS[targetLanguage] || !enabled()) return source;

  const result = await translateBatch([source], targetLanguage);
  return result[source] || source;
}

async function translateBatch(texts, targetLanguage) {
  const lang = TARGETS[targetLanguage] ? targetLanguage : 'en';
  const sources = [...new Set((Array.isArray(texts) ? texts : []).map(value=>String(value||'').trim()).filter(Boolean))].slice(0,40);
  const output = Object.fromEntries(sources.map(source=>[source,cache[`${lang}:${source}`]||source]));
  if (!sources.length || !TARGETS[lang] || !enabled() || Date.now() < cooldownUntil) return output;
  const missing = sources.filter(source=>!cache[`${lang}:${source}`]);
  if (!missing.length) return output;
  health.requests += 1;

  const endpoint = process.env.DEEPL_API_URL || 'https://api-free.deepl.com/v2/translate';
  try {
    const body = new URLSearchParams({ target_lang: TARGETS[lang], source_lang: 'UK' });
    missing.forEach(source=>body.append('text',source));
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `DeepL-Auth-Key ${process.env.DEEPL_API_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });
    if (response.status === 429) {
      health.rateLimits += 1; health.lastError='DeepL HTTP 429'; health.lastErrorAt=new Date().toISOString();
      cooldownUntil = Date.now() + 2 * 60 * 1000;
      if (Date.now() - lastRateLimitLogAt > 60 * 1000) { console.warn('[translation] DeepL rate limit reached; pausing for 2 minutes'); lastRateLimitLogAt=Date.now(); }
      return output;
    }
    if (!response.ok) throw new Error(`DeepL HTTP ${response.status}`);
    const result = await response.json();
    missing.forEach((source,index)=>{const translated=result?.translations?.[index]?.text;if(translated){cache[`${lang}:${source}`]=translated;output[source]=translated;}});
    health.translated += missing.filter(source=>output[source]!==source).length; health.lastSuccessAt=new Date().toISOString();
    Promise.resolve(storage.save('translations.json', cache)).catch(()=>{});
    return output;
  } catch (error) {
    health.failures += 1; health.lastError=error.message; health.lastErrorAt=new Date().toISOString();
    console.error('[translation] DeepL:', error.message);
    return output;
  }
}

function status(){return {...health,enabled:enabled(),cacheSize:Object.keys(cache).length,cooldownUntil:cooldownUntil?new Date(cooldownUntil).toISOString():null};}
function clearCache(){const removed=Object.keys(cache).length;cache={};storage.save('translations.json',cache);return removed;}
function setManual(source,translated,language='en'){const key=String(source||'').trim(),value=String(translated||'').trim(),lang=TARGETS[language]?language:'en';if(!key||!value)throw new Error('Вкажіть оригінал і переклад');cache[`${lang}:${key}`]=value;storage.save('translations.json',cache);return {source:key,translated:value,language:lang};}

async function forEmail(email, text, getUser) {
  return translate(text, getUser(email)?.language || 'uk');
}

module.exports = { bootstrap, enabled, translate, translateBatch, forEmail, status, clearCache, setManual };
