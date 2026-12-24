// Fala com o WebView do app pelo protocolo de depuração (só existe na versão de debug) e passa pelas boas-vindas.
import { writeFileSync } from 'node:fs'
const [alvo] = await (await fetch('http://localhost:9222/json')).json()
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r, x) => { ws.onopen = r; ws.onerror = x })
ws.onclose = () => { console.log('o WebView fechou a conexão'); process.exit(1) }
let n = 0; const espera = new Map()
ws.onmessage = e => { const m = JSON.parse(e.data); espera.get(m.id)?.(m); espera.delete(m.id) }
const cmd = (method, params = {}) => new Promise(r => { const id = ++n; espera.set(id, r); ws.send(JSON.stringify({ id, method, params })) })
const js = async expression => (await cmd('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.result?.value
const ate = async (nome, cond, seg = 30) => { for (let i = 0; i < seg * 2; i++) { if (await js(cond)) { console.log('ok:', nome); return } await new Promise(r => setTimeout(r, 500)) } console.log('tela:', await js('document.body.innerText.slice(0, 600)')); throw new Error('não chegou em: ' + nome) }
const toca = t => js(`[...document.querySelectorAll('.ob button')].find(b => b.innerText.includes('${t}'))?.click()`)
console.log(await js('navigator.userAgent'), '· visível:', await js('document.visibilityState'))
// o emulador desenha tudo no processador (sem placa de vídeo): desfoque e animação sem fim travam a tela lá, então saem só deste teste
await js(`document.head.insertAdjacentHTML('beforeend', '<style>*,*::before,*::after{backdrop-filter:none!important;filter:none!important;animation:none!important}</style>')`)
// segunda abertura: os dados guardados precisam aparecer sozinhos, sem boas-vindas
const [, , modo, versao] = process.argv, comDados = `!document.querySelector('.ob') && /R\\$\\s*[1-9]/.test(document.querySelector('.hero')?.innerText ?? '')`
if (modo === 'versao') { await ate(`versão ${versao} com os dados`, `document.documentElement.dataset.versao === '${versao}' && ${comDados}`); process.exit(0) }
if (modo === 'pronta') { await ate(`versão ${versao} baixada e conferida`, `localStorage.getItem('algibeira:versao-pronta') === '${versao}'`, 60); console.log('versão em uso:', await js('document.documentElement.dataset.versao')); process.exit(0) }
if (modo === 'valores') { await ate('já abriu com os valores', `${comDados} && document.body.innerText.includes('1.234,00') && document.body.innerText.includes('Duda') && !document.querySelector('.overlay, .tour2')`); process.exit(0) }
if (modo === 'janela') { await ate(`janela com ${versao}`, `(m => m && (m.innerText + [...m.querySelectorAll('input')].map(i => i.value).join(' ')).includes('${versao}'))([...document.querySelectorAll('.overlay .modal')].at(-1))`); process.exit(0) }
if (modo === 'reaberto') { await ate('reabriu com os dados', `!document.querySelector('.ob') && /R\\$\\s*\\d/.test(document.querySelector('.hero')?.innerText ?? '')`); process.exit(0) }
await ate('boas-vindas', `document.body.innerText.includes('Eu sou o Gibi')`)
await toca('Continuar'); await ate('começo', `document.body.innerText.includes('Como quer começar')`)
await toca('Com exemplos'); await toca('Começar'); await ate('início', `!document.querySelector('.ob') && document.querySelector('.hero')?.innerText.includes('Quanto eu tenho')`)
await new Promise(r => setTimeout(r, 3000))
await ate('dados guardados no aparelho', `!!localStorage.getItem('algibeira:data')`)
const f = await Promise.race([cmd('Page.captureScreenshot', { format: 'png' }), new Promise(r => setTimeout(r, 20000))])
if (f?.result?.data) writeFileSync('saida/webview.png', Buffer.from(f.result.data, 'base64')); else console.log('sem captura do WebView')
process.exit(0)
