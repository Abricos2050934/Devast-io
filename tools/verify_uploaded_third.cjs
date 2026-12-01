const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {chromium} = require('playwright-core');

const output = process.argv[2];
if (!output) throw Error('Usage: node tools/verify_uploaded_third.cjs output-directory');
const clientPath = path.join(output, 'client.js');
const resourcePath = path.join(output, 'Devast-io-Third-Updated.json');
const client = fs.readFileSync(clientPath, 'utf8');
const resource = JSON.parse(fs.readFileSync(resourcePath, 'utf8'));
const rule = resource.data.find(group => group.id === 'd4')?.rules.find(item => item.fileId === 'f276');
if (!rule || rule.file !== client || !rule.on) throw Error('Resource Override does not embed the generated third client exactly');
if (rule.match !== '*://devast.io/js/u86nYlvtmJS6lWntVKCCO.js*') throw Error('Resource Override match is not pinned to the current game client');

(async () => {
  const report = {
    scope: 'Current Devast homepage with local third-client substitution; menu only, no game-server login',
    clientSha256: crypto.createHash('sha256').update(client).digest('hex'),
    pageErrors: [],
    consoleErrors: []
  };
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
    proxy: process.env.HTTPS_PROXY ? {server: process.env.HTTPS_PROXY} : undefined
  });
  try {
    const context = await browser.newContext({ignoreHTTPSErrors: true, viewport: {width: 1280, height: 800}});
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'devast.io' && url.pathname.startsWith('/js/') && url.pathname.endsWith('.js')) {
        return route.fulfill({status: 200, contentType: 'text/javascript; charset=utf-8', body: client});
      }
      if (url.hostname === 'devast.io') return route.continue();
      if (url.hostname === 'webgames.io' && url.pathname === '/js/widget.min.js') {
        return route.fulfill({status: 200, contentType: 'text/javascript', body: 'window.Widget={init(){},filter:v=>v,isBlocked:0,preroll(){},createAdPlayer(){}};'});
      }
      return route.abort();
    });
    const page = await context.newPage();
    page.on('pageerror', error => report.pageErrors.push((error.stack || error.message).slice(0, 1000)));
    page.on('console', event => {
      if (event.type() === 'error' && report.consoleErrors.length < 20) report.consoleErrors.push(event.text().slice(0, 500));
    });
    const response = await page.goto('https://devast.io/', {waitUntil: 'domcontentloaded', timeout: 60000});
    await page.locator('#nicknameInput').waitFor({state: 'visible', timeout: 30000});
    await page.waitForFunction(() => !!window.MOD && !!window.GROK_MOD && !!window.Aimbot && !!window.AimbotMenu, {timeout: 30000});
    await page.waitForTimeout(1500);
    report.http = response.status();
    report.browser = browser.version();
    report.runtime = await page.evaluate(() => ({
      menu: !!window.AimbotMenu,
      aim: !!window.Aimbot,
      targets: !!window.GetAllTargets,
      grok: !!window.GROK_MOD,
      overlay: !!document.getElementById('d4-aim-overlay'),
      camera: !!window.__d4Camera,
      aimKey: window.MOD?.AimbotKey,
      modFolders: window.AimbotMenu ? Object.keys(window.AimbotMenu.__folders) : []
    }));
    report.moduleChecks = await page.evaluate(async () => {
      const packets = [];
      const originalTransport = globalThis.__autoPortAimbotPacketTransport;
      globalThis.__autoPortAimbotPacketTransport = packet => packets.push(packet.slice());
      try {
        Aimbot.send([6, 123]);
        const target = GetAllTargets.getPlayerById(2);
        target.update(100, 200);
        target.update(110, 220);
        const fallback = Aimbot.packetAngle(77);
        const beforeAim = MOD.AimBotEnabled;
        dispatchEvent(new KeyboardEvent('keydown', {code: MOD.AimbotKey, key: 'z'}));
        const toggledAim = MOD.AimBotEnabled !== beforeAim;
        dispatchEvent(new KeyboardEvent('keydown', {code: MOD.AimbotKey, key: 'z'}));
        const beforeList = GROK_MOD.PlayersListEnabled;
        dispatchEvent(new KeyboardEvent('keydown', {code: GROK_MOD.PlayersListKey, key: 'l'}));
        const toggledList = GROK_MOD.PlayersListEnabled !== beforeList;
        const syntheticView = {
          canvas: {width: 1920, height: 1080},
          rect: {left: 17, top: 23, width: 960, height: 540},
          scale: 1.75,
          offsetX: -420,
          offsetY: 90
        };
        const clientPoint = {x: 497, y: 293};
        const worldPoint = __d4Camera.toWorld(clientPoint, syntheticView);
        const roundTrip = __d4Camera.toClient(worldPoint, syntheticView);
        const expectedX = ((clientPoint.x - syntheticView.rect.left) * syntheticView.canvas.width / syntheticView.rect.width) / syntheticView.scale - syntheticView.offsetX;
        const expectedY = ((clientPoint.y - syntheticView.rect.top) * syntheticView.canvas.height / syntheticView.rect.height) / syntheticView.scale - syntheticView.offsetY;
        const cameraProjection = Math.abs(worldPoint.x - expectedX) < 1e-9 &&
          Math.abs(worldPoint.y - expectedY) < 1e-9 &&
          Math.abs(roundTrip.x - clientPoint.x) < 1e-9 &&
          Math.abs(roundTrip.y - clientPoint.y) < 1e-9;
        GetAllTargets.lines[0].reset(-1, -1, -1, -1);
        const finiteLineReset = [GetAllTargets.lines[0].x1, GetAllTargets.lines[0].y1,
          GetAllTargets.lines[0].x2, GetAllTargets.lines[0].y2].every(Number.isFinite);
        return {
          transport: packets.length === 1 && packets[0][0] === 6 && packets[0][1] === 123,
          targetHistory: target.x === 110 && target.y === 220 && target.prevX[0] === 100 && target.prevY[0] === 200,
          disabledFallback: fallback === 77,
          toggledAim,
          toggledList,
          cameraProjection,
          finiteLineReset
        };
      } finally {
        globalThis.__autoPortAimbotPacketTransport = originalTransport;
      }
    });
    const requiredRuntime = ['menu', 'aim', 'targets', 'grok', 'overlay', 'camera'];
    if (report.http !== 200 || report.pageErrors.length || !requiredRuntime.every(key => report.runtime[key])) {
      throw Error('Third-client browser startup failed: ' + JSON.stringify(report));
    }
    if (!Object.values(report.moduleChecks).every(Boolean)) throw Error('Third-client module check failed: ' + JSON.stringify(report.moduleChecks));
    report.status = 'passed';
    fs.writeFileSync(path.join(output, 'browser-check.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
