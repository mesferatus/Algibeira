import { comIcones } from '../lib/comIcones'
import { Component, type ReactNode } from 'react'
import { logErro } from '../lib/diag'

/** Se uma tela quebrar, mostra um aviso com "tentar de novo" em vez de deixar o app em branco. Os dados continuam salvos. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { err?: Error }> {
  state: { err?: Error } = {}
  static getDerivedStateFromError(err: Error) { return { err } }
  componentDidCatch(err: Error) {
    logErro('tela', err)
  }
  render() {
    if (!this.state.err) return this.props.children
    return <div style={{ padding: 32, maxWidth: 520, margin: '60px auto', fontFamily: 'system-ui', textAlign: 'center' }}>
      <div style={{ fontSize: 42 }}>{comIcones('👛')}</div>
      <h2>Ops, algo deu errado nesta tela</h2>
      <p style={{ opacity: .75 }}>Seus dados estão salvos. Tente de novo — se continuar, recarregue o app.</p>
      <details style={{ textAlign: 'left', fontSize: 12, opacity: .7, margin: '12px 0' }}><summary>Detalhes</summary><pre style={{ whiteSpace: 'pre-wrap' }}>{String(this.state.err.message)}</pre></details>
      <button className="btn" onClick={() => this.setState({ err: undefined })}>Tentar de novo</button>{' '}
      <button className="btn ghost" onClick={() => location.reload()}>Recarregar</button>
    </div>
  }
}
