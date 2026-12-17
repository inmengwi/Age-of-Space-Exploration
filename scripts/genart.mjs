// Generates concept art with the Gemini image API from a prompt file.
// Usage: GEMINI_API_KEY=... node scripts/genart.mjs art/prompts/test.json
// Writes art/gen/<batch>/<id>.<ext> and art/gen/<batch>/log.json. Never prints the key.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const key = process.env.GEMINI_API_KEY;
if (!key) { console.error('GEMINI_API_KEY is not set'); process.exit(1); }
const file = process.argv[2] ?? 'art/prompts/test.json';
const spec = JSON.parse(readFileSync(file, 'utf8'));
const only = (process.env.ONLY ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const outDir = `art/gen/${spec.batch}`;
mkdirSync(outDir, { recursive: true });
const API = 'https://generativelanguage.googleapis.com/v1beta';
const headers = { 'content-type': 'application/json', 'x-goog-api-key': key };

// Which image models does this key see? (Logged so the batch run can pick one.)
let available = [];
try {
  const r = await fetch(`${API}/models?pageSize=1000`, { headers });
  const j = await r.json();
  available = (j.models ?? []).map((m) => m.name.replace('models/', '')).filter((n) => /image|banana/i.test(n));
  console.log('image models visible:', available.join(', ') || '(none)');
} catch (e) { console.log('model list failed:', String(e).slice(0, 200)); }

const wanted = [process.env.MODEL, ...(spec.models ?? [])].filter(Boolean);
const all = [...wanted.filter((m) => available.includes(m)), ...wanted.filter((m) => !available.includes(m)), ...available.filter((m) => !wanted.includes(m))];
const models = spec.fallback === false ? all.filter((m) => wanted.includes(m)) : all;

async function gen(model, text, aspect) {
  const body = {
    contents: [{ parts: [{ text }] }],
    generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: aspect } },
  };
  const r = await fetch(`${API}/models/${model}:generateContent`, { method: 'POST', headers, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} ${(j.error?.message ?? '').slice(0, 1200)} ${JSON.stringify(j.error?.details ?? []).slice(0, 1500)}`);
  const parts = j.candidates?.[0]?.content?.parts ?? [];
  const img = parts.find((p) => p.inlineData ?? p.inline_data);
  if (!img) throw new Error(`no image (finish: ${j.candidates?.[0]?.finishReason ?? j.promptFeedback?.blockReason ?? '?'})`);
  return img.inlineData ?? img.inline_data;
}

const log = { batch: spec.batch, at: new Date().toISOString(), modelsVisible: available, items: [] };
let failures = 0;
for (const it of spec.items) {
  if (only.length && !only.includes(it.id)) continue;
  const text = [spec.style.common, spec.style[it.kind] ?? '', it.prompt].join('\n\n');
  let done = false;
  for (const model of models) {
    try {
      const d = await gen(model, text, it.aspect ?? '1:1');
      const ext = (d.mimeType ?? d.mime_type ?? 'image/png').split('/')[1].replace('jpeg', 'jpg');
      writeFileSync(`${outDir}/${it.id}.${ext}`, Buffer.from(d.data, 'base64'));
      log.items.push({ id: it.id, model, file: `${it.id}.${ext}` });
      console.log(`ok ${it.id} via ${model}`);
      done = true;
      break;
    } catch (e) {
      console.log(`fail ${it.id} via ${model}: ${String(e.message ?? e)}`);
      log.items.push({ id: it.id, model, error: String(e.message ?? e) });
    }
  }
  if (!done) failures++;
}
writeFileSync(`${outDir}/log.json`, JSON.stringify(log, null, 2) + '\n');
process.exit(failures === spec.items.length ? 1 : 0);
