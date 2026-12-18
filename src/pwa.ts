/// <reference types="vite/client" />
/**
 * Installable app (PWA): registers the service worker built by vite.config.ts,
 * offers the browser's install prompt, and tells the player when a newer
 * version is ready.
 */

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((f) => f());
/** Set when the player taps "update now": the next controller change reloads. */
let applying = false;

/** True when running as the installed app rather than in a browser tab. */
export function isStandalone(): boolean {
  return matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}

/** iPhone/iPad Safari has no install prompt: the player adds it from the share menu. */
export function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** What the title screen can offer: the browser prompt, iOS instructions, or nothing. */
export function installOption(): 'prompt' | 'ios' | null {
  if (isStandalone()) return null;
  if (deferred) return 'prompt';
  return isIos() ? 'ios' : null;
}

/** Calls back when installOption() may have changed. */
export function onInstallChange(f: () => void) {
  listeners.add(f);
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const p = deferred;
  deferred = null;
  await p.prompt();
  const { outcome } = await p.userChoice;
  changed();
  return outcome === 'accepted';
}

function showUpdate(worker: ServiceWorker) {
  if (document.querySelector('.pwa-update')) return;
  const bar = document.createElement('div');
  bar.className = 'pwa-update';
  bar.innerHTML = `<span>새 버전이 준비되었다.</span><button class="primary">지금 적용</button><button class="ghost">나중에</button>`;
  const [apply, later] = bar.querySelectorAll('button');
  apply.onclick = () => {
    apply.disabled = true;
    applying = true;
    worker.postMessage('skip-waiting');
  };
  later.onclick = () => bar.remove();
  document.body.append(bar);
}

export function initPwa() {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPrompt;
    changed();
  });
  addEventListener('appinstalled', () => {
    deferred = null;
    changed();
  });

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      // A new version took over because the player tapped "update now": reload into it.
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!applying) return;
        applying = false;
        location.reload();
      });
      if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(w);
        });
      });
      // Long sessions in the installed app: look for updates every hour.
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    } catch {
      /* offline support is a bonus; the game runs without it */
    }
  });
}
