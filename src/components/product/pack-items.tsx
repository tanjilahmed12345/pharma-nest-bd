import {
  FrontLabel,
  GroundShadow,
  ref,
  type PackCtx,
} from './pack-parts';

/**
 * Product items drawn in local units: origin is the ground contact point at the
 * horizontal centre, items grow upwards (negative y). The composition in
 * PackIllustration positions and scales them.
 */

export interface ItemProps {
  c: PackCtx;
  /** Whether label text may be drawn on the item itself */
  text: boolean;
  /** Close-up composition (adds accessories such as a dose cup) */
  open: boolean;
}

/** Serrated heat-seal edge used by sachets. */
function zigzag(x0: number, x1: number, y: number, depth: number, teeth: number): string {
  const step = (x1 - x0) / teeth;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    d += ` L ${x0 + step * (i + 0.5)} ${y + depth} L ${x0 + step * (i + 1)} ${y}`;
  }
  return d;
}

// --- Amber bottle (syrup, suspension, solution) / dropper bottle (drops) ------------------

export function BottleItem({ c, text, open, dropper = false }: ItemProps & { dropper?: boolean }) {
  const half = dropper ? 42 : 52;
  const bodyTop = dropper ? -112 : -150;
  const neckHalf = dropper ? 15 : 24;
  const neckTop = bodyTop - (dropper ? 14 : 26);
  const labelTop = dropper ? -90 : -122;
  const labelH = dropper ? 66 : 92;
  const id = (n: string) => `${c.uid}-${n}`;
  const bodyPath = `M ${-half} ${bodyTop + 22} Q ${-half} ${bodyTop} ${-neckHalf - 8} ${bodyTop - 6} L ${-neckHalf} ${bodyTop - 8} L ${-neckHalf} ${neckTop} L ${neckHalf} ${neckTop} L ${neckHalf} ${bodyTop - 8} L ${neckHalf + 8} ${bodyTop - 6} Q ${half} ${bodyTop} ${half} ${bodyTop + 22} L ${half} -14 Q ${half} 0 ${half - 14} 0 L ${-half + 14} 0 Q ${-half} 0 ${-half} -14 Z`;

  return (
    <g data-pack-part="bottle">
      <GroundShadow c={c} cx={open && !dropper ? 40 : 0} cy={2} rx={open && !dropper ? 110 : half + 14} ry={9} />
      {/* glass */}
      <path d={bodyPath} fill={ref(c, 'amber')} />
      <clipPath id={id(dropper ? 'dropClip' : 'bottleClip')}>
        <path d={bodyPath} />
      </clipPath>
      <g clipPath={`url(#${id(dropper ? 'dropClip' : 'bottleClip')})`}>
        <rect x={-half} y={neckTop} width={half * 2} height={-neckTop} fill={ref(c, 'cyl')} />
        {/* highlights */}
        <rect x={-half + 8} y={bodyTop + 6} width={7} height={-bodyTop - 24} rx={3.5} fill="#ffffff" opacity={0.38} />
        <rect x={-half + 19} y={bodyTop + 14} width={3} height={-bodyTop - 40} rx={1.5} fill="#ffffff" opacity={0.22} />
        <ellipse cx={half - 14} cy={-6} rx={10} ry={3} fill="#000000" opacity={0.18} />
      </g>
      {/* label */}
      <g>
        <FrontLabel
          c={c}
          box={{ x: -half, y: labelTop, w: half * 2, h: labelH }}
          text={text}
          showForm={text && open}
          bandFraction={0.2}
        />
        <rect x={-half} y={labelTop} width={half * 2} height={labelH} fill={ref(c, 'cyl')} opacity={0.55} />
      </g>
      {dropper ? (
        <g data-pack-part="dropper">
          <rect x={-neckHalf - 7} y={neckTop - 4} width={(neckHalf + 7) * 2} height={14} rx={4} fill={ref(c, 'bandH')} />
          <path
            d={`M -11 ${neckTop - 4} C -13 ${neckTop - 34} -9 ${neckTop - 50} 0 ${neckTop - 52} C 9 ${neckTop - 50} 13 ${neckTop - 34} 11 ${neckTop - 4} Z`}
            fill={ref(c, 'rubber')}
          />
          <ellipse cx={-4} cy={neckTop - 30} rx={2.4} ry={11} fill="#ffffff" opacity={0.22} />
          {open ? <path d={`M 66 -70 q 7 12 0 18 q -7 -6 0 -18 Z`} fill={c.p.light} stroke={c.p.base} strokeWidth={1} /> : null}
        </g>
      ) : (
        <g data-pack-part="cap">
          <rect x={-29} y={neckTop - 28} width={58} height={34} rx={7} fill={ref(c, 'bandH')} />
          {Array.from({ length: 9 }, (_, i) => (
            <line key={i} x1={-23 + i * 5.75} y1={neckTop - 24} x2={-23 + i * 5.75} y2={neckTop + 2} stroke="#000000" strokeOpacity={0.18} strokeWidth={1.2} />
          ))}
          <rect x={-29} y={neckTop - 28} width={58} height={34} rx={7} fill={ref(c, 'cyl')} />
          <rect x={-29} y={neckTop - 28} width={58} height={5} rx={2.5} fill="#ffffff" opacity={0.35} />
        </g>
      )}
      {open && !dropper ? <DoseCup c={c} x={84} /> : null}
    </g>
  );
}

