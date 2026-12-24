// Algibeira para Windows: janela, ícone perto do relógio, atalho Ctrl+Alt+G, widgets na área de trabalho e atualização sozinha.
const { app, BrowserWindow, Menu, Tray, globalShortcut, ipcMain, nativeImage, net, protocol, screen, shell } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { baixar } = require('./atualiza.cjs')

for (const s of [process.stdout, process.stderr]) s?.on?.('error', () => {}) // no Windows não há terminal
const FUMACA = (process.argv.find(a => a.startsWith('--teste-fumaca=')) ?? '').slice(15)
if (FUMACA) app.setPath('userData', path.join(require('node:os').tmpdir(), `algibeira-teste-${process.pid}`))
const fim = (ok, msg) => { fs.writeFileSync(FUMACA, `${ok ? 'OK' : 'FALHOU'} ${msg}`); app.exit(ok ? 0 : 1) }
if (FUMACA) { process.on('uncaughtException', e => fim(false, String(e?.stack ?? e))); setTimeout(() => fim(false, 'demorou demais'), 90_000) }

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }])
const CASA = 'app://algibeira/', ICONE = path.join(__dirname, 'icon.png'), DADOS = app.getPath('userData'), VERSOES = path.join(DADOS, 'versoes'), PREFS = path.join(DADOS, 'pc.json')
const ler = () => { try { return JSON.parse(fs.readFileSync(PREFS, 'utf8')) } catch { return {} } }
const por = p => { try { fs.writeFileSync(PREFS, JSON.stringify({ ...ler(), ...p })) } catch { /* disco cheio: perde só a preferência */ } }
let win = null, bandeja = null, saindo = false

// ---------- de qual pasta o app abre ----------
const DE_FABRICA = path.join(__dirname, 'app'), vFabrica = (() => { try { return Number(fs.readFileSync(path.join(DE_FABRICA, 'versao.txt'), 'utf8')) || 0 } catch { return 0 } })()
const boa = v => Number.isInteger(v) && v > vFabrica && !(ler().ruins ?? []).includes(v) && fs.existsSync(path.join(VERSOES, String(v), 'index.html'))
let emUso = boa(ler().versao) ? ler().versao : vFabrica
const pastaDe = v => v > vFabrica ? path.join(VERSOES, String(v)) : DE_FABRICA
let espera
/** a tela avisa que abriu; se não avisar em 25 s, a versão baixada é descartada e volta a anterior */
function vigiar() { clearTimeout(espera); if (emUso === vFabrica) return; espera = setTimeout(() => { por({ ruins: [...(ler().ruins ?? []), emUso].slice(-20), versao: undefined }); emUso = vFabrica; recarregar() }, 25_000) }
const recarregar = () => { for (const w of BrowserWindow.getAllWindows()) w.webContents.reloadIgnoringCache(); vigiar() }
const pega = async url => { const r = await net.fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return Buffer.from(await r.arrayBuffer()) }
let buscando
const procurar = () => buscando ??= (async () => {
  try { const v = await baixar(VERSOES, pega, [pastaDe(emUso)]); return v === null ? { r: 'erro' } : v > emUso && boa(v) ? { r: 'pronta', v } : { r: 'atual' } } catch { return { r: 'erro' } } finally { buscando = undefined }
})()

// ---------- janelas ----------
const cabe = b => b && screen.getAllDisplays().some(({ workArea: a }) => b.x + b.width > a.x + 60 && b.x < a.x + a.width - 60 && b.y >= a.y - 20 && b.y < a.y + a.height - 60)
const web = { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, backgroundThrottling: false }
const fechado = w => { // links de fora abrem no navegador da pessoa; a janela nunca sai do app
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) void shell.openExternal(url); return { action: 'deny' } })
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(CASA)) e.preventDefault() })
}
function abrirJanela() {
  const p = ler()
  win = new BrowserWindow({ ...(cabe(p.lugar) ? p.lugar : { width: 1320, height: 840 }), minWidth: 380, minHeight: 560, show: false, icon: ICONE, title: 'Algibeira', backgroundColor: p.cor ?? '#0b0806', webPreferences: web })
  if (p.cheia) win.maximize()
  win.once('ready-to-show', () => { if (!process.argv.includes('--oculto')) win.show() }); fechado(win)
  const g = () => { if (!win.isMinimized()) por({ cheia: win.isMaximized(), ...(win.isMaximized() ? {} : { lugar: win.getBounds() }) }) }
  win.on('resized', g); win.on('moved', g); win.on('maximize', g); win.on('unmaximize', g)
  win.on('close', e => { if (!saindo && ler().bandeja !== false) { e.preventDefault(); win.hide() } })
  void win.loadURL(CASA)
}
const mostrar = pedido => { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); if (pedido) win.webContents.send('pedido', pedido) }

