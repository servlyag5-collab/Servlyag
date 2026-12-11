// Takes store screenshots of the local web app with headless Chrome (DevTools protocol, no installs).
// node shoot.js <outDir> <width> <height> <dpr>
const { spawn } = require('child_process');
const path = require('path');
const [outDir, W, H, DPR] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5]];
const BASE = 'http://localhost:8090';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Start every run logged out: a fresh browser profile.
require('fs').rmSync(path.join(require('os').tmpdir(), 'servly-shots-profile'), { recursive: true, force: true });
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9333',
  '--user-data-dir=' + path.join(require('os').tmpdir(), 'servly-shots-profile'), '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let id = 0; const waiting = {};
async function main() {
  let ws;
  for (let i = 0; i < 40; i++) { try { const list = await (await fetch('http://127.0.0.1:9333/json')).json(); const pg = list.find((t) => t.type === 'page'); if (pg) { ws = new WebSocket(pg.webSocketDebuggerUrl); break; } } catch {} await sleep(250); }
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waiting[m.id]) { waiting[m.id](m); delete waiting[m.id]; } });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; waiting[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: true });
  await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  // Waits until the page shows the expected words (so the opening animation is over), then a little longer for photos.
  const go = async (url, wait = 7000, expect) => { await send('Page.navigate', { url: BASE + url }); await sleep(wait); if (expect) { for (let i = 0; i < 40; i++) { if (await js(`document.body.innerText.includes(${JSON.stringify(expect)})`)) break; await sleep(500); } await sleep(2500); } };
  const shot = async (name) => { await js(`[...document.querySelectorAll('body *')].forEach(e => { const s = getComputedStyle(e); if (s.position === 'fixed' && e.getBoundingClientRect().width < 120 && e.getBoundingClientRect().left < 60) e.style.display = 'none'; }); 1`); const r = await send('Page.captureScreenshot', { format: 'png' }); require('fs').writeFileSync(path.join(outDir, name + '.png'), Buffer.from(r.result.data, 'base64')); console.log('saved', name); };
  const clickText = (t) => js(`(() => { const el = [...document.querySelectorAll('div,span,a,button')].reverse().find(e => e.innerText && e.innerText.trim() === ${JSON.stringify(t)}); if (!el) return 'none'; el.click(); return 'ok'; })()`);
  const creds = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'supabase', 'demo-screenshots', 'logins.local.json'), 'utf8'));
  const seen = `localStorage.setItem('servly.guide.seen','1'); localStorage.setItem('servly.logoTip.seen','1'); localStorage.setItem('servly.merchantGuide.seen','1'); 1`;
  // Logs in through the app's own login page (made-up test accounts, this computer only).
  const login = async (email) => {
    await go('/login', 4000, 'Email');
    await js(`document.querySelector('input[placeholder="Email"]').focus()`); await send('Input.insertText', { text: email });
    await js(`document.querySelector('input[placeholder="Password"]').focus()`); await send('Input.insertText', { text: creds[email] });
    await sleep(300); await clickText('Log in'); await sleep(5000);
  };
  const logout = () => js(`localStorage.clear(); ${seen}`);
  await go('/', 2000); await js(seen);
  // 1 Home
  await go('/', 4000, 'Popular picks'); await shot('1-home');
  // 2 Search
  await js(`document.querySelector('input[placeholder^="What do you need"]').focus()`);
  await send('Input.insertText', { text: 'makeup' }); await sleep(2500);
  await clickText('Search services'); await sleep(4000);
  await js(`document.activeElement && document.activeElement.blur(); 1`); await sleep(800);
  await shot('2-search');
  // 3 Listing (Business plan layout)
  await go('/service/4c1343a3-0a54-4933-b687-f05182d97e8e', 4000, 'Takes bookings'); await shot('3-listing');
  // 5 The booking chat, on the customer's phone
  await login('kerryann@shots.servly.test');
  // 4 Business profile with reviews (logged in: guests don't see reviewer names)
  await go('/business/74cb5203-bc81-4a1e-bce3-a6de99412806', 4000, 'Akeisha'); await shot('4-business');
  await go('/messages', 4000, 'Dolled Up 268'); await clickText('Dolled Up 268'); await sleep(5000);
  await js(`[...document.querySelectorAll('div')].forEach(d => { if (d.scrollHeight > d.clientHeight + 20 && getComputedStyle(d).overflowY !== 'visible') d.scrollTop = d.scrollHeight; }); 1`); await sleep(1200);
  await shot('5-chat');
  // 6 Offer a service, as the makeup artist (merchant view)
  await logout(); await login('dolledup@shots.servly.test');
  await js(`localStorage.setItem('servly.mode','merchant'); 1`);
  await go('/offer', 4000, 'Your business'); await shot('6-offer');
  await logout();
  ws.close(); chrome.kill();
}
main().catch((e) => { console.error(e); chrome.kill(); process.exit(1); });