function DoseCup({ c, x }: { c: PackCtx; x: number }) {
  return (
    <g transform={`translate(${x} 0)`} data-pack-part="dose-cup">
      <path d="M 2 -52 L 50 -52 L 44 0 L 8 0 Z" fill={ref(c, 'glass')} stroke="#94a3b8" strokeWidth={1} />
      <path d="M 7 -26 L 45 -26 L 42 -1 L 9.5 -1 Z" fill={c.p.light} opacity={0.75} />
      {[-44, -36, -28].map((y, i) => (
        <line key={y} x1={4 + i * 0.4} y1={y} x2={14 + i * 0.4} y2={y} stroke="#64748b" strokeWidth={1} />
      ))}
      <path d="M 7 -48 L 10 -10" stroke="#ffffff" strokeWidth={2.5} opacity={0.7} strokeLinecap="round" />
    </g>
  );
}

// --- Injection: vial + ampoule + syringe ----------------------------------------------------

export function InjectionItem({ c, text, open }: ItemProps) {
  const id = (n: string) => `${c.uid}-${n}`;
  return (
    <g data-pack-part="injection">
      <GroundShadow c={c} cx={0} cy={2} rx={112} ry={9} />
      {/* ampoule */}
      <g transform="translate(62 0)" data-pack-part="ampoule">
        <path d="M -17 -12 Q -17 0 -5 0 L 5 0 Q 17 0 17 -12 L 17 -82 Q 17 -96 8 -106 L 5.5 -118 L 4 -146 Q 0 -152 -4 -146 L -5.5 -118 L -8 -106 Q -17 -96 -17 -82 Z" fill={ref(c, 'glass')} stroke="#94a3b8" strokeWidth={1} />
        <path d="M -14 -12 Q -14 -3 -5 -3 L 5 -3 Q 14 -3 14 -12 L 14 -78 Q 14 -88 7 -96 L -7 -96 Q -14 -88 -14 -78 Z" fill={c.p.light} opacity={0.8} />
        <rect x={-6.5} y={-124} width={13} height={6} fill={c.p.base} />
        <rect x={-15} y={-70} width={30} height={26} fill="#ffffff" />
        <rect x={-15} y={-70} width={30} height={7} fill={ref(c, 'band')} />
        <rect x={-10} y={-56} width={20} height={3} rx={1.5} fill="#cbd5e1" />
        <rect x={-10} y={-50} width={13} height={3} rx={1.5} fill="#cbd5e1" />
        <rect x={-12} y={-100} width={4} height={80} rx={2} fill="#ffffff" opacity={0.6} />
      </g>
      {/* vial */}
      <g transform="translate(-34 0)" data-pack-part="vial">
        <path d="M -31 -10 Q -31 0 -21 0 L 21 0 Q 31 0 31 -10 L 31 -96 Q 31 -104 23 -108 L 19 -112 L 19 -118 L -19 -118 L -19 -112 L -23 -108 Q -31 -104 -31 -96 Z" fill={ref(c, 'glass')} stroke="#94a3b8" strokeWidth={1} />
        <path d="M -27 -10 Q -27 -4 -20 -4 L 20 -4 Q 27 -4 27 -10 L 27 -80 L -27 -80 Z" fill={c.p.light} opacity={0.7} />
        <rect x={-19} y={-132} width={38} height={16} rx={2} fill={ref(c, 'rubber')} />
        <rect x={-23} y={-146} width={46} height={18} rx={4} fill={ref(c, 'bandH')} />
        <ellipse cx={0} cy={-146} rx={14} ry={4} fill={c.p.deep} opacity={0.55} />
        <ellipse cx={0} cy={-147} rx={10} ry={2.5} fill="#ffffff" opacity={0.5} />
        <g transform="translate(-31 -100)">
          <FrontLabel c={c} box={{ x: 0, y: 0, w: 62, h: 66 }} text={text} showForm={false} bandFraction={0.22} />
        </g>
        <rect x={-31} y={-100} width={62} height={66} fill={ref(c, 'cyl')} opacity={0.5} />
        <rect x={-25} y={-104} width={4} height={90} rx={2} fill="#ffffff" opacity={0.55} />
      </g>
      {/* syringe lying in front */}
      <g transform={`translate(0 -${open ? 12 : 10}) rotate(-6)`} data-pack-part="syringe">
        <clipPath id={id('barrelClip')}>
          <rect x={-70} y={-9} width={106} height={18} rx={3} />
        </clipPath>
        <rect x={-70} y={-9} width={106} height={18} rx={3} fill={ref(c, 'glass')} stroke="#7f8da1" strokeWidth={1} />
        <g clipPath={`url(#${id('barrelClip')})`}>
          <rect x={-66} y={-6} width={62} height={12} fill={c.p.light} opacity={0.85} />
          <rect x={-70} y={-9} width={106} height={18} fill={ref(c, 'cylV')} />
        </g>
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1={-58 + i * 10} y1={-9} x2={-58 + i * 10} y2={i % 2 === 0 ? -3 : -6} stroke="#475569" strokeWidth={0.9} />
        ))}
        <rect x={36} y={-3} width={50} height={6} rx={3} fill="#cbd5e1" />
        <rect x={84} y={-10} width={5} height={20} rx={2.5} fill="#94a3b8" />
        <rect x={32} y={-14} width={5} height={28} rx={2} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={0.8} />
        <path d="M -70 -4 L -78 -2.6 L -78 2.6 L -70 4 Z" fill={c.p.base} />
        <rect x={-104} y={-1} width={27} height={2} rx={1} fill="#94a3b8" />
      </g>
    </g>
  );
}

