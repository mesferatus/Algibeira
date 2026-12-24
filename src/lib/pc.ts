/* A ponte com o programa do Windows (pasta pc/). No navegador e no Android ela não existe. */
export interface AjustesPC { widgets: string[]; comWindows: boolean; bandeja: boolean }
interface Ponte {
  procurar(): Promise<{ r: 'pronta' | 'atual' | 'erro'; v?: number }>; aplicar(): Promise<boolean>; pronto(v: number): void
  ajustes(p?: { widget?: string; on?: boolean; comWindows?: boolean; bandeja?: boolean }): Promise<AjustesPC>
  abrir(atalho?: string): void; cor(c: string): void; aoPedir(f: (atalho: string) => void): () => void
}
export const pc = typeof window === 'undefined' ? undefined : (window as unknown as { algibeiraPC?: Ponte }).algibeiraPC
export const WIDGETS_PC = [['saldo', '💰 Saldo'], ['contas', '📅 Próximas contas'], ['compras', '🛒 Lista de compras'], ['mes', '🎯 Limites do mês']] as const
