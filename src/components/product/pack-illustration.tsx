import { useId, type ReactElement } from 'react';
import {
  getPackAriaLabel,
  getPackPalette,
  getPackShape,
  getWordmark,
  type PackDetail,
  type PackPaletteName,
  type PackShape,
  type PackView,
} from './pack-model';
import {
  BlisterStrip,
  Capsule,
  Carton,
  FONT_STACK,
  Glow,
  GroundShadow,
  PackDefs,
  Tablet,
  type PackCtx,
} from './pack-parts';
import {
  BottleItem,
  DeviceItem,
  GenericItem,
  InhalerItem,
  InjectionItem,
  SachetItem,
  SprayItem,
  TubeItem,
  type ItemProps,
} from './pack-items';

/**
 * Procedural, trademark-free pack artwork generated from product fields.
 *
 * - Pure SVG in a 400 x 400 viewBox: scales crisply to any size, no raster assets.
 * - Colour comes from a controlled palette keyed by a hash of the generic name.
 * - `detail` controls how much text is drawn; at thumbnail size labels collapse
 *   to neutral placeholder bars so no text is ever rendered below a legible size.
 */

export interface PackIllustrationProps {
  name: string;
  genericName?: string;
  strength?: string;
  /** DosageForm value ("tablet", "syrup", ...). Unknown values use the generic pack. */
  dosageForm: string;
  manufacturer?: string;
  isPrescriptionRequired?: boolean;
  /** front pack, open/close-up view, or back of pack */
  view?: PackView;
  detail?: PackDetail;
  /** Force a palette (otherwise derived from genericName) */
  palette?: PackPaletteName;
  /** Overrides the generated accessible name */
  label?: string;
  /** Hide from assistive tech (use when an adjacent control or text already names the image) */
  decorative?: boolean;
  className?: string;
}

interface Placement {
  /** x of the item origin (ground centre) */
  x: number;
  s: number;
  /** Local x of the item's visual centre (used to centre close-ups) */
  cx?: number;
}

const FRONT_ITEMS: Record<Exclude<PackShape, 'tablet' | 'capsule'>, Placement> = {
  bottle: { x: 292, s: 0.95 },
  dropper: { x: 292, s: 1.02 },
  injection: { x: 296, s: 0.92 },
  tube: { x: 290, s: 0.7 },
  inhaler: { x: 259, s: 0.92 },
  sachet: { x: 292, s: 0.95 },
  spray: { x: 285, s: 0.95 },
  device: { x: 292, s: 0.95 },
  generic: { x: 292, s: 1.1 },
};

const OPEN_ITEMS: Record<Exclude<PackShape, 'tablet' | 'capsule'>, Placement> = {
  bottle: { x: 200, s: 1.3, cx: 37 },
  dropper: { x: 200, s: 1.4, cx: 12 },
  injection: { x: 200, s: 1.55, cx: -8 },
  tube: { x: 200, s: 1.15, cx: 20 },
  inhaler: { x: 200, s: 1.35, cx: 36 },
  sachet: { x: 200, s: 1.65, cx: 0 },
  spray: { x: 200, s: 1.4, cx: 15 },
  device: { x: 200, s: 1.45, cx: 0 },
  generic: { x: 200, s: 1.9, cx: 0 },
};

function renderItem(shape: Exclude<PackShape, 'tablet' | 'capsule'>, props: ItemProps): ReactElement {
  switch (shape) {
    case 'bottle':
      return <BottleItem {...props} />;
    case 'dropper':
      return <BottleItem {...props} dropper />;
    case 'injection':
      return <InjectionItem {...props} />;
    case 'tube':
      return <TubeItem {...props} />;
    case 'inhaler':
      return <InhalerItem {...props} />;
    case 'sachet':
      return <SachetItem {...props} />;
    case 'spray':
      return <SprayItem {...props} />;
    case 'device':
      return <DeviceItem {...props} />;
    default:
      return <GenericItem {...props} />;
  }
}