// --- Tube (cream, ointment, gel) ---------------------------------------------------------------

export function TubeItem({ c, text, open }: ItemProps) {
  // Tube drawn horizontally (crimp on the left, cap on the right), then tilted.
  return (
    <g data-pack-part="tube">
      <GroundShadow c={c} cx={0} cy={2} rx={104} ry={9} />
      <g transform="translate(0 -62) rotate(-28)">
        <path
          d="M -100 -31 L 52 -31 Q 74 -31 84 -15 L 90 -10 L 90 10 L 84 15 Q 74 31 52 31 L -100 31 Z"
          fill={ref(c, 'paper')}
          stroke="#c3ccd8"
          strokeWidth={0.8}
        />
        {/* crimped end */}
        <rect x={-116} y={-31} width={18} height={62} fill="#e2e8f0" stroke="#b4bfcd" strokeWidth={0.8} />
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1={-113 + i * 2.6} y1={-30} x2={-113 + i * 2.6} y2={30} stroke="#94a3b8" strokeWidth={0.9} />
        ))}
        {/* coloured band and label */}
        <rect x={-96} y={-31} width={152} height={13} fill={ref(c, 'band')} />
        <rect x={-96} y={20} width={152} height={11} fill={ref(c, 'band')} />
        <g transform="translate(-92 -18)">
          <TubeText c={c} text={text} w={144} h={38} />
        </g>
        <rect x={-116} y={-31} width={206} height={62} fill={ref(c, 'cylV')} opacity={0.9} />
        {/* cap */}
        <rect x={90} y={-17} width={30} height={34} rx={4} fill={ref(c, 'bandH')} />
        {Array.from({ length: 5 }, (_, i) => (
          <line key={i} x1={96 + i * 5.2} y1={-15} x2={96 + i * 5.2} y2={15} stroke="#000000" strokeOpacity={0.18} strokeWidth={1.1} />
        ))}
        <rect x={90} y={-17} width={30} height={34} rx={4} fill={ref(c, 'cylV')} />
        {open ? (
          <path d="M 128 4 q 18 -26 36 -6 q 10 14 -6 18 q -14 4 -22 -4 q -6 -8 -8 -8 Z" fill="#ffffff" stroke={c.p.light} strokeWidth={2} />
        ) : null}
      </g>
    </g>
  );
}

