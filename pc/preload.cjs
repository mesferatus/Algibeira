// O pouco que a tela pode pedir ao Windows. Nenhum caminho de arquivo nem comando passa por aqui.
const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('algibeiraPC', {
  procurar: () => ipcRenderer.invoke('procurar'),
  aplicar: () => ipcRenderer.invoke('aplicar'),
  pronto: v => ipcRenderer.send('pronto', v),
  ajustes: p => ipcRenderer.invoke('ajustes', p),
  abrir: a => ipcRenderer.send('abrir', a),
  cor: c => ipcRenderer.send('cor', c),
  aoPedir: f => { const h = (_e, a) => f(a); ipcRenderer.on('pedido', h); return () => ipcRenderer.removeListener('pedido', h) },
})
