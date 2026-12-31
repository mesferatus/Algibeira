// Fala com o WebView do app pelo protocolo de depuração (só existe na versão de debug) e passa pelas boas-vindas.
import { writeFileSync } from 'node:fs'
// logo depois de abrir o app, o endereço de depuração do WebView pode ainda não estar no ar: tenta por 20 s
const pagina = async () => { for (let i = 0; ; i++) try { const [a] = await (await fetch('http://localhost:9222/json')).json(); if (!a) throw new Error('nenhuma página aberta'); return a } catch (e) { if (i >= 20) throw e; await new Promise(r => setTimeout(r, 1000)) } }
const alvo = await pagina()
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
if (modo === 'pronta') { await ate(`versão ${versao} baixada e conferida`, `['versao-pronta', 'trocada'].some(k => localStorage.getItem('algibeira:' + k) === '${versao}')`, 60); console.log('versão em uso:', await js('document.documentElement.dataset.versao')); process.exit(0) }
// se os valores não entram: o arquivo não abriu, já estava marcado como tratado, ou o IndexedDB não respondeu?
const motivo = `(async () => { const prazo = p => Promise.race([p.catch(e => 'erro: ' + e), new Promise(r => setTimeout(() => r('sem resposta em 5 s'), 5000))])
  return JSON.stringify({ boasVindas: !!document.querySelector('.ob'), guardado: Object.keys(localStorage), marca: localStorage.getItem('algibeira:valores'), versao: document.documentElement.dataset.versao,
    arquivo: await prazo(fetch('/meus-dados.json').then(async r => r.status + ' ' + r.headers.get('content-type') + ' ' + (await r.text()).length)), bancos: await prazo(indexedDB.databases().then(b => b.map(x => x.name + ' v' + x.version))),
    abre: await prazo(new Promise((r, x) => { const q = indexedDB.open('conferir-teste'); q.onsuccess = () => { q.result.close(); r('ok') }; q.onerror = () => x(q.error) })) }) })()`