function TubeText({ c, text, w, h }: { c: PackCtx; text: boolean; w: number; h: number }) {
  // Wordmark strip printed on the tube body; reuses the label renderer without the band.
  return (
    <g>
      <FrontLabelStrip c={c} text={text} w={w} h={h} />
    </g>
  );
}

function FrontLabelStrip({ c, text, w, h }: { c: PackCtx; text: boolean; w: number; h: number }) {
  if (!text) {
    return (
      <g>
        <rect x={w * 0.08} y={h * 0.2} width={w * 0.5} height={h * 0.22} rx={h * 0.11} fill="#1e293b" opacity={0.82} />
        <rect x={w * 0.08} y={h * 0.58} width={w * 0.28} height={h * 0.18} rx={h * 0.09} fill={c.p.deep} opacity={0.85} />
        {c.rx ? <rect x={w * 0.8} y={h * 0.25} width={w * 0.12} height={h * 0.45} rx={3} fill="#dc2626" opacity={0.85} /> : null}
      </g>
    );
  }
  const size = Math.min(h * 0.46, (w * 0.6) / (Math.max(1, c.wordmark.length) * 0.58));
  return (
    <g>
      <text x={w * 0.08} y={h * 0.48} fontSize={Math.max(size, h * 0.28)} fontWeight={800} fill="#1e293b" style={{ fontFamily: 'inherit' }}>
        {c.wordmark.length > 16 ? `${c.wordmark.slice(0, 15)}…` : c.wordmark}
      </text>
      <text x={w * 0.08} y={h * 0.86} fontSize={h * 0.3} fontWeight={800} fill={c.p.deep} style={{ fontFamily: 'inherit' }}>
        {c.strength}
      </text>
      {c.rx ? (
        <g>
          <rect x={w * 0.78} y={h * 0.2} width={w * 0.16} height={h * 0.5} rx={3} fill="#ffffff" stroke="#dc2626" strokeWidth={1.2} />
          <text x={w * 0.86} y={h * 0.58} fontSize={h * 0.34} fontWeight={800} fill="#dc2626" textAnchor="middle" style={{ fontFamily: 'inherit' }}>
            Rx
          </text>
        </g>
      ) : null}
    </g>
  );
}

// --- Inhaler -------------------------------------------------------------------------------------

