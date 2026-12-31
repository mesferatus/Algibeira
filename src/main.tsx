import { StrictMode, Suspense, lazy, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/sora'
import '@fontsource-variable/figtree'
import '@fontsource/jetbrains-mono/400.css'
import './index.css'
import './enfeites.css'
import './algibeira.css'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { DialogoHost } from './components/Dialogo'
import { capturarErros } from './lib/diag'
import { nativo } from './lib/nativo'
import { pc } from './lib/pc'
import { cofreAberto, ouvirCofre, trancado } from './lib/cofre'
import { Cofre } from './components/Cofre'
import { aplicar, sozinha } from './lib/atualizar'

capturarErros()
const widget = pc && new URLSearchParams(location.search).get('widget'), WidgetPC = lazy(() => import('./components/WidgetPC')); if (widget) document.documentElement.classList.add('eh-widget')
// versão nova já baixada: troca antes de desenhar; se não há, abre normalmente
// com os dados cifrados, nada é lido antes da senha
function Tela({ fechado }: { fechado: boolean }) {
  const [preso, setPreso] = useState(fechado && !cofreAberto())
  if (widget) return preso ? <div className="wpc"><p>Dados cifrados: os widgets não mostram nada. Abra o app para ver.</p></div> : <Suspense><WidgetPC tipo={widget} /></Suspense>
  return <>{preso ? <Cofre abrir={() => setPreso(false)} /> : <App />}<DialogoHost /></>
}
ouvirCofre(() => location.reload())
void (sozinha() ? aplicar() : Promise.resolve(false)).then(async trocou => { if (!trocou) { const fechado = await trancado(); createRoot(document.getElementById('root')!).render(<StrictMode><ErrorBoundary><Tela fechado={fechado} /></ErrorBoundary></StrictMode>) } })

// (no APK os arquivos já vêm dentro do app)
// modo offline + atualização: quando a versão nova assume, o app avisa com um botão para recarregar
if (!nativo && !pc && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      const ver = () => reg.update().catch(() => { /* sem internet */ })
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ver() })
      let tinha = !!navigator.serviceWorker.controller
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha) window.dispatchEvent(new Event('algibeira:update')); tinha = true })
    } catch { /* sem modo offline */ }
  })
}