if (modo === 'valores') { try { await ate('já abriu com os valores', `${comDados} && document.body.innerText.includes('1.234,00') && document.body.innerText.includes('Duda') && !document.querySelector('.overlay, .tour2')`) } catch (e) { console.log('por que sem os valores:', await js(motivo)); throw e } process.exit(0) }
// anota R$ 10,00 na janela de gasto que o atalho abriu; depois da atualização, valores e gasto precisam estar lá
const guardado = `(d => d.compromissos.filter(c => c.id === 'aluguel' && c.valor === 90000).length === 1 && d.lancamentos.length === 1 && d.lancamentos[0].valor === 1000 && !d.contas.some(c => c.exemplo))(JSON.parse(localStorage.getItem('algibeira:data')))`
if (modo === 'anotar') { await js(`(() => { const m = [...document.querySelectorAll('.overlay .modal')].at(-1), i = m.querySelector('.valor-in input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '1000'); i.dispatchEvent(new Event('input', { bubbles: true })) })()`); await new Promise(r => setTimeout(r, 500)); await js(`[...[...document.querySelectorAll('.overlay .modal')].at(-1).querySelectorAll('button')].find(b => b.innerText.trim() === 'Mercado')?.click()`); await ate('gasto anotado', guardado); process.exit(0) }
if (modo === 'mantidos') { await ate('valores e gasto continuam', `${guardado} && ${comDados} && document.body.innerText.includes('1.224,00')`); process.exit(0) }
// o botão dos Ajustes, com a busca de verdade: já na versão nova, responde que não há outra
if (modo === 'procurar') { await js(`window.dispatchEvent(new CustomEvent('algibeira:ir', { detail: 'ajustes' }))`); await ate('atualização à vista nos Ajustes', `(c => c?.innerText.includes('versão ${versao}') && c.querySelector('input').checked)(document.querySelector('.atz'))`); await js(`document.querySelector('.atz .btn').click()`); await ate('o botão procura e responde', `document.querySelector('.atz [role=status]')?.innerText.includes('versão mais nova')`); process.exit(0) }
// o aviso entrou uma vez só, o Android tirou ele da fila e nada mais virou gasto
if (modo === 'aviso') { await ate(`aviso de ${versao} anotado`, `(async () => { const d = JSON.parse(localStorage.getItem('algibeira:data')), xs = d.lancamentos.filter(l => l.fit?.startsWith('nt:')), f = await Capacitor.Plugins.Aparelho.avisos(); return f.ligado && !f.itens.length && xs.filter(l => l.valor === ${versao}).length === 1 && !xs.some(l => l.valor === 7700) })()`); process.exit(0) }
if (modo === 'janela') { await ate(`janela com ${versao}`, `(m => m && (m.innerText + [...m.querySelectorAll('input')].map(i => i.value).join(' ')).includes('${versao}'))([...document.querySelectorAll('.overlay .modal')].at(-1))`); process.exit(0) }
// uma foto de cupom desenhada aqui: o leitor de texto do APK precisa achar o total
if (modo === 'cupom') { const lido = await js(`(async () => { const c = document.createElement('canvas'); c.width = 700; c.height = 420; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 700, 420); g.fillStyle = '#000'; g.font = '34px monospace'; ['PADARIA EXEMPLO', '20/12/2026 08:15', 'PAO FRANCES     5,00', 'TOTAL R$       10,49'].forEach((t, i) => g.fillText(t, 30, 70 + i * 80)); try { return JSON.stringify(await Capacitor.Plugins.Aparelho.lerFoto({ base64: c.toDataURL('image/png').split(',')[1] })) } catch (e) { return 'erro: ' + e.message + ' ' + (e.code ?? '') } })()`); console.log('texto lido da foto:', lido); process.exit(/TOTAL.*10,49/.test(lido) ? 0 : 1) }
// a chamada de verdade à Pluggy, com chaves inventadas: a resposta dela tem de chegar pelo Android e virar o aviso certo na tela
if (modo === 'banco') {
  const cod = '00000000-0000-4000-8000-000000000000', clica = t => js(`[...document.querySelectorAll('.main button')].find(b => b.innerText.includes('${t}') && !b.disabled)?.click()`)
  await js(`window.dispatchEvent(new CustomEvent('algibeira:ir', { detail: 'ajustes' }))`); await ate('Meus bancos nos Ajustes', `[...document.querySelectorAll('.main button')].some(b => b.innerText.includes('Meus bancos'))`); await clica('Meus bancos'); await ate('campos das chaves', `document.querySelectorAll('.passos').length > 0`); await new Promise(r => setTimeout(r, 1000))
  await js(`(() => { const f = document.querySelector('.passos').parentElement.querySelector('form'); for (const c of f.querySelectorAll('input, textarea')) { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(c), 'value').set.call(c, '${cod}'); c.dispatchEvent(new Event('input', { bubbles: true })) } setTimeout(() => f.requestSubmit(), 500) })()`)
  console.log('direto do WebView:', await js(`fetch('https://api.pluggy.ai/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(r => 'respondeu ' + r.status, e => 'recusou ' + e.message)`))
  await ate('a Pluggy respondeu às chaves inventadas', `document.querySelector('.main [role=alert]')?.innerText.length > 5`, 60); console.log('aviso:', await js(`document.querySelector('.main [role=alert]').innerText`))
  await ate('aviso certo', `document.querySelector('.main [role=alert]').innerText.includes('não aceitou')`, 1)
  // volta para o Início: os passos seguintes procuram o saldo na tela em que o app reabre
  await js(`window.dispatchEvent(new CustomEvent('algibeira:ir', { detail: 'inicio' }))`); await ate('de volta ao Início', `!!document.querySelector('.hero .big')`); await new Promise(r => setTimeout(r, 3000)); process.exit(0)
}
if (modo === 'reaberto') { await ate('reabriu com os dados', `!document.querySelector('.ob') && /R\\$\\s*\\d/.test(document.querySelector('.hero')?.innerText ?? '')`); process.exit(0) }
await ate('boas-vindas', `document.body.innerText.includes('Eu sou o Gibi')`)
await toca('Continuar'); await ate('começo', `document.body.innerText.includes('Como quer começar')`)
await toca('Com exemplos'); await toca('Começar'); await ate('início', `!document.querySelector('.ob') && !!document.querySelector('.hero .big')`)
await new Promise(r => setTimeout(r, 3000))
await ate('dados guardados no aparelho', `!!localStorage.getItem('algibeira:data')`)
const f = await Promise.race([cmd('Page.captureScreenshot', { format: 'png' }), new Promise(r => setTimeout(r, 20000))])
if (f?.result?.data) writeFileSync('saida/webview.png', Buffer.from(f.result.data, 'base64')); else console.log('sem captura do WebView')
process.exit(0)
