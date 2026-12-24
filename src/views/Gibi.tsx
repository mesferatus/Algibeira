import { comIcones } from '../lib/comIcones'
import { useBrl, useStore } from '../lib/store'
import { Card, Page } from '../components/ui'
import { Conversa } from '../components/Conversa'
import { GIBI_LEVELS, GibiFace, OutfitPreview, gibiDo, gibiLevel } from '../components/Gibi'
import { conquistas } from '../lib/conquistas'
import { TEMAS_ROUPA, temaDaRoupa } from '../lib/temasRoupa'
import { chipsDaHora, conversar } from '../lib/conversa'
import { Diversao } from '../components/Diversao'
import { useEditores } from '../components/editores'
import { play } from '../lib/sound'

/** Tela do Gibi: conversa, nível e guarda-roupa. */
export default function Gibi() {
  const { data, setSettings, toast } = useStore(), brl = useBrl(), s = data.settings, xp = s.gibiXp ?? 0, lv = gibiLevel(xp), cs = conquistas(data)
  const { abrir } = useEditores()
  const vestir = (roupa?: string) => { setSettings({ gibiRoupa: roupa }); play('pop'); gibiDo('spin') }
  const comTema = (roupa: string) => { const t = temaDaRoupa(roupa); if (t) { setSettings({ theme: t.id, gibiRoupa: roupa, temaAuto: undefined }); play('chime') } }
  const dica = chipsDaHora(data).filter(x => /\?$/.test(x)).slice(0, 2).map(q => ({ q, r: conversar(data, q, brl).texto.replace(/:\n- /g, ': ').replace(/\n- /g, ' · ').replace(/\*\*/g, '') }))
  return <Page>
    <div className="head"><div><h1>Gibi</h1><p>Entende pedidos do dia a dia e cuida das suas moedas. Tudo aqui no aparelho.</p></div><div className="sp" />
      <button className="btn ghost sm" onClick={() => abrir({ k: 'relatorios' })}>{comIcones('🔊 ')}Resumo e relatórios</button>
      <button className="btn ghost sm" onClick={() => { gibiDo('special'); play('danca') }}>{comIcones('💃 ')}Dançar</button></div>
    <div className="ai"><Conversa />
      <div className="ai-side scroll" tabIndex={0} role="region" aria-label="Sobre o Gibi">
        <Card title="Nível do Gibi" sub={`${xp} pontos`}><div className="gibi-lv"><GibiFace size={72} mood="happy" level={xp} /><div style={{ flex: 1 }}><b>{lv.n} · {lv.name}</b><div className="bar" style={{ margin: '8px 0 6px' }}><i style={{ width: `${lv.pct}%`, background: 'var(--accent)' }} /></div><small className="muted">{lv.next ? `Faltam ${lv.next.xp - xp} pontos para ganhar ${lv.next.item} ${lv.next.icone}` : 'Nível máximo! ♾️'}</small></div></div>
          <div className="niveis" aria-label="Acessórios de cada nível">{GIBI_LEVELS.slice(1).map((n, i) => <span key={n.name} className={xp >= n.xp ? 'on' : ''} title={`Nível ${i + 2}: ${n.item}`}>{comIcones(n.icone)}</span>)}</div>
          <p className="muted" style={{ fontSize: 12.5, margin: '8px 0 0' }}>Ele ganha pontos quando vocês conversam e quando você anota, paga ou marca alguma coisa.</p></Card>
        <Diversao />
        <Card title="De olho nas moedas"><div className="pilha">{dica.map(x => <div key={x.q}><small className="muted">{x.q}</small><div style={{ fontSize: 14 }}>{x.r}</div></div>)}</div></Card>
        <Card title="👗 Guarda-roupa" sub={`${cs.filter(c => c.ganhou).length} de ${cs.length} conquistas`}>
          <div className="gibi-ward"><button className={`gibi-outfit ${!s.gibiRoupa ? 'on' : ''}`} onClick={() => vestir(undefined)}><span className="ko-face"><OutfitPreview o="" /></span><small>Automático</small></button>
            <button className={`gibi-outfit ${s.gibiRoupa === 'nenhuma' ? 'on' : ''}`} onClick={() => vestir('nenhuma')}><span className="ko-face"><OutfitPreview o="nenhuma" /></span><small>Sem roupa</small></button>
            {cs.map(c => <div key={c.id} className="ko-wrap"><button className={`gibi-outfit ${s.gibiRoupa === c.roupa ? 'on' : ''} ${c.ganhou ? '' : 'locked'}`} aria-label={`${c.nome}: ${c.ganhou ? 'vestir' : c.como}`} onClick={() => c.ganhou ? vestir(c.roupa) : toast(`🔒 ${c.como} para ganhar`)}><span className="ko-face"><OutfitPreview o={c.roupa} /></span><small>{comIcones(c.icone)} {c.nome}</small><i>{c.ganhou ? 'liberada' : c.como}</i></button>
              {c.ganhou && <button className={`ko-tema-b ${s.theme === temaDaRoupa(c.roupa)?.id ? 'on' : ''}`} onClick={() => comTema(c.roupa)}>{comIcones('🎨 ')}{temaDaRoupa(c.roupa)?.name}</button>}</div>)}</div>
          <b className="ko-sub">{comIcones('🎭 ')}Fantasias</b>
          <div className="gibi-ward">{TEMAS_ROUPA.filter(t => t.fantasia).map(t => <div key={t.id} className="ko-wrap"><button className={`gibi-outfit ${s.gibiRoupa === t.roupa ? 'on' : ''}`} onClick={() => vestir(t.roupa)}><span className="ko-face"><OutfitPreview o={t.roupa} /></span><small>{t.name}</small></button>
            <button className={`ko-tema-b ${s.theme === t.id ? 'on' : ''}`} aria-label={`Usar o tema ${t.name}`} onClick={() => comTema(t.roupa)}>{comIcones('🎨 ')}Usar o tema</button></div>)}</div></Card>
      </div></div>
  </Page>
}