function FrontView({ c, shape }: { c: PackCtx; shape: PackShape }) {
  const showText = c.detail !== 'minimal';
  const fullText = c.detail === 'full';
  return (
    <g data-pack-view="front">
      <Glow c={c} />
      <GroundShadow c={c} cx={150} cy={314} rx={140} ry={11} />
      <Carton c={c} x={34} y={100} w={160} h={212} d={48} rise={22} face="front" text={showText} showForm={fullText} />
      {shape === 'tablet' || shape === 'capsule' ? (
        <BlisterStrip c={c} kind={shape} transform="translate(186 236) rotate(-7)" />
      ) : (
        <g transform={`translate(${FRONT_ITEMS[shape].x} 324) scale(${FRONT_ITEMS[shape].s})`}>
          {renderItem(shape, { c, text: false, open: false })}
        </g>
      )}
    </g>
  );
}

function OpenView({ c, shape }: { c: PackCtx; shape: PackShape }) {
  const showText = c.detail !== 'minimal';
  if (shape === 'tablet' || shape === 'capsule') {
    return (
      <g data-pack-view="open">
        <Glow c={c} />
        <BlisterStrip c={c} kind={shape} cols={4} transform="translate(72 50) rotate(-5) scale(1.5)" />
        <BlisterStrip c={c} kind={shape} cols={4} transform="translate(60 196) rotate(3) scale(1.5)" />
        {shape === 'tablet' ? (
          <>
            <Tablet c={c} cx={48} cy={358} r={13} />
            <Tablet c={c} cx={84} cy={366} r={13} />
          </>
        ) : (
          <>
            <Capsule c={c} cx={52} cy={360} len={34} thick={15} angle={-25} />
            <Capsule c={c} cx={92} cy={368} len={34} thick={15} angle={15} />
          </>
        )}
      </g>
    );
  }
  const place = OPEN_ITEMS[shape];
  const tx = place.x - (place.cx ?? 0) * place.s;
  return (
    <g data-pack-view="open">
      <Glow c={c} />
      <g transform={`translate(${tx} 334) scale(${place.s})`}>{renderItem(shape, { c, text: showText, open: true })}</g>
    </g>
  );
}

function SideView({ c }: { c: PackCtx }) {
  const showText = c.detail !== 'minimal';
  return (
    <g data-pack-view="side">
      <Glow c={c} />
      <GroundShadow c={c} cx={196} cy={328} rx={150} ry={12} />
      <Carton c={c} x={66} y={66} w={216} h={262} d={58} rise={26} face="back" text={showText} showForm={false} />
    </g>
  );
}

export function PackIllustration({
  name,
  genericName,
  strength = '',
  dosageForm,
  manufacturer = '',
  isPrescriptionRequired = false,
  view = 'front',
  detail = 'standard',
  palette,
  label,
  decorative = false,
  className,
}: PackIllustrationProps) {
  const uid = `pn${useId().replace(/[^a-zA-Z0-9]/g, '')}-${view}`;
  const shape = getPackShape(dosageForm);
  const form = (dosageForm ?? '').trim();
  const ctx: PackCtx = {
    uid,
    p: getPackPalette(genericName || name, palette),
    wordmark: getWordmark(name, strength),
    strength: strength.trim(),
    formLabel: form.toLowerCase() === 'other' ? '' : form,
    genericName: (genericName ?? '').trim(),
    manufacturer: manufacturer.trim(),
    rx: isPrescriptionRequired,
    detail,
  };

  return (
    <svg
      viewBox="0 0 400 400"
      {...(decorative
        ? { 'aria-hidden': true }
        : { role: 'img', 'aria-label': label ?? getPackAriaLabel({ name, strength, dosageForm }, view) })}
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      data-pack-shape={shape}
      data-pack-palette={ctx.p.name}
      data-pack-detail={detail}
      style={{ fontFamily: FONT_STACK }}
    >
      <PackDefs c={ctx} />
      {view === 'open' ? <OpenView c={ctx} shape={shape} /> : null}
      {view === 'side' ? <SideView c={ctx} /> : null}
      {view === 'front' ? <FrontView c={ctx} shape={shape} /> : null}
    </svg>
  );
}
