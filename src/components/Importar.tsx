import { comIcones } from '../lib/comIcones'
import { useEffect, useMemo, useRef, useState } from 'react'
import { contaPadrao, useBrl, useStore } from '../lib/store'
import { decodificar, lerExtrato, preparar, virarLancamento, type Linha } from '../lib/extrato'
import { PdfComSenha, lerFatura, linhasDoPdf } from '../lib/pdf'
import { perguntar } from './Dialogo'
import { logErro } from '../lib/diag'
import { uid } from '../lib/padrao'
import { fmt } from '../lib/date'
import { Btn, Modal, plural } from './ui'
import { Campo, EscolheCategoria, EscolheConta } from './campos'

/** Extrato do banco ou fatura do cartão: escolhe o arquivo, confere e só entra o que é novo. */
export function Importar({ aberto, fechar, texto, arquivo }: { aberto: boolean; fechar: () => void; texto?: string; arquivo?: File }) {
  const { data, mudar } = useStore(), brl = useBrl(), arq = useRef<HTMLInputElement>(null)
  const [linhas, setLinhas] = useState<Linha[] | null>(() => texto ? lerExtrato(texto) : null), [conta, setConta] = useState(contaPadrao(data)), [sem, setSem] = useState<Set<number>>(new Set()), [com, setCom] = useState<Set<number>>(new Set()), [cats, setCats] = useState<Record<number, string>>({}), [n, setN] = useState(80)
  const xs = useMemo(() => linhas ? preparar(data, linhas, conta) : [], [linhas, conta]) // eslint-disable-line react-hooks/exhaustive-deps
  const vai = (i: number) => com.has(i) || !sem.has(i) && !xs[i].ja && !xs[i].interno, escolhidos = xs.map((x, i) => ({ x, i })).filter(({ i }) => vai(i)), repetidos = xs.filter(x => x.ja).length
  const troca = (i: number) => { const a = new Set(sem), b = new Set(com); if (vai(i)) { a.add(i); b.delete(i) } else { a.delete(i); b.add(i) } setSem(a); setCom(b) }
  const [lendo, setLendo] = useState(false)
  /** na fatura a compra vem sem sinal; no extrato a saída vem com menos */
  const compraPositiva = (ls: Linha[]) => ls.filter(x => x.valor > 0).length > ls.length / 2 && (data.contas.find(c => c.id === conta)?.tipo === 'cartao' || ls.every(x => x.valor > 0))
  // PDF de banco costuma ter senha: ela só abre o arquivo, não fica guardada
  const doPdf = async (f: File) => { for (let senha: string | undefined, vez = 0; ; vez++) try { const ls = lerFatura(await linhasDoPdf(await f.arrayBuffer(), senha)); return compraPositiva(ls) ? ls.map(x => ({ ...x, valor: -x.valor })) : ls } catch (e) { if (!(e instanceof PdfComSenha) || vez > 4) throw e; const s = await perguntar(e.errada ? 'Senha errada. Tente de novo' : 'Este PDF tem senha (costuma ser parte do CPF)', { senha: true }); if (!s) return null; senha = s } }
  const abrirArq = async (f?: File) => { if (f) { let ls: Linha[] | null; if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') { setLendo(true); try { ls = await doPdf(f) } catch (e) { logErro('ler pdf', e); ls = [] } setLendo(false); if (!ls) return } else ls = lerExtrato(decodificar(await f.arrayBuffer())); setLinhas(ls); setSem(new Set()); setCom(new Set()); setCats({}) } }
  useEffect(() => { void abrirArq(arquivo) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const ok = () => {
    const novos = escolhidos.map(({ x, i }) => ({ ...virarLancamento(x, conta, uid()), categoriaId: (i in cats ? cats[i] : x.categoriaId) || undefined })), marca = new Map(xs.filter(x => x.ja && x.fit && !x.ja.fit).map(x => [x.ja!.id, x.fit!]))
    mudar(d => ({ ...d, lancamentos: [...d.lancamentos.map(l => marca.has(l.id) ? { ...l, fit: marca.get(l.id) } : l), ...novos] }), `${plural(novos.length, 'lançamento entrou', 'lançamentos entraram')} ✓`); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title="Importar extrato" footer={linhas?.length ? <Btn variant="primary" disabled={!escolhidos.length} onClick={ok}>{escolhidos.length ? `Pôr ${plural(escolhidos.length, 'lançamento', 'lançamentos')}` : 'Nada novo'}</Btn> : undefined}>
    <input ref={arq} type="file" hidden accept=".ofx,.csv,.txt,.pdf,application/pdf,text/csv,application/x-ofx,application/octet-stream,text/plain" aria-label="Arquivo do extrato" onChange={e => void abrirArq(e.target.files?.[0])} />
    <Campo rotulo="De qual conta ou cartão é?">{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} />}</Campo>
    {!linhas ? <><p className="muted" style={{ margin: 0 }}>No app ou site do banco, exporte o extrato ou a fatura em OFX, CSV ou PDF. OFX é o que vem mais certinho. O arquivo é lido aqui no aparelho e não vai para lugar nenhum.</p><div className="row"><Btn variant="primary" disabled={lendo} onClick={() => arq.current?.click()}>{lendo ? 'Lendo…' : 'Escolher arquivo'}</Btn></div></>
      : !linhas.length ? <><p className="erro">Não achei lançamentos nesse arquivo. Precisa ter data, descrição e valor. Se era um PDF, tente o OFX ou o CSV do mesmo banco.</p><div className="row"><Btn onClick={() => arq.current?.click()}>Escolher outro</Btn></div></>
        : <><p className="muted" style={{ margin: 0 }}>{plural(xs.length, 'lançamento no arquivo', 'lançamentos no arquivo')}{repetidos ? `, ${repetidos} já ${repetidos === 1 ? 'estava' : 'estavam'} no app` : ''}. Pagamento de fatura e aplicação vêm desmarcados, para não contar duas vezes.</p><div className="row"><Btn variant="sm ghost" onClick={() => setLinhas(linhas.map(x => ({ ...x, valor: -x.valor })))}>{comIcones('⇅ ')}Trocar entradas e saídas</Btn></div>
          <div>{xs.slice(0, n).map((x, i) => <div key={i} className="imp-l"><label><input type="checkbox" checked={vai(i)} onChange={() => troca(i)} /><span><b>{x.descricao}</b><small className="muted">{fmt(x.data)}/{x.data.slice(2, 4)}{x.ja ? ` · já anotado${x.ja.descricao !== x.descricao ? ` como “${x.ja.descricao}”` : ''}` : ''}</small></span><b className="num" style={{ color: x.valor > 0 ? 'var(--ok)' : undefined }}>{x.valor > 0 ? '+' : '−'}{brl(Math.abs(x.valor))}</b></label>
            {vai(i) && <EscolheCategoria rotulo={`Categoria de ${x.descricao}`} d={data} tipo={x.valor < 0 ? 'gasto' : 'entrada'} valor={i in cats ? cats[i] : x.categoriaId} onChange={c => setCats(o => ({ ...o, ...Object.fromEntries(xs.flatMap((y, k) => y.descricao === x.descricao && (y.valor < 0) === (x.valor < 0) ? [[k, c]] : [])) }))} />}</div>)}</div>
          {xs.length > n && <Btn variant="sm ghost" onClick={() => setN(n + 200)}>Ver mais {xs.length - n}</Btn>}</>}
  </Modal>
}
