import type { MascotMood } from './types';

/**
 * Tula, la canguro de Social Science. Lleva un mapa enrollado en la bolsa y
 * va saltando de un lado a otro del mapa de España. Cada acierto a la primera
 * le da una chincheta para clavar en el mapa.
 *
 * Mira a la derecha; con `flip` mira a la izquierda (cuando salta hacia allí).
 */
const FUR = '#D98A4E';
const FUR_DARK = '#B86A33';
const BELLY = '#F6D9B1';
const EAR_IN = '#F4A9A0';
const INK = '#2B1D14';
const NOSE = '#3A2418';
const CHEEK = '#FF8FA0';
const PAPER = '#FFF6DE';
const PAPER_EDGE = '#D9C79C';
const PIN = '#E5484D';

export function Kangaroo({ mood = 'normal', size = 120, flip = false }: { mood?: MascotMood; size?: number; flip?: boolean }) {
  const happy = mood === 'happy' || mood === 'party';
  return (
    <svg className="mascot" width={size} height={(size * 15) / 16} viewBox="0 0 160 150" aria-hidden="true">
      <g transform={flip ? 'translate(160 0) scale(-1 1)' : undefined}>
        {mood === 'party' && (
          <>
            <path d="M22 34 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#FFB800" />
            <path d="M146 92 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FF8FB1" />
            <circle cx="138" cy="24" r="3.5" fill="#4DABF7" />
            <circle cx="16" cy="84" r="3" fill="#51CF66" />
          </>
        )}

        {/* Sombra */}
        <ellipse cx="78" cy="144" rx="52" ry="4.5" fill="#000000" opacity="0.08" />

        {/* Cola */}
        <path d="M54 112 C 30 118, 16 130, 8 142 C 22 140, 40 134, 60 126 Z" fill={FUR_DARK} />

        {/* Patas de atrás (pies largos) */}
        <ellipse cx="88" cy="139" rx="26" ry="6" fill={FUR_DARK} />
        <ellipse cx="62" cy="122" rx="20" ry="17" fill={FUR_DARK} />

        {/* Cuerpo y tripa */}
        <ellipse cx="76" cy="104" rx="30" ry="35" fill={FUR} />
        <ellipse cx="84" cy="110" rx="18" ry="25" fill={BELLY} />

        {/* Mapa enrollado en la bolsa */}
        <g transform="rotate(-14 90 112)">
          <rect x="80" y="96" width="20" height="24" rx="3" fill={PAPER} stroke={PAPER_EDGE} strokeWidth="1.6" />
          <path d="M83 103 Q88 100 92 104 T 98 103" fill="none" stroke="#7CC8F2" strokeWidth="2" strokeLinecap="round" />
          <path d="M84 110 L 96 108" stroke="#8FCB7A" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="93" cy="101" r="2.6" fill={PIN} />
        </g>
        {/* Bolsa */}
        <path d="M68 114 Q 84 132 101 112 L 101 124 Q 84 140 68 124 Z" fill={BELLY} stroke={FUR_DARK} strokeWidth="2" strokeLinejoin="round" />

        {/* Bracitos */}
        <ellipse cx="108" cy="86" rx="4.5" ry="10" fill={FUR_DARK} transform="rotate(-58 108 86)" />
        <ellipse cx="100" cy="90" rx="4.5" ry="10" fill={FUR} stroke={FUR_DARK} strokeWidth="1.5" transform="rotate(-52 100 90)" />

        {/* Orejas */}
        <g transform={mood === 'oops' ? 'rotate(-18 84 40)' : undefined}>
          <ellipse cx="76" cy="24" rx="9" ry="21" fill={FUR} transform="rotate(-16 76 24)" />
          <ellipse cx="76" cy="25" rx="4.5" ry="14" fill={EAR_IN} transform="rotate(-16 76 25)" />
        </g>
        <g transform={mood === 'oops' ? 'rotate(16 98 40)' : undefined}>
          <ellipse cx="97" cy="22" rx="9" ry="21" fill={FUR} transform="rotate(12 97 22)" />
          <ellipse cx="97" cy="23" rx="4.5" ry="14" fill={EAR_IN} transform="rotate(12 97 23)" />
        </g>

        {/* Cabeza y hocico */}
        <ellipse cx="88" cy="56" rx="27" ry="24" fill={FUR} />
        <ellipse cx="111" cy="65" rx="17" ry="13" fill={BELLY} />

        {/* Ojos */}
        {happy ? (
          <>
            <path d="M74 52 Q80 45 86 52" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
            <path d="M93 50 Q99 43 105 50" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="80" cy="51" r="6.5" fill={INK} />
            <circle cx="99" cy="49" r="6.5" fill={INK} />
            <circle cx="82.2" cy="48.8" r="2.3" fill="#FFFFFF" />
            <circle cx="101.2" cy="46.8" r="2.3" fill="#FFFFFF" />
          </>
        )}
        {mood === 'oops' && (
          <>
            <path d="M72 40 L86 37" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <path d="M107 36 L94 36" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <path d="M62 50 C 58 58, 66 62, 68 56 C 69 53, 66 52, 62 50Z" fill="#7CC8F2" />
          </>
        )}

        {/* Mofletes, nariz y boca */}
        <circle cx="75" cy="66" r="6" fill={CHEEK} opacity="0.65" />
        <ellipse cx="124" cy="60" rx="6" ry="4.6" fill={NOSE} />
        {mood === 'oops' ? (
          <ellipse cx="114" cy="72" rx="3.2" ry="3.6" fill={INK} />
        ) : happy ? (
          <path d="M106 68 Q114 80 122 68 Z" fill={INK} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        ) : (
          <path d="M108 70 Q112 74 116 71 Q119 74 122 70" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </g>
    </svg>
  );
}
