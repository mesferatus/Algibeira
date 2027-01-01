import { comIcones } from './lib/comIcones'
import { cofreAberto } from './lib/cofre'
import { Fragment, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { StoreProvider, contaPadrao, useBrl, useStore, useToasts } from './lib/store'
import { EditoresProvider, useEditores } from './components/editores'
import { Icon, Modal, spring, useIsMobile } from './components/ui'
import { Logo } from './components/Logo'
import { GibiBuddy, gibiDo, type Mood } from './components/Gibi'
import { Conversa } from './components/Conversa'
import { Confetti, FundoAnimado, fundoDoTema } from './components/Efeitos'
import { Leque } from './components/Leque'
import { Recibo } from './components/Recibo'
import { Novidades, Tour } from './components/Tour'
import { Lock } from './components/Lock'
import { BoasVindas } from './components/BoasVindas'
import { Sincronia } from './components/Nuvem'
import { abrirPluggy } from './lib/banco'
import { AvisosSozinho } from './components/AvisoBanco'
import { BancoSozinho } from './components/Banco'
import { Busca } from './components/Busca'
import { agenda, emAberto, livreAgora, mais as addDias, mesDe, orcamento, totalEnvelope } from './lib/contas'
import { conquistas } from './lib/conquistas'
import { premios } from './lib/jogo'
import { aplicar as aplicarGibi, conversar } from './lib/conversa'
import { adiar, agendarNoAparelho, avisarNaAba, ouvirToques, type Toque } from './lib/avisos'
import { quitar } from './lib/quitar'
import { renderSozinho } from './lib/render'
import { limparAnexos } from './lib/anexos'
import { NOVIDADES } from './lib/novidades'
import { gibiLevel } from './lib/niveis'
import { temaDaRoupa } from './lib/temasRoupa'
import { temaDeAgora } from './lib/temaSozinho'
import { EV_SEGREDO, temSegredo } from './lib/segredos'
import { setVibrar } from './lib/vibrar'
import { daCasa } from './lib/rotina'
import { logErro } from './lib/diag'
import { buscarPrecos, marcaPapeis, naHora, porPrecos } from './lib/cotacao'
import { today } from './lib/date'
import { PARTE, barraDe, irPara, telaDe, type AbaContas, type AbaDinheiro } from './lib/nav'
import { useLembrado } from './lib/lembrar'
import { novoAqui } from './lib/criar'
import { ouvirVoltar } from './lib/nativo'
import { abriuBem, aplicar, atualizarSozinho } from './lib/atualizar'
import { juntar, marcarValores } from './lib/semente'
import { confirmar } from './components/Dialogo'
import type { Data } from './lib/types'
import { atualizarWidget, esconderNosRecentes, ouvirPedidos, type Pedido } from './lib/aparelho'
import { decodificar } from './lib/extrato'
import { lerComprovante, lerLink } from './lib/comprovante'
import { adivinharCategoria } from './lib/frase'
import { pc } from './lib/pc'
import { season } from './lib/epoca'
import { play, setSoundOn, setTemaSom } from './lib/sound'
import Inicio from './views/Inicio'

const carregar = { Calendario: () => import('./views/Calendario'), Dinheiro: () => import('./views/Dinheiro'), Compras: () => import('./views/Compras'), Gibi: () => import('./views/Gibi'), Insights: () => import('./views/Insights'), Rotina: () => import('./views/Rotina'), Ajustes: () => import('./views/Ajustes') }
/** as 4 primeiras são as abas do celular; as outras ficam em "Mais" */
const NAV = [
  { id: 'inicio', l: 'Início', i: 'home', k: '1', C: Inicio },
  { id: 'calendario', l: 'Calendário', i: 'cal', k: '2', C: lazy(carregar.Calendario) },
  { id: 'dinheiro', l: 'Dinheiro', i: 'carteira', k: '3', C: lazy(carregar.Dinheiro) },
  { id: 'compras', l: 'Compras', i: 'sacola', k: '4', C: lazy(carregar.Compras) },
  { id: 'gibi', l: 'Gibi', i: 'spark', k: '5', C: lazy(carregar.Gibi) },
  { id: 'rotina', l: 'Rotina', i: 'heart', k: '6', C: lazy(carregar.Rotina) },
  { id: 'insights', l: 'Insights', i: 'chart', k: '7', C: lazy(carregar.Insights) },
  { id: 'ajustes', l: 'Ajustes', i: 'gear', k: '8', C: lazy(carregar.Ajustes) },
]
const ABAS = 4
/** ícones coloridos (opção em Ajustes, Tema) */
const EMOJI_TELA: Record<string, string> = { inicio: '🏡', calendario: '📅', dinheiro: '💰', compras: '🛍️', gibi: '👛', rotina: '🌿', insights: '📊', ajustes: '⚙️' }
const MAIS = [
  { id: 'inicio', d: 'Quanto eu tenho', bg: 'linear-gradient(135deg, #ffd6a5, #e08e45)' },
  { id: 'calendario', d: 'O mês inteiro', bg: 'linear-gradient(135deg, #a5d8ff, #4f8fe0)' },
  { id: 'dinheiro', d: 'Gastos, contas e limites', bg: 'linear-gradient(135deg, #ffe08a, #f5a623)' },
  { id: 'compras', d: 'Mercado e desejos', bg: 'linear-gradient(135deg, #a5e8c8, #3fa87a)' },
  { id: 'gibi', d: 'Converse e vista ele', bg: 'linear-gradient(135deg, #c9a7ff, #8a5cf6)' },
  { id: 'rotina', d: 'Hábitos, casa e saúde', bg: 'linear-gradient(135deg, #ffb3c7, #f06a8a)' },
  { id: 'insights', d: 'Seus gastos de longe', bg: 'linear-gradient(135deg, #8fb8ff, #4f7fe8)' },
  { id: 'ajustes', d: 'Tema, contas, backup', bg: 'linear-gradient(135deg, #b9b2ad, #7d726c)' },
]
const ATALHOS: [string, string][] = [['Ctrl K', 'Buscar e comandos'], ['N', 'Criar (entende a tela em que você está)'], ['Ctrl Alt J', 'Conversar com o Gibi'], ['H', 'Esconder ou mostrar valores'], ['R', 'Recibo do dia'], ['Alt 1…8', 'Ir direto para uma tela'], ['[  ]', 'Tela anterior / próxima'], ['Ctrl B', 'Recolher ou abrir o menu'], ['Ctrl Z / Ctrl Y', 'Desfazer / refazer'], ['Esc', 'Fechar a janela'], ['?', 'Esta lista']]
const SLIDE = { in: (d: number) => ({ opacity: 0, x: d * 28 }), on: { opacity: 1, x: 0 }, out: (d: number) => ({ opacity: 0, x: d * -20, transition: { duration: .12 } }) }
const ola = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite' }
const guarda = (k: string, v?: string) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k) } catch { return null } }

