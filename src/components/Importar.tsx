import { useMemo, useRef, useState } from 'react'
import { contaPadrao, useBrl, useStore } from '../lib/store'
import { decodificar, lerExtrato, preparar, virarLancamento, type Linha } from '../lib/extrato'
import { uid } from '../lib/padrao'
import { fmt } from '../lib/date'
import { Btn, Modal, plural } from './ui'
import { Campo, EscolheCategoria, EscolheConta } from './campos'

/** Extrato do banco ou fatura do cartão: escolhe o arquivo, confere e só entra o que é novo. */
export function Importar({ aberto, fechar, texto }: { aberto: boolean; fechar: () => void; texto?: string }) {
  const { data, mudar } = useStore(), brl = useBrl(), arq = useRef<HTMLInputElement>(null)
  const [linhas, setLinhas] = useState<Linha[] | null>(() => texto ? lerExtrato(texto) : null), [conta, setConta] = useState(contaPadrao(data)), [sem, setSem] = useState<Set<number>>(new Set()), [com, setCom] = useState<Set<number>>(new Set()), [cats, setCats] = useState<Record<number, string>>({}), [n, setN] = useState(80)
  const xs = useMemo(() => linhas ? preparar(data, linhas, conta) : [], [linhas, conta]) // eslint-disable-line react-hooks/exhaustive-deps
  const vai = (i: number) => com.has(i) || !sem.has(i) && !xs[i].ja && !xs[i].interno, escolhidos = xs.map((x, i) => ({ x, i })).filter(({ i }) => vai(i)), repetidos = xs.filter(x => x.ja).length
  const troca = (i: number) => { const a = new Set(sem), b = new Set(com); if (vai(i)) { a.add(i); b.delete(i) } else { a.delete(i); b.add(i) } setSem(a); setCom(b) }
  const abrirArq = async (f?: File) => { if (f) { setLinhas(lerExtrato(decodificar(await f.arrayBuffer()))); setSem(new Set()); setCom(new Set()); setCats({}) } }
  const ok = () => {
    const novos = escolhidos.map(({ x, i }) => ({ ...virarLancamento(x, conta, uid()), categoriaId: (i in cats ? cats[i] : x.categoriaId) || undefined })), marca = new Map(xs.filter(x => x.ja && x.fit && !x.ja.fit).map(x => [x.ja!.id, x.fit!]))
    mudar(d => ({ ...d, lancamentos: [...d.lancamentos.map(l => marca.has(l.id) ? { ...l, fit: marca.get(l.id) } : l), ...novos] }), `${plural(novos.length, 'lançamento entrou', 'lançamentos entraram')} ✓`); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title="Importar extrato" footer={linhas?.length ? <Btn variant="primary" disabled={!escolhidos.length} onClick={ok}>{escolhidos.length ? `Pôr ${plural(escolhidos.length, 'lançamento', 'lançamentos')}` : 'Nada novo'}</Btn> : undefined}>
    <input ref={arq} type="file" hidden accept=".ofx,.csv,.txt,text/csv,application/x-ofx,application/octet-stream,text/plain" aria-label="Arquivo do extrato" onChange={e => void abrirArq(e.target.files?.[0])} />
    <Campo rotulo="De qual conta ou cartão é?">{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} />}</Campo>
    {!linhas ? <><p className="muted" style={{ margin: 0 }}>No app ou site do banco, exporte o extrato ou a fatura em OFX ou CSV. O arquivo é lido aqui no aparelho e não vai para lugar nenhum.</p><div className="row"><Btn variant="primary" onClick={() => arq.current?.click()}>Escolher arquivo</Btn></div></>
      : !linhas.length ? <><p className="erro">Não achei lançamentos nesse arquivo. Precisa ser OFX ou CSV com data, descrição e valor.</p><div className="row"><Btn onClick={() => arq.current?.click()}>Escolher outro</Btn></div></>
        : <><p className="muted" style={{ margin: 0 }}>{plural(xs.length, 'lançamento no arquivo', 'lançamentos no arquivo')}{repetidos ? `, ${repetidos} já ${repetidos === 1 ? 'estava' : 'estavam'} no app` : ''}. Pagamento de fatura e aplicação vêm desmarcados, para não contar duas vezes.</p>
          <div>{xs.slice(0, n).map((x, i) => <div key={i} className="imp-l"><label><input type="checkbox" checked={vai(i)} onChange={() => troca(i)} /><span><b>{x.descricao}</b><small className="muted">{fmt(x.data)}/{x.data.slice(2, 4)}{x.ja ? ` · já anotado${x.ja.descricao !== x.descricao ? ` como “${x.ja.descricao}”` : ''}` : ''}</small></span><b className="num" style={{ color: x.valor > 0 ? 'var(--ok)' : undefined }}>{x.valor > 0 ? '+' : '−'}{brl(Math.abs(x.valor))}</b></label>
            {vai(i) && <EscolheCategoria rotulo={`Categoria de ${x.descricao}`} d={data} tipo={x.valor < 0 ? 'gasto' : 'entrada'} valor={i in cats ? cats[i] : x.categoriaId} onChange={c => setCats(o => ({ ...o, ...Object.fromEntries(xs.flatMap((y, k) => y.descricao === x.descricao && (y.valor < 0) === (x.valor < 0) ? [[k, c]] : [])) }))} />}</div>)}</div>
          {xs.length > n && <Btn variant="sm ghost" onClick={() => setN(n + 200)}>Ver mais {xs.length - n}</Btn>}</>}
  </Modal>
}
