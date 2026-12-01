import {
  FRONT_ITEMS,
  OPEN_ITEMS,
  type ItemShape,
  type PackPalette,
  type PackShape,
  type PackView,
} from './pack-model';
import { RxTag } from './pack-parts';

/**
 * Reduced drawing used at `minimal` detail (64px thumbnails). Flat fills only:
 * no <defs>, gradients, clip paths, blur, glow, highlights, fine print or
 * barcode, and no text. It keeps the same composition and data-pack-part hooks
 * as the full drawing so the silhouette stays recognisable. A test pins its
 * size to a fraction of the full markup.
 */

const INK = '#1e293b';
const PAPER = '#ffffff';
const PAPER_TOP = '#eef2f6';
const PAPER_SIDE = '#c9d3df';
const EDGE = '#c3ccd8';
const FOIL = '#cbd5e1';
const GLASS = '#e2e8f0';
const AMBER = '#b45309';
const SHADOW = 'var(--pn-shadow, rgba(15, 23, 42, 0.28))';

interface MinimalProps {
  p: PackPalette;
  rx: boolean;
  hasStrength: boolean;
}

function Shadow({ cx, cy, rx }: { cx: number; cy: number; rx: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={10} style={{ fill: SHADOW }} />;
}

/** Flat 3/4 carton: lid, side and front rectangle. */
function Box({ x, y, w, h, d, rise, children }: { x: number; y: number; w: number; h: number; d: number; rise: number; children: React.ReactNode }) {
  return (
    <g data-pack-part="carton">
      <polygon points={`${x},${y} ${x + d},${y - rise} ${x + w + d},${y - rise} ${x + w},${y}`} fill={PAPER_TOP} />
      <polygon points={`${x + w},${y} ${x + w + d},${y - rise} ${x + w + d},${y + h - rise} ${x + w},${y + h}`} fill={PAPER_SIDE} />
      <rect x={x} y={y} width={w} height={h} fill={PAPER} stroke={EDGE} />
      {children}
    </g>
  );
}

/** Label: coloured band, two name bars, an optional strength bar and the Rx tag. */
function Label({ x, y, w, h, band = 0.2, p, rx, hasStrength }: MinimalProps & { x: number; y: number; w: number; h: number; band?: number }) {
  const bandH = h * band;
  const cx = x + w / 2;
  const rxH = bandH * 0.62;
  const rxW = Math.min(w * 0.26, bandH * 1.5);
  return (
    <g data-pack-part="label">
      <rect x={x} y={y} width={w} height={bandH} fill={p.base} />
      {rx ? <RxTag x={x + w - rxW - w * 0.05} y={y + (bandH - rxH) / 2} w={rxW} h={rxH} text={false} /> : null}
      <rect x={cx - w * 0.3} y={y + h * 0.36} width={w * 0.6} height={h * 0.07} rx={h * 0.035} fill={INK} opacity={0.8} />
      <rect x={cx - w * 0.2} y={y + h * 0.48} width={w * 0.4} height={h * 0.055} rx={h * 0.03} fill={INK} opacity={0.5} />
      {hasStrength ? <rect x={cx - w * 0.17} y={y + h * 0.68} width={w * 0.34} height={h * 0.065} rx={h * 0.03} fill={p.deep} /> : null}
    </g>
  );
}

function FrontCarton(props: MinimalProps) {
  return (
    <Box x={34} y={100} w={160} h={212} d={48} rise={22}>
      <Label {...props} x={34} y={100} w={160} h={212} />
    </Box>
  );
}

function BackCarton({ p, rx }: MinimalProps) {
  return (
    <Box x={66} y={66} w={216} h={262} d={58} rise={26}>
      <rect x={66} y={66} width={216} height={18} fill={p.base} />
      <rect x={66} y={310} width={216} height={18} fill={p.base} />
      <rect x={96} y={120} width={110} height={16} rx={8} fill={INK} opacity={0.8} />
      <rect x={96} y={170} width={150} height={10} rx={5} fill={FOIL} />
      <rect x={96} y={196} width={120} height={10} rx={5} fill={FOIL} />
      {rx ? <RxTag x={214} y={262} w={44} h={28} text={false} /> : null}
    </Box>
  );
}

function Blister({ p, kind, cols, transform }: { p: PackPalette; kind: 'tablet' | 'capsule'; cols: number; transform: string }) {
  const cellX = (i: number) => 26 + (i * 118) / (cols - 1);
  return (
    <g data-pack-part="blister" transform={transform}>
      <rect width={170} height={92} rx={9} fill={FOIL} stroke="#9aa8ba" />
      {[27, 66].map((cy) =>
        Array.from({ length: cols }, (_, i) =>
          kind === 'tablet' ? (
            <circle key={`${cy}-${i}`} cx={cellX(i)} cy={cy} r={11.5} fill={PAPER} stroke="#b7c2cf" />
          ) : (
            <ellipse key={`${cy}-${i}`} cx={cellX(i)} cy={cy} rx={13} ry={6.5} fill={i % 2 === 0 ? p.base : PAPER} stroke={p.deep} />
          ),
        ),
      )}
    </g>
  );
}

/** Items in local units: ground contact at (0, 0), growing upwards. Flat, few primitives each. */
function Item({ shape, p, rx, hasStrength }: MinimalProps & { shape: ItemShape }) {
  switch (shape) {
    case 'bottle':
    case 'dropper': {
      const dropper = shape === 'dropper';
      const half = dropper ? 42 : 52;
      const top = dropper ? -112 : -150;
      return (
        <g data-pack-part="bottle">
          <rect x={-half} y={top} width={half * 2} height={-top} rx={14} fill={AMBER} />
          <rect x={dropper ? -15 : -24} y={top - (dropper ? 14 : 26)} width={dropper ? 30 : 48} height={dropper ? 16 : 28} fill={AMBER} />
          {dropper ? (
            <rect x={-11} y={top - 66} width={22} height={52} rx={11} fill="#334155" />
          ) : (
            <rect x={-29} y={top - 54} width={58} height={34} rx={7} fill={p.base} />
          )}
          <Label p={p} rx={rx} hasStrength={hasStrength} x={-half} y={dropper ? -90 : -122} w={half * 2} h={dropper ? 66 : 92} band={0.2} />
        </g>
      );
    }
    case 'injection':
      return (
        <g data-pack-part="injection">
          <rect x={-65} y={-118} width={62} height={118} rx={8} fill={GLASS} stroke="#94a3b8" />
          <rect x={-57} y={-146} width={46} height={30} rx={5} fill={p.base} />
          <rect x={-65} y={-100} width={62} height={46} fill={PAPER} />
          <rect x={-65} y={-100} width={62} height={12} fill={p.base} />
          <rect x={45} y={-146} width={34} height={146} rx={14} fill={p.light} stroke="#94a3b8" />
          <rect x={-70} y={-20} width={120} height={16} rx={4} fill={GLASS} stroke="#94a3b8" />
        </g>
      );
    case 'tube':
      return (
        <g data-pack-part="tube" transform="translate(0 -62) rotate(-28)">
          <rect x={-116} y={-31} width={206} height={62} rx={6} fill={PAPER} stroke={EDGE} />
          <rect x={-96} y={-31} width={152} height={13} fill={p.base} />
          <rect x={-96} y={20} width={152} height={11} fill={p.base} />
          <rect x={90} y={-17} width={30} height={34} rx={4} fill={p.deep} />
        </g>
      );
    case 'inhaler':
      return (
        <g data-pack-part="inhaler">
          <rect x={-24} y={-196} width={48} height={74} rx={7} fill={FOIL} />
          <rect x={-24} y={-170} width={48} height={30} fill={PAPER} />
          <rect x={-38} y={-140} width={76} height={136} rx={14} fill={p.base} />
          <rect x={20} y={-58} width={82} height={54} rx={10} fill={p.base} />
          <rect x={96} y={-52} width={14} height={42} rx={5} fill={GLASS} />
          <rect x={-30} y={-118} width={60} height={62} fill={PAPER} />
        </g>
      );
    case 'sachet':
      return (
        <g data-pack-part="sachets">
          <rect x={-80} y={-132} width={96} height={132} rx={4} fill={FOIL} transform="rotate(-9 -32 0)" />
          <rect x={-18} y={-134} width={96} height={132} rx={4} fill={PAPER} stroke={FOIL} transform="rotate(7 30 -2)" />
          <rect x={-8} y={-110} width={76} height={24} fill={p.base} transform="rotate(7 30 -2)" />
        </g>
      );
    case 'spray':
      return (
        <g data-pack-part="spray">
          <rect x={-40} y={-130} width={80} height={130} rx={18} fill={GLASS} stroke="#94a3b8" />
          <rect x={-40} y={-92} width={80} height={80} fill={p.light} />
          <rect x={-40} y={-84} width={80} height={70} fill={PAPER} opacity={0.9} />
          <rect x={-40} y={-84} width={80} height={15} fill={p.base} />
          <rect x={-17} y={-150} width={34} height={22} rx={3} fill={FOIL} />
          <rect x={-14} y={-192} width={34} height={44} rx={4} fill={p.deep} />
        </g>
      );
    case 'device':
      return (
        <g data-pack-part="device">
          <rect x={-48} y={-168} width={96} height={166} rx={22} fill={PAPER} stroke={EDGE} />
          <rect x={-40} y={-160} width={80} height={80} rx={12} fill={p.deep} />
          <circle cx={0} cy={-44} r={19} fill={p.base} />
        </g>
      );
    default:
      return (
        <g data-pack-part="generic">
          <rect x={-52} y={-118} width={104} height={116} rx={16} fill={p.base} />
          <circle cx={0} cy={-60} r={32} fill={PAPER} />
          <rect x={-8} y={-82} width={16} height={44} rx={3} fill={p.deep} />
          <rect x={-22} y={-68} width={44} height={16} rx={3} fill={p.deep} />
        </g>
      );
  }
}

function isBlister(shape: PackShape): shape is 'tablet' | 'capsule' {
  return shape === 'tablet' || shape === 'capsule';
}

const SHADOW_RX: Record<ItemShape, number> = {
  bottle: 66,
  dropper: 56,
  injection: 112,
  tube: 104,
  inhaler: 84,
  sachet: 100,
  spray: 58,
  device: 62,
  generic: 66,
};

export function MinimalPack({ shape, view, p, rx, hasStrength }: MinimalProps & { shape: PackShape; view: PackView }) {
  const props = { p, rx, hasStrength };

  if (view === 'side') {
    return (
      <g data-pack-view="side">
        <Shadow cx={196} cy={328} rx={150} />
        <BackCarton {...props} />
      </g>
    );
  }

  if (view === 'open') {
    if (isBlister(shape)) {
      return (
        <g data-pack-view="open">
          <Blister p={p} kind={shape} cols={4} transform="translate(72 50) rotate(-5) scale(1.5)" />
          <Blister p={p} kind={shape} cols={4} transform="translate(60 196) rotate(3) scale(1.5)" />
        </g>
      );
    }
    const place = OPEN_ITEMS[shape];
    return (
      <g data-pack-view="open">
        <g transform={`translate(${place.x} 334) scale(${place.s})`}>
          <Item shape={shape} {...props} />
        </g>
      </g>
    );
  }

  return (
    <g data-pack-view="front">
      <Shadow cx={150} cy={314} rx={140} />
      <FrontCarton {...props} />
      {isBlister(shape) ? (
        <Blister p={p} kind={shape} cols={4} transform="translate(186 236) rotate(-7)" />
      ) : (
        <g transform={`translate(${FRONT_ITEMS[shape].x} 324) scale(${FRONT_ITEMS[shape].s})`}>
          <Shadow cx={0} cy={2} rx={SHADOW_RX[shape]} />
          <Item shape={shape} {...props} />
        </g>
      )}
    </g>
  );
}
