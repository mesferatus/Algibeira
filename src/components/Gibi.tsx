import { memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion'
import { createPortal } from 'react-dom'
import { play } from '../lib/sound'
import { km, Ritmo, type RitmoGibi } from './gibiCalma'
import { ExtraTemaNovo } from './GibiTemas'
import { glifoDoTema, temaMistico, roupaDoTema } from '../lib/temasRoupa'
import { itensVisiveis, gibiLevel } from '../lib/niveis'
import { Fantasia } from './GibiRoupas'
import { NivelAtras, NivelFrente } from './GibiNiveis'
import { MagiaAtras, MagiaFrente } from './GibiMagia'
import { TRUQUES, ehTruque, type Truque } from '../lib/truques'
import { simboloDoTema, truqueDoTema } from '../lib/ornatos'
import { COR_JATO, EV_SEGREDO, fogueteDoTema, segredoDoTema } from '../lib/segredos'
import { DURA, Foguete, SegredoAtras, SegredoFrente } from './GibiSegredo'

/*
 * Gibi — o mascote do Algibeira: uma bolsinha de moedas de fecho dourado (uma "algibeira").
 * O traço, os gestos e os acessórios são os da mesma família da Kai, do Kairotec.
 * As cores vêm do tema (--gibi-body, --gibi-ink, --gibi-cheek, --gibi-star), então combina com tudo.
 */
export type Mood = 'idle' | 'happy' | 'think' | 'sleep' | 'wow' | 'sad' | 'love' | 'brava' | 'sonolenta'
/** Gestos/animações do Gibi. */
export type GibiAct = 'wave' | 'hop' | 'spin' | 'look' | 'yawn' | 'cheer' | 'fly' | 'loop' | 'heart' | 'special'
  | 'dance' | 'jelly' | 'float' | 'shake' | 'flip' | 'peek' | 'sneeze' | 'sing' | 'stretch' | 'nod'
  | 'guardar' | 'gastar' | 'wiggle' | 'tada' | 'boop' | 'bow' | 'roll' | 'listen' | 'bounce' | 'sway' | 'walk' | 'segredo' | Truque
/** Pede um gesto para o Gibi de qualquer lugar do app: gibiDo('cheer') */
export const gibiDo = (act: GibiAct) => window.dispatchEvent(new CustomEvent('algibeira:gibi', { detail: act }))

export { GIBI_LEVELS, gibiLevel } from '../lib/niveis'

/** Tema atual (o Gibi muda de forma conforme o tema). */
const themeStore = {
  get: () => (typeof document === 'undefined' ? 'lua' : document.documentElement.dataset.theme ?? 'cafe'),
  sub: (cb: () => void) => { const o = new MutationObserver(cb); o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); return () => o.disconnect() },
}
const useGibiForm = () => useSyncExternalStore(themeStore.sub, themeStore.get, () => 'lua')
const outfitStore = {
  get: () => (typeof document === 'undefined' ? '' : document.documentElement.dataset.gibiOutfit ?? ''),
  sub: (cb: () => void) => { const o = new MutationObserver(cb); o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-gibi-outfit'] }); return () => o.disconnect() },
}
const itensStore = {
  get: () => (typeof document === 'undefined' ? '|' : `${document.documentElement.dataset.gibiItensOff ?? ''}|${document.documentElement.dataset.gibiItensOn ?? ''}`),
  sub: (cb: () => void) => { const o = new MutationObserver(cb); o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-gibi-itens-off', 'data-gibi-itens-on'] }); return () => o.disconnect() },
}
/** acessórios que a pessoa tirou e os que pôs antes da hora */
const useItens = () => useSyncExternalStore(itensStore.sub, itensStore.get, () => '|').split('|').map(x => x.split(' '))
const useOutfit = () => useSyncExternalStore(outfitStore.sub, outfitStore.get, () => '')

/** Prévia do Gibi com uma roupinha (para o guarda-roupa). */
export function OutfitPreview({ o }: { o: string }) {
  return <svg width={40} height={40} viewBox="0 0 64 64" overflow="visible" aria-hidden><Fantasia o={o} camada="tras" /><Body form="" /><Fecho /><Fantasia o={o} camada="pele" /><ellipse cx="25" cy="36" rx="3" ry="4" fill="var(--gibi-ink)" /><ellipse cx="39" cy="36" rx="3" ry="4" fill="var(--gibi-ink)" /><path d="M28.5 44.5q3.5 3.6 7 0" stroke="var(--gibi-ink)" strokeWidth="2.4" fill="none" strokeLinecap="round" /><Outfit o={o} /></svg>
}

/** Roupinhas ganhas com conquistas (por cima da forma do tema). */
function Outfit({ o }: { o: string }) {
  switch (o) {
    case 'fone': return <g><path d="M13 34 Q13 12 32 12 Q51 12 51 34" stroke="#3b3b4f" strokeWidth="3.4" fill="none" strokeLinecap="round" /><rect x="7" y="30" width="9" height="13" rx="4" fill="#ff8fab" /><rect x="48" y="30" width="9" height="13" rx="4" fill="#ff8fab" /></g>
    case 'oculos': return <g><path d="M17 33 h12 a1 1 0 0 1 1 1 q-1 7 -7 7 q-6 0 -7 -7 a1 1 0 0 1 1 -1z M35 33 h12 a1 1 0 0 1 1 1 q-1 7 -7 7 q-6 0 -7 -7 a1 1 0 0 1 1 -1z" fill="#1f1f2e" /><path d="M29.5 35 h5" stroke="#1f1f2e" strokeWidth="2" /><path d="M20 35 l4 0" stroke="#fff" strokeOpacity=".5" strokeWidth="1.4" strokeLinecap="round" /></g>
    case 'festa': return <g transform="rotate(14 40 12)"><path d="M33 17 L40 -4 L47 17 Z" fill="#7fc8ff" /><path d="M35 11 l10 -1 M37 5 l6 -.6" stroke="#fff" strokeWidth="2" /><circle cx="40" cy="-4" r="2.6" fill="#ffd36b" /></g>
    case 'gravata': return <g><path d="M29 50 L35 50 L33.5 53 L36 60 L32 63 L28 60 L30.5 53 Z" fill="#5b8def" /><path d="M29 50 L32 53 L35 50" fill="#3b6fd0" /></g>
    case 'coroa': return <g><path d="M19 17 L22 5 L27.5 12 L32 2 L36.5 12 L42 5 L45 17 Z" fill="#ffd36b" stroke="#e0a43a" strokeWidth="1" strokeLinejoin="round" /><circle cx="32" cy="12" r="1.8" fill="#ff6b8b" /><circle cx="24" cy="13" r="1.3" fill="#7fc8ff" /><circle cx="40" cy="13" r="1.3" fill="#7fc8ff" /></g>
    case 'astronauta': return <g><circle cx="32" cy="35" r="27" fill="#bfe3ff" fillOpacity=".22" stroke="#e8f4ff" strokeWidth="2.4" /><path d="M14 22 q4 -8 12 -10" stroke="#fff" strokeOpacity=".75" strokeWidth="2.4" fill="none" strokeLinecap="round" /></g>
    case 'flor': return <g transform="translate(46 20)">{[0, 72, 144, 216, 288].map(a => <circle key={a} cx={Math.cos(a * Math.PI / 180) * 3.6} cy={Math.sin(a * Math.PI / 180) * 3.6} r="3" fill="#fff" />)}<circle r="2.4" fill="#ffd36b" /></g>
    // da estação (aparecem sozinhas na época, se você não escolheu outra roupa)
    case 'natal': return <g><path d="M15 22 Q20 2 42 4 Q54 6 56 20 Q46 12 34 15 Q24 17 15 22Z" fill="#e5484d" /><path d="M13 23 Q32 13 51 21" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="56" cy="21" r="4" fill="#fff" />
      <path d="M14 50 Q32 60 50 50 L50 54 Q32 64 14 54Z" fill="#3fa564" /><path d="M42 54 v7 h4 v-6" fill="#3fa564" /></g>
    case 'anonovo': return <g><path d="M20 22 L24 5 L44 5 L48 22Z" fill="#2b2b3a" /><rect x="22" y="15" width="24" height="3.4" fill="#ffd36b" /><ellipse cx="34" cy="22" rx="18" ry="3.4" fill="#2b2b3a" />
      {[[10, 14, '#ffd36b'], [56, 10, '#ff8fab'], [8, 30, '#7fc8ff']].map(([x, y, c], i) => <km.circle key={i} cx={x as number} cy={y as number} r="1.8" fill={c as string} animate={{ opacity: [0, 1, 0], scale: [.4, 1.4, .4] }} transition={{ repeat: Infinity, duration: 1.6, delay: i * .4 }} />)}</g>
    case 'halloween': return <g><path d="M18 20 Q32 -6 46 18 Z" fill="#5b3fa0" /><ellipse cx="32" cy="20" rx="20" ry="4.5" fill="#5b3fa0" /><rect x="22" y="15" width="20" height="3.4" fill="#ff9f3d" /></g>
    case 'carnaval': return <g><path d="M15 31 q8 -6 15 1 q2 2 4 0 q7 -7 15 -1 q-2 9 -10 9 q-5 0 -7 -4 q-2 4 -7 4 q-8 0 -10 -9z" fill="#c35bd9" /><circle cx="24" cy="35" r="3" fill="var(--gibi-body)" /><circle cx="40" cy="35" r="3" fill="var(--gibi-body)" /><path d="M48 30 q8 -14 4 -22 M50 28 q10 -8 12 -16" stroke="#ffd36b" strokeWidth="2" fill="none" /></g>
    case 'junina': return <g><path d="M8 22 Q32 -2 56 22 Q32 14 8 22Z" fill="#e0b46a" /><path d="M10 21 Q32 12 54 21" stroke="#c4542f" strokeWidth="2.2" fill="none" /><circle cx="22" cy="44" r="1" fill="#6b3b1f" /><circle cx="42" cy="45" r="1" fill="#6b3b1f" /></g>
    case 'pascoa': return <g><ellipse cx="23" cy="2" rx="5" ry="15" fill="#fff" stroke="#f3c6d6" strokeWidth="1.2" transform="rotate(-14 23 12)" /><ellipse cx="23" cy="3" rx="2.2" ry="10" fill="#ffc6da" transform="rotate(-14 23 12)" />
      <ellipse cx="41" cy="2" rx="5" ry="15" fill="#fff" stroke="#f3c6d6" strokeWidth="1.2" transform="rotate(14 41 12)" /><ellipse cx="41" cy="3" rx="2.2" ry="10" fill="#ffc6da" transform="rotate(14 41 12)" /></g>
    case 'chef': return <g><path d="M20 18 Q14 8 22 5 Q26 -2 33 3 Q40 -2 44 5 Q52 8 45 18Z" fill="#fff" stroke="#ddd" strokeWidth="1" /><rect x="20" y="15" width="25" height="6" rx="1.5" fill="#fff" stroke="#ddd" strokeWidth="1" /></g>
    case 'mago': return <g transform="rotate(-8 32 12)"><path d="M18 20 L33 -10 L47 20Z" fill="#4b3fa0" /><ellipse cx="32" cy="20" rx="19" ry="4" fill="#4b3fa0" /><path d="M29 6 l1.2 2.4 2.6 .4 -1.9 1.8 .5 2.6 -2.4 -1.2 -2.4 1.2 .5 -2.6 -1.9 -1.8 2.6 -.4z" fill="#ffd36b" /><circle cx="38" cy="12" r="1.2" fill="#ffd36b" /></g>
    case 'boina': return <g><ellipse cx="30" cy="15" rx="19" ry="7" fill="#d14b5a" transform="rotate(-10 30 15)" /><circle cx="30" cy="8" r="2" fill="#d14b5a" /></g>
    default: return <Fantasia o={o} camada="frente" />
  }
}

/** Corpo do Gibi: uma bolsinha de moedas costurada. Alguns temas ganham textura. */
const CORPO = 'M14.5 21 C7.5 30 5 41 9.5 49.5 Q14 57 24 57 H40 Q50 57 54.5 49.5 C59 41 56.5 30 49.5 21 Q32 15 14.5 21Z'
function Body({ form }: { form: string }) {
  return <g><path d={CORPO} fill="var(--gibi-body)" />
    {form === 'abobora' && <path d="M23 20q-5 16 0 36M41 20q5 16 0 36" stroke="var(--gibi-ink)" strokeOpacity=".18" strokeWidth="1.6" fill="none" />}
    {form === 'morango' && [[17, 28], [47, 28], [23, 51], [41, 51], [12, 40], [52, 40]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="1.2" ry="1.8" fill="#ffe3a3" opacity=".9" />)}
    <path d="M12.5 48.5 Q16.5 53.6 24.5 53.6 H39.5 Q47.5 53.6 51.5 48.5" stroke="var(--gibi-ink)" strokeOpacity=".28" strokeWidth="1.4" strokeDasharray="2.8 2.6" fill="none" strokeLinecap="round" /></g>
}

/** Fecho dourado da bolsa: abre para guardar ou soltar uma moeda. */
const abre = (act?: GibiAct) => act === 'guardar' || act === 'gastar' || act === 'yawn'
function Fecho({ act }: { act?: GibiAct }) {
  const ab = abre(act), ouro = 'var(--gibi-star)'
  return <km.g animate={{ y: ab ? -5 : 0, rotate: ab ? -6 : 0 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }} style={{ transformOrigin: '14px 21px' }}>
    <path d="M14 22.4 Q32 12.8 50 22.4" stroke="var(--gibi-ink)" strokeOpacity=".22" strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M14 21 Q32 11.4 50 21" stroke={ouro} strokeWidth="4.6" fill="none" strokeLinecap="round" />
    <path d="M18 18.4 Q26 14.8 33 14.7" stroke="#fff" strokeOpacity=".55" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    <path d="M31 15.4 L28.2 10 M33 15.4 L35.8 10" stroke={ouro} strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="27.4" cy="7.6" r="3.9" fill={ouro} /><circle cx="36.6" cy="7.6" r="3.9" fill={ouro} />
    <circle cx="26.2" cy="6.4" r="1.2" fill="#fff" opacity=".7" /><circle cx="35.4" cy="6.4" r="1.2" fill="#fff" opacity=".7" /></km.g>
}
/** Moeda que entra na bolsa (guardar) ou sai dela (gastar). */
function Moeda({ act }: { act?: GibiAct }) {
  if (act !== 'guardar' && act !== 'gastar') return null
  const entra = act === 'guardar'
  return <><ellipse cx="32" cy="19" rx="16" ry="5" fill="var(--gibi-ink)" />
    <km.g initial={entra ? { y: -26, opacity: 0 } : { y: 6, opacity: 1 }} animate={entra ? { y: [-26, -14, 8], opacity: [0, 1, 1] } : { y: [6, -20, -26], opacity: [1, 1, 0], x: [0, 5, 12] }} transition={{ duration: .75, ease: 'easeIn' }}>
      <circle cx="32" cy="12" r="7" fill="var(--gibi-star)" stroke="var(--gibi-ink)" strokeOpacity=".35" strokeWidth="1.4" /><path d="M32 8.5v7M29.8 10.4h3.4M30.8 13.6h3.4" stroke="var(--gibi-ink)" strokeOpacity=".55" strokeWidth="1.4" strokeLinecap="round" /></km.g></>
}

/** Acessório de cabeça/fundo de cada tema. back = desenhado atrás do corpo. */
function Extra({ form, back }: { form: string; back?: boolean }) {
  const acc = 'var(--gibi-acc)'
  if (back) {
    if (form === 'gotico') return <g fill="var(--gibi-acc)"><path d="M12 32 Q-2 22 1 40 Q6 36 8 42 Q11 37 14 41Z" /><path d="M52 32 Q66 22 63 40 Q58 36 56 42 Q53 37 50 41Z" /></g>
    if (form === 'lavanda') return <g fill="var(--gibi-body)"><ellipse cx="22" cy="10" rx="5" ry="13" transform="rotate(-14 22 10)" /><ellipse cx="42" cy="10" rx="5" ry="13" transform="rotate(14 42 10)" />
      <ellipse cx="22" cy="11" rx="2.4" ry="9" transform="rotate(-14 22 11)" fill="var(--gibi-cheek)" opacity=".7" /><ellipse cx="42" cy="11" rx="2.4" ry="9" transform="rotate(14 42 11)" fill="var(--gibi-cheek)" opacity=".7" /></g>
    return null
  }
  switch (form) {
    case 'morango': return <g fill="#5fb86a"><path d="M32 17 l-9 -6 5 7z M32 17 l9 -6 -5 7z M32 17 l-3 -9 3 4 3 -4z" /><rect x="31" y="6" width="2" height="6" rx="1" fill="#4a9a55" /></g>
    case 'abobora': return <g><path d="M32 16 q-1 -7 4 -10" stroke="#6b8f3a" strokeWidth="3.4" fill="none" strokeLinecap="round" /><path d="M36 8 q7 -2 9 3 q-6 1 -9 -3z" fill="#7fb04a" /></g>
    case 'bruxinha': return <g><path d="M18 20 Q32 -6 46 18 Z" fill={acc} /><path d="M38 6 q8 -4 10 2" stroke={acc} strokeWidth="3" fill="none" strokeLinecap="round" /><ellipse cx="32" cy="20" rx="20" ry="4.5" fill={acc} />
      <rect x="22" y="15" width="20" height="3.5" fill="var(--gibi-star)" opacity=".9" /><path d="M32 13.5l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z" fill="var(--gibi-star)" /></g>
    case 'gotico': return <g><path d="M29.5 48l1.2 3 1.2-3M33.3 48l1.2 3 1.2-3" fill="#fff" stroke="#fff" strokeWidth=".6" strokeLinejoin="round" /><path d="M24 15l-3-7 6 4zM40 15l3-7-6 4z" fill={acc} /></g>
    case 'nuvem': return <g fill="var(--gibi-star)"><path d="M49 12l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" /><circle cx="14" cy="14" r="1.6" opacity=".8" /></g>
    case 'jardim': return <g>{[[18, 18, '#ff9fb5'], [26, 14, '#ffd36b'], [34, 13, '#ff9fb5'], [42, 15, '#c9a7ff'], [48, 20, '#ffd36b']].map(([x, y, c], i) => <g key={i} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map(a => <circle key={a} cx={Math.cos(a * Math.PI / 180) * 2.6} cy={Math.sin(a * Math.PI / 180) * 2.6} r="2" fill={c as string} />)}<circle r="1.5" fill="#fff6c8" /></g>)}</g>
    case 'cafe': return <g stroke="var(--gibi-body)" strokeOpacity=".7" strokeWidth="2" fill="none" strokeLinecap="round">{[24, 32, 40].map((x, i) => <km.path key={x} d={`M${x} 12 q-3 -4 0 -7 q3 -3 0 -6`} animate={{ y: [2, -2, 2], opacity: [.3, .9, .3] }} transition={{ repeat: Infinity, duration: 2.4, delay: i * .4 }} />)}</g>
    case 'vinho': return <g><ellipse cx="30" cy="15" rx="15" ry="5.5" transform="rotate(-8 30 15)" fill={acc} /><rect x="29" y="6.5" width="2.4" height="4" rx="1.2" fill={acc} /></g>
    case 'noite': return <g><path d="M14 22 Q20 4 40 8 Q54 12 56 26 Q50 16 34 17 Q22 18 14 22Z" fill={acc} /><circle cx="56" cy="27" r="3.6" fill="#fff" /><path d="M14 22 Q32 14 50 20" stroke="#fff" strokeOpacity=".7" strokeWidth="3" fill="none" strokeLinecap="round" /></g>
    case 'oliva': return <g><path d="M32 14 V7" stroke="#6b8f3a" strokeWidth="2.4" strokeLinecap="round" /><path d="M32 9 q-9 -6 -11 1 q7 3 11 -1z M32 8 q8 -7 11 0 q-6 4 -11 0z" fill="#8fbf5a" /></g>
    case 'menta': return <g><path d="M32 15 C26 6 18 8 17 14 C23 16 28 16 32 15Z" fill="#5fc4a3" /><path d="M32 15 C38 5 47 7 48 13 C42 16 36 16 32 15Z" fill="#7fd6bd" /><path d="M32 15 V9" stroke="#2f9e83" strokeWidth="2" strokeLinecap="round" /></g>
    case 'oceano': return <g><path d="M24 15 l3 -9 3 6 2 -8 2 8 3 -6 3 9z" fill="#ffd6a5" stroke="#f0a36b" strokeWidth=".8" strokeLinejoin="round" />{[[12, 22, 2.4], [8, 30, 1.6], [54, 24, 2]].map(([x, y, r], i) => <km.circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#bff4fb" strokeWidth="1" animate={{ y: [0, -6, 0], opacity: [.3, .9, .3] }} transition={{ repeat: Infinity, duration: 2.6, delay: i * .5 }} />)}</g>
    case 'sakura': return <g>{[[20, 15, 1], [44, 14, 1.1], [32, 9, .9]].map(([x, y, k], i) => <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx={Math.cos(a * Math.PI / 180) * 3} cy={Math.sin(a * Math.PI / 180) * 3} rx="2.6" ry="2" transform={`rotate(${a} ${Math.cos(a * Math.PI / 180) * 3} ${Math.sin(a * Math.PI / 180) * 3})`} fill="#ffc2dd" />)}<circle r="1.4" fill="#ff7fae" /></g>)}</g>
    case 'creme': return <g transform="translate(32 14)"><path d="M0 0 L-9 -6 V6Z M0 0 L9 -6 V6Z" fill="var(--gibi-cheek)" /><circle r="2.6" fill="var(--gibi-cheek)" stroke="#fff" strokeOpacity=".6" /></g>
    case 'pascoa': return <g><ellipse cx="23" cy="2" rx="5" ry="15" fill="#fff" stroke="#f3c6d6" strokeWidth="1.2" transform="rotate(-14 23 12)" /><ellipse cx="23" cy="3" rx="2.2" ry="10" fill="#ffc6da" transform="rotate(-14 23 12)" />
      <ellipse cx="41" cy="2" rx="5" ry="15" fill="#fff" stroke="#f3c6d6" strokeWidth="1.2" transform="rotate(14 41 12)" /><ellipse cx="41" cy="3" rx="2.2" ry="10" fill="#ffc6da" transform="rotate(14 41 12)" /></g>
    case 'chef': return <g><path d="M20 18 Q14 8 22 5 Q26 -2 33 3 Q40 -2 44 5 Q52 8 45 18Z" fill="#fff" stroke="#ddd" strokeWidth="1" /><rect x="20" y="15" width="25" height="6" rx="1.5" fill="#fff" stroke="#ddd" strokeWidth="1" /></g>
    case 'mago': return <g transform="rotate(-8 32 12)"><path d="M18 20 L33 -10 L47 20Z" fill="#4b3fa0" /><ellipse cx="32" cy="20" rx="19" ry="4" fill="#4b3fa0" /><path d="M29 6 l1.2 2.4 2.6 .4 -1.9 1.8 .5 2.6 -2.4 -1.2 -2.4 1.2 .5 -2.6 -1.9 -1.8 2.6 -.4z" fill="#ffd36b" /><circle cx="38" cy="12" r="1.2" fill="#ffd36b" /></g>
    case 'boina': return <g><ellipse cx="30" cy="15" rx="19" ry="7" fill="#d14b5a" transform="rotate(-10 30 15)" /><circle cx="30" cy="8" r="2" fill="#d14b5a" /></g>
    default: return <ExtraTemaNovo form={form} />
  }
}
/** Acessórios que são só chapéu. */
const SOBE = new Set(['bruxinha', 'vinho', 'noite', 'grafite', 'areia', 'papel', 'limao', 'chocolate', 'festa', 'coroa', 'chef', 'mago', 'boina', 'anonovo', 'halloween', 'junina', 'pascoa', 'viking', 'formatura', 'creme', 'jardim', 'sakura', 'menta', 'matcha', 'uva', 'pessego', 'cereja', 'morango', 'abobora', 'oliva', 'oceano', 'vulcao', 'floresta', 'algodao', 'coral', 'ceu'])
const HAS_OWN_TOP = new Set(['cafe', 'nuvem', 'morango', 'abobora', 'bruxinha', 'jardim', 'vinho', 'noite', 'oliva', 'creme', 'gotico', 'lavanda', 'menta', 'oceano', 'sakura',
  'meianoite', 'aurora', 'grafite', 'floresta', 'cereja', 'ambar', 'galaxia', 'neon', 'chocolate', 'petroleo', 'vulcao', 'uva', 'pessego', 'limao', 'ceu', 'areia', 'algodao', 'coral', 'papel', 'matcha'])

const SEM_ITENS = new Set<string>()
const NO_CELULAR = typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 899px)').matches