export function InhalerItem({ c, text, open }: ItemProps) {
  return (
    <g data-pack-part="inhaler">
      <GroundShadow c={c} cx={20} cy={2} rx={84} ry={9} />
      {/* canister */}
      <rect x={-24} y={-196} width={48} height={74} rx={7} fill={ref(c, 'metal')} stroke="#94a3b8" strokeWidth={0.8} />
      <rect x={-24} y={-170} width={48} height={30} fill="#ffffff" />
      <rect x={-24} y={-170} width={48} height={9} fill={ref(c, 'band')} />
      <rect x={-16} y={-154} width={32} height={3.5} rx={1.7} fill="#cbd5e1" />
      <rect x={-16} y={-147} width={22} height={3.5} rx={1.7} fill="#cbd5e1" />
      <rect x={-24} y={-196} width={48} height={74} rx={7} fill={ref(c, 'cyl')} />
      {/* actuator */}
      <path
        d="M -38 -128 Q -38 -140 -26 -140 L 26 -140 Q 38 -140 38 -128 L 38 -58 L 92 -58 Q 102 -58 102 -48 L 102 -14 Q 102 -4 92 -4 L 20 -4 Q 0 0 -20 -4 Q -38 -8 -38 -24 Z"
        fill={ref(c, 'band')}
      />
      <path d="M -38 -128 Q -38 -140 -26 -140 L 26 -140 Q 38 -140 38 -128 L 38 -58 L 92 -58 Q 102 -58 102 -48 L 102 -14 Q 102 -4 92 -4 L 20 -4 Q 0 0 -20 -4 Q -38 -8 -38 -24 Z" fill={ref(c, 'cyl')} />
      <rect x={-30} y={-120} width={5} height={78} rx={2.5} fill="#ffffff" opacity={0.3} />
      {/* label window */}
      <g transform="translate(-30 -118)">
        <FrontLabel c={c} box={{ x: 0, y: 0, w: 60, h: 62 }} text={text} showForm={false} bandFraction={0.22} />
      </g>
      {/* mouthpiece */}
      <rect x={96} y={-52} width={14} height={42} rx={5} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={0.8} />
      <rect x={96} y={-52} width={14} height={42} rx={5} fill={ref(c, 'cylV')} />
    </g>
  );
}

// --- Sachets (powder) -----------------------------------------------------------------------------

function Sachet({ c, text, transform }: { c: PackCtx; text: boolean; transform: string }) {
  const w = 96;
  const h = 132;
  const t = 9;
  const path =
    `M ${-w / 2} ${-h + t}` +
    zigzag(-w / 2, w / 2, -h + t, -t * 0.7, 14) +
    ` L ${w / 2} ${-t} ` +
    zigzag(w / 2, -w / 2, -t, t * 0.7, 14) +
    ' Z';
  return (
    <g transform={transform} data-pack-part="sachet">
      <path d={path} fill={ref(c, 'foil')} stroke="#9aa8ba" strokeWidth={0.8} strokeLinejoin="round" />
      <rect x={-w / 2} y={-h + t + 8} width={w} height={h - 2 * t - 16} fill="#ffffff" />
      <g transform={`translate(${-w / 2} ${-h + t + 8})`}>
        <FrontLabel c={c} box={{ x: 0, y: 0, w, h: h - 2 * t - 16 }} text={text} showForm={false} bandFraction={0.17} />
      </g>
      <rect x={-w / 2} y={-h + t + 8} width={w} height={h - 2 * t - 16} fill={ref(c, 'cyl')} opacity={0.5} />
      {[0, 1, 2].map((i) => (
        <line key={i} x1={-w / 2 + 4} y1={-h + t + 2 + i * 2.4} x2={w / 2 - 4} y2={-h + t + 2 + i * 2.4} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={0.8} />
      ))}
    </g>
  );
}

export function SachetItem({ c, text }: ItemProps) {
  return (
    <g data-pack-part="sachets">
      <GroundShadow c={c} cx={0} cy={2} rx={100} ry={9} />
      <Sachet c={c} text={false} transform="translate(-32 0) rotate(-9)" />
      <Sachet c={c} text={text} transform="translate(30 -2) rotate(7)" />
    </g>
  );
}

// --- Spray ---------------------------------------------------------------------------------------------

