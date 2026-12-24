import { motion } from 'framer-motion'

/*
 * Acessórios do Gibi para os temas novos (desenhados por cima da cabeça, em coordenadas 0–64).
 * Cada tema tem o seu: lua na meia-noite, aurora, cerejinhas, planeta com anel, chama do vulcão…
 */
const star = (x: number, y: number, k: number, c: string) =>
  <path transform={`translate(${x} ${y}) scale(${k})`} d="M0 -5 l1.5 3.3 3.6.4-2.7 2.4.8 3.6-3.2-1.8-3.2 1.8.8-3.6-2.7-2.4 3.6-.4z" fill={c} />
const sway = { animate: { rotate: [0, 6, -5, 0] }, transition: { repeat: Infinity, duration: 3.2, ease: 'easeInOut' as const } }

export function ExtraTemaNovo({ form }: { form: string }) {
  const acc = 'var(--gibi-acc)'
  switch (form) {
    case 'meianoite': return <g>
      <motion.g style={{ transformOrigin: '44px 9px' }} {...sway}><circle cx="44" cy="9" r="6.5" fill="#ffe9a8" /><circle cx="47.5" cy="6.5" r="5.6" fill="var(--bg, #070a14)" /></motion.g>
      {star(22, 10, .7, '#cfe0ff')}{star(32, 4, .5, '#ffffff')}{star(14, 18, .45, '#cfe0ff')}</g>
    case 'aurora': return <g fill="none" strokeLinecap="round">
      <motion.path d="M10 20 Q20 2 32 12 Q44 22 54 6" stroke="#7cf0c5" strokeWidth="3.2" opacity=".85" animate={{ d: ['M10 20 Q20 2 32 12 Q44 22 54 6', 'M10 18 Q22 6 32 10 Q44 16 54 8', 'M10 20 Q20 2 32 12 Q44 22 54 6'] }} transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }} />
      <motion.path d="M12 22 Q22 8 32 16 Q42 24 52 12" stroke="#c08bff" strokeWidth="2.4" opacity=".7" animate={{ d: ['M12 22 Q22 8 32 16 Q42 24 52 12', 'M12 20 Q22 12 32 14 Q42 20 52 14', 'M12 22 Q22 8 32 16 Q42 24 52 12'] }} transition={{ repeat: Infinity, duration: 4.6, ease: 'easeInOut' }} /></g>
    case 'grafite': return <g><path d="M15 23 Q16 6 32 6 Q48 6 49 23 Q40 17 32 17 Q24 17 15 23Z" fill="#3a3a42" /><path d="M15 23 Q32 15 49 23" stroke="#5a5a64" strokeWidth="3" fill="none" />
      <circle cx="32" cy="5" r="3.6" fill="#e8e8ea" /><path d="M22 11 h20" stroke="#55555f" strokeWidth="1" /></g>
    case 'floresta': return <g>
      <path d="M32 -2 L42 12 H37 L44 21 H20 L27 12 H22Z" fill="#3f8a4f" /><rect x="30.5" y="19" width="3" height="3" fill="#7a5233" />
      {star(32, -1, .45, '#ffd36b')}<circle cx="16" cy="18" r="2.4" fill="#e85a5a" /><circle cx="16" cy="18" r=".7" fill="#fff" /></g>
    case 'cereja': return <motion.g style={{ transformOrigin: '33px 14px' }} {...sway}>
      <path d="M33 14 Q30 4 24 3 M33 14 Q38 6 44 6" stroke="#4f8a3a" strokeWidth="1.8" fill="none" strokeLinecap="round" /><path d="M33 3 q6 -4 10 1 q-6 2 -10 -1z" fill="#6fbf5a" />
      <circle cx="23" cy="6" r="5" fill="#e0304f" /><circle cx="45" cy="9" r="5" fill="#e0304f" /><circle cx="21.5" cy="4.5" r="1.4" fill="#fff" opacity=".7" /><circle cx="43.5" cy="7.5" r="1.4" fill="#fff" opacity=".7" /></motion.g>
    case 'ambar': return <g>
      <path d="M26 14 Q22 6 18 5 M38 14 Q42 6 46 5" stroke="#3a2a10" strokeWidth="1.6" fill="none" strokeLinecap="round" /><circle cx="18" cy="5" r="2.4" fill="#3a2a10" /><circle cx="46" cy="5" r="2.4" fill="#3a2a10" />
      <motion.g animate={{ y: [0, 2, 0] }} transition={{ repeat: Infinity, duration: 2.4 }}><path d="M48 20 Q48 14 52 11 Q56 14 56 20 A4 4 0 0 1 48 20Z" fill="#ffb547" /><circle cx="50.5" cy="18" r="1" fill="#fff" opacity=".7" /></motion.g></g>
    case 'galaxia': return <g>
      <motion.g animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 9, ease: 'linear' }} style={{ transformOrigin: '32px 34px' }}>
        <g transform="translate(54 12)"><circle r="5" fill="#c79bff" /><ellipse rx="9" ry="2.4" fill="none" stroke="#ffd36b" strokeWidth="1.4" transform="rotate(-20)" /></g></motion.g>
      {star(14, 12, .55, '#ffffff')}{star(28, 5, .4, '#ffd6f5')}</g>
    case 'neon': return <g>
      <rect x="15" y="31" width="34" height="9" rx="4.5" fill="#05060d" opacity=".75" /><rect x="15" y="31" width="34" height="9" rx="4.5" fill="none" stroke="#00e5ff" strokeWidth="1.6" />
      <motion.path d="M17 35.5 H47" stroke="#ff4fd8" strokeWidth="1.4" animate={{ opacity: [.3, 1, .3] }} transition={{ repeat: Infinity, duration: 1.2 }} />
      <path d="M34 2 L27 13 H32 L29 21 L38 9 H33Z" fill="#ffe14a" stroke="#ff4fd8" strokeWidth=".8" strokeLinejoin="round" /></g>
    case 'chocolate': return <g>
      <path d="M13 26 Q14 12 32 12 Q50 12 51 26 Q48 22 46 27 Q44 31 42 25 Q39 21 36 28 Q33 32 31 25 Q28 20 25 27 Q22 31 20 25 Q17 21 13 26Z" fill="#5a2e1a" />
      <circle cx="32" cy="9" r="4.4" fill="#e0304f" /><path d="M32 5 q-2 -3 1 -4" stroke="#4f8a3a" strokeWidth="1.4" fill="none" />{[[22, 17], [40, 16], [30, 20]].map(([x, y], i) => <rect key={i} x={x} y={y} width="2.6" height="1.2" rx=".6" fill={['#ff8fab', '#ffd36b', '#7fc8ff'][i]} />)}</g>
    case 'petroleo': return <g>
      <path d="M14 34 Q14 28 22 28 H42 Q50 28 50 34 Q50 40 42 40 H22 Q14 40 14 34Z" fill="rgba(160,240,230,.25)" stroke="#5fd8c6" strokeWidth="2" /><path d="M31 30 v8" stroke="#5fd8c6" strokeWidth="1.6" />
      {[[50, 14, 2.6], [54, 7, 1.8], [47, 4, 1.3]].map(([x, y, r], i) => <motion.circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#bff4ee" strokeWidth="1" animate={{ y: [0, -4, 0], opacity: [.9, .4, .9] }} transition={{ repeat: Infinity, duration: 2 + i * .4 }} />)}</g>
    case 'vulcao': return <motion.g style={{ transformOrigin: '32px 16px' }} animate={{ scaleY: [1, 1.12, .94, 1.08, 1] }} transition={{ repeat: Infinity, duration: .9 }}>
      <path d="M32 -2 C40 6 44 10 40 16 C38 12 36 12 35 14 C34 9 30 8 29 12 C27 9 24 10 24 16 C20 10 25 4 32 -2Z" fill="#ff6a2b" />
      <path d="M32 5 C36 9 38 12 35 16 C33 13 31 13 29 16 C27 12 29 9 32 5Z" fill="#ffd36b" /></motion.g>
    case 'uva': return <g>
      <path d="M32 10 q-1 -6 3 -8" stroke="#6b4a2a" strokeWidth="1.8" fill="none" strokeLinecap="round" /><path d="M35 3 q7 -3 10 2 q-6 3 -10 -2z" fill="#6fbf5a" />
      {[[26, 10], [32, 11], [38, 10], [29, 15], [35, 15], [32, 19]].map(([x, y], i) => <circle key={i} cx={x} cy={y - 2} r="3.4" fill={i % 2 ? '#9a3fbf' : '#b65fd6'} />)}</g>
    case 'pessego': return <motion.g style={{ transformOrigin: '32px 14px' }} {...sway}>
      <path d="M32 14 q0 -6 2 -9" stroke="#7a5233" strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M33 7 Q42 1 48 6 Q41 11 33 7Z" fill="#6fbf5a" /><path d="M35 7 Q41 5 46 6" stroke="#4f9a3a" strokeWidth=".8" fill="none" /></motion.g>
    case 'limao': return <g transform="rotate(-12 32 14)">
      <path d="M14 20 A18 18 0 0 1 50 20Z" fill="#ffe14a" stroke="#d9b800" strokeWidth="1.4" /><path d="M17 20 A15 15 0 0 1 47 20Z" fill="#fff6a8" />
      {[-60, -30, 0, 30, 60].map(a => <path key={a} d="M32 20 L32 7" stroke="#ffe14a" strokeWidth="1.2" transform={`rotate(${a} 32 20)`} />)}</g>
    case 'ceu': return <g>
      <motion.g animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 12, ease: 'linear' }} style={{ transformOrigin: '46px 9px' }}>
        <circle cx="46" cy="9" r="5" fill="#ffd36b" />{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} d="M46 1 v-2.4" stroke="#ffd36b" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${a} 46 9)`} />)}</motion.g>
      <motion.g animate={{ x: [0, 3, 0] }} transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }} fill="#ffffff"><circle cx="20" cy="15" r="5" /><circle cx="27" cy="12" r="6" /><circle cx="33" cy="15" r="4.4" /><rect x="18" y="14" width="17" height="5" rx="2.5" /></motion.g></g>
    case 'areia': return <g>
      <ellipse cx="32" cy="18" rx="24" ry="5" fill="#e9c98f" stroke="#c99a5f" strokeWidth="1" /><path d="M20 18 Q21 4 32 4 Q43 4 44 18Z" fill="#e9c98f" stroke="#c99a5f" strokeWidth="1" />
      <path d="M20.5 14 Q32 18 43.5 14 L43.8 16.5 Q32 20.5 20.2 16.5Z" fill="#ff8f6a" /><path d="M14 8 l3 -3 1 4z" fill="#ffd36b" /></g>
    case 'algodao': return <g>
      <path d="M47 24 L41 12" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <motion.g animate={{ rotate: [0, -6, 4, 0] }} transition={{ repeat: Infinity, duration: 3 }} style={{ transformOrigin: '40px 10px' }}>
        <circle cx="36" cy="8" r="6" fill="#ffb3d9" /><circle cx="43" cy="6" r="5.4" fill="#c9a7ff" /><circle cx="40" cy="12" r="5" fill="#ffd1ec" /><circle cx="34" cy="13" r="4" fill="#d9c2ff" /></motion.g>
      <circle cx="18" cy="16" r="2.4" fill="#ff8fab" /><circle cx="22" cy="12" r="1.6" fill="#7fc8ff" /></g>
    case 'coral': return <g>
      <path d="M18 20 Q16 12 12 10 M18 20 Q20 10 18 5 M18 14 Q23 12 24 8" stroke="#ff7a6a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <motion.g style={{ transformOrigin: '46px 11px' }} animate={{ rotate: [0, 12, -8, 0] }} transition={{ repeat: Infinity, duration: 3.6 }}>
        <path d="M46 2 L48.4 8.6 L55 9.2 L50 13.4 L51.6 20 L46 16.4 L40.4 20 L42 13.4 L37 9.2 L43.6 8.6Z" fill="#ffb37a" stroke="#f08a4a" strokeWidth=".8" strokeLinejoin="round" /></motion.g></g>
    case 'papel': return <g>
      <path d="M12 21 L22 7 L32 21 L42 7 L52 21Z" fill="#fafaf7" stroke="#9a9a96" strokeWidth="1.2" strokeLinejoin="round" /><path d="M12 21 H52" stroke="#9a9a96" strokeWidth="1.2" />
      <path d="M48 26 l8 -14 2 1 -8 14 -2.6 1.2z" fill="#ffd36b" stroke="#2b2b2b" strokeWidth=".8" /><path d="M56 12 l2 1 .8 -1.6 -2 -1z" fill="#ff8fab" /></g>
    case 'matcha': return <g>
      <path d="M32 15 C26 6 17 7 16 13 C22 16 28 16 32 15Z" fill="#7fae4a" /><path d="M32 15 C38 5 47 6 48 12 C42 16 36 16 32 15Z" fill="#5f8a3a" />
      <path d="M32 15 C30 10 25 9 23 11" stroke="#4a6f2a" strokeWidth=".8" fill="none" /><path d="M32 15 C34 10 40 8 42 10" stroke="#3f6a2a" strokeWidth=".8" fill="none" />
      <motion.path d="M50 22 q2 -3 0 -6 q-2 -3 0 -6" stroke={acc} strokeOpacity=".5" strokeWidth="1.4" fill="none" strokeLinecap="round" animate={{ opacity: [0, .8, 0], y: [2, -2, -4] }} transition={{ repeat: Infinity, duration: 2.6 }} /></g>
    default: return null
  }
}
