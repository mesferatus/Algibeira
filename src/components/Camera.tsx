import { comIcones } from '../lib/comIcones'
import { useEffect, useRef, useState } from 'react'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from './editores'
import { lerBoleto, nomeDoProduto, type Boleto, type Nota } from '../lib/codigos'
import { lerCodigos } from '../lib/camera'
import { dosCodigos, lerImagem, type Lido } from '../lib/lerImagem'
import { nativo } from '../lib/nativo'
import { adivinharCategoria } from '../lib/frase'
import { logErro } from '../lib/diag'
import { fmt, today } from '../lib/date'
import { play } from '../lib/sound'
import { Btn, Modal } from './ui'
import { Campo } from './campos'

const APK = 'https://raw.githubusercontent.com/mesferatus/Algibeira/publicado/Algibeira.apk'
/** Aponta para um boleto, uma nota, um recibo ou um produto e o app entende qual é. */
export function Camera({ aberto, fechar, para }: { aberto: boolean; fechar: () => void; para?: 'produto' | 'conta' }) {
  const { data, setSettings, toast } = useStore(), { abrir } = useEditores(), brl = useBrl(), foto = useRef<HTMLInputElement>(null), video = useRef<HTMLVideoElement>(null)
  const [lendo, setLendo] = useState(false), [msg, setMsg] = useState(''), [boleto, setBoleto] = useState<Boleto | null>(null), [nota, setNota] = useState<Nota | null>(null), [ean, setEan] = useState(''), [nome, setNome] = useState(''), [num, setNum] = useState(''), [vivo, setVivo] = useState(false), [velho, setVelho] = useState(false)
  const achar = (l: NonNullable<Lido>) => { play('ding'); navigator.vibrate?.(30); setVivo(false); setMsg(''); if ('boleto' in l) setBoleto(l.boleto); else if ('nota' in l) setNota(l.nota); else if ('ean' in l) { setEan(l.ean); setNome(data.settings.produtos?.[l.ean] ?? '') } }
  const usar = useRef<(xs: string[]) => boolean>(() => false)
  usar.current = xs => { const l = dosCodigos(xs); if (l) achar(l); return !!l }
  // no computador e no navegador a câmera fica ao vivo; no Android a foto sai mais nítida
  useEffect(() => {
    if (!vivo || !aberto) return
    let fim = false, st: MediaStream | undefined, t = 0
    void (async () => {
      try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } } }) } catch { if (!fim) { setVivo(false); setMsg('Não consegui abrir a câmera. Escolha uma foto.') } return }
      const v = video.current; if (fim || !v) { st.getTracks().forEach(x => x.stop()); return }
      v.srcObject = st; await v.play().catch(() => { /* a pessoa fechou */ }); const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!
      const ver = async () => { if (fim) return; if (v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; g.drawImage(v, 0, 0); try { if (usar.current(await lerCodigos(g.getImageData(0, 0, c.width, c.height)))) return } catch (e) { logErro('ler câmera', e); setVivo(false); setMsg('O leitor não abriu neste aparelho.'); return } } t = window.setTimeout(() => void ver(), 250) }
      void ver()
    })()
    return () => { fim = true; clearTimeout(t); st?.getTracks().forEach(x => x.stop()) }
  }, [vivo, aberto])
  const daFoto = async (f?: File) => {
    if (!f) return
    setLendo(true); setMsg(''); setVelho(false)
    try {
      const { lido, semLeitor } = await lerImagem(f)
      if (lido && 'cupom' in lido) { const c = lido.cupom; gasto(c.valor, c.data, c.descricao, c.link); return }
      if (lido) { achar(lido); return }
      setVelho(nativo && semLeitor); setMsg(nativo && semLeitor ? 'Não achei um código nessa foto. Para ler recibo sem código, instale a versão nova do app por cima desta (nada se perde).' : 'Não achei um código nessa foto. Chegue mais perto, com luz e sem reflexo.')
    } catch (e) { logErro('ler foto', e); setMsg('Não consegui ler essa foto.') } finally { setLendo(false) }
  }
  const gasto = (valor: number | undefined, dia: string | undefined, loja: string, link?: string) => { abrir({ k: 'lancar', tipo: 'gasto', detalhes: true, pre: { valor, data: dia ?? today(), descricao: loja, categoriaId: loja ? adivinharCategoria(data, loja, 'gasto', loja) : undefined, obs: link } }); if (valor) toast('Confira o valor antes de salvar') }
  const doBoleto = (b: Boleto) => abrir({ k: 'compromisso', pre: { valor: b.valor, inicio: b.vence, repete: 'unica', chave: b.linha, direcao: 'pagar' } })
  const produto = () => { const n = nome.trim(); setSettings({ produtos: { ...data.settings.produtos, [ean]: n } }); abrir({ k: 'item', lista: 'mercado', pre: { nome: n } }) }
  const procurar = async () => { setLendo(true); try { const n = await nomeDoProduto(ean); if (n) setNome(n); else toast('Esse produto não está na base. Digite o nome uma vez e eu lembro.') } catch { toast('Não consegui procurar agora. Digite o nome uma vez e eu lembro.') } setLendo(false) }
  const digitado = num ? lerBoleto(num) : null, achou = boleto || nota || ean
  return <Modal open={aberto} onClose={fechar} title="📷 Ler com a câmera">
    <input ref={foto} type="file" accept="image/*" capture="environment" hidden aria-label="Foto do código" onChange={e => { void daFoto(e.target.files?.[0]); e.target.value = '' }} />
    {boleto ? <><div className="tocar"><b>{boleto.valor ? brl(boleto.valor) : 'Boleto sem valor'}</b><p className="muted" style={{ margin: 0 }}>{boleto.vence ? `Vence em ${fmt(boleto.vence)}/${boleto.vence.slice(0, 4)}` : 'Conta de consumo: o vencimento não vem no código, confira no papel.'}</p><small className="muted quebra">{boleto.linha}</small></div>
      <div className="row wrap"><Btn variant="primary" onClick={() => doBoleto(boleto)}>Pôr nas contas</Btn><Btn variant="soft" onClick={() => void navigator.clipboard.writeText(boleto.linha).then(() => toast('Copiado: agora é só colar no app do banco'), () => toast('Não deu para copiar'))}>{comIcones('📋 ')}Copiar código</Btn></div></>
      : nota ? <><p style={{ margin: 0 }}><b>Nota fiscal de {nota.mes.slice(5)}/{nota.mes.slice(0, 4)}</b>{nota.valor ? ` · ${brl(nota.valor)}` : ''}</p>{!nota.valor && <p className="muted" style={{ margin: 0 }}>Este código não traz o valor. Abra a nota no site da Fazenda para ver o total e os itens, ou digite o que está no papel.</p>}
        <div className="row wrap"><Btn variant="primary" onClick={() => gasto(nota.valor, nota.data, '', nota.link)}>Anotar o gasto</Btn>{/^https?:/.test(nota.link) && <a className="btn soft" href={nota.link.replace(/^http:/, 'https:')} target="_blank" rel="noreferrer">Ver a nota ↗</a>}</div></>
        : ean ? <><Campo rotulo="Que produto é este?" dica={data.settings.produtos?.[ean] ? 'Eu já conhecia este código.' : `Código ${ean}. Você diz uma vez e eu lembro.`}>{id => <input id={id} className="input" value={nome} onChange={e => setNome(e.target.value)} />}</Campo>
          <div className="row wrap"><Btn variant="primary" disabled={!nome.trim()} onClick={produto}>Pôr na lista</Btn>{!nome && <Btn variant="soft" disabled={lendo} onClick={() => void procurar()}>{lendo ? 'Procurando…' : 'Procurar o nome na internet'}</Btn>}</div>{!nome && <small className="muted">A busca envia só o número do código para o Open Food Facts, uma base aberta de produtos.</small>}</>
          : <>{vivo ? <video ref={video} className="cam" muted playsInline aria-label="Câmera ao vivo" /> : <p className="muted" style={{ margin: 0 }}>{para === 'produto' ? 'Aponte para o código de barras do produto.' : 'Boleto, nota fiscal, recibo ou código de barras de produto. A foto é lida aqui no aparelho e não fica guardada.'}</p>}
            <div className="row wrap"><Btn variant="primary" disabled={lendo} onClick={() => foto.current?.click()}>{lendo ? 'Lendo…' : nativo ? 'Tirar foto' : 'Escolher foto'}</Btn>{!nativo && !!navigator.mediaDevices?.getUserMedia && <Btn variant="soft" onClick={() => setVivo(v => !v)}>{vivo ? 'Parar câmera' : 'Usar a câmera'}</Btn>}</div>
            {msg && <p className="erro" role="alert">{msg}</p>}{velho && <a className="btn sm soft" href={APK} target="_blank" rel="noreferrer">Baixar o app novo</a>}
            {para !== 'produto' && <Campo rotulo="Ou cole o número do boleto" dica={num.replace(/\D/g, '').length > 43 && !digitado ? 'Algum número não bate. Confira.' : undefined}>{id => <input id={id} className="input" inputMode="numeric" value={num} onChange={e => { setNum(e.target.value); const b = lerBoleto(e.target.value); if (b) setBoleto(b) }} />}</Campo>}</>}
    {achou && <Btn variant="sm ghost" onClick={() => { setBoleto(null); setNota(null); setEan(''); setNome(''); setNum('') }}>Ler outro</Btn>}
  </Modal>
}