function Casca() {
  const { data, mudar, deOutro, setSettings, toast, undo, redo } = useStore(), { abrir } = useEditores(), brl = useBrl(), s = data.settings
  const [view, setView] = useState(() => { const v = telaDe(guarda('algibeira:view') ?? ''); return NAV.some(n => n.id === v) ? v : 'inicio' }), [parteDin] = useLembrado<AbaDinheiro>(PARTE.dinheiro, 'gastos'), [parteContas] = useLembrado<AbaContas>(PARTE.contas, 'pagar')
  const mob = useIsMobile(), [papo, setPapo] = useState(false), [leque, setLeque] = useState(false), [recibo, setRecibo] = useState(false), [teclas, setTeclas] = useState(false), [festa, setFesta] = useState<{ n: number; icone?: string } | null>(null)
  // no celular a pessoa escolhe o que fica na barra de baixo; o resto vai para o menu
  const telas = useMemo(() => { if (!mob) return NAV; const a = barraDe(s.abas).map(id => NAV.find(n => n.id === id)!); return [...a, ...NAV.filter(n => !a.includes(n))] }, [mob, s.abas]), naBarra = telas.slice(0, ABAS).map(n => n.id)
  const [mais, setMais] = useState(false), [busca, setBusca] = useState(false), [travado, setTravado] = useState(() => !!s.pinHash && !cofreAberto())
  const [compacto, setCompacto] = useState(() => guarda('algibeira:compact') === '1')
  const [splash, setSplash] = useState(() => { try { return !sessionStorage.getItem('algibeira:splash') && !matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false } })
  const vivo = useRef(data); vivo.current = data
  const nome = s.userName.split(' ')[0], pronto = !!s.onboarded && !travado

  useEffect(() => { if (!splash) return; try { sessionStorage.setItem('algibeira:splash', '1') } catch { /* sem acesso */ } const t = setTimeout(() => setSplash(false), 350); return () => clearTimeout(t) }, [splash])
  useEffect(() => { guarda('algibeira:view', view); document.title = `${telas.find(n => n.id === view)!.l} · Algibeira`; window.scrollTo(0, 0) }, [view])
  useEffect(() => { guarda('algibeira:compact', compacto ? '1' : '0') }, [compacto])
  useEffect(() => { setSoundOn(s.sounds !== false) }, [s.sounds])
  useEffect(() => { setTemaSom(s.theme) }, [s.theme])
  useEffect(() => { document.documentElement.classList.toggle('menos-anim', !!s.menosAnimacao) }, [s.menosAnimacao])
  useEffect(() => { const c = document.documentElement.classList; c.toggle('densa', s.densidade === 'compacta'); c.toggle('cantos-retos', s.cantos === 'retos') }, [s.densidade, s.cantos])
  useEffect(() => { document.documentElement.style.setProperty('--letra', String(s.letra ?? 1)) }, [s.letra])
  // roupinha: a escolhida, ou a da época do ano quando está no automático
  const itensOff = (s.gibiItensOff ?? []).join(' '), itensOn = (s.gibiItensOn ?? []).join(' ')
  useEffect(() => { const d = document.documentElement.dataset; d.gibiItensOff = itensOff; d.gibiItensOn = itensOn }, [itensOff, itensOn])
  useEffect(() => { const d = document.documentElement.dataset, e = season() ?? ''; d.gibiOutfit = s.gibiRoupa ?? e; d.gibiOutfitAuto = s.gibiRoupa ? '' : '1'; d.season = e }, [s.gibiRoupa])
  // tema que troca sozinho: entre dia e noite, ou um por dia
  useEffect(() => {
    if (!s.temaAuto && !s.temaSurpresa) return
    const mq = matchMedia('(prefers-color-scheme: dark)'), ver = () => { const t = temaDeAgora(vivo.current.settings, new Date(), mq.matches); if (t) setSettings(t) }
    ver(); const i = setInterval(ver, 60_000); mq.addEventListener('change', ver); return () => { clearInterval(i); mq.removeEventListener('change', ver) }
  }, [s.temaAuto, s.temaSurpresa, setSettings])
  // leitura e conforto; a letra para dislexia só é carregada quando ligada
  useEffect(() => { const c = document.documentElement.classList; if (s.fonteDislexia) void import('./dislexia.css'); c.toggle('dislexia', !!s.fonteDislexia); c.toggle('daltonico', !!s.daltonico); c.toggle('uma-mao', !!s.umaMao); setVibrar(s.vibrar !== false) }, [s.fonteDislexia, s.daltonico, s.umaMao, s.vibrar])
  useEffect(() => { const h = (e: Event) => { const t = (e as CustomEvent<string>).detail, v = vivo.current.settings.gibiSegredos ?? []; if (temSegredo(t) && !v.includes(t)) setSettings({ gibiSegredos: [...v, t] }) }; window.addEventListener(EV_SEGREDO, h); return () => window.removeEventListener(EV_SEGREDO, h) }, [setSettings])
  useEffect(() => { setPapo(p => p && view !== 'gibi') }, [view])
  useEffect(() => { const t = setTimeout(() => Object.values(carregar).forEach(f => f().catch(() => { /* carrega quando abrir */ })), 1200); return () => clearTimeout(t) }, [])
  // trava de novo depois do tempo escolhido em segundo plano
  useEffect(() => { let saiu = 0; const v = () => { if (document.hidden) saiu = Date.now(); else if (vivo.current.settings.pinHash && saiu && Date.now() - saiu >= (vivo.current.settings.travaEm ?? 2) * 60_000) setTravado(true) }; document.addEventListener('visibilitychange', v); return () => document.removeEventListener('visibilitychange', v) }, [])
  useEffect(() => {
    const ir = (e: Event) => { const v = telaDe((e as CustomEvent<string>).detail); if (NAV.some(n => n.id === v)) setView(v) }
    const imprimir = () => setRecibo(true)
    const nova = () => toast('Nova versão do Algibeira ✨', { label: 'Atualizar', run: () => location.reload() })
    const parar = atualizarSozinho(x => x.r === 'pronta' ? toast('Nova versão do Algibeira pronta ✨', { label: 'Atualizar', run: () => void aplicar() })
      : toast('Esta versão nova precisa ser instalada', { label: 'Baixar', run: () => window.open(x.url, '_blank') }))
    // valores do APK num aparelho que já tem anotações: só entram com um sim
    const valores = async (e: Event) => { const v = (e as CustomEvent<Data>).detail; if (await confirmar('Este app veio com os seus valores (contas, recebimentos e envelopes). Quer somar ao que você já anotou? Nada do que é seu muda.', { ok: 'Somar' })) mudar(d => juntar(d, v), 'Seus valores chegaram ✓'); marcarValores() }
    window.addEventListener('algibeira:valores', valores)
    window.addEventListener('algibeira:ir', ir); window.addEventListener('algibeira:update', nova); window.addEventListener('algibeira:recibo', imprimir)
    return () => { window.removeEventListener('algibeira:ir', ir); window.removeEventListener('algibeira:update', nova); window.removeEventListener('algibeira:recibo', imprimir); window.removeEventListener('algibeira:valores', valores); parar() }
  }, [toast, mudar])
  // atalhos do ícone do app: ?atalho=gasto | entrada | item
  useEffect(() => {
    if (!pronto) return
    const a = new URLSearchParams(location.search).get('atalho'); if (!a) return
    history.replaceState(null, '', location.pathname)
    if (a === 'gasto' || a === 'entrada') abrir({ k: 'lancar', tipo: a }); else if (a === 'item') { setView('compras'); abrir({ k: 'item', lista: 'mercado' }) }
  }, [pronto, abrir])
  // atalho do ícone, widget, bloco rápido e "Compartilhar" de outro app (espera o PIN, se tiver)
  const [pedido, setPedido] = useState<Pedido | null>(null)
  useEffect(() => ouvirPedidos(setPedido), []); useEffect(() => pc?.aoPedir(atalho => setPedido({ atalho })), [])
  useEffect(() => {
    if (!pronto || !pedido) return
    setPedido(null); const { atalho: a, texto, titulo } = pedido
    if (a === 'gasto' || a === 'entrada') abrir({ k: 'lancar', tipo: a }); else if (a === 'item') { setView('compras'); abrir({ k: 'item', lista: 'mercado' }) } else if (a === 'gibi') setView('gibi')
    else if (texto && (/<STMTTRN>/i.test(texto) || /csv/i.test(pedido.tipo ?? ''))) abrir({ k: 'importar', texto })
    else if (texto) {
      const c = lerComprovante(texto), link = lerLink(texto, titulo)
      if (link && !(c && /pix|comprovante/i.test(texto))) { setView('compras'); abrir({ k: 'item', lista: 'desejos', pre: link }) }
      else if (c) abrir({ k: 'lancar', detalhes: true, pre: { ...c, categoriaId: adivinharCategoria(vivo.current, c.descricao, c.tipo === 'entrada' ? 'entrada' : 'gasto', c.descricao) } })
      else toast('Não achei um valor nem um link nesse texto')
    } else if (pedido.base64 && /\.(ofx|csv|txt)$|ofx|csv|text/i.test(`${pedido.nome} ${pedido.tipo}`)) abrir({ k: 'importar', texto: decodificar(Uint8Array.from(atob(pedido.base64), x => x.charCodeAt(0)).buffer) })
    else if (pedido.nome || pedido.erro) toast(pedido.erro ?? 'Ainda não sei ler esse tipo de arquivo')
  }, [pronto, pedido, abrir, toast])
  useEffect(() => { if (!s.onboarded) return; const t = setTimeout(() => atualizarWidget(data), 1500); return () => clearTimeout(t) }, [data, s.onboarded])
  // CDB em % do CDI: o valor de hoje anda sozinho, fora do desfazer
  useEffect(() => { const ver = () => { if (renderSozinho(vivo.current) !== vivo.current) deOutro(renderSozinho) }; ver(); document.addEventListener('visibilitychange', ver); return () => document.removeEventListener('visibilitychange', ver) }, [data.investimentos, s.taxas, deOutro])
  const papeis = marcaPapeis(data)
  // ações, FIIs e cripto com código e quantidade: o preço chega ao abrir, no máximo de quatro em quatro horas
  useEffect(() => {
    if (!s.onboarded) return; let indo = false
    const ver = () => { if (indo || document.hidden || !navigator.onLine || !naHora(vivo.current)) return; indo = true; void buscarPrecos(vivo.current).then(({ precos }) => { if (porPrecos(vivo.current, precos) !== vivo.current) deOutro(d => porPrecos(d, precos)) }).catch(e => logErro('cotação', e)).finally(() => { indo = false }) }
    const t = setTimeout(ver, 1500); document.addEventListener('visibilitychange', ver); return () => { clearTimeout(t); document.removeEventListener('visibilitychange', ver) }
  }, [s.onboarded, deOutro, papeis])
  useEffect(() => { if (!s.onboarded) return; const t = setTimeout(() => void limparAnexos(vivo.current).catch(e => logErro('limpar anexos', e)), 20_000); return () => clearTimeout(t) }, [s.onboarded])
  useEffect(() => esconderNosRecentes(!!(s.esconder ?? s.pinHash)), [s.esconder, s.pinHash])
  // botão voltar do Android: fecha o menu, depois volta ao Início, depois sai
  const voltar = useRef<() => boolean>(() => false); voltar.current = () => { if (travado) return false; if (leque) { setLeque(false); return true } if (mais) { setMais(false); return true } if (papo) { setPapo(false); return true } if (view !== 'inicio') { setView('inicio'); return true } return false }
  useEffect(() => ouvirVoltar(() => voltar.current()), [])
  // celular: o campo com foco sobe acima do teclado, só se estiver mesmo escondido (rolar sempre fazia a tela pular)
  useEffect(() => {
    if (!mob) return; let t = 0
    const mostra = (el: HTMLElement) => { const r = el.getBoundingClientRect(), alt = window.visualViewport?.height ?? innerHeight; if (r.top < 60 || r.bottom > alt - 12) el.scrollIntoView({ block: r.height > alt * .6 ? 'nearest' : 'center', behavior: 'smooth' }) }
    const foco = (e: FocusEvent) => { const el = e.target as HTMLElement; if (!el.matches?.('input:not([type=checkbox]):not([type=radio]), select, textarea')) return; clearTimeout(t); t = window.setTimeout(() => mostra(el), 320) }
    document.addEventListener('focusin', foco)
    return () => { clearTimeout(t); document.removeEventListener('focusin', foco) }
  }, [mob])
  // lembretes: no Android quem agenda é o sistema; na aba, confere a cada minuto
  useEffect(() => { if (!s.onboarded) return; const t = setTimeout(() => void agendarNoAparelho(data).catch(e => logErro('agendar lembretes', e)), 2500); return () => clearTimeout(t) }, [data, s.onboarded])
  // toque no lembrete ou nos botões dele: "Já paguei" anota pelo valor cadastrado, com Desfazer
  const [toque, setToque] = useState<Toque | null>(null)
  useEffect(() => ouvirToques(setToque), [])
  useEffect(() => {
    if (!pronto || !toque) return
    setToque(null); const { acao, extra, titulo, texto } = toque, d = vivo.current
    if (acao === 'amanha') { adiar(titulo, texto, extra); void agendarNoAparelho(d).catch(e => logErro('agendar lembretes', e)); toast('Lembro você amanhã ✓'); return }
    if (extra.r) {
      // o Gibi entende a resposta; se ficar dúvida, abre a tela de anotar
      const r = toque.resposta?.trim(), x = r ? conversar(d, /^(gastei|recebi|paguei|comprei)/i.test(r) ? r : `gastei ${r}`, brl) : undefined, as = x?.acoes?.filter(a => a.t === 'lancar') ?? []
      if (as.length) mudar(y => aplicarGibi(y, as), `${as.map(a => a.t === 'lancar' ? `${a.l.descricao}, ${brl(a.l.valor)}` : '').join(' · ')} ✓`); else abrir({ k: 'lancar', tipo: 'gasto', ...(r ? { detalhes: true, pre: { descricao: r } } : {}) })
      return
    }
    const v = extra.c ? agenda(d, addDias(today(), -100), addDias(today(), 100)).find(x => x.c.id === extra.c && x.chave === extra.ref) : undefined
    if (v?.pago) { toast(`${v.c.nome} já está ${v.c.direcao === 'pagar' ? 'paga' : 'recebido'} ✓`); return }
    if (v && acao === 'pago' && !v.c.varia) { mudar(x => quitar(x, v, v.valor, v.c.contaId ?? contaPadrao(d), today()), `${v.c.nome}: ${v.c.direcao === 'pagar' ? 'pago' : 'recebido'}, ${brl(v.valor)}`); return }
    if (v) { setView(telaDe('contas')); abrir({ k: 'pagar', v }) } else if (extra.ir === 'pluggy') abrirPluggy(); else if (extra.ir) irPara(extra.ir)
  }, [pronto, toque, abrir, toast, mudar, brl])
  useEffect(() => { if (!pronto || !s.avisos) return; const v = () => avisarNaAba(vivo.current, a => { play('ding'); toast(`🔔 ${a.titulo}`) }); const t = setTimeout(v, 4000), i = setInterval(v, 60_000); return () => { clearTimeout(t); clearInterval(i) } }, [pronto, s.avisos, toast])
  // comemorações: envelope cheio, conquista nova, tudo de hoje pago. Só quando muda com o app aberto.
  const cheios = data.envelopes.filter(e => e.meta && totalEnvelope(data, e.id) >= e.meta).map(e => e.id).join(), ganhas = useMemo(() => conquistas(data), [data]), idsG = ganhas.filter(c => c.ganhou).map(c => c.id).join(), abertasHoje = emAberto(data, 0).length, anotados = data.lancamentos.length + data.compras.length, nTudo = data.contas.length
  const antesF = useRef({ cheios, idsG, abertasHoje, anotados, nTudo })
  useEffect(() => {
    const a = antesF.current, tem = (x: string, y: string) => y.split(',').some(i => i && !x.split(',').includes(i)); antesF.current = { cheios, idsG, abertasHoje, anotados, nTudo }
    if (!pronto || Math.abs(anotados - a.anotados) > 3 || a.nTudo !== nTudo) return // importou, restaurou ou apagou os exemplos
    const comemora = (icone: string) => { setFesta(f => ({ n: (f?.n ?? 0) + 1, icone })); play('fanfare'); gibiDo('loop') }
    if (tem(a.cheios, cheios)) { const e = data.envelopes.find(e => cheios.includes(e.id) && !a.cheios.includes(e.id)); comemora(e?.icone ?? '🎯'); toast(`🎯 ${e?.nome} chegou na meta!`) }
    else if (tem(a.idsG, idsG)) { const c = ganhas.find(c => c.ganhou && !a.idsG.split(',').includes(c.id))!, t = temaDaRoupa(c.roupa); comemora(c.icone); toast(`🏆 Conquista: ${c.nome}! Roupinha nova para o Gibi`, t && { label: 'Vestir', run: () => setSettings({ theme: t.id, gibiRoupa: c.roupa, temaAuto: undefined }) }) }
    else if (a.abertasHoje > 0 && !abertasHoje && anotados > a.anotados) { comemora('✅'); toast('Nenhuma conta pendente hoje! 🎉') }
    if (anotados > a.anotados) { const xp = vivo.current.settings.gibiXp ?? 0; setSettings({ gibiXp: xp + 2 }); if (gibiLevel(xp + 2).n > gibiLevel(xp).n) toast(`🎉 O Gibi subiu para o nível ${gibiLevel(xp + 2).n}!`) }
  }, [cheios, idsG, abertasHoje, anotados, nTudo]) // eslint-disable-line react-hooks/exhaustive-deps
  // bons hábitos valem pontos: mês no azul, contas em dia, missões e desafios. Cada prêmio é pago uma vez
  const ganhos = useMemo(() => pronto ? premios(data) : [], [data, pronto])
  useEffect(() => {
    if (!ganhos.length) return
    const t = setTimeout(() => { const d = vivo.current, ps = premios(d); if (!ps.length) return; const xp = d.settings.gibiXp ?? 0, n = ps.reduce((s, p) => s + p.pts, 0); setSettings({ gibiXp: xp + n, premios: [...(d.settings.premios ?? []), ...ps.map(p => p.id)].slice(-300) }); toast(`🪙 ${ps[0].texto}${ps.length > 1 ? ` e mais ${ps.length - 1}` : ''} · +${n} pontos`); play('coin'); gibiDo('tada') }, 2500)
    return () => clearTimeout(t)
  }, [ganhos, setSettings, toast])
  // luz que segue o cursor nos cartões
  useEffect(() => {
    const h = (e: PointerEvent) => { const el = (e.target as HTMLElement).closest?.('.card, .action, .tcard, .hero') as HTMLElement | null; if (!el) return; const r = el.getBoundingClientRect(); el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`) }
    window.addEventListener('pointermove', h, { passive: true }); return () => window.removeEventListener('pointermove', h)
  }, [])

  // um só botão de criar, que entende a tela
  const novo = novoAqui(view === 'calendario' && mob ? 'inicio' : view, parteDin, parteContas), criar = () => { if (view === 'compras') window.dispatchEvent(new Event('algibeira:novo-item')); else abrir(novo.abre) }
  const rotuloCriar = `${/^(conta|dívida|entrada|assinatura|meta|categoria)/i.test(novo.rotulo) ? 'Nova' : 'Novo'} ${novo.rotulo.toLowerCase()}`
  const criarRef = useRef(criar); criarRef.current = criar
  useEffect(() => {
    if (!pronto) return
    const h = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement, digitando = /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName), janela = !!document.querySelector('.overlay, .tour2'), ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase()
      if (ctrl && k === 'k') { e.preventDefault(); if (!janela) setBusca(true); return }
      if (janela || digitando) return
      if (ctrl && (k === 'z' || k === 'y')) { e.preventDefault(); const r = k === 'y' || e.shiftKey; toast((r ? redo() : undo()) ? (r ? 'Refeito ↷' : 'Desfeito ↶') : r ? 'Nada para refazer' : 'Nada para desfazer') }
      else if (ctrl && e.altKey && k === 'j') { e.preventDefault(); setPapo(p => !p) }
      else if (ctrl && k === 'b') { e.preventDefault(); setCompacto(c => !c) }
      else if (e.altKey && !ctrl && NAV.some(n => n.k === e.key)) { e.preventDefault(); setView(telas.find(n => n.k === e.key)!.id) }
      else if (e.key === '[' || e.key === ']') setView(v => telas[(telas.findIndex(n => n.id === v) + (e.key === ']' ? 1 : -1) + telas.length) % telas.length].id)
      else if (e.key === '?') setTeclas(true)
      else if (!ctrl && !e.altKey && k === 'r') setRecibo(true)
      else if (!ctrl && !e.altKey && k === 'n') { e.preventDefault(); criarRef.current() }
      else if (!ctrl && !e.altKey && k === 'h') setSettings({ discreto: !vivo.current.settings.discreto })
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [pronto, toast, undo, redo, setSettings])

  // celular: deslizar para os lados troca entre as abas principais
  const dedo = useRef<{ x: number; y: number; t: number } | null>(null)
  const inicioToque = (e: React.TouchEvent) => { const p = e.touches[0]; dedo.current = e.touches.length === 1 && !(e.target as HTMLElement).closest('input, select, .noswipe, .modal, .sheet, .gibi-janela') && p.clientX > 24 && p.clientX < innerWidth - 24 ? { x: p.clientX, y: p.clientY, t: Date.now() } : null }
  const fimToque = (e: React.TouchEvent) => {
    const a = dedo.current; dedo.current = null; if (!a) return
    const p = e.changedTouches[0], dx = p.clientX - a.x, dy = p.clientY - a.y, i = telas.findIndex(n => n.id === view), j = i + (dx < 0 ? 1 : -1)
    if (i >= ABAS || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .6 || Date.now() - a.t > 600 || j < 0 || j >= ABAS) return
    setView(telas[j].id); navigator.vibrate?.(8)
  }
  const ordem = telas.findIndex(n => n.id === view), antes = useRef(ordem), dir = ordem >= antes.current ? 1 : -1
  useEffect(() => { antes.current = ordem }, [ordem])

  // o que o Gibi está sentindo sai dos números de verdade
  const { humor, dica, atrasadas } = useMemo((): { humor: Mood; dica: string; atrasadas: number } => {
    const hoje = today(), ab = emAberto(data, 1, hoje), atrasadas = ab.filter(v => v.ref < hoje).length, orc = orcamento(data, mesDe(hoje)), h = new Date().getHours(), livre = livreAgora(data, hoje).livre
    const passou = orc.itens.filter(i => i.nivel === 'passou'), perto = orc.itens.filter(i => i.nivel === 'perto'), casa = daCasa(data, hoje).find(c => c.faltam <= 0)
    const r = (humor: Mood, dica: string) => ({ humor, dica, atrasadas })
    if (h >= 23 || h < 6) return r('sleep', 'zzz… moedinhas dormindo 🌙')
    if (atrasadas) return r(atrasadas > 3 ? 'brava' : 'sad', atrasadas === 1 ? 'tem 1 conta vencida 🥺' : `tem ${atrasadas} contas vencidas 🥺`)
    if (ab.length) return r('wow', `${ab[0].c.nome} vence ${ab[0].ref === hoje ? 'hoje' : 'amanhã'} 👀`)
    if (livre < 0) return r('sad', `faltam ${brl(-livre)} até o próximo dinheiro`)
    if (passou.length) return r('sad', `${passou[0].cat.nome} passou do limite`)
    if (perto.length) return r('wow', `${perto[0].cat.nome} já usou ${Math.floor(perto[0].pct)}% do limite`)
    if (casa) return r('idle', `${casa.c.icone} ${casa.c.nome}: é hoje`)
    if (h >= 21) return r('sonolenta', 'fim do dia… 🥱 anotou tudo?')
    if (livre > 0) return r('happy', `${brl(livre)} livres · toque para conversar`)
    return r('idle', 'toque ou arraste 💬')
  }, [data, brl])
  const Tela = telas[ordem].C, largura = s.larguraMenu ?? 248, solto = view !== 'gibi' && !papo, fundo = s.fundoTema && !s.menosAnimacao ? fundoDoTema(s.theme) : undefined, novidade = pronto && !splash && s.novidadesVista !== NOVIDADES[0].id, [verNovas, setVerNovas] = useState(false)
  // depois de atualizar, só um aviso curto; a lista abre se a pessoa quiser
  useEffect(() => { if (!novidade) return; setSettings({ novidadesVista: NOVIDADES[0].id }); toast('Algibeira atualizado ✨', { label: 'O que mudou', run: () => setVerNovas(true) }) }, [novidade]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void abriuBem().catch(() => { /* APK antigo */ }) }, [])
  const puxar = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault(); const el = e.currentTarget, w = (ev: PointerEvent) => Math.round(Math.min(380, Math.max(190, ev.clientX))); el.classList.add('ativo')
    const mv = (ev: PointerEvent) => { document.querySelector<HTMLElement>('.app')?.style.setProperty('--side-w', `${w(ev)}px`); el.style.left = `${w(ev)}px` }
    const up = (ev: PointerEvent) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); el.classList.remove('ativo'); setSettings({ larguraMenu: w(ev) }) }
    addEventListener('pointermove', mv); addEventListener('pointerup', up)
  }
  return <MotionConfig reducedMotion={s.menosAnimacao ? 'always' : 'user'}><div className={`app ${compacto ? 'compact' : ''}`} style={{ '--side-w': `${largura}px` } as React.CSSProperties}>
    <AnimatePresence>{travado && s.pinHash && <Lock hash={s.pinHash} digital={!!s.digital} onOpen={() => setTravado(false)} />}</AnimatePresence>
    <AnimatePresence>{splash && <motion.div className="splash" exit={{ opacity: 0, transition: { duration: .2 } }} onClick={() => setSplash(false)}>
      <motion.div initial={{ scale: .6, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 20 }}><Logo size={96} /></motion.div>
      <motion.b initial={{ opacity: 0, y: 12, letterSpacing: '.2em' }} animate={{ opacity: 1, y: 0, letterSpacing: '-.03em' }} transition={{ duration: .25, ease: [.2, .8, .2, 1] }}>algibeira<span>.</span></motion.b>
      <motion.small initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .05, duration: .2 }}>{ola()}{nome && `, ${nome}`} ✨</motion.small></motion.div>}</AnimatePresence>
    {!travado && <>
    <header className="topbar"><Logo size={40} />
      <div className="t"><b>algibeira<span style={{ color: 'var(--accent)' }}>.</span></b><span>{ola()}{nome && `, ${nome}`}</span></div>
      {solto && mob ? <GibiBuddy size={46} chegaVoando mood={humor} level={s.gibiXp ?? 0} label="Falar com o Gibi" onTap={() => setPapo(true)} /> : <span style={{ width: 46 }} />}
      <motion.button whileTap={{ scale: .88 }} className={`tb-me ${mais ? 'on' : ''}`} aria-label={atrasadas ? `Mais telas, ${atrasadas} ${atrasadas === 1 ? 'conta vencida' : 'contas vencidas'}` : 'Mais telas'} aria-expanded={mais} onClick={() => setMais(m => !m)}>{(s.userName || 'A').trim()[0].toUpperCase()}{atrasadas > 0 && <i className="ponto" />}</motion.button></header>
    {solto && !mob && <div className="gibi-float"><GibiBuddy size={50} chegaVoando mood={humor} level={s.gibiXp ?? 0} label="Falar com o Gibi (Ctrl+Alt+J)" onTap={() => setPapo(true)} /><span className="gibi-tip"><span><b>Gibi</b> · {dica}</span><small><i className="dot" style={{ background: 'var(--ok)' }} />Salvo só neste aparelho</small></span></div>}
    <AnimatePresence>{view !== 'gibi' && papo && <motion.div key="papo" className="gibi-janela" role="dialog" aria-label="Conversa com o Gibi" initial={{ opacity: 0, scale: .6, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .6, y: 40 }} transition={{ type: 'spring', stiffness: 320, damping: 26 }}>
      <Conversa compacto fechar={() => setPapo(false)} expandir={() => { setPapo(false); setView('gibi') }} /></motion.div>}</AnimatePresence>
    {fundo && <FundoAnimado tipo={fundo} />}
    <AnimatePresence>{festa && <Confetti key={festa.n} icon={festa.icone} done={() => setFesta(null)} />}</AnimatePresence>
    <AnimatePresence>{mais && <motion.div className="sheet-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMais(false)}>
      <motion.div className="sheet" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 34 }} drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: .5 }} onDragEnd={(_, i) => i.offset.y > 80 && setMais(false)} onClick={e => e.stopPropagation()}>
        <div className="sheet-grab" /><div className="sheet-grid">{MAIS.filter(m => !naBarra.includes(m.id)).map((m, i) => { const n = telas.find(x => x.id === m.id)!; return <motion.button key={m.id} className="sheet-it" aria-label={n.l} whileTap={{ scale: .95 }} initial={{ opacity: 0, y: 18, scale: .94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...spring, delay: .05 + i * .05 }} onClick={() => { setView(m.id); setMais(false) }}><span className="sheet-ic" style={{ background: m.bg }}><Icon n={n.i} /></span><b>{n.l}</b><small>{m.d}</small></motion.button> })}</div>
        <button className="btn sheet-busca" onClick={() => { setMais(false); setBusca(true) }}><Icon n="search" s={18} /> Buscar em tudo</button>
      </motion.div></motion.div>}</AnimatePresence>
    {!compacto && <div className="side-puxa" role="separator" aria-orientation="vertical" aria-label="Largura do menu" style={{ left: largura }} title="Arraste para mudar a largura (duplo clique volta ao normal)" onDoubleClick={() => setSettings({ larguraMenu: undefined })} onPointerDown={puxar} />}
    <nav className="side" aria-label="Telas">
      <div className="side-top"><button className="nav search" onClick={() => setBusca(true)}><span className="ico"><Icon n="search" /></span><span className="lbl">Buscar</span><kbd>Ctrl K</kbd></button>
        <motion.button whileTap={{ scale: .88, rotate: 90 }} className="brand-new" onClick={criar} title={`${rotuloCriar} (N)`} aria-label={rotuloCriar}><Icon n="plus" s={18} /></motion.button></div>
      {telas.map((n, i) => <Fragment key={n.id}>
        {i === 2 && <motion.button className="nav-plus" whileTap={{ scale: .88, rotate: 90 }} aria-label={mob ? 'Criar' : rotuloCriar} aria-haspopup={mob ? 'menu' : undefined} onClick={() => mob ? setLeque(true) : criar()}><Icon n="plus" s={24} /></motion.button>}
        {i === ABAS && <div className="side-sec">Ferramentas</div>}
        <motion.button whileTap={{ scale: .94 }} className={`nav ${view === n.id ? 'on' : ''} ${i < ABAS ? '' : 'more'}`} aria-current={view === n.id ? 'page' : undefined} onClick={() => setView(n.id)} aria-label={n.l}>
          {view === n.id && <motion.div layoutId="navpill" className="nav-pill" transition={spring} />}
          <span className="ico">{s.iconesAlegres ? <span className="ico-emoji" aria-hidden>{EMOJI_TELA[n.id]}</span> : <Icon n={n.i} s={18} />}</span><span className="lbl">{n.l}</span>
          {n.id === 'dinheiro' && atrasadas > 0 ? <span className="chip" style={{ color: 'var(--bad)' }}>{atrasadas}</span> : n.k ? <kbd>Alt {n.k}</kbd> : null}
        </motion.button></Fragment>)}
      <button className="nav side-recolher" onClick={() => setCompacto(c => !c)} title={compacto ? 'Abrir o menu (Ctrl B)' : 'Recolher o menu (Ctrl B)'} aria-label={compacto ? 'Abrir o menu' : 'Recolher menu'}><span className="ico">{compacto ? '»' : '«'}</span><span className="lbl">Recolher menu</span></button>
      <div className="side-foot"><span className="dot" style={{ background: "var(--ok)" }} />Salvo neste aparelho</div>
    </nav>
    <main className="main" onTouchStart={inicioToque} onTouchEnd={fimToque}><AnimatePresence mode="wait" custom={dir}><motion.div key={view} custom={dir} variants={SLIDE} initial="in" animate="on" exit="out" transition={mob ? { type: 'tween', ease: [.22, 1, .36, 1], duration: .26 } : { type: 'spring', stiffness: 420, damping: 36 }} style={mob ? { willChange: 'transform, opacity' } : undefined}><Suspense fallback={<div className="tela-carregando" aria-busy="true" />}><Tela /></Suspense></motion.div></AnimatePresence></main>
    <Busca aberta={busca} fechar={() => setBusca(false)} ir={irPara} nav={telas} />
    <Leque aberto={leque} fechar={() => setLeque(false)} />
    <Sincronia />
    {pronto && s.onboarded && <BancoSozinho />}{pronto && s.onboarded && <AvisosSozinho />}
    <Recibo aberto={recibo} fechar={() => setRecibo(false)} />
    <Modal open={teclas} onClose={() => setTeclas(false)} title="⌨️ Atalhos de teclado"><div className="keys">{ATALHOS.map(([k, l]) => <div key={k} className="key-row"><kbd>{k}</kbd><span>{l}</span></div>)}</div></Modal>
    <Novidades aberta={verNovas} fechar={() => setVerNovas(false)} />
    {pronto && !splash && s.tourVisto === false && <Tour />}
    <AnimatePresence>{!s.onboarded && !splash && <BoasVindas key="bv" />}</AnimatePresence></>}
    <Avisos />
  </div></MotionConfig>
}

function Avisos() {
  const xs = useToasts(), mob = useIsMobile()
  return <div className="toasts" role="status"><AnimatePresence>{xs.slice(mob ? -1 : -3).map(t => <motion.div key={t.id} className="toast" layout initial={{ opacity: 0, y: 20, scale: .9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: .95 }} transition={spring}><span>{comIcones(t.msg)}</span>{t.action && <button className="toast-act" onClick={t.action.run}>{t.action.label}</button>}</motion.div>)}</AnimatePresence></div>
}
export default function App() { return <StoreProvider><EditoresProvider><Casca /></EditoresProvider></StoreProvider> }
