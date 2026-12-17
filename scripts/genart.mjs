// Generates concept art with the Gemini image API from a prompt file.
// Usage: GEMINI_API_KEY=... node scripts/genart.mjs art/prompts/test.json
// Writes art/gen/<batch>/<id>.<ext> and art/gen/<batch>/log.json. Never prints the key.
// spec.mode "batch" uses the Batch API (half price, async): submits one job, polls,
// and if it is still running when the time runs out, leaves pending.json so the
// next run of the same file resumes polling instead of paying twice.
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';

const key = process.env.GEMINI_API_KEY;
if (!key) { console.error('GEMINI_API_KEY is not set'); process.exit(1); }
const file = process.argv[2] ?? 'art/prompts/test.json';
const spec = JSON.parse(readFileSync(file, 'utf8'));
const only = (process.env.ONLY ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const outDir = `art/gen/${spec.batch}`;
mkdirSync(outDir, { recursive: true });
const API = 'https://generativelanguage.googleapis.com/v1beta';
const headers = { 'content-type': 'application/json', 'x-goog-api-key': key };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, init = {}) {
  const r = await fetch(`${API}/${path}`, { headers, ...init });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} ${(j.error?.message ?? '').slice(0, 1200)} ${JSON.stringify(j.error?.details ?? []).slice(0, 800)}`);
  return j;
}

let available = [];
try {
  const j = await call('models?pageSize=1000');
  available = (j.models ?? []).map((m) => m.name.replace('models/', '')).filter((n) => /image|banana/i.test(n));
  console.log('image models visible:', available.join(', ') || '(none)');
} catch (e) { console.log('model list failed:', String(e).slice(0, 200)); }

const wanted = [process.env.MODEL, ...(spec.models ?? [])].filter(Boolean);
const all = [...wanted.filter((m) => available.includes(m)), ...wanted.filter((m) => !available.includes(m)), ...available.filter((m) => !wanted.includes(m))];
const models = spec.fallback === false ? all.filter((m) => wanted.includes(m)) : all;

const items = spec.items.filter((it) => !only.length || only.includes(it.id));
const promptOf = (it) => [spec.style.common, spec.style[it.kind] ?? '', it.prompt].join('\n\n');
const requestOf = (it) => {
  const imageConfig = { aspectRatio: it.aspect ?? '1:1' };
  const size = it.size ?? spec.sizes?.[it.kind];
  if (size) imageConfig.imageSize = size;
  return { contents: [{ role: 'user', parts: [{ text: promptOf(it) }] }], generationConfig: { responseModalities: ['IMAGE'], imageConfig } };
};
function imageOf(resp) {
  const c = resp?.candidates?.[0];
  const img = (c?.content?.parts ?? []).find((p) => p.inlineData ?? p.inline_data);
  if (!img) throw new Error(`no image (finish: ${c?.finishReason ?? resp?.promptFeedback?.blockReason ?? '?'})`);
  return img.inlineData ?? img.inline_data;
}
function save(it, d) {
  const ext = (d.mimeType ?? d.mime_type ?? 'image/png').split('/')[1].replace('jpeg', 'jpg');
  writeFileSync(`${outDir}/${it.id}.${ext}`, Buffer.from(d.data, 'base64'));
  return `${it.id}.${ext}`;
}

const log = { batch: spec.batch, mode: spec.mode ?? 'direct', at: new Date().toISOString(), modelsVisible: available, items: [] };
let ok = 0;

if (spec.mode === 'batch') {
  const model = models[0];
  const pendingPath = `${outDir}/pending.json`;
  let job;
  if (existsSync(pendingPath)) {
    job = JSON.parse(readFileSync(pendingPath, 'utf8'));
    console.log('resuming', job.name);
  } else {
    const body = { batch: { displayName: `${spec.batch}-${Date.now()}`, inputConfig: { requests: { requests: items.map((it) => ({ request: requestOf(it), metadata: { key: it.id } })) } } } };
    const op = await call(`models/${model}:batchGenerateContent`, { method: 'POST', body: JSON.stringify(body) });
    job = { name: op.name ?? op.metadata?.name, model, ids: items.map((it) => it.id) };
    writeFileSync(pendingPath, JSON.stringify(job, null, 2) + '\n');
    console.log('submitted', job.name, 'with', items.length, 'requests to', model);
  }
  log.job = job.name; log.model = job.model;
  const deadline = Date.now() + (Number(process.env.POLL_MIN ?? 50) * 60_000);
  let state = '?', res;
  while (Date.now() < deadline) {
    res = await call(job.name);
    state = res.metadata?.state ?? res.state ?? (res.done ? 'done' : '?');
    console.log(new Date().toISOString(), state);
    if (res.done || /SUCCEEDED|FAILED|CANCELLED|EXPIRED/.test(state)) break;
    await sleep(30_000);
  }
  log.state = state;
  if (!(res?.done || /SUCCEEDED|FAILED|CANCELLED|EXPIRED/.test(state))) {
    console.log('still running; pending.json kept for the next run');
  } else {
    rmSync(pendingPath);
    const out = res.response?.inlinedResponses?.inlinedResponses ?? res.metadata?.output?.inlinedResponses?.inlinedResponses ?? res.dest?.inlinedResponses ?? [];
    if (!out.length) log.raw = JSON.stringify(res).slice(0, 3000);
    out.forEach((r, i) => {
      const id = r.metadata?.key ?? job.ids[i];
      const it = spec.items.find((x) => x.id === id) ?? { id };
      try {
        if (r.error) throw new Error(JSON.stringify(r.error).slice(0, 500));
        const f = save(it, imageOf(r.response));
        log.items.push({ id, model: job.model, file: f }); ok++;
        console.log(`ok ${id}`);
      } catch (e) {
        log.items.push({ id, model: job.model, error: String(e.message ?? e) });
        console.log(`fail ${id}: ${String(e.message ?? e)}`);
      }
    });
  }
} else {
  for (const it of items) {
    for (const model of models) {
      try {
        const j = await call(`models/${model}:generateContent`, { method: 'POST', body: JSON.stringify(requestOf(it)) });
        const f = save(it, imageOf(j));
        log.items.push({ id: it.id, model, file: f }); ok++;
        console.log(`ok ${it.id} via ${model}`);
        break;
      } catch (e) {
        console.log(`fail ${it.id} via ${model}: ${String(e.message ?? e)}`);
        log.items.push({ id: it.id, model, error: String(e.message ?? e) });
      }
    }
  }
}
writeFileSync(`${outDir}/log.json`, JSON.stringify(log, null, 2) + '\n');
console.log(`${ok}/${items.length} images`);