export function SprayItem({ c, text, open }: ItemProps) {
  const id = (n: string) => `${c.uid}-${n}`;
  return (
    <g data-pack-part="spray">
      <GroundShadow c={c} cx={0} cy={2} rx={58} ry={9} />
      <path
        d="M -40 -16 Q -40 0 -26 0 L 26 0 Q 40 0 40 -16 L 40 -104 Q 40 -122 20 -128 L 14 -130 L -14 -130 L -20 -128 Q -40 -122 -40 -104 Z"
        fill={ref(c, 'glass')}
        stroke="#94a3b8"
        strokeWidth={1}
      />
      <clipPath id={id('sprayClip')}>
        <path d="M -40 -16 Q -40 0 -26 0 L 26 0 Q 40 0 40 -16 L 40 -104 Q 40 -122 20 -128 L -20 -128 Q -40 -122 -40 -104 Z" />
      </clipPath>
      <g clipPath={`url(#${id('sprayClip')})`}>
        <rect x={-40} y={-92} width={80} height={92} fill={c.p.light} opacity={0.8} />
        <rect x={-40} y={-130} width={80} height={130} fill={ref(c, 'cyl')} />
      </g>
      <g transform="translate(-40 -84)">
        <FrontLabel c={c} box={{ x: 0, y: 0, w: 80, h: 70 }} text={text} showForm={false} bandFraction={0.21} />
      </g>
      <rect x={-40} y={-84} width={80} height={70} fill={ref(c, 'cyl')} opacity={0.5} />
      {/* collar, pump and nozzle */}
      <rect x={-17} y={-150} width={34} height={22} rx={3} fill={ref(c, 'metal')} />
      <rect x={-10} y={-166} width={20} height={18} fill="#e2e8f0" />
      <path d="M -14 -192 L 14 -192 Q 18 -192 18 -188 L 18 -166 L -14 -166 Z" fill={ref(c, 'bandH')} />
      <rect x={14} y={-186} width={20} height={9} rx={3} fill={ref(c, 'bandH')} />
      <circle cx={34} cy={-181.5} r={2.2} fill="#0f172a" opacity={0.7} />
      {[
        [46, -184, 2.6],
        [54, -190, 2],
        [56, -178, 2.2],
        [64, -186, 1.7],
        [66, -174, 1.5],
        [72, -193, 1.4],
      ].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={c.p.light} opacity={open ? 0.95 : 0.8} />
      ))}
    </g>
  );
}

// --- Device (monitor-like handheld) ---------------------------------------------------------------------

export function DeviceItem({ c, text }: ItemProps) {
  return (
    <g data-pack-part="device">
      <GroundShadow c={c} cx={0} cy={2} rx={62} ry={9} />
      <rect x={-48} y={-168} width={96} height={166} rx={22} fill={ref(c, 'paper')} stroke="#c3ccd8" strokeWidth={1} />
      <rect x={-40} y={-160} width={80} height={80} rx={12} fill="#0f172a" />
      <rect x={-36} y={-156} width={72} height={72} rx={9} fill={c.p.deep} opacity={0.9} />
      <rect x={-36} y={-156} width={72} height={72} rx={9} fill="#ffffff" opacity={0.06} />
      {text ? (
        <text x={0} y={-112} textAnchor="middle" fontSize={26} fontWeight={800} fill="#ffffff" style={{ fontFamily: 'inherit' }}>
          {c.strength.slice(0, 6) || '--'}
        </text>
      ) : (
        <rect x={-22} y={-124} width={44} height={14} rx={7} fill="#ffffff" opacity={0.85} />
      )}
      <circle cx={0} cy={-44} r={19} fill={ref(c, 'band')} />
      <circle cx={0} cy={-44} r={19} fill={ref(c, 'cyl')} />
      <circle cx={-26} cy={-20} r={6} fill="#cbd5e1" />
      <circle cx={26} cy={-20} r={6} fill="#cbd5e1" />
      <rect x={-48} y={-168} width={96} height={166} rx={22} fill={ref(c, 'cyl')} opacity={0.5} />
    </g>
  );
}

// --- Generic fallback ----------------------------------------------------------------------------------

export function GenericItem({ c }: ItemProps) {
  return (
    <g data-pack-part="generic">
      <GroundShadow c={c} cx={0} cy={2} rx={66} ry={9} />
      <rect x={-52} y={-118} width={104} height={116} rx={16} fill={ref(c, 'band')} />
      <rect x={-52} y={-118} width={104} height={116} rx={16} fill={ref(c, 'cyl')} />
      <circle cx={0} cy={-60} r={32} fill="#ffffff" opacity={0.95} />
      <rect x={-8} y={-82} width={16} height={44} rx={3} fill={c.p.deep} />
      <rect x={-22} y={-68} width={44} height={16} rx={3} fill={c.p.deep} />
      <rect x={-52} y={-118} width={104} height={8} rx={4} fill="#ffffff" opacity={0.3} />
    </g>
  );
}