export const GibiFace = memo(function GibiFace({ pura, size = 48, mood = 'idle', look = { x: 0, y: 0 }, level = 0, form: forced, act }: { /** só o tema, sem a sua roupa nem acessórios (seletor de temas) */ pura?: boolean; size?: number; mood?: Mood; look?: { x: number; y: number }; level?: number; form?: string; act?: GibiAct }) {
  const [itensOff, itensOn] = useItens(), itens = pura ? SEM_ITENS : level ? itensVisiveis(gibiLevel(level).n, itensOff, itensOn) : itensVisiveis(1, [], itensOn)
  const themeForm = useGibiForm(), form = forced ?? themeForm, outfit = useOutfit()
  const ritmo: RitmoGibi = size < 40 ? 'parada' : NO_CELULAR ? 'calma' : 'viva'
  const roupa = roupaDoTema(form) ?? (!pura && outfit && outfit !== 'nenhuma' && !(HAS_OWN_TOP.has(form) && document.documentElement.dataset.gibiOutfitAuto === '1') ? outfit : undefined)
  const [blink, setBlink] = useState(false)
  useEffect(() => {
    if (ritmo === 'parada' || mood !== 'idle' && mood !== 'think') return
    let t: ReturnType<typeof setTimeout>
    const loop = () => { t = setTimeout(() => { setBlink(true); setTimeout(() => setBlink(false), 140); loop() }, 2200 + Math.random() * 2600) }
    loop(); return () => clearTimeout(t)
  }, [mood, ritmo])
  const ex = look.x * 2.2, ey = look.y * 1.8
  const eye = (cx: number) => mood === 'happy' ? <path d={`M${cx - 4} 37 q4 -5 8 0`} stroke="var(--gibi-ink)" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    : mood === 'sleep' ? <path d={`M${cx - 4} 36 q4 4 8 0`} stroke="var(--gibi-ink)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      : mood === 'wow' ? <circle cx={cx + ex} cy={36 + ey} r="4" fill="var(--gibi-ink)" />
      : mood === 'love' ? <path transform={`translate(${cx} 36.5) scale(.55)`} d="M0 5C-9-2-6-9 0-5 6-9 9-2 0 5z" fill="#ff5d8f" />
      : mood === 'brava' ? <g><ellipse cx={cx + ex * .5} cy={38 + ey * .5} rx="3" ry="3.2" fill="var(--gibi-ink)" /><path d={`M${cx - 5} ${cx < 32 ? 31 : 34} L${cx + 5} ${cx < 32 ? 34 : 31}`} stroke="var(--gibi-ink)" strokeWidth="2.2" strokeLinecap="round" /></g>
      : mood === 'sonolenta' ? <g><path d={`M${cx - 4} 37 h8`} stroke="var(--gibi-ink)" strokeWidth="2.4" strokeLinecap="round" /><path d={`M${cx - 4} 37 q4 3.4 8 0`} fill="var(--gibi-ink)" /></g>
      : mood === 'sad' ? <g><ellipse cx={cx + ex * .5} cy={37.5 + ey * .5} rx="3" ry="3.6" fill="var(--gibi-ink)" /><path d={`M${cx - 5} ${cx < 32 ? 31 : 32.5} l10 ${cx < 32 ? 1.5 : -1.5}`} stroke="var(--gibi-ink)" strokeWidth="1.8" strokeLinecap="round" /></g>
        : <km.ellipse cx={cx + ex} cy={36 + ey} rx="3.2" animate={{ ry: blink ? .4 : 4.2 }} transition={{ duration: .07 }} fill="var(--gibi-ink)" />
  const bracos = act === 'feitico' || act === 'desejo' || act === 'renasce' || act === 'some' // os dois para cima
  return <Ritmo.Provider value={ritmo}><svg width={size} height={size} viewBox="0 0 64 64" overflow="visible" className="gibi-face" aria-hidden>
    <MagiaAtras act={act} tema={form} />{act === 'segredo' && <SegredoAtras tema={form} />}
    {/* transparente enquanto vira fantasma; some enquanto é o símbolo do tema (truque secreto) */}
    <km.g animate={{ opacity: act === 'some' ? [1, .3, .3, 1] : act === 'segredo' ? [1, 1, 0, 0, 1, 1] : 1 }} transition={{ duration: act === 'some' ? 3 : act === 'segredo' ? DURA : 0, times: act === 'some' ? [0, .2, .8, 1] : act === 'segredo' ? [0, .15, .17, .84, .87, 1] : undefined }}>
    <NivelAtras itens={itens} roupa={roupa} />
    <Extra form={form} back />
    {roupa && <Fantasia o={roupa} camada="tras" />}
    <Moeda act={act} />
    {/* corpo */}
    <Body form={form} />
    {roupa && <Fantasia o={roupa} camada="pele" />}
    <path d="M15.5 28 Q11.5 35 11.5 41" stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none" strokeLinecap="round" />
    <Fecho act={act} />
    {/* bracinhos */}
    <km.path d="M11 40q-5 1-5 5" stroke="var(--gibi-body)" strokeWidth="5" strokeLinecap="round" fill="none" style={{ transformOrigin: '11px 40px' }}
      animate={bracos || act === 'fly' || act === 'cheer' || act === 'stretch' || act === 'tada' || act === 'bounce' ? { rotate: [0, 60, 40, 60] } : act === 'dance' || act === 'sing' ? { rotate: [0, 50, 10, 50, 10, 0] } : { rotate: 0 }} transition={{ duration: act === 'dance' || act === 'sing' ? 1.6 : act === 'stretch' ? 1.2 : .5, repeat: act === 'cheer' || act === 'bounce' ? 2 : act === 'dance' ? 2 : 0 }} />
    <km.path d="M53 40q5 1 5 5" stroke="var(--gibi-body)" strokeWidth="5" strokeLinecap="round" fill="none" style={{ transformOrigin: '53px 40px' }}
      animate={act === 'wave' ? { rotate: [0, -110, -70, -110, -70, 0] } : bracos || act === 'fly' || act === 'cheer' || act === 'stretch' || act === 'tada' || act === 'bounce' ? { rotate: [0, -60, -40, -60] } : act === 'dance' || act === 'sing' ? { rotate: [0, -10, -50, -10, -50, 0] } : { rotate: 0 }} transition={{ duration: act === 'wave' ? 1.3 : act === 'dance' || act === 'sing' ? 1.6 : act === 'stretch' ? 1.2 : .5, repeat: act === 'cheer' || act === 'bounce' ? 2 : act === 'dance' ? 2 : 0 }} />
    {eye(25)}{eye(39)}
    <ellipse cx="19.5" cy="43" rx="4" ry="2.4" fill="var(--gibi-cheek)" opacity=".75" />
    <ellipse cx="44.5" cy="43" rx="4" ry="2.4" fill="var(--gibi-cheek)" opacity=".75" />
    {mood === 'think' ? <circle cx="32" cy="46" r="1.8" fill="var(--gibi-ink)" />
      : mood === 'sleep' ? <path d="M30 46h4" stroke="var(--gibi-ink)" strokeWidth="2" strokeLinecap="round" />
        : mood === 'wow' ? <ellipse cx="32" cy="47" rx="2.6" ry="3.2" fill="var(--gibi-ink)" />
          : mood === 'brava' ? <path d="M28 47.5q4 -2.4 8 0" stroke="var(--gibi-ink)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          : mood === 'sonolenta' ? <ellipse cx="32" cy="46.5" rx="2" ry="2.6" fill="var(--gibi-ink)" />
          : mood === 'sad' ? <path d="M28.5 47.5q3.5 -3 7 0" stroke="var(--gibi-ink)" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          : <path d="M28.5 44.5q3.5 3.6 7 0" stroke="var(--gibi-ink)" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
    {/* chapéus sobem um pouco para o fecho dourado continuar aparecendo */}
    <g transform={SOBE.has(form) ? 'translate(0 -5)' : undefined}><Extra form={form} /></g>
    {roupa && <g transform={SOBE.has(roupa) ? 'translate(0 -5)' : undefined}><Outfit o={roupa} /></g>}
    <NivelFrente itens={itens} roupa={roupa} />
    </km.g>
    <MagiaFrente act={act} tema={form} />{act === 'segredo' && <SegredoFrente tema={form} />}
    {(act === 'sing' || act === 'sneeze') && <km.ellipse cx="32" cy="47" rx="2.4" fill="var(--gibi-ink)" initial={{ ry: 0 }} animate={act === 'sing' ? { ry: [0, 2.6, 1, 2.6, 1, 2.6, 0] } : { ry: [0, 1, 3.4, 0] }} transition={{ duration: act === 'sing' ? 1.8 : .9 }} />}
    {act === 'yawn' && <km.ellipse cx="32" cy="47" rx="3" fill="var(--gibi-ink)" initial={{ ry: 0 }} animate={{ ry: [0, 4, 4, 0] }} transition={{ duration: 1.4 }} />}
    {mood === 'sleep' && <km.text x="48" y="18" fontSize="10" fill="var(--gibi-ink)" opacity=".6" animate={{ y: [18, 12, 18], opacity: [.2, .7, .2] }} transition={{ repeat: Infinity, duration: 2.4 }}>z</km.text>}
  </svg></Ritmo.Provider>
})

/** Olhinhos que seguem o mouse/dedo. */
function useLook(ref: React.RefObject<HTMLElement>) {
  const [look, setLook] = useState({ x: 0, y: 0 })
  useEffect(() => {
    if (NO_CELULAR) return // no toque isto rodava a cada pedacinho da rolagem
    const h = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect(); if (!r) return
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1
      setLook({ x: dx / Math.max(d, 120), y: dy / Math.max(d, 120) })
    }
    window.addEventListener('pointermove', h, { passive: true }); return () => window.removeEventListener('pointermove', h)
  }, [ref])
  return look
}

