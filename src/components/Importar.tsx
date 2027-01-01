import { comIcones } from '../lib/comIcones'
import { useEffect, useMemo, useRef, useState } from 'react'
import { contaPadrao, useBrl, useStore } from '../lib/store'
import { chaveVenc, decodificar, lerExtrato, naoDiz, porNoApp, preparar, type Achado, type Linha } from '../lib/extrato'
import { PdfComSenha, lerFatura, linhasDoPdf } from '../lib/pdf'
import { avisar, perguntar } from './Dialogo'
import { logErro } from '../lib/diag'
import { alinhar, chegou, comDestino, comDiaDoBanco, conferidos, disseGuardado, estadoBanco, guardadoCerto, devolver, juntarContas, manterCofrinho, periodo, sobras, soltas } from '../lib/banco'
import { removerVarios } from '../lib/remover'
import { makeBackup } from '../lib/backup'
import { naConta } from '../lib/contas'
import type { Data } from '../lib/types'
import { lembrarDe } from '../lib/lembrar'
import { irPara } from '../lib/nav'
import { fmt } from '../lib/date'
import { Btn, Modal, plural } from './ui'
import { Campo, CampoValor, EscolheCategoria, EscolheConta } from './campos'

/** Extrato do banco ou fatura do cartão: escolhe o arquivo, confere e só entra o que é novo. Com `banco`, confere o que chegou direto do banco. */
type Props = { aberto: boolean; fechar: () => void; texto?: string; arquivo?: File; banco?: boolean; /** deixa o app igual ao banco: põe o que falta, tira o que sobra e acerta o saldo */ acerto?: boolean; /** o banco caiu na conta do dinheiro guardado: volta para a certa, e o guardado fica com este valor */ cofre?: { de: string; alvo: string; valor: number } }
/** no Acertar, juntar ou não duas contas muda tudo que entra e sai: a tela recomeça */
export function Importar(p: Props) { const [sep, setSep] = useState<string[]>([]), [guardado, setGuardado] = useState(p.cofre?.valor ?? 0); return <Conferencia key={sep.join()} {...p} sep={sep} setSep={setSep} guardado={guardado} setGuardado={setGuardado} /> }
function Conferencia({ aberto, fechar, texto, arquivo, banco, acerto, cofre, sep, setSep, guardado, setGuardado }: Props & { sep: string[]; setSep: (s: string[]) => void; guardado: number; setGuardado: (v: number) => void }) {

  const { data: bruto, mudar, agora } = useStore(), [dupla] = useState(() => acerto ? soltas(bruto, estadoBanco().b) : undefined), junta = useMemo(() => dupla?.de.filter(x => !sep.includes(x)) ?? [], [dupla, sep])
  const arruma = (x: Data) => { const v = cofre ? devolver(x, cofre, guardado) : undefined, d = v?.d ?? x, j = junta.length ? juntarContas(d, junta, dupla!.alvo) : { d, repetidos: [] }; return { d: j.d, repetidos: [...v?.repetidos ?? [], ...j.repetidos], quantos: v?.quantos ?? 0 } }
  const juncao = useMemo(() => arruma(bruto), [bruto, junta, dupla, cofre, guardado]), data = juncao.d // eslint-disable-line react-hooks/exhaustive-deps
  const brl = useBrl(), arq = useRef<HTMLInputElement>(null)
  const [linhas, setLinhas] = useState<Linha[] | null>(() => texto ? lerExtrato(texto) : null), [conta, setConta] = useState(contaPadrao(data)), [sem, setSem] = useState<Set<number>>(new Set()), [com, setCom] = useState<Set<number>>(new Set()), [cats, setCats] = useState<Record<number, string>>({}), [n, setN] = useState(80), [pagas, setPagas] = useState<Record<number, boolean>>({}), [fora, setFora] = useState(false), [obs, setObs] = useState<Record<number, string>>({})
  const xs = useMemo<Achado[]>(() => banco ? chegou(data, estadoBanco().b).filter(x => !x.ja).map(x => acerto ? { ...x, visto: false } : x) : linhas ? preparar(data, linhas, conta) : [], [linhas, conta, banco, acerto]) // eslint-disable-line react-hooks/exhaustive-deps
  /** a conta cadastrada que este lançamento paga, se a pessoa deixou marcado; cada vencimento é pago uma vez só */
  const paga = (i: number) => { const p = xs[i].paga; return !!p && (pagas[i] ?? p.certo) }
  const vai = (i: number) => com.has(i) || !sem.has(i) && !xs[i].ja && !xs[i].visto && (!xs[i].interno || paga(i) || !!xs[i].destino), escolhidos = xs.map((x, i) => ({ x, i })).filter(({ i }) => vai(i)), repetidos = xs.filter(x => x.ja).length
  const troca = (i: number) => { const a = new Set(sem), b = new Set(com); if (vai(i)) { a.add(i); b.delete(i) } else { a.delete(i); b.add(i) } setSem(a); setCom(b) }
  const [lendo, setLendo] = useState(false), [ns, setNs] = useState(8)
  /** na fatura a compra vem sem sinal; no extrato a saída vem com menos */
  const compraPositiva = (ls: Linha[]) => ls.filter(x => x.valor > 0).length > ls.length / 2 && (data.contas.find(c => c.id === conta)?.tipo === 'cartao' || ls.every(x => x.valor > 0))
  // PDF de banco costuma ter senha: ela só abre o arquivo, não fica guardada
  const doPdf = async (f: File) => { for (let senha: string | undefined, vez = 0; ; vez++) try { const ls = lerFatura(await linhasDoPdf(await f.arrayBuffer(), senha)); return compraPositiva(ls) ? ls.map(x => ({ ...x, valor: -x.valor })) : ls } catch (e) { if (!(e instanceof PdfComSenha) || vez > 4) throw e; const s = await perguntar(e.errada ? 'Senha errada. Tente de novo' : 'Este PDF tem senha (costuma ser parte do CPF)', { senha: true }); if (!s) return null; senha = s } }
  const abrirArq = async (f?: File) => { if (f) { let ls: Linha[] | null; if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') { setLendo(true); try { ls = await doPdf(f) } catch (e) { logErro('ler pdf', e); ls = [] } setLendo(false); if (!ls) return } else ls = lerExtrato(decodificar(await f.arrayBuffer())); setLinhas(ls); setSem(new Set()); setCom(new Set()); setCats({}) } }
  useEffect(() => { void abrirArq(arquivo) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const marcaPaga = (i: number) => { const k = chaveVenc(xs[i].paga!.v), liga = !paga(i); setPagas(o => ({ ...o, ...(liga ? Object.fromEntries(xs.flatMap((y, j) => j !== i && y.paga && chaveVenc(y.paga.v) === k ? [[j, false]] : [])) : {}), [i]: liga })) }
  const sobra = useMemo(() => acerto && estadoBanco().b ? sobras(data, estadoBanco().b!, chegou(data, estadoBanco().b)) : [], [acerto]) // eslint-disable-line react-hooks/exhaustive-deps
  const [saem, setSaem] = useState<Set<string>>(() => new Set(sobra.filter(s => !s.preso).map(s => s.l.id)))
  const oQueEntra = () => escolhidos.map(({ x, i }) => ({ ...x, categoriaId: (i in cats ? cats[i] : x.categoriaId) || undefined, obs: (obs[i] ?? x.obs)?.trim() || undefined, pagar: paga(i) }))
  /** tira o que sobra, põe o que falta e acerta o saldo, tudo num passo só, que o Desfazer volta */
  const acertar = (x: Data): Data => { const d = arruma(x).d, b = estadoBanco().b!, ja = chegou(d, b).filter(x => x.ja); const r = alinhar(manterCofrinho(d, porNoApp(comDestino(comDiaDoBanco(removerVarios(d, saem), ja), ja), oQueEntra(), ja), b), b); return cofre ? guardadoCerto(r, b, cofre.de, guardado) : r }
  /** marca tudo que pode entrar; o que só mudou de lugar continua de fora, para não virar gasto */
  const cabe = xs.map((_, i) => i).filter(i => !xs[i].ja && (!xs[i].interno || paga(i) || !!xs[i].destino) && (!banco || acerto || !xs[i].visto || fora))
  const marcarTudo = (liga: boolean) => { setSem(new Set(liga ? [] : xs.map((_, i) => i))); setCom(new Set(liga ? cabe.filter(i => xs[i].visto) : [])) }
  const tudo = cabe.length > 1 && <Btn variant="sm soft" onClick={() => marcarTudo(!cabe.every(vai))}>{cabe.every(vai) ? 'Desmarcar tudo' : 'Marcar tudo'}</Btn>
  const okAcerto = async () => {
    try { await makeBackup(bruto, true) } catch { await avisar('Não consegui guardar uma cópia antes, então não mudei nada. Baixe um backup nos Ajustes e tente de novo.'); return }
    mudar(acertar, 'App igual ao banco ✓'); void conferidos(xs.map(x => x.fit!), { acertado: true, ...(sep.length ? { separadas: [...estadoBanco().b?.separadas ?? [], ...sep] } : {}) }).then(() => cofre && disseGuardado(guardado, agora)).catch(e => logErro('banco', e)); fechar()
  }
  const ok = () => {
    const poe = oQueEntra()
    if (poe.length || !banco) mudar(d => { const b = estadoBanco().b, r = porNoApp(d, poe, banco ? chegou(d, b).filter(x => x.ja) : xs); return banco && b?.acertado ? alinhar(r, b) : r }, `${plural(poe.length, 'lançamento entrou', 'lançamentos entraram')} ✓`)
    if (banco) void conferidos(xs.map(x => x.fit!)).catch(e => logErro('banco', e))
    fechar()
  }
  const nomeConta = (id: string) => data.contas.find(c => c.id === id)?.nome ?? ''
  const linha = (x: Achado, i: number) => <div key={i} className="imp-l"><label><input type="checkbox" checked={vai(i)} onChange={() => troca(i)} /><span><b>{x.descricao}</b><small className="muted">{fmt(x.data)}/{x.data.slice(2, 4)}{banco ? ` · ${nomeConta(x.conta)}` : ''}{x.destino && !paga(i) ? ` · ${x.valor < 0 ? 'vai para' : 'volta de'} ${nomeConta(x.destino)}` : x.interno && !vai(i) ? ' · entre contas suas' : ''}{x.ja ? ` · já anotado${x.ja.descricao !== x.descricao ? ` como “${x.ja.descricao}”` : ''}` : ''}</small></span><b className="num" style={{ color: x.valor > 0 ? 'var(--ok)' : undefined }}>{x.valor > 0 ? '+' : '−'}{brl(Math.abs(x.valor))}</b></label>
    {vai(i) && x.paga && <button type="button" className={`chip imp-p ${paga(i) ? 'on' : ''}`} aria-pressed={paga(i)} onClick={() => marcaPaga(i)}>{paga(i) ? `${x.valor < 0 ? 'Paga' : 'É'} “${x.paga.v.c.nome}” de ${fmt(x.paga.v.ref)}` : `É a conta “${x.paga.v.c.nome}”?`}</button>}
    {vai(i) && !paga(i) && !x.destino && <EscolheCategoria rotulo={`Categoria de ${x.descricao}`} d={data} tipo={x.valor < 0 ? 'gasto' : 'entrada'} valor={i in cats ? cats[i] : x.categoriaId} onChange={c => setCats(o => ({ ...o, ...Object.fromEntries(xs.flatMap((y, k) => k === i || !(k in o) && y.descricao === x.descricao && (y.valor < 0) === (x.valor < 0) ? [[k, c]] : [])) }))} />}
    {vai(i) && !paga(i) && !x.destino && naoDiz(x.descricao) && <input className="input imp-o" aria-label={`O que foi: ${x.descricao}`} placeholder="O que foi? (se quiser)" maxLength={200} value={obs[i] ?? x.obs ?? ''} onChange={e => setObs(o => ({ ...o, [i]: e.target.value }))} />}</div>
  const depois = useMemo(() => acerto && aberto ? acertar(data) : data, [acerto, aberto, data, saem, sem, com, pagas]) // eslint-disable-line react-hooks/exhaustive-deps
  if (acerto) {
    const b = estadoBanco().b!, contas = [...new Set(b.contas.map(c => c.para))].filter(p => data.contas.some(c => c.id === p)), ano = (s: string) => `${fmt(s)}/${s.slice(0, 4)}`
    return <Modal open={aberto} onClose={fechar} title="Acertar pelo banco" footer={<Btn variant="primary" onClick={() => void okAcerto()}>Acertar</Btn>}>
      {[...new Set(b.contas.map(c => c.para))].map(p => { const q = periodo(b, p); return p && q ? <p key={p} style={{ margin: 0 }}><b>{nomeConta(p)}</b>: o banco mandou de {ano(q.de)} até {ano(q.ate)}.</p> : null })}
      {contas.map(p => { const [x, y] = [(p === dupla?.alvo ? junta : []).reduce((s, id) => s + naConta(bruto, id), naConta(bruto, p)), naConta(depois, p)]; return <p key={p} style={{ margin: 0 }}>{x === y ? <>{nomeConta(p)} continua com <b className="num">{brl(y)}</b></> : <>{contas.length > 1 ? `${nomeConta(p)}: o` : 'O'} saldo passa de {brl(x)} para <b className="num">{brl(y)}</b></>}</p> })}
      {cofre && <><p style={{ margin: 0 }}>O banco estava caindo em <b>{nomeConta(cofre.de)}</b>. {plural(juncao.quantos, 'lançamento volta', 'lançamentos voltam')} para <b>{nomeConta(cofre.alvo)}</b>, e {nomeConta(cofre.de)} passa a contar como dinheiro guardado.</p>
        <Campo rotulo={`Quanto tem em ${nomeConta(cofre.de)} hoje`} dica="O total que aparece no app do banco. Corrija se precisar.">{id => <CampoValor id={id} valor={guardado} onChange={setGuardado} />}</Campo></>}
      {dupla?.de.map(id => <label key={id} className="imp-j"><input type="checkbox" checked={!sep.includes(id)} onChange={() => setSep(sep.includes(id) ? sep.filter(x => x !== id) : [...sep, id])} /><span><b>Juntar “{nomeConta(id)}” com “{nomeConta(dupla.alvo)}”</b><small className="muted">As duas parecem ser a mesma conta do banco, e o dinheiro estava somando em dobro. Desmarque se forem contas diferentes.</small></span></label>)}
      {juncao.repetidos.length > 0 && <details><summary>{plural(juncao.repetidos.length, 'lançamento estava nas duas contas e fica um só', 'lançamentos estavam nas duas contas e ficam um só')}</summary>{juncao.repetidos.map(l => <div key={l.id} className="imp-l"><label><span><b>{l.descricao}</b><small className="muted">{fmt(l.data)}/{l.data.slice(2, 4)}</small></span><b className="num">{l.tipo === 'entrada' ? '+' : '−'}{brl(l.valor)}</b></label></div>)}</details>}
      <p className="muted" style={{ margin: 0 }}>Nada muda até você tocar em Acertar. Eu guardo uma cópia antes, dá para desfazer{saem.size && saem.size < 400 ? ', e o que sai fica 30 dias na lixeira' : ''}.</p>
      {sobra.length > 0 && <section className="pilha" aria-label="Sai do app"><div className="imp-h"><b>Sai do app ({saem.size} de {sobra.length})</b>{sobra.length > 1 && <Btn variant="sm soft" onClick={() => setSaem(new Set(saem.size === sobra.length ? [] : sobra.map(s => s.l.id)))}>{saem.size === sobra.length ? 'Desmarcar tudo' : 'Marcar tudo'}</Btn>}</div><small className="muted">Não está no banco nesses dias, repetiu ou só mudou de lugar. Desmarque o que for certo, como algo pago em dinheiro.</small>
        <div>{sobra.slice(0, ns).map(({ l, repetido, preso, mudou }) => <div key={l.id} className="imp-l"><label><input type="checkbox" checked={saem.has(l.id)} onChange={() => setSaem(o => { const n = new Set(o); if (!n.delete(l.id)) n.add(l.id); return n })} /><span><b>{l.descricao}</b><small className="muted">{fmt(l.data)}/{l.data.slice(2, 4)} · {mudou ? 'só mudou de lugar, não é gasto' : repetido ? 'repetido' : preso ? 'ligado a outra coisa, confira' : 'não está no banco'}</small></span><b className="num">{l.tipo === 'entrada' ? '+' : '−'}{brl(l.valor)}</b></label></div>)}</div>{sobra.length > ns && <Btn variant="sm ghost" onClick={() => setNs(ns + 100)}>Ver mais {sobra.length - ns}</Btn>}</section>}
      <section className="pilha" aria-label="Entra no app"><div className="imp-h"><b>Entra no app ({escolhidos.length} de {xs.length})</b>{tudo}</div>{xs.length > escolhidos.length && <small className="muted">O que só mudou de lugar, como aplicação e fatura paga, fica desmarcado para não virar gasto. O saldo já conta com ele.</small>}
        <div>{xs.slice(0, n).map(linha)}</div>{xs.length > n && <Btn variant="sm ghost" onClick={() => setN(n + 200)}>Ver mais {xs.length - n}</Btn>}</section>
    </Modal>
  }
  if (banco) {
    const idx = xs.map((_, i) => i), mostra = idx.filter(i => !xs[i].visto || fora), escondidos = idx.length - idx.filter(i => !xs[i].visto).length
    return <Modal open={aberto} onClose={fechar} title="Chegou do banco" footer={idx.length > escondidos || escolhidos.length ? <Btn variant="primary" onClick={ok}>{escolhidos.length ? `Pôr ${plural(escolhidos.length, 'lançamento', 'lançamentos')}` : 'Deixar todos de fora'}</Btn> : undefined}>
      <p className="muted" style={{ margin: 0 }}>{mostra.length ? 'Desmarque o que não quer no app. O que ficar de fora não aparece de novo como novidade.' : 'Nada novo por enquanto. O banco costuma atualizar uma vez por dia.'}</p>
      {tudo && <div className="row">{tudo}</div>}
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
          {tudo && <div className="row">{tudo}</div>}
          <div>{xs.slice(0, n).map(linha)}</div>
          {xs.length > n && <Btn variant="sm ghost" onClick={() => setN(n + 200)}>Ver mais {xs.length - n}</Btn>}</>}
  </Modal>
}
