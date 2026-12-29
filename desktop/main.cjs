const { app, BrowserWindow, Menu, dialog, shell, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { ORIGIN, ROUTES, classify } = require('./policy.cjs');
const smoke = process.argv.includes('--smoke-test') && process.env.FORGED_SMOKE_RESULT;
let window;
let showingOffline = false;
if (smoke) app.setPath('userData', fs.mkdtempSync(path.join(app.getPath('temp'), 'forged-smoke-')));
app.setAppUserModelId('br.com.forgedconvergence.client');

function navigate(route) {
  if (window && !window.isDestroyed()) { showingOffline = false; void window.loadURL(ORIGIN + route).catch(() => {}); }
}
async function external(url) {
  if (classify(url) !== 'external' || !window || window.isDestroyed()) return;
  const host = new URL(url).hostname;
  const { response } = await dialog.showMessageBox(window, {
    type: 'question', title: 'Abrir site externo', message: 'Abrir ' + host + ' no seu navegador?',
    buttons: ['Cancelar', 'Abrir navegador'], defaultId: 0, cancelId: 0,
  });
  if (response === 1) await shell.openExternal(url);
}
function guard(event, legacyUrl) {
  if (event.isMainFrame === false) return;
  const url = event.url || legacyUrl;
  const kind = classify(url);
  if (kind === 'game') { showingOffline = false; return; }
  if (kind === 'auth') return;
  event.preventDefault();
  if (kind === 'external') void external(url);
}
function installMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'FORGED', submenu: [
      { label: 'Início', accelerator: 'Alt+Home', click: () => navigate(ROUTES.home) },
      { label: 'Duelo 1v1', click: () => navigate(ROUTES.duel) },
      { label: 'Commander 4P', click: () => navigate(ROUTES.commander) },
      { label: 'Coleção', click: () => navigate(ROUTES.collection) },
      { label: 'Forja de decks', click: () => navigate(ROUTES.decks) },
      { label: 'Perfil', click: () => navigate(ROUTES.profile) },
      { type: 'separator' }, { role: 'quit', label: 'Sair' },
    ] },
    { label: 'Exibir', submenu: [
      { label: 'Reconectar / Início', click: () => navigate(ROUTES.home) },
      { role: 'reload', label: 'Recarregar' }, { role: 'togglefullscreen', label: 'Tela cheia' },
      { role: 'resetZoom', label: 'Zoom padrão' }, { role: 'zoomIn', label: 'Ampliar' }, { role: 'zoomOut', label: 'Reduzir' },
    ] },
    { label: 'Ajuda', submenu: [
      { label: 'Site oficial no navegador', click: () => void shell.openExternal(ORIGIN) },
      { label: 'Sobre o cliente', click: () => void dialog.showMessageBox(window, { title: 'FORGED', message: 'Cliente Windows ' + app.getVersion(), detail: 'Alpha online • mesma conta e servidor da versão web. Atualizações do jogo chegam pelo servidor; atualizações do cliente são distribuídas pelo site oficial.' }) },
    ] },
  ]));
}
async function createWindow() {
  window = new BrowserWindow({
    title: 'FORGED: The Convergence', width: 1440, height: 900, minWidth: 960, minHeight: 640,
    backgroundColor: '#05080d', icon: path.join(__dirname, 'icon.ico'), show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true, allowRunningInsecureContent: false, devTools: false },
  });
  window.webContents.on('will-navigate', guard);
  window.webContents.on('will-redirect', guard);
  window.webContents.setWindowOpenHandler(({ url }) => {
    const kind = classify(url);
    if (kind === 'game' || kind === 'auth') {
      void window.loadURL(url).catch(() => {});
    } else if (kind === 'external') void external(url);
    return { action: 'deny' };
  });
  window.webContents.on('did-fail-load', (_event, code, _desc, url, isMainFrame) => {
    if (!isMainFrame || code === -3 || showingOffline || smoke || classify(url) !== 'game') return;
    showingOffline = true;
    void window.loadFile(path.join(__dirname, 'offline.html')).catch(() => {});
  });
  window.webContents.on('did-finish-load', () => { if (classify(window.webContents.getURL()) === 'game') showingOffline = false; });
  window.once('ready-to-show', () => { if (!smoke) { window.maximize(); window.show(); } });
  window.on('closed', () => { window = null; });
  installMenu();
  if (smoke) {
    const verified = [];
    try {
      for (const route of [ROUTES.home, ROUTES.commander, ROUTES.duel]) {
        await window.loadURL(ORIGIN + route);
        const result = await window.webContents.executeJavaScript(
          '({ title: document.title, text: document.body.innerText.slice(0, 7000), node: typeof require, exposed: typeof process })'
        );
        if (classify(window.webContents.getURL()) !== 'game' || !result.title || !/FORGED|Convergence/i.test(result.title) || /Internal Server Error|Application error/i.test(result.text) || result.node !== 'undefined' || result.exposed !== 'undefined') throw new Error('Falha na rota ' + route);
        verified.push(route);
      }
      fs.writeFileSync(smoke, JSON.stringify({ ok: true, verified, version: app.getVersion() }));
      app.exit(0);
    } catch (error) {
      fs.writeFileSync(smoke, JSON.stringify({ ok: false, verified, error: String(error) }));
      app.exit(1);
    }
  } else navigate(ROUTES.home);
}
if (!smoke && !app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.focus(); } });
  app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    return createWindow();
  }).catch(() => app.exit(1));
}
app.on('window-all-closed', () => app.quit());
