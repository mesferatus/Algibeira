import { comIcones } from '../lib/comIcones'
import { useEffect, useMemo, useRef, useState } from 'react'
import { contaPadrao, useBrl, useStore } from '../lib/store'
import { chaveVenc, decodificar, lerExtrato, naoDiz, porNoApp, preparar, type Achado, type Linha } from '../lib/extrato'
import { PdfComSenha, lerFatura, linhasDoPdf } from '../lib/pdf'
import { perguntar } from './Dialogo'
import { logErro } from '../lib/diag'
import { chegou, conferidos, estadoBanco } from '../lib/banco'
import { lembrarDe } from '../lib/lembrar'
import { irPara } from '../lib/nav'
import { fmt } from '../lib/date'
import { Btn, Modal, plural } from './ui'
import { Campo, EscolheCategoria, EscolheConta } from './campos'

/** Extrato do banco ou fatura do cartão: escolhe o arquivo, confere e só entra o que é novo. Com `banco`, confere o que chegou direto do banco. */
export function Importar({ aberto, fechar, texto, arquivo, banco }: { aberto: boolean; fechar: () => void; texto?: string; arquivo?: File; banco?: boolean }) {
  const { data, mudar } = useStore(), brl = useBrl(), arq = useRef<HTMLInputElement>(null)
  const [linhas, setLinhas] = useState<Linha[] | null>(() => texto ? lerExtrato(texto) : null), [conta, setConta] = useState(contaPadrao(data)), [sem, setSem] = useState<Set<number>>(new Set()), [com, setCom] = useState<Set<number>>(new Set()), [cats, setCats] = useState<Record<number, string>>({}), [n, setN] = useState(80), [pagas, setPagas] = useState<Record<number, boolean>>({}), [fora, setFora] = useState(false), [obs, setObs] = useState<Record<number, string>>({})
  const xs = useMemo<Achado[]>(() => banco ? chegou(data, estadoBanco().b).filter(x => !x.ja) : linhas ? preparar(data, linhas, conta) : [], [linhas, conta, banco]) // eslint-disable-line react-hooks/exhaustive-deps
  /** a conta cadastrada que este lançamento paga, se a pessoa deixou marcado; cada vencimento é pago uma vez só */
  const paga = (i: number) => { const p = xs[i].paga; return !!p && (pagas[i] ?? p.certo) }
  const vai = (i: number) => com.has(i) || !sem.has(i) && !xs[i].ja && !xs[i].visto && (!xs[i].interno || paga(i)), escolhidos = xs.map((x, i) => ({ x, i })).filter(({ i }) => vai(i)), repetidos = xs.filter(x => x.ja).length
  const troca = (i: number) => { const a = new Set(sem), b = new Set(com); if (vai(i)) { a.add(i); b.delete(i) } else { a.delete(i); b.add(i) } setSem(a); setCom(b) }
  const [lendo, setLendo] = useState(false)
  /** na fatura a compra vem sem sinal; no extrato a saída vem com menos */
  const compraPositiva = (ls: Linha[]) => ls.filter(x => x.valor > 0).length > ls.length / 2 && (data.contas.find(c => c.id === conta)?.tipo === 'cartao' || ls.every(x => x.valor > 0))
  // PDF de banco costuma ter senha: ela só abre o arquivo, não fica guardada
  const doPdf = async (f: File) => { for (let senha: string | undefined, vez = 0; ; vez++) try { const ls = lerFatura(await linhasDoPdf(await f.arrayBuffer(), senha)); return compraPositiva(ls) ? ls.map(x => ({ ...x, valor: -x.valor })) : ls } catch (e) { if (!(e instanceof PdfComSenha) || vez > 4) throw e; const s = await perguntar(e.errada ? 'Senha errada. Tente de novo' : 'Este PDF tem senha (costuma ser parte do CPF)', { senha: true }); if (!s) return null; senha = s } }
  const abrirArq = async (f?: File) => { if (f) { let ls: Linha[] | null; if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') { setLendo(true); try { ls = await doPdf(f) } catch (e) { logErro('ler pdf', e); ls = [] } setLendo(false); if (!ls) return } else ls = lerExtrato(decodificar(await f.arrayBuffer())); setLinhas(ls); setSem(new Set()); setCom(new Set()); setCats({}) } }
  useEffect(() => { void abrirArq(arquivo) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const marcaPaga = (i: number) => { const k = chaveVenc(xs[i].paga!.v), liga = !paga(i); setPagas(o => ({ ...o, ...(liga ? Object.fromEntries(xs.flatMap((y, j) => j !== i && y.paga && chaveVenc(y.paga.v) === k ? [[j, false]] : [])) : {}), [i]: liga })) }
  const ok = () => {
    const poe = escolhidos.map(({ x, i }) => ({ ...x, categoriaId: (i in cats ? cats[i] : x.categoriaId) || undefined, obs: (obs[i] ?? x.obs)?.trim() || undefined, pagar: paga(i) }))
    if (poe.length || !banco) mudar(d => porNoApp(d, poe, banco ? chegou(d, estadoBanco().b).filter(x => x.ja) : xs), `${plural(poe.length, 'lançamento entrou', 'lançamentos entraram')} ✓`)
    if (banco) void conferidos(xs.map(x => x.fit!)).catch(e => logErro('banco', e))
    fechar()
  }
  const nomeConta = (id: string) => data.contas.find(c => c.id === id)?.nome ?? ''
  const linha = (x: Achado, i: number) => <div key={i} className="imp-l"><label><input type="checkbox" checked={vai(i)} onChange={() => troca(i)} /><span><b>{x.descricao}</b><small className="muted">{fmt(x.data)}/{x.data.slice(2, 4)}{banco ? ` · ${nomeConta(x.conta)}` : ''}{x.interno && !vai(i) ? ' · entre contas suas' : ''}{x.ja ? ` · já anotado${x.ja.descricao !== x.descricao ? ` como “${x.ja.descricao}”` : ''}` : ''}</small></span><b className="num" style={{ color: x.valor > 0 ? 'var(--ok)' : undefined }}>{x.valor > 0 ? '+' : '−'}{brl(Math.abs(x.valor))}</b></label>
    {vai(i) && x.paga && <button type="button" className={`chip imp-p ${paga(i) ? 'on' : ''}`} aria-pressed={paga(i)} onClick={() => marcaPaga(i)}>{paga(i) ? `${x.valor < 0 ? 'Paga' : 'É'} “${x.paga.v.c.nome}” de ${fmt(x.paga.v.ref)}` : `É a conta “${x.paga.v.c.nome}”?`}</button>}
    {vai(i) && !paga(i) && <EscolheCategoria rotulo={`Categoria de ${x.descricao}`} d={data} tipo={x.valor < 0 ? 'gasto' : 'entrada'} valor={i in cats ? cats[i] : x.categoriaId} onChange={c => setCats(o => ({ ...o, ...Object.fromEntries(xs.flatMap((y, k) => k === i || !(k in o) && y.descricao === x.descricao && (y.valor < 0) === (x.valor < 0) ? [[k, c]] : [])) }))} />}
    {vai(i) && !paga(i) && naoDiz(x.descricao) && <input className="input imp-o" aria-label={`O que foi: ${x.descricao}`} placeholder="O que foi? (se quiser)" maxLength={200} value={obs[i] ?? x.obs ?? ''} onChange={e => setObs(o => ({ ...o, [i]: e.target.value }))} />}</div>
  if (banco) {
    const idx = xs.map((_, i) => i), mostra = idx.filter(i => !xs[i].visto || fora), escondidos = idx.length - idx.filter(i => !xs[i].visto).length
    return <Modal open={aberto} onClose={fechar} title="Chegou do banco" footer={idx.length > escondidos || escolhidos.length ? <Btn variant="primary" onClick={ok}>{escolhidos.length ? `Pôr ${plural(escolhidos.length, 'lançamento', 'lançamentos')}` : 'Deixar todos de fora'}</Btn> : undefined}>
      <p className="muted" style={{ margin: 0 }}>{mostra.length ? 'Desmarque o que não quer no app. O que ficar de fora não aparece de novo como novidade.' : 'Nada novo por enquanto. O banco costuma atualizar uma vez por dia.'}</p>
      <div>{mostra.slice(0, n).map(i => linha(xs[i], i))}</div>
      {mostra.length > n && <Btn variant="sm ghost" onClick={() => setN(n + 200)}>Ver mais {mostra.length - n}</Btn>}
      {escondidos > 0 && !fora && <Btn variant="sm ghost" onClick={() => setFora(true)}>Ver o que ficou de fora ({escondidos})</Btn>}
    </Modal>
  }
  return <Modal open={aberto} onClose={fechar} title="Importar extrato" footer={linhas?.length ? <Btn variant="primary" disabled={!escolhidos.length} onClick={ok}>{escolhidos.length ? `Pôr ${plural(escolhidos.length, 'lançamento', 'lançamentos')}` : 'Nada novo'}</Btn> : undefined}>
    <input ref={arq} type="file" hidden accept=".ofx,.csv,.txt,.pdf,application/pdf,text/csv,application/x-ofx,application/octet-stream,text/plain" aria-label="Arquivo do extrato" onChange={e => void abrirArq(e.target.files?.[0])} />
    <Campo rotulo="De qual conta ou cartão é?">{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} />}</Campo>
    {!linhas ? <><p className="muted" style={{ margin: 0 }}>No app ou site do banco, exporte o extrato ou a fatura em OFX, CSV ou PDF. OFX é o que vem mais certinho. O arquivo é lido aqui no aparelho e não vai para lugar nenhum.</p><div className="row"><Btn variant="primary" disabled={lendo} onClick={() => arq.current?.click()}>{lendo ? 'Lendo…' : 'Escolher arquivo'}</Btn><Btn variant="ghost" onClick={() => { lembrarDe('ajustes.abrir', 'bancos'); fechar(); irPara('ajustes') }}>Buscar direto do banco</Btn></div></>
      : !linhas.length ? <><p className="erro">Não achei lançamentos nesse arquivo. Precisa ter data, descrição e valor. Se era um PDF, tente o OFX ou o CSV do mesmo banco.</p><div className="row"><Btn onClick={() => arq.current?.click()}>Escolher outro</Btn></div></>
        : <><p className="muted" style={{ margin: 0 }}>{plural(xs.length, 'lançamento no arquivo', 'lançamentos no arquivo')}{repetidos ? `, ${repetidos} já ${repetidos === 1 ? 'estava' : 'estavam'} no app` : ''}. Pagamento de fatura e aplicação vêm desmarcados, para não contar duas vezes.</p><div className="row"><Btn variant="sm ghost" onClick={() => setLinhas(linhas.map(x => ({ ...x, valor: -x.valor })))}>{comIcones('⇅ ')}Trocar entradas e saídas</Btn></div>
          <div>{xs.slice(0, n).map(linha)}</div>
          {xs.length > n && <Btn variant="sm ghost" onClick={() => setN(n + 200)}>Ver mais {xs.length - n}</Btn>}</>}
  </Modal>
}
