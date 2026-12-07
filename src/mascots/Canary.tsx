import type { MascotMood } from './types';

/**
 * Trino, el canario de Música. Es amarillo como la caja del carillón, canta
 * las notas y lleva una baqueta. Cuando está contento, le salen notas musicales.
 */
const BODY = '#FFD23F';
const BODY_DARK = '#F2B705';
const BELLY = '#FFF1A8';
const WING = '#F5BE0B';
const BEAK = '#FF8A1F';
const BEAK_DARK = '#E0650A';
const INK = '#2B2410';
const CHEEK = '#FF8FA0';
const LEGS = '#E0650A';
const MALLET = '#8B5A2B';
const MALLET_HEAD = '#E8394A';

export function Canary({ mood = 'normal', size = 120 }: { mood?: MascotMood; size?: number }) {
  const happy = mood === 'happy' || mood === 'party';
  const singing = happy;
  return (
    <svg className="mascot" width={size} height={(size * 15) / 16} viewBox="0 0 160 150" aria-hidden="true">
      {mood === 'party' && (
        <>
          <path d="M20 30 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#FFB800" />
          <path d="M146 96 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FF8FB1" />
          <circle cx="16" cy="88" r="3.5" fill="#4DABF7" />
          <circle cx="150" cy="70" r="3" fill="#51CF66" />
        </>
      )}

      {/* Notas musicales */}
      {(happy || mood === 'normal') && (
        <g fill={mood === 'normal' ? '#9150CF' : '#4466E8'} opacity={mood === 'normal' ? 0.75 : 1}>
          <ellipse cx="128" cy="40" rx="6" ry="4.5" transform="rotate(-20 128 40)" />
          <rect x="132.5" y="14" width="3" height="26" rx="1.5" />
          <path d="M134 14 q10 4 8 14 q-2 -7 -8 -8z" />
          {happy && (
            <>
              <ellipse cx="146" cy="58" rx="4.5" ry="3.4" transform="rotate(-20 146 58)" fill="#E8394A" />
              <rect x="149.5" y="40" width="2.4" height="18" rx="1.2" fill="#E8394A" />
            </>
          )}
        </g>
      )}

      {/* Sombra */}
      <ellipse cx="80" cy="144" rx="40" ry="4.5" fill="#000000" opacity="0.08" />

      {/* Cola */}
      <path d="M44 104 L18 120 L26 104 L14 96 Z" fill={BODY_DARK} />

      {/* Patas */}
      <g stroke={LEGS} strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M68 128 L66 140 M66 140 l-6 3 M66 140 l5 3" />
        <path d="M92 128 L94 140 M94 140 l-5 3 M94 140 l6 3" />
      </g>

      {/* Cuerpo */}
      <ellipse cx="80" cy="96" rx="42" ry="36" fill={BODY} />
      <ellipse cx="84" cy="106" rx="26" ry="23" fill={BELLY} />

      {/* Ala con baqueta */}
      <g transform={mood === 'party' ? 'rotate(-35 112 96)' : mood === 'oops' ? 'rotate(10 112 96)' : undefined}>
        <path d="M114 96 L140 70" stroke={MALLET} strokeWidth="4" strokeLinecap="round" />
        <circle cx="142" cy="68" r="7" fill={MALLET_HEAD} />
        <circle cx="140" cy="66" r="2.2" fill="#FFFFFF" opacity="0.6" />
        <ellipse cx="112" cy="98" rx="14" ry="20" fill={WING} transform="rotate(-30 112 98)" />
      </g>
      <ellipse cx="46" cy="100" rx="12" ry="19" fill={WING} transform="rotate(25 46 100)" />

      {/* Cabeza */}
      <circle cx="80" cy="56" r="34" fill={BODY} />
      {/* Copete */}
      <path d="M72 24 Q70 8 80 6 Q76 14 82 22 Q86 10 96 12 Q88 18 88 26 Z" fill={BODY_DARK} />

      {/* Ojos */}
      {happy ? (
        <>
          <path d="M60 52 Q67 44 74 52" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <path d="M86 52 Q93 44 100 52" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="67" cy="50" r="7" fill={INK} />
          <circle cx="93" cy="50" r="7" fill={INK} />
          <circle cx="69.5" cy="47.5" r="2.5" fill="#FFFFFF" />
          <circle cx="95.5" cy="47.5" r="2.5" fill="#FFFFFF" />
        </>
      )}
      {mood === 'oops' && (
        <>
          <path d="M58 40 L73 36" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M102 40 L87 36" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M112 50 C 108 58, 116 62, 118 56 C 119 53, 116 52, 112 50Z" fill="#7CC8F2" />
        </>
      )}

      {/* Mofletes */}
      <circle cx="56" cy="66" r="6.5" fill={CHEEK} opacity="0.7" />
      <circle cx="104" cy="66" r="6.5" fill={CHEEK} opacity="0.7" />

      {/* Pico */}
      {singing ? (
        <>
          <path d="M70 62 L90 62 L80 70 Z" fill={BEAK} />
          <path d="M72 72 L88 72 L80 80 Z" fill={BEAK_DARK} />
        </>
      ) : mood === 'oops' ? (
        <path d="M72 64 L88 64 L80 74 Z" fill={BEAK} transform="rotate(8 80 68)" />
      ) : (
        <path d="M70 62 L90 62 L80 75 Z" fill={BEAK} stroke={BEAK_DARK} strokeWidth="1.5" strokeLinejoin="round" />
      )}
    </svg>
  );
}