/** Fumacinha, estrelinhas e corações que saem do Gibi (camada por cima de tudo). */
type Puff = { id: number; x: number; y: number; kind: 'smoke' | 'spark' | 'heart' | 'star' | 'note'; dx: number; dy: number; r: number }
let puffId = 0
function Particles({ puffs, tema }: { puffs: Puff[]; tema: string }) {
  const glifo = temaMistico(tema) ? glifoDoTema(tema) : undefined // os outros temas soltam o próprio símbolo
  return createPortal(<div className="gibi-fx" aria-hidden style={{ '--rastro': COR_JATO[fogueteDoTema(tema).jato] } as React.CSSProperties}>
    <AnimatePresence>{puffs.map(p => <motion.span key={p.id} className={`gibi-p ${p.kind}`} style={{ left: p.x, top: p.y }}
      initial={{ opacity: p.kind === 'smoke' ? .7 : 1, scale: p.kind === 'smoke' ? .5 : .3, x: '-50%', y: '-50%', rotate: 0 }}
      animate={{ opacity: 0, scale: p.kind === 'smoke' ? 1.8 : 1.1, x: `calc(-50% + ${p.dx}px)`, y: `calc(-50% + ${p.dy}px)`, rotate: p.r }}
      transition={{ duration: p.kind === 'smoke' ? .9 : 1.1, ease: 'easeOut' }}>{p.kind === 'heart' ? '💛' : p.kind === 'star' ? glifo ?? (p.id % 3 ? <svg width="17" height="17" viewBox="-13 -13 26 26" dangerouslySetInnerHTML={{ __html: simboloDoTema(tema) }} /> : '✦') : p.kind === 'note' ? (p.id % 2 ? '♪' : '♫') : ''}</motion.span>)}</AnimatePresence>
  </div>, document.body)
}

