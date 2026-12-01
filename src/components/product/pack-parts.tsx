import type { ReactNode } from 'react';
import {
  fitText,
  getBarcodeBars,
  type PackDetail,
  type PackPalette,
} from './pack-model';

/**
 * Building blocks for PackIllustration. All plain functions at module level
 * (never created during render). Coordinates are SVG user units in a
 * 400 x 400 viewBox.
 */

export interface PackCtx {
  /** Unique id prefix so gradients never collide between several SVGs on a page */
  uid: string;
  p: PackPalette;
  wordmark: string;
  strength: string;
  formLabel: string;
  genericName: string;
  manufacturer: string;
  rx: boolean;
  detail: PackDetail;
}

export const FONT_STACK =
  "var(--font-geist-sans, system-ui), ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const INK = '#1e293b';
const MUTED = '#64748b';
const RX_RED = '#dc2626';

export function ref(c: PackCtx, id: string): string {
  return `url(#${c.uid}-${id})`;
}

// --- Shared <defs> -------------------------------------------------------------

export function PackDefs({ c }: { c: PackCtx }) {
  const id = (n: string) => `${c.uid}-${n}`;
  return (
    <defs>
      <linearGradient id={id('band')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={c.p.base} />
        <stop offset="1" stopColor={c.p.deep} />
      </linearGradient>
      <linearGradient id={id('bandH')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={c.p.deep} />
        <stop offset="0.45" stopColor={c.p.base} />
        <stop offset="1" stopColor={c.p.deep} />
      </linearGradient>
      <linearGradient id={id('paper')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#e9eef4" />
      </linearGradient>
      <linearGradient id={id('top')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#dde4ec" />
      </linearGradient>
      <linearGradient id={id('side')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#d3dbe5" />
        <stop offset="1" stopColor="#aeb9c7" />
      </linearGradient>
      <linearGradient id={id('faceShade')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#0f172a" stopOpacity="0" />
        <stop offset="0.7" stopColor="#0f172a" stopOpacity="0" />
        <stop offset="1" stopColor="#0f172a" stopOpacity="0.1" />
      </linearGradient>
      <linearGradient id={id('foil')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f8fafc" />
        <stop offset="0.35" stopColor="#cbd5e1" />
        <stop offset="0.6" stopColor="#f1f5f9" />
        <stop offset="1" stopColor="#94a3b8" />
      </linearGradient>
      <linearGradient id={id('amber')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#6b2a0a" />
        <stop offset="0.18" stopColor="#b45309" />
        <stop offset="0.5" stopColor="#d97706" />
        <stop offset="0.82" stopColor="#a44a08" />
        <stop offset="1" stopColor="#5c2208" />
      </linearGradient>
      <linearGradient id={id('glass')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
        <stop offset="0.25" stopColor="#e2e8f0" stopOpacity="0.35" />
        <stop offset="0.7" stopColor="#f8fafc" stopOpacity="0.25" />
        <stop offset="1" stopColor="#94a3b8" stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id={id('cyl')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#0f172a" stopOpacity="0.2" />
        <stop offset="0.28" stopColor="#ffffff" stopOpacity="0.28" />
        <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#0f172a" stopOpacity="0.28" />
      </linearGradient>
      <linearGradient id={id('cylV')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0f172a" stopOpacity="0.2" />
        <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.35" />
        <stop offset="0.6" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#0f172a" stopOpacity="0.25" />
      </linearGradient>
      <linearGradient id={id('rubber')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#0f172a" />
        <stop offset="0.35" stopColor="#475569" />
        <stop offset="1" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id={id('metal')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#94a3b8" />
        <stop offset="0.35" stopColor="#f8fafc" />
        <stop offset="1" stopColor="#8b9bb0" />
      </linearGradient>
      <radialGradient id={id('pill')} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.7" stopColor="#eef2f6" />
        <stop offset="1" stopColor="#c8d1dc" />
      </radialGradient>
      <radialGradient id={id('glow')} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={c.p.light} stopOpacity="0.9" />
        <stop offset="1" stopColor={c.p.light} stopOpacity="0" />
      </radialGradient>
      <filter id={id('blur')} x="-30%" y="-300%" width="160%" height="700%">
        <feGaussianBlur stdDeviation="5" />
      </filter>
    </defs>
  );
}

// --- Backdrop and shadows ---------------------------------------------------------

/** Soft coloured glow behind the pack. Fades in dark mode via --pn-glow. */
export function Glow({ c, cx = 200, cy = 190, rx = 190, ry = 170 }: { c: PackCtx; cx?: number; cy?: number; rx?: number; ry?: number }) {
  return (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx}
      ry={ry}
      fill={ref(c, 'glow')}
      style={{ opacity: 'var(--pn-glow, 0.8)' }}
    />
  );
}

/** Blurred ground shadow. Colour comes from --pn-shadow so dark mode can deepen it. */
export function GroundShadow({ c, cx, cy, rx, ry = 10 }: { c: PackCtx; cx: number; cy: number; rx: number; ry?: number }) {
  return (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx}
      ry={ry}
      filter={`url(#${c.uid}-blur)`}
      style={{ fill: 'var(--pn-shadow, rgba(15, 23, 42, 0.28))' }}
    />
  );
}

// --- Text primitives -------------------------------------------------------------------

function Txt({
  x,
  y,
  size,
  weight = 700,
  fill = INK,
  anchor = 'middle',
  spacing,
  children,
}: {
  x: number;
  y: number;
  size: number;
  weight?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  spacing?: number;
  children: ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight={weight}
      fill={fill}
      textAnchor={anchor}
      letterSpacing={spacing}
      style={{ fontFamily: FONT_STACK }}
    >
      {children}
    </text>
  );
}

function Bar({ x, y, w, h, fill = '#cbd5e1', opacity = 1 }: { x: number; y: number; w: number; h: number; fill?: string; opacity?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} opacity={opacity} />;
}

/** The small "Rx" tag. Text is drawn only when there is room for it to stay legible. */
export function RxTag({ x, y, w, h, text }: { x: number; y: number; w: number; h: number; text: boolean }) {
  return (
    <g data-pack-part="rx">
      <rect x={x} y={y} width={w} height={h} rx={h * 0.28} fill="#ffffff" stroke={RX_RED} strokeWidth={Math.max(1, h * 0.06)} />
      {text ? (
        <Txt x={x + w / 2} y={y + h * 0.72} size={h * 0.66} weight={800} fill={RX_RED}>
          Rx
        </Txt>
      ) : (
        <rect x={x + w * 0.28} y={y + h * 0.3} width={w * 0.44} height={h * 0.4} rx={h * 0.1} fill={RX_RED} opacity={0.85} />
      )}
    </g>
  );
}

// --- Labels ------------------------------------------------------------------------------

interface LabelBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Front label: coloured band, generic wordmark (name), strength, Rx tag and,
 * when allowed, the dosage form. With `text` false every text line is replaced
 * by a neutral placeholder bar, so the shape stays readable at thumbnail size.
 */
export function FrontLabel({
  c,
  box,
  text,
  showForm,
  bandFraction = 0.19,
}: {
  c: PackCtx;
  box: LabelBox;
  text: boolean;
  showForm: boolean;
  bandFraction?: number;
}) {
  const { x, y, w, h } = box;
  const bandH = h * bandFraction;
  const cx = x + w / 2;
  const name = fitText(c.wordmark, w * 0.84, { maxFontSize: h * 0.16, minFontSize: h * 0.08, maxLines: 3, maxHeight: h * 0.34 });
  const nameLine = name.fontSize * 1.12;
  const nameTop = y + h * 0.27;
  const nameRegionH = h * 0.34;
  const nameBlockH = nameLine * name.lines.length;
  const nameFirstBaseline = nameTop + (nameRegionH - nameBlockH) / 2 + name.fontSize * 0.82;
  const strength = fitText(c.strength, w * 0.7, { maxFontSize: h * 0.12, minFontSize: h * 0.085, maxLines: 1 });
  const rxW = Math.min(w * 0.26, bandH * 1.5);
  const rxH = bandH * 0.62;

  return (
    <g data-pack-part="label">
      <rect x={x} y={y} width={w} height={h} fill={ref(c, 'paper')} />
      <rect x={x} y={y} width={w} height={bandH} fill={ref(c, 'band')} />
      <rect x={x} y={y + bandH} width={w} height={Math.max(1, h * 0.012)} fill="#ffffff" opacity={0.55} />
      {c.rx ? (
        <RxTag x={x + w - rxW - w * 0.05} y={y + (bandH - rxH) / 2} w={rxW} h={rxH} text={text} />
      ) : null}
      {text ? (
        <>
          {showForm ? (
            <Txt x={x + w * 0.06} y={y + bandH * 0.62} size={bandH * 0.34} weight={700} fill="#ffffff" anchor="start" spacing={bandH * 0.02}>
              {c.formLabel.toUpperCase()}
            </Txt>
          ) : null}
          {name.lines.map((line, i) => (
            <Txt key={i} x={cx} y={nameFirstBaseline + i * nameLine} size={name.fontSize} weight={800} fill={INK}>
              {line}
            </Txt>
          ))}
          {c.strength ? (
            <Txt x={cx} y={y + h * 0.745} size={strength.fontSize} weight={800} fill={c.p.deep}>
              {strength.lines[0]}
            </Txt>
          ) : null}
        </>
      ) : (
        <>
          <Bar x={cx - w * 0.3} y={nameTop + nameRegionH * 0.28} w={w * 0.6} h={h * 0.07} fill={INK} opacity={0.82} />
          <Bar x={cx - w * 0.2} y={nameTop + nameRegionH * 0.28 + h * 0.1} w={w * 0.4} h={h * 0.055} fill={INK} opacity={0.5} />
          {c.strength ? <Bar x={cx - w * 0.17} y={y + h * 0.68} w={w * 0.34} h={h * 0.065} fill={c.p.deep} opacity={0.9} /> : null}
        </>
      )}
      <rect x={x + w * 0.12} y={y + h * 0.8} width={w * 0.76} height={Math.max(0.8, h * 0.008)} fill={c.p.light} />
      <Bar x={cx - w * 0.3} y={y + h * 0.845} w={w * 0.6} h={h * 0.026} opacity={0.9} />
      <Bar x={cx - w * 0.22} y={y + h * 0.895} w={w * 0.44} h={h * 0.026} opacity={0.7} />
    </g>
  );
}

/**
 * Back label: generic name, "Manufactured by <manufacturer>" in neutral text,
 * fine print placeholder bars and a decorative (meaningless) barcode.
 */
export function BackLabel({ c, box, text }: { c: PackCtx; box: LabelBox; text: boolean }) {
  const { x, y, w, h } = box;
  const pad = w * 0.09;
  const innerW = w - pad * 2;
  const generic = fitText(c.genericName || c.wordmark, innerW, { maxFontSize: h * 0.085, minFontSize: h * 0.055 });
  const maker = fitText(c.manufacturer, innerW, { maxFontSize: h * 0.05, minFontSize: h * 0.04 });
  const bars = getBarcodeBars(`${c.genericName}|${c.strength}|${c.manufacturer}`, 34);
  const barsTotal = bars.length ? bars[bars.length - 1].x + bars[bars.length - 1].w : 1;
  const barcodeW = w * 0.52;
  const unit = barcodeW / barsTotal;
  const bcY = y + h * 0.82;
  const bcH = h * 0.12;
  const cap = h * 0.034;

  return (
    <g data-pack-part="back-label">
      <rect x={x} y={y} width={w} height={h * 0.07} fill={ref(c, 'band')} />
      <rect x={x} y={y + h * 0.93} width={w} height={h * 0.07} fill={ref(c, 'band')} />
      {text ? (
        <>
          <Txt x={x + pad} y={y + h * 0.15} size={cap} weight={600} fill={MUTED} anchor="start" spacing={cap * 0.1}>
            GENERIC NAME
          </Txt>
          {generic.lines.map((line, i) => (
            <Txt key={i} x={x + pad} y={y + h * 0.15 + cap * 1.1 + generic.fontSize * (0.85 + i * 1.12)} size={generic.fontSize} weight={800} fill={INK} anchor="start">
              {line}
            </Txt>
          ))}
          <Txt x={x + pad} y={y + h * 0.4} size={h * 0.052} weight={600} fill={c.p.deep} anchor="start">
            {[c.strength, c.formLabel].filter(Boolean).join(' · ')}
          </Txt>
          <Txt x={x + pad} y={y + h * 0.5} size={cap} weight={600} fill={MUTED} anchor="start">
            Manufactured by
          </Txt>
          {maker.lines.map((line, i) => (
            <Txt key={i} x={x + pad} y={y + h * 0.5 + h * 0.012 + maker.fontSize * (1.05 + i * 1.15)} size={maker.fontSize} weight={600} fill="#475569" anchor="start">
              {line}
            </Txt>
          ))}
        </>
      ) : (
        <>
          <Bar x={x + pad} y={y + h * 0.15} w={innerW * 0.3} h={h * 0.03} opacity={0.8} />
          <Bar x={x + pad} y={y + h * 0.21} w={innerW * 0.75} h={h * 0.06} fill={INK} opacity={0.82} />
          <Bar x={x + pad} y={y + h * 0.36} w={innerW * 0.4} h={h * 0.04} fill={c.p.deep} opacity={0.85} />
          <Bar x={x + pad} y={y + h * 0.48} w={innerW * 0.34} h={h * 0.03} opacity={0.8} />
          <Bar x={x + pad} y={y + h * 0.54} w={innerW * 0.6} h={h * 0.035} fill="#475569" opacity={0.7} />
        </>
      )}
      {[0.64, 0.69, 0.74].map((f, i) => (
        <Bar key={f} x={x + pad} y={y + h * f} w={innerW * (i === 2 ? 0.55 : 0.95)} h={h * 0.018} opacity={0.75} />
      ))}
      {c.rx ? <RxTag x={x + w - pad - w * 0.2} y={y + h * 0.82} w={w * 0.2} h={h * 0.1} text={text} /> : null}
      <g transform={`translate(${x + pad} ${bcY})`}>
        <rect x={-w * 0.015} y={-h * 0.012} width={barcodeW + w * 0.03} height={bcH + h * 0.024} fill="#ffffff" />
        {bars.map((b, i) => (
          <rect key={i} x={b.x * unit} y={0} width={b.w * unit} height={bcH} fill="#0f172a" />
        ))}
      </g>
    </g>
  );
}

// --- Carton ------------------------------------------------------------------------------

export type CartonFace = 'front' | 'back' | 'plain';

/**
 * Carton box in 3/4 perspective: front face, shaded right side and a lit lid.
 * `d` is the visual depth, `rise` how far the receding edge climbs.
 */
export function Carton({
  c,
  x,
  y,
  w,
  h,
  d,
  rise,
  face,
  text,
  showForm,
}: {
  c: PackCtx;
  x: number;
  y: number;
  w: number;
  h: number;
  d: number;
  rise: number;
  face: CartonFace;
  text: boolean;
  showForm: boolean;
}) {
  const k = rise / d;
  return (
    <g data-pack-part="carton">
      {/* lid */}
      <polygon
        points={`${x},${y} ${x + d},${y - rise} ${x + w + d},${y - rise} ${x + w},${y}`}
        fill={ref(c, 'top')}
        stroke="#c3ccd8"
        strokeWidth={0.8}
        strokeLinejoin="round"
      />
      {/* right side: unit rect skewed into place */}
      <g transform={`matrix(1 ${-k} 0 1 ${x + w} ${y})`}>
        <rect x={0} y={0} width={d} height={h} fill={ref(c, 'side')} stroke="#b4bfcd" strokeWidth={0.8} />
        <rect x={d * 0.22} y={0} width={d * 0.2} height={h} fill={c.p.base} opacity={0.9} />
        <rect x={d * 0.22} y={0} width={d * 0.2} height={h} fill={ref(c, 'band')} opacity={0.35} />
        <rect x={0} y={h * 0.06} width={d} height={Math.max(0.8, h * 0.006)} fill="#ffffff" opacity={0.35} />
      </g>
      {/* front */}
      <rect x={x} y={y} width={w} height={h} fill={ref(c, 'paper')} stroke="#c3ccd8" strokeWidth={0.8} />
      {face === 'front' ? <FrontLabel c={c} box={{ x, y, w, h }} text={text} showForm={showForm} /> : null}
      {face === 'back' ? <BackLabel c={c} box={{ x, y, w, h }} text={text} /> : null}
      {face === 'plain' ? (
        <>
          <rect x={x} y={y} width={w} height={h * 0.19} fill={ref(c, 'band')} />
          <rect x={x} y={y + h * 0.9} width={w} height={h * 0.1} fill={ref(c, 'band')} />
        </>
      ) : null}
      <rect x={x} y={y} width={w} height={h} fill={ref(c, 'faceShade')} />
      <line x1={x + 0.5} y1={y + 0.5} x2={x + w} y2={y + 0.5} stroke="#ffffff" strokeWidth={1.2} opacity={0.9} />
    </g>
  );
}

// --- Pills and blister -------------------------------------------------------------------

export function Tablet({ c, cx, cy, r }: { c: PackCtx; cx: number; cy: number; r: number }) {
  return (
    <g>
      <ellipse cx={cx + r * 0.12} cy={cy + r * 0.2} rx={r} ry={r * 0.96} fill="#0f172a" opacity={0.18} />
      <circle cx={cx} cy={cy} r={r} fill={ref(c, 'pill')} stroke="#c0cad6" strokeWidth={Math.max(0.5, r * 0.05)} />
      <line x1={cx - r * 0.62} y1={cy} x2={cx + r * 0.62} y2={cy} stroke="#b7c2cf" strokeWidth={Math.max(0.6, r * 0.07)} strokeLinecap="round" />
      <ellipse cx={cx - r * 0.35} cy={cy - r * 0.45} rx={r * 0.3} ry={r * 0.16} fill="#ffffff" opacity={0.85} transform={`rotate(-30 ${cx - r * 0.35} ${cy - r * 0.45})`} />
    </g>
  );
}

export function Capsule({ c, cx, cy, len, thick, angle = 0 }: { c: PackCtx; cx: number; cy: number; len: number; thick: number; angle?: number }) {
  const r = thick / 2;
  const half = len / 2;
  return (
    <g transform={`rotate(${angle} ${cx} ${cy})`}>
      <rect x={cx - half + 1} y={cy - r + 2} width={len} height={thick} rx={r} fill="#0f172a" opacity={0.18} />
      <path d={`M ${cx} ${cy - r} H ${cx - half + r} A ${r} ${r} 0 0 0 ${cx - half + r} ${cy + r} H ${cx} Z`} fill={c.p.base} />
      <path d={`M ${cx} ${cy - r} H ${cx + half - r} A ${r} ${r} 0 0 1 ${cx + half - r} ${cy + r} H ${cx} Z`} fill="#f8fafc" />
      <rect x={cx - half} y={cy - r} width={len} height={thick} rx={r} fill={ref(c, 'cylV')} />
      <rect x={cx - 0.6} y={cy - r} width={1.2} height={thick} fill="#0f172a" opacity={0.2} />
    </g>
  );
}

/** Foil blister strip, 170 x 92 in local units, origin top-left. */
export function BlisterStrip({
  c,
  kind,
  transform,
  cols = 4,
}: {
  c: PackCtx;
  kind: 'tablet' | 'capsule';
  transform?: string;
  cols?: number;
}) {
  const W = 170;
  const H = 92;
  const cellX = (i: number) => 26 + i * ((W - 52) / (cols - 1));
  const cellY = [27, 66];
  return (
    <g transform={transform} data-pack-part="blister">
      <rect x={3} y={6} width={W} height={H} rx={9} fill="#0f172a" opacity={0.2} filter={`url(#${c.uid}-blur)`} />
      <rect x={0} y={0} width={W} height={H} rx={9} fill={ref(c, 'foil')} stroke="#9aa8ba" strokeWidth={1} />
      <rect x={4} y={4} width={W - 8} height={H - 8} rx={6} fill="none" stroke="#ffffff" strokeWidth={1} opacity={0.8} />
      {/* printed band along the bottom edge */}
      <rect x={4} y={H - 11} width={W - 8} height={5} rx={2.5} fill={c.p.base} opacity={0.75} />
      {cellY.map((cy) =>
        Array.from({ length: cols }, (_, i) => {
          const cx = cellX(i);
          return (
            <g key={`${cy}-${i}`}>
              <ellipse cx={cx + 1.5} cy={cy + 3} rx={16} ry={15} fill="#0f172a" opacity={0.16} />
              {kind === 'tablet' ? (
                <Tablet c={c} cx={cx} cy={cy} r={11.5} />
              ) : (
                <Capsule c={c} cx={cx} cy={cy} len={27} thick={12.5} angle={i % 2 === 0 ? -20 : 20} />
              )}
              {/* blister dome */}
              <ellipse cx={cx} cy={cy} rx={15} ry={14.5} fill="#ffffff" opacity={0.18} stroke="#ffffff" strokeOpacity={0.9} strokeWidth={1.2} />
              <path d={`M ${cx - 9} ${cy - 8} Q ${cx - 3} ${cy - 13} ${cx + 5} ${cy - 11}`} stroke="#ffffff" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.9} />
            </g>
          );
        }),
      )}
    </g>
  );
}
