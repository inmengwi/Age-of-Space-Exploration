import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Every file under public/, as paths relative to it. */
function publicFiles(dir = 'public'): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? publicFiles(p) : [p];
  });
}

/**
 * Emits sw.js at build time from src/sw.template.js, filling in the list of
 * files to precache (the built bundle plus public/) and a version hash, so the
 * installed app works offline and updates when any file changes.
 */
function serviceWorker(): Plugin {
  return {
    name: 'aose-service-worker',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const pub = publicFiles();
      const files = ['./', ...Object.keys(bundle), ...pub.map((p) => relative('public', p).split('\\').join('/'))]
        .filter((f) => !f.endsWith('.map') && f !== 'sw.js');
      const template = readFileSync('src/sw.template.js', 'utf8');
      const hash = createHash('sha256').update(template);
      for (const item of Object.values(bundle)) hash.update(item.type === 'chunk' ? item.code : item.source);
      for (const p of pub) hash.update(readFileSync(p));
      const version = hash.digest('hex').slice(0, 12);
      const source = template
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(files.map((f) => (f.startsWith('./') ? f : './' + f))));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

// base './' so the build works from any sub-path (e.g. GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [serviceWorker()],
});