const TIPOS = { saldo: ['Saldo', 300, 170], contas: ['Próximas contas', 300, 300], compras: ['Lista de compras', 280, 320], mes: ['Limites do mês', 300, 260] }, widgets = new Map()
function acertarWidgets() {
  const on = ler().widgets ?? []
  for (const [t, w] of widgets) if (!on.includes(t)) w.close()
  on.filter(t => Object.hasOwn(TIPOS, t) && !widgets.has(t)).forEach((t, i) => {
    const [nome, width, height] = TIPOS[t], a = screen.getPrimaryDisplay().workArea, lugar = ler().lugares?.[t]
    const w = new BrowserWindow({ ...(cabe(lugar) ? lugar : { width, height, x: a.x + a.width - width - 24 - (i % 2) * 320, y: a.y + 24 + Math.floor(i / 2) * 340 }), minWidth: 220, minHeight: 130, frame: false, transparent: true, hasShadow: false, skipTaskbar: true, maximizable: false, minimizable: false, fullscreenable: false, show: false, title: `Algibeira · ${nome}`, icon: ICONE, webPreferences: web })
    const g = () => por({ lugares: { ...ler().lugares, [t]: w.getBounds() } }); w.on('moved', g); w.on('resized', g)
    fechado(w); w.once('ready-to-show', () => w.showInactive()); w.on('closed', () => widgets.delete(t)); widgets.set(t, w); void w.loadURL(`${CASA}?widget=${t}`)
  })
}
const porWidget = (t, on) => { if (Object.hasOwn(TIPOS, t)) por({ widgets: [...(ler().widgets ?? []).filter(x => x !== t), ...(on ? [t] : [])] }); acertarWidgets(); menu() }
const comWindows = on => { if (process.platform === 'win32' && app.isPackaged) app.setLoginItemSettings({ openAtLogin: on, args: ['--oculto'] }); por({ comWindows: on }) }
function menu() {
  if (!bandeja) { bandeja = new Tray(nativeImage.createFromPath(ICONE).resize({ width: 16, height: 16 })); bandeja.setToolTip('Algibeira'); bandeja.on('click', () => mostrar()) }
  const p = ler()
  bandeja.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir', click: () => mostrar() }, { label: 'Novo gasto (Ctrl+Alt+G)', click: () => mostrar('gasto') }, { label: 'Falar com o Gibi', click: () => mostrar('gibi') }, { type: 'separator' },
    { label: 'Widgets', submenu: Object.entries(TIPOS).map(([t, [nome]]) => ({ label: nome, type: 'checkbox', checked: (p.widgets ?? []).includes(t), click: i => porWidget(t, i.checked) })) },
    { label: 'Abrir junto com o Windows', type: 'checkbox', checked: !!p.comWindows, click: i => comWindows(i.checked) }, { type: 'separator' },
    { label: 'Sair', click: () => { saindo = true; app.quit() } },
  ]))
}

// ---------- pedidos da tela ----------
ipcMain.handle('procurar', procurar)
ipcMain.handle('aplicar', async () => { const x = await procurar(); if (x.r !== 'pronta') return false; emUso = x.v; por({ versao: x.v }); recarregar(); for (const n of fs.readdirSync(VERSOES)) if (n !== String(x.v)) fs.rm(path.join(VERSOES, n), { recursive: true, force: true }, () => {}); return true })
ipcMain.on('pronto', (e, v) => { if (e.sender === win?.webContents && v === emUso) clearTimeout(espera) })
ipcMain.on('abrir', (_e, a) => mostrar(typeof a === 'string' && /^[a-z]{1,20}$/.test(a) ? a : undefined))
ipcMain.on('cor', (_e, c) => { if (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) { por({ cor: c }); win?.setBackgroundColor(c) } })
ipcMain.handle('ajustes', (_e, p) => {
  if (p && typeof p === 'object') { if (typeof p.widget === 'string') porWidget(p.widget, !!p.on); if (typeof p.comWindows === 'boolean') comWindows(p.comWindows); if (typeof p.bandeja === 'boolean') por({ bandeja: p.bandeja }); menu() }
  const x = ler(); return { widgets: x.widgets ?? [], comWindows: !!x.comWindows, bandeja: x.bandeja !== false }
})

if (!FUMACA && !app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => mostrar()); app.setAppUserModelId('com.algibeira.app')
  app.on('before-quit', () => { saindo = true }); app.on('will-quit', () => globalShortcut.unregisterAll()); app.on('window-all-closed', () => app.quit())
  void app.whenReady().then(() => {
    Menu.setApplicationMenu(null)
    protocol.handle('app', req => {
      const p = decodeURIComponent(new URL(req.url).pathname), base = pastaDe(emUso), f = path.join(base, p === '/' ? 'index.html' : p)
      return f.startsWith(base + path.sep) && fs.existsSync(f) ? net.fetch(pathToFileURL(f).toString()) : new Response('', { status: 404 })
    })
    abrirJanela(); vigiar()
    if (FUMACA) { testar(); return }
    menu(); acertarWidgets(); globalShortcut.register('Control+Alt+G', () => mostrar('gasto'))
  })
}
/** o Actions abre o .exe de verdade: a tela carregou? o widget abre? a atualização confere a assinatura? */
function testar() {
  const erros = []; win.webContents.on('console-message', e => { if (e.level === 'error') erros.push(e.message) }); win.webContents.on('render-process-gone', (_e, d) => fim(false, `a tela travou: ${d.reason}`))
  win.webContents.once('did-finish-load', () => setTimeout(async () => {
    try {
      const r = await win.webContents.executeJavaScript(`({ v: document.documentElement.dataset.versao, texto: document.body.innerText.slice(0, 120), ponte: Object.keys(window.algibeiraPC ?? {}).length })`)
      porWidget('saldo', true); const w = widgets.get('saldo'); await new Promise(ok => setTimeout(ok, 5000)); const t = await w.webContents.executeJavaScript('document.body.innerText.slice(0, 120)'), busca = await procurar()
      fim(Number(r.v) === emUso && r.ponte > 4 && r.texto.length > 10 && /livre|Tenho/i.test(t) && busca.r !== 'erro' && !erros.length, JSON.stringify({ ...r, emUso, widget: t, busca, erros: erros.slice(0, 5) }))
    } catch (e) { fim(false, String(e)) }
  }, 7000))
}
