import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/sora'
import '@fontsource-variable/figtree'
import '@fontsource/jetbrains-mono/400.css'
import './index.css'
import './algibeira.css'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { DialogoHost } from './components/Dialogo'
import { capturarErros } from './lib/diag'
import { nativo } from './lib/nativo'
import { aplicar } from './lib/atualizar'

capturarErros()
// versão nova já baixada: troca antes de desenhar; se não há, abre normalmente
void aplicar().then(trocou => { if (!trocou) createRoot(document.getElementById('root')!).render(<StrictMode><ErrorBoundary><App /><DialogoHost /></ErrorBoundary></StrictMode>) })

// (no APK os arquivos já vêm dentro do app)
// modo offline + atualização: quando a versão nova assume, o app avisa com um botão para recarregar
if (!nativo && 'serviceWorker' in navigator && import.meta.env.PROD) {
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