/**
 * Gibi arrastável e viva:
 *  • arraste para onde quiser — ao soltar ele vira na direção de casa, liga o foguetinho e volta voando,
 *    deixando um rastro de fumaça e estrelinhas, e pousa com um "boing";
 *  • sozinho ele acena, pula, gira, olha em volta e boceja; depois de um tempo parado, cochila;
 *  • toque rápido abre a conversa; segurar solta coraçõezinhos;
 *  • o app pode pedir gestos (gibiDo('cheer') ao concluir uma tarefa, 'loop' em conquistas…).
 */
/** Onde o Gibi estava quando saiu de cena (toque que abre a conversa, ou a conversa fechando): a próxima Gibi voa de lá. */
let saida: { x: number; y: number; t: number } | undefined
/** Gibis na tela agora (a do canto e a da conversa podem coexistir por um instante durante a troca de tela). */
const vivas = new Set<HTMLElement>()
const centro = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined }

export function GibiBuddy({ size = 44, onTap, label = 'Falar com o Gibi', mood: forced, level = 0, chegaVoando = false }: { size?: number; onTap?: () => void; label?: string; mood?: Mood; level?: number; chegaVoando?: boolean }) {
  const ref = useRef<HTMLButtonElement>(null)
  const look = useLook(ref)
  const ctrl = useAnimationControls()
  const [state, setState] = useState<'idle' | 'drag' | 'fly' | 'land'>('idle')
  const [act, setAct] = useState<GibiAct>()
  const [puffs, setPuffs] = useState<Puff[]>([])
  const [dozing, setDozing] = useState(false)
  const [fala, setFala] = useState<{ frase: string; x: number; y: number; acima: boolean }>()
  // ângulo do nariz do Gibi em direção a casa (0 = para cima, no sentido do relógio); o foguete fica do lado oposto
  const angleRef = useRef(0)
  const [tilt, setTilt] = useState(0)
  const mira = (a: number) => { angleRef.current = a }
  const dragged = useRef(false), busy = useRef(false), lastMove = useRef(Date.now())
  // estado atual sem "closure" velha + geração do arraste: um arraste novo cancela a volta anterior (evita o Gibi travar)
  const stateRef = useRef(state); stateRef.current = state
  const gen = useRef(0), smoke = useRef<ReturnType<typeof setInterval>>()
  const mood: Mood = state === 'drag' ? 'wow' : state === 'land' || act === 'cheer' || act === 'loop' || act === 'dance' || act === 'levita' || act === 'gemeas' || act === 'borboletas' || act === 'malabares' || act === 'orbita' || act === 'floresce' || act === 'arcoiris' || act === 'surfe' ? 'happy' : act === 'heart' || act === 'boop' ? 'love' : act === 'bola' || act === 'some' || act === 'desejo' || act === 'vassoura' || act === 'raio' || act === 'fogos' || act === 'surpresa' || act === 'aviao' || act === 'equilibra' ? 'wow' : state === 'fly' ? 'wow' : dozing ? 'sleep' : forced ?? 'idle'
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const form = useGibiForm()

  const emit = (kind: Puff['kind'], n = 1, spread = 30) => {
    const r = ref.current?.getBoundingClientRect(); if (!r || !r.width || reduce) return
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, angle = angleRef.current
    const fresh = Array.from({ length: n }, () => {
      const a = Math.random() * Math.PI * 2
      return { id: ++puffId, kind, r: (Math.random() - .5) * 90, x: cx + (kind === 'smoke' ? Math.sin(angle) * -r.width * .45 : 0), y: cy + (kind === 'smoke' ? Math.cos(angle) * r.height * .45 : 0),
        dx: kind === 'heart' || kind === 'note' ? (Math.random() - .5) * spread : Math.cos(a) * spread, dy: kind === 'heart' || kind === 'note' ? -30 - Math.random() * spread : Math.sin(a) * spread }
    })
    setPuffs(p => [...p.slice(-40), ...fresh])
    const ids = new Set(fresh.map(f => f.id)); setTimeout(() => setPuffs(p => p.filter(x => !ids.has(x.id))), 1200)
  }

  /** Um passo do gesto. Apertar o Gibi corta a animação no meio (o arraste segura a posição) e aí o `start` nunca responde:
   *  sem um tempo máximo ela ficaria "ocupada" para sempre, sem atender a mais nenhum truque. */
  const anima = (passo: { transition: { duration: number; [k: string]: unknown }; [k: string]: unknown }) => {
    let t = 0
    return Promise.race([ctrl.start(passo as Parameters<typeof ctrl.start>[0]), new Promise(ok => { t = window.setTimeout(ok, passo.transition.duration * 1000 + 250) })]).finally(() => clearTimeout(t))
  }

  const doAct = async (pedido: GibiAct) => {
    const a = (pedido === 'special' ? truqueDoTema(form) ?? pedido : pedido) as GibiAct
    if (busy.current || stateRef.current !== 'idle' || !ref.current?.getClientRects().length) return // escondida (ex.: Gibi do topo no PC) não faz gesto nem barulho
    busy.current = true; setDozing(false); lastMove.current = Date.now(); setAct(a)
    try {
      if (a === 'hop') await anima({ y: [0, -14, 0, -5, 0], scaleY: [1, 1.08, .9, 1.04, 1], transition: { duration: .7 } })
      else if (a === 'guardar') { setTimeout(() => play('coin'), 450); await anima({ scaleY: [1, 1.06, .9, 1.04, 1], transition: { duration: .95, times: [0, .4, .75, .88, 1] } }); emit('star', 6, 36) }
      else if (a === 'gastar') await anima({ scaleY: [1, .88, 1.08, 1], rotate: [0, -5, 4, 0], transition: { duration: .8 } })
      else if (a === 'spin') await anima({ rotate: [0, 360], transition: { duration: .8, ease: 'easeInOut' } })
      else if (a === 'look') await anima({ rotate: [0, -10, 10, 0], transition: { duration: 1.4 } })
      else if (a === 'cheer') { emit('star', 8, 46); play('pop'); await anima({ y: [0, -18, 0, -10, 0], rotate: [0, -8, 8, 0], transition: { duration: .9 } }) }
      else if (a === 'special') await anima({ y: [0, -12, 0], rotate: [0, 10, 0], transition: { duration: .9 } }) // só nos temas sem truque (alto contraste e o que você monta)
      else if (ehTruque(a)) await truque(a)
      else if (a === 'segredo') {
        // cada tema tem o seu (lib/segredos.ts): ela treme, vira o símbolo do tema, dá o recado e volta
        const r = ref.current.getBoundingClientRect(), { frase } = segredoDoTema(form), largo = Math.min(230, innerWidth - 24)
        play('feitico'); navigator.vibrate?.([8, 60, 8])
        await anima({ rotate: [0, -7, 7, -9, 9, 0], scaleX: [1, 1.04, 1.08, 1.12, 1.16, 1], scaleY: [1, 1.04, 1.08, 1.12, 1.16, 1], transition: { duration: .7 } })
        play('pop'); emit('star', 6, 60)
        const acima = r.top > 130
        setFala({ frase, x: Math.max(12, Math.min(innerWidth - largo - 12, r.left + r.width / 2 - largo / 2)), y: acima ? r.top - r.height * .55 : r.bottom + r.height * .55, acima })
        window.dispatchEvent(new CustomEvent(EV_SEGREDO, { detail: form }))
        await new Promise(ok => setTimeout(ok, 2850)); emit('star', 9, 64); play('chime')
        await new Promise(ok => setTimeout(ok, 950))
      }
      else if (a === 'dance') {
        // coreografia de ~5 s: passinho para os lados, giro, pulinhos amassando e pose final
        play('danca'); emit('note', 5, 36)
        await anima({ x: [0, -9, 0, 9, 0, -9, 0, 9, 0], y: [0, -7, 0, -7, 0, -7, 0, -7, 0], rotate: [0, -16, 0, 16, 0, -16, 0, 16, 0], transition: { duration: 1.8, ease: 'easeInOut' } })
        emit('note', 4, 30)
        await anima({ rotate: [0, 360], y: [0, -16, 0], scale: [1, 1.08, 1], transition: { duration: .8, ease: 'easeInOut' } })
        await anima({ scaleY: [1, .82, 1.16, .86, 1.12, 1], scaleX: [1, 1.16, .9, 1.12, .92, 1], y: [0, 3, -12, 3, -10, 0], transition: { duration: 1.2 } })
        emit('note', 4, 34)
        await anima({ x: [0, -6, 6, -6, 6, 0], rotate: [0, -22, 22, -22, 22, 0], transition: { duration: 1 } })
        emit('star', 8, 44)
        await anima({ y: [0, -18, 0], rotate: [0, -8, 0], scale: [1, 1.12, 1], transition: { duration: .6 } })
      }
      else if (a === 'jelly') await anima({ scaleX: [1, 1.22, .86, 1.1, .96, 1], scaleY: [1, .8, 1.14, .94, 1.03, 1], transition: { duration: .8 } })
      else if (a === 'float') { emit('star', 4, 26); await anima({ y: [0, -16, -14, -16, 0], rotate: [0, -4, 4, -2, 0], transition: { duration: 2.2, ease: 'easeInOut' } }) }
      else if (a === 'shake') await anima({ x: [0, -5, 5, -4, 4, -2, 0], transition: { duration: .55 } })
      else if (a === 'flip') { play('whoosh'); await anima({ y: [0, -26, -20, 0], rotate: [0, -180, -360, -360], transition: { duration: .9, ease: 'easeOut' } }); emit('star', 6, 30); await anima({ scaleY: [1, .82, 1.06, 1], transition: { duration: .35 } }) }
      else if (a === 'peek') { await anima({ scale: [1, .15], opacity: [1, 0], transition: { duration: .35 } }); await new Promise(r => setTimeout(r, 700)); emit('star', 6, 28); play('pop'); await anima({ scale: [.15, 1.2, 1], opacity: [0, 1, 1], transition: { duration: .45 } }) }
      else if (a === 'sneeze') { await anima({ scaleY: [1, 1.1], y: [0, -3], transition: { duration: .5 } }); emit('smoke', 5, 26); await anima({ scaleY: [1.1, .86, 1], y: [-3, 2, 0], x: [0, 6, 0], transition: { duration: .45 } }) }
      else if (a === 'sing') { const t = setInterval(() => emit('note', 1, 26), 380); await anima({ rotate: [0, -6, 6, -6, 6, 0], y: [0, -3, 0, -3, 0], transition: { duration: 1.9, ease: 'easeInOut' } }); clearInterval(t) }
      else if (a === 'stretch') await anima({ scaleY: [1, 1.22, 1.18, .92, 1], scaleX: [1, .88, .9, 1.06, 1], transition: { duration: 1.3 } })
      else if (a === 'nod') await anima({ rotate: [0, 6, 0, 6, 0], y: [0, 2, 0, 2, 0], transition: { duration: .7 } })
      else if (a === 'wiggle') await anima({ rotate: [0, -12, 12, -10, 10, -6, 6, 0], transition: { duration: .9 } })
      else if (a === 'tada') { emit('star', 10, 50); play('pop'); await anima({ scale: [1, .9, 1.2, 1.2, 1], rotate: [0, -6, 6, -4, 0], y: [0, 2, -10, -10, 0], transition: { duration: 1 } }) }
      else if (a === 'boop') { emit('heart', 2, 16); await anima({ scaleX: [1, 1.25, .9, 1.05, 1], scaleY: [1, .75, 1.12, .97, 1], transition: { duration: .5 } }) }
      else if (a === 'bow') await anima({ rotate: [0, 0, 0], y: [0, 5, 5, 0], scaleY: [1, .86, .86, 1], transition: { duration: 1.1, times: [0, .3, .7, 1] } })
      else if (a === 'roll') { play('whoosh'); await anima({ x: [0, 26, 26, 0], rotate: [0, 360, 360, 0], transition: { duration: 1.6, times: [0, .4, .6, 1], ease: 'easeInOut' } }) }
      else if (a === 'listen') await anima({ rotate: [0, -12, -12, 0], y: [0, -2, -2, 0], transition: { duration: 1, times: [0, .2, .8, 1] } })
      else if (a === 'bounce') { emit('star', 5, 30); await anima({ y: [0, -16, 0, -10, 0, -4, 0], scaleY: [1, 1.06, .86, 1.04, .92, 1, 1], transition: { duration: 1 } }) }
      else if (a === 'sway') await anima({ rotate: [0, 8, -8, 8, -8, 0], x: [0, 4, -4, 4, -4, 0], transition: { duration: 2.4, ease: 'easeInOut' } })
      else if (a === 'walk') {
        // passeio: anda de pulinhos para um lado e volta (só um pouquinho, sem sair da tela)
        const lado = (ref.current?.getBoundingClientRect().left ?? 0) > innerWidth / 2 ? -1 : 1
        await anima({ x: [0, 14 * lado, 28 * lado, 42 * lado, 42 * lado, 28 * lado, 14 * lado, 0], y: [0, -6, 0, -6, 0, -6, 0, 0], rotate: [0, 6 * lado, 0, 6 * lado, 0, -6 * lado, 0, 0], transition: { duration: 2.6, ease: 'easeInOut' } })
      }
      else if (a === 'heart') { emit('heart', 5, 30); await anima({ scaleX: [1, 1.15, 1], scaleY: [1, 1.15, 1], transition: { duration: .5 } }) } // sem `scale`: com o dedo nela, o whileTap segura essa propriedade e o gesto não terminaria
      else if (a === 'loop') {
        // pirueta no ar com foguete
        setState('fly'); mira(0); setTilt(0); play('whoosh')
        let n = 0; const tick = setInterval(() => emit(n++ % 3 ? 'smoke' : 'star', 1, 10), 55)
        await anima({ y: [0, -60, -90, -60, 0], x: [0, 30, 0, -30, 0], rotate: [0, 90, 180, 270, 360], transition: { duration: 1.3, ease: 'easeInOut' } })
        clearInterval(tick); emit('star', 10, 50); setState('land'); play('boing')
        await anima({ scaleY: [1, .8, 1.08, 1], scaleX: [1, 1.15, .96, 1], rotate: 0, transition: { duration: .45 } }); setState('idle')
      } else await new Promise(r => setTimeout(r, a === 'wave' ? 1300 : 1400))
    } finally { setAct(undefined); setFala(undefined); busy.current = false; ctrl.set({ rotate: 0, scale: 1, opacity: 1, scaleX: 1, scaleY: 1, filter: 'none' }) }
  }

  /** Truques mágicos: o corpo se mexe aqui; o que aparece em volta está em GibiMagia.tsx, com os mesmos tempos. */
  const truque = async (a: Truque) => {
    const r = ref.current!.getBoundingClientRect(), lado = r.left > innerWidth / 2 ? -1 : 1, alto = r.top > innerHeight / 3 ? -1 : 1 // para dentro da tela
    const pausa = (ms: number) => new Promise(ok => setTimeout(ok, ms))
    if (!['vassoura', 'some', 'surfe', 'aviao', 'fogos'].includes(a)) play('feitico')
    if (a === 'levita') { await anima({ y: [0, -13, -10, -13, -10, 0], rotate: [0, -3, 3, -3, 3, 0], transition: { duration: 3.3, ease: 'easeInOut' } }); emit('star', 5, 30) }
    else if (a === 'feitico') { await anima({ y: [0, -3, -12, -12, 0], scale: [1, .94, 1.1, 1.1, 1], transition: { duration: 2.3, ease: 'easeInOut' } }); emit('star', 9, 48); await pausa(400) }
    else if (a === 'teleporta') {
      const some = { scale: [1, 1.1, .05], rotate: [0, 40, 360], opacity: [1, 1, 0], transition: { duration: .55 } }, volta = { scale: [.05, 1.15, 1], rotate: 0, opacity: [0, 1, 1], transition: { duration: .4 } }
      await anima(some); emit('star', 5, 26); ctrl.set({ x: 54 * lado }); await pausa(150)
      await anima(volta); emit('star', 5, 26); await pausa(500)
      await anima(some); ctrl.set({ x: 0 }); play('pop'); await anima(volta); emit('star', 7, 34)
    }
    else if (a === 'bola') { await anima({ y: [0, -5, -3, -5, 0], rotate: [0, -5, 5, -3, 0], transition: { duration: 3.3, ease: 'easeInOut' } }); emit('star', 6, 34) }
    else if (a === 'cartas') { await anima({ y: [0, 2, 0, 2, 0], rotate: [0, 0, -4, 4, 0], transition: { duration: 3.1 } }); emit('star', 6, 38) }
    else if (a === 'vassoura') {
      play('whoosh'); const rastro = setInterval(() => emit('star', 1, 14), 130)
      try { await anima({ x: [0, 34 * lado, 78 * lado, 92 * lado, 48 * lado, 0], y: [0, 26 * alto, 38 * alto, 62 * alto, 58 * alto, 0], rotate: [0, -10, 6, -12, 8, 0], transition: { duration: 3.2, ease: 'easeInOut' } }) } finally { clearInterval(rastro) }
    }
    else if (a === 'some') { play('whoosh'); await anima({ y: [0, -10, -6, -12, 0], x: [0, 7, -7, 5, 0], transition: { duration: 3, ease: 'easeInOut' } }) }
    else if (a === 'pocao') {
      await pausa(1300); play('boing')
      await anima({ scale: [1, .82, 1.32, 1.2, 1.3, 1], filter: ['hue-rotate(0deg)', 'hue-rotate(90deg)', 'hue-rotate(180deg)', 'hue-rotate(250deg)', 'hue-rotate(310deg)', 'hue-rotate(360deg)'], transition: { duration: 2 } }); emit('smoke', 4, 26)
    }
    else if (a === 'borboletas') { await anima({ y: [0, -6, 0, -6, 0], rotate: [0, 5, -5, 5, 0], transition: { duration: 3.4, ease: 'easeInOut' } }); emit('heart', 2, 20) }
    else if (a === 'desejo') { await anima({ rotate: [0, -10, 10, 0], transition: { duration: 1.7 } }); play('chime'); await anima({ y: [0, -14, 0, -6, 0], transition: { duration: .9 } }); emit('heart', 3, 24) }
    else if (a === 'chuvinha') { await anima({ y: [0, -5, 0, -5, 0, -5, 0], rotate: [0, -7, 0, 7, 0, -7, 0], transition: { duration: 3.4, ease: 'easeInOut' } }); emit('star', 4, 28) }
    else if (a === 'malabares') { await anima({ x: [0, -3, 3, -3, 3, -3, 3, 0], rotate: [0, -4, 4, -4, 4, -4, 4, 0], transition: { duration: 3.5, ease: 'easeInOut' } }); emit('star', 5, 32) }
    else if (a === 'bolha') { await anima({ y: [0, -14, -18, -14, -18, -16], rotate: [0, -5, 5, -5, 5, 0], transition: { duration: 3.2, ease: 'easeInOut' } }); play('pop'); await anima({ y: [-16, 0], scaleY: [1, .82, 1.06, 1], transition: { duration: .4 } }) }
    else if (a === 'orbita') { await anima({ y: [0, -8, -5, -8, 0], scale: [1, 1.06, 1.06, 1.06, 1], transition: { duration: 3.4, ease: 'easeInOut' } }); emit('star', 6, 36) }
    else if (a === 'raio') { await pausa(850); play('boing'); await anima({ x: [0, -4, 4, -4, 4, -2, 0], scale: [1, 1.14, 1.05, 1.12, 1.05, 1], filter: ['brightness(1)', 'brightness(1.5)', 'brightness(1)', 'brightness(1.4)', 'brightness(1)'], transition: { duration: .8 } }); emit('star', 8, 46); await pausa(700) }
    else if (a === 'surfe') { play('whoosh'); await anima({ x: [0, 14 * lado, 24 * lado, 12 * lado, 26 * lado, 0], y: [0, -8, 2, -10, 0, 0], rotate: [0, -10, 6, -10, 4, 0], transition: { duration: 3.3, ease: 'easeInOut' } }) }
    else if (a === 'floresce') { await anima({ scaleY: [1, .84, 1.08, 1, 1, 1], scaleX: [1, 1.1, .95, 1, 1, 1], rotate: [0, 0, 0, -5, 5, 0], transition: { duration: 3.4 } }); emit('heart', 3, 24) }
    else if (a === 'fogos') { for (let i = 0; i < 3; i++) { play('pop'); await anima({ y: [0, -14, 0], scaleY: [1, 1.06, .9, 1], transition: { duration: .75 } }) } await pausa(1000) }
    else if (a === 'arcoiris') { await pausa(700); await anima({ y: [0, -20, 0, -10, 0], rotate: [0, -8, 0, 8, 0], transition: { duration: 1.6 } }); emit('star', 7, 42); await pausa(1100) }
    else if (a === 'aviao') {
      play('whoosh'); const rastro = setInterval(() => emit('smoke', 1, 10), 200)
      try { await anima({ x: [0, 40 * lado, 84 * lado, 60 * lado, 24 * lado, 0], y: [0, 22 * alto, 34 * alto, 64 * alto, 40 * alto, 0], rotate: [0, -8, 8, -6, 8, 0], transition: { duration: 3.3, ease: 'easeInOut' } }) } finally { clearInterval(rastro) }
    }
    else if (a === 'surpresa') { await anima({ rotate: [0, -3, 3, -3, 3, 0], transition: { duration: 1.1 } }); play('pop'); await anima({ y: [0, -14, 0, -6, 0], scale: [1, 1.08, 1], transition: { duration: .9 } }); await pausa(1200) }
    else if (a === 'equilibra') { await anima({ x: [0, 0, 5, -5, 4, -4, 0], rotate: [0, 0, 5, -5, 4, -4, 0], transition: { duration: 2.7, ease: 'easeInOut' } }); play('boing'); await anima({ y: [0, 3, -6, 0], transition: { duration: .7 } }) }
    else if (a === 'gemeas') await anima({ y: [0, 0, -7, 0, 0], scale: [1, .94, 1, 1, 1], transition: { duration: 3, times: [0, .25, .5, .72, 1] } })
    else {
      emit('smoke', 3, 18); await anima({ scaleY: [1, .5, .12], scaleX: [1, 1.1, .5], opacity: [1, .8, 0], y: [0, 6, 18], transition: { duration: .8 } })
      play('whoosh'); await anima({ scaleY: [.12, 1.25, .95, 1], scaleX: [.5, .9, 1.05, 1], opacity: [0, 1, 1, 1], y: [18, -14, 0, 0], transition: { duration: 1.1 } }); emit('star', 10, 50)
    }
  }

  // vida própria: um gesto aleatório a cada 9–18 s; cochila depois de 2 min sem mexer o mouse
  useEffect(() => {
    if (reduce) return
    const bump = () => { lastMove.current = Date.now(); setDozing(false) }
    window.addEventListener('pointermove', bump, { passive: true }); window.addEventListener('keydown', bump)
    let t: ReturnType<typeof setTimeout>
    const loop = () => {
      t = setTimeout(() => {
        if (document.visibilityState === 'visible') {
          if (Date.now() - lastMove.current > 120000) setDozing(true)
          else { const xs: GibiAct[] = [...TRUQUES.map(x => x.id), 'wave', 'hop', 'look', 'yawn', 'spin', 'special', 'special', 'wave', 'dance', 'dance', 'jelly', 'float', 'flip', 'peek', 'sneeze', 'sing', 'stretch', 'nod', 'wiggle', 'tada', 'bow', 'roll', 'sway', 'boop', 'walk', 'walk']; doAct(xs[Math.floor(Math.random() * xs.length)]) }
        }
        loop()
      }, 9000 + Math.random() * 9000)
    }
    loop()
    return () => { clearTimeout(t); window.removeEventListener('pointermove', bump); window.removeEventListener('keydown', bump) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // gestos pedidos pelo app
  const espera = useRef(0)
  useEffect(() => () => clearInterval(espera.current), [])
  /** Você pediu: se ela está chegando ou no meio de outro gesto, faz assim que terminar. */
  const fazLogo = (a: GibiAct) => {
    clearInterval(espera.current); let n = 0
    const tenta = () => { const livre = !busy.current && stateRef.current === 'idle'; if (livre || ++n > 20) clearInterval(espera.current); if (livre) doAct(a) }
    espera.current = window.setInterval(tenta, 250); tenta()
  }
  useEffect(() => {
    const h = (e: Event) => {
      const a = (e as CustomEvent<GibiAct>).detail
      if (a !== 'dance' && a !== 'segredo' && !ehTruque(a) || act === a) return void doAct(a)
      fazLogo(a)
    }
    window.addEventListener('algibeira:gibi', h); return () => window.removeEventListener('algibeira:gibi', h)
  })  

  const comeBack = async (pos: { x: number; y: number }) => {
    const g = gen.current, vivo = () => gen.current === g
    // casa fica em (0,0); o Gibi está em pos. O nariz aponta para casa e o foguete (com a chama) fica nas costas,
    // do lado oposto — antes o corpo inclinava para o lado errado e a chama apontava para onde ele ia.
    const a = Math.atan2(-pos.x, pos.y), deg = a * 180 / Math.PI
    const corpo = Math.max(-40, Math.min(40, deg * .45)) // o corpo só se inclina um pouco na direção do voo
    mira(a); setTilt(deg - corpo); setState('fly'); setAct('fly'); play('whoosh')
    const dist = Math.hypot(pos.x, pos.y)
    try {
      await ctrl.start({ rotate: corpo, transition: { duration: .15 } }) // mira
      if (!vivo()) return
      let n = 0; smoke.current = setInterval(() => emit(n++ % 3 ? 'smoke' : 'star', 1, 12), 60) // fumacinha da cor do jato e o símbolo do tema
      await ctrl.start({ x: 0, y: 0, transition: { type: 'spring', stiffness: dist > 400 ? 120 : 170, damping: 16, mass: .9 } })
      clearInterval(smoke.current); if (!vivo()) return
      emit('star', 6, 34); setState('land'); setAct(undefined); navigator.vibrate?.(10); play('boing')
      await ctrl.start({ rotate: 0, scaleY: [1, .78, 1.1, 1], scaleX: [1, 1.18, .95, 1], transition: { duration: .45 } })
    } finally {
      clearInterval(smoke.current)
      if (vivo()) { ctrl.set({ x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 }); setAct(undefined); setState('idle') }
    }
  }
  // chegada voando: o Gibi sai de onde o outro estava (canto ↔ conversa) e vem de foguetinho até o lugar dele
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return
    const outra = [...vivas].map(centro).find(Boolean)
    vivas.add(el)
    const eu = centro(el)
    const de = outra ?? (saida && Date.now() - saida.t < 2500 ? saida : undefined)
    if (chegaVoando && eu && de && !reduce) {
      const off = { x: de.x - eu.x, y: de.y - eu.y }
      if (Math.hypot(off.x, off.y) > 30) {
        saida = undefined; el.style.opacity = '0' // some por um quadro até o animador estar pronto, para não "piscar" em casa
        requestAnimationFrame(() => { el.style.opacity = ''; gen.current++; ctrl.set(off); comeBack(off) })
      }
    }
    return () => { vivas.delete(el); const c = centro(el); if (c) saida = { ...c, t: Date.now() } }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const press = useRef<ReturnType<typeof setTimeout>>(), segura = useRef<ReturnType<typeof setTimeout>>()
  const solta = () => { clearTimeout(press.current); clearTimeout(segura.current) }
  useEffect(() => solta, [])

  return <><motion.button ref={ref} className={`gibi-buddy ${state}`} aria-label={label} title={label}
    drag dragMomentum={false} animate={ctrl} whileTap={{ scale: .9 }}
    onPointerDown={() => { dragged.current = false; press.current = setTimeout(() => { dragged.current = true; doAct('heart') }, 550); segura.current = setTimeout(() => fazLogo('segredo'), 2000) }} /* segurar: coraçõezinhos; 2 s: o truque secreto do tema */
    onPointerUp={solta} onPointerCancel={solta}
    onHoverStart={() => { if (Math.random() < .35) doAct(Math.random() < .5 ? 'jelly' : 'nod') }} onDoubleClick={() => doAct('dance')}
    onDragStart={() => { gen.current++; ctrl.stop(); clearInterval(smoke.current); ctrl.set({ rotate: 0, scaleX: 1, scaleY: 1 }); solta(); clearInterval(espera.current); dragged.current = true; busy.current = false; setAct(undefined); setDozing(false); setState('drag'); navigator.vibrate?.(6); play('whoosh') }}
    onDrag={(_, i) => ctrl.set({ rotate: Math.max(-25, Math.min(25, i.velocity.x / 40)) })}
    onDragEnd={(_, i) => { comeBack(i.offset) }}
    onClick={() => { if (dragged.current) { dragged.current = false; return } const c = ref.current && centro(ref.current); if (c) saida = { ...c, t: Date.now() }; onTap?.() }}
    style={{ width: size, height: size }}>
    <motion.span className="gibi-bob" animate={state === 'idle' && !act && !NO_CELULAR ? { y: [0, -2.5, 0] } : { y: 0 }} transition={{ repeat: state === 'idle' && !act && !NO_CELULAR ? Infinity : 0, duration: dozing ? 4 : 2.6, ease: 'easeInOut' }}>
      <GibiFace size={size} mood={mood} look={act === 'look' ? { x: Math.sin(Date.now() / 300), y: 0 } : look} level={level} act={act} />
    </motion.span>
    <AnimatePresence>{state === 'fly' && <span className="gibi-rocket-giro" style={{ transform: `rotate(${tilt}deg)` }}><motion.span className="gibi-rocket" initial={{ opacity: 0, scale: .3 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .2 }}>
      <Foguete tema={form} size={size} />
    </motion.span></span>}</AnimatePresence>
    {dozing && <motion.span className="gibi-zz" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0], y: [0, -14], x: [0, 6] }} transition={{ repeat: NO_CELULAR ? 2 : Infinity, duration: 2.4 }}>z</motion.span>}
  </motion.button><Particles puffs={puffs} tema={form} />
    {fala && createPortal(<div className={`gibi-fala ${fala.acima ? 'acima' : ''}`} style={{ left: fala.x, top: fala.y }} role="status"><span>{fala.frase}</span></div>, document.body)}</>
}
