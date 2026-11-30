// SVG preview of the watch face. Mirrors what the generated Monkey C draws.

import { forwardRef } from 'react'
import { DATA_BY_ID } from './dataBank'
import { FONT_BY_ID, inWindow, SIZE, type Design, type El, type TextEl } from './model'

// Time-based fields follow the preview time; everything else uses its sample.
function timeSample(id: string, minute: number): string | null {
  const h24 = Math.floor(minute / 60)
  const h12 = h24 % 12 || 12
  const mm = String(minute % 60).padStart(2, '0')
  switch (id) {
    case 'time': return `${h12}:${mm}`
    case 'hour': return String(h12)
    case 'hour2': return String(h12).padStart(2, '0')
    case 'minute': return mm
    case 'ampm': return h24 < 12 ? 'AM' : 'PM'
    default: return null
  }
}

export const sampleText = (el: TextEl, minute = 608) => {
  if (!el.dataId) return el.text
  const item = DATA_BY_ID[el.dataId]
  if (!item) return el.text + '??' + el.suffix
  const value = timeSample(el.dataId, minute) ?? item.sample
  return el.text + value + (el.showUnit && item.unit ? item.unit : '') + el.suffix
}

const sampleProgress = (dataId: string | null) => (dataId ? DATA_BY_ID[dataId]?.sampleProgress ?? 0 : 1)

// Point on a circle; deg is clockwise from 12 o'clock.
const pt = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)]
}

function arcPath(cx: number, cy: number, r: number, start: number, sweep: number) {
  if (sweep >= 359.5) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`
  }
  const [x1, y1] = pt(cx, cy, r, start)
  const [x2, y2] = pt(cx, cy, r, start + sweep)
  return `M ${x1} ${y1} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${x2} ${y2}`
}

function Element({ el, low, aodColor, minute }: { el: El; low: boolean; aodColor: string; minute: number }) {
  const TIME = { h: Math.floor(minute / 60), m: minute % 60, s: 42 }
  const c = (col: string) => (low ? aodColor : col)
  switch (el.type) {
    case 'text': {
      const font = FONT_BY_ID[el.font]
      const anchor = ({ left: 'start', center: 'middle', right: 'end' } as const)[el.justify]
      return (
        <text
          x={el.x}
          y={el.y}
          fill={c(el.color)}
          fontSize={font.px}
          textAnchor={anchor}
          dominantBaseline="central"
          fontFamily={font.numeric ? "'Roboto Condensed', 'Arial Narrow', sans-serif" : "'Roboto', 'Helvetica Neue', sans-serif"}
          fontWeight={font.numeric ? 500 : 600}
        >
          {sampleText(el, minute)}
        </text>
      )
    }
    case 'arc': {
      const p = sampleProgress(el.dataId)
      return (
        <g fill="none" strokeWidth={el.width}>
          {el.bg && !low && <path d={arcPath(el.x, el.y, el.r, el.start, el.sweep)} stroke={el.bg} />}
          {p > 0 && <path d={arcPath(el.x, el.y, el.r, el.start, el.sweep * Math.min(p, 1))} stroke={c(el.color)} />}
        </g>
      )
    }
    case 'bar': {
      const p = Math.min(sampleProgress(el.dataId), 1)
      const x = el.x - el.w / 2
      const y = el.y - el.h / 2
      return (
        <g>
          {el.bg && !low && <rect x={x} y={y} width={el.w} height={el.h} rx={el.h / 2} fill={el.bg} />}
          {p > 0 && <rect x={x} y={y} width={Math.max(el.w * p, el.h)} height={el.h} rx={el.h / 2} fill={c(el.color)} />}
        </g>
      )
    }
    case 'circle':
      return (
        <circle
          cx={el.x}
          cy={el.y}
          r={el.w / 2}
          fill={el.fill ? c(el.color) : 'none'}
          stroke={el.fill ? 'none' : c(el.color)}
          strokeWidth={el.stroke}
        />
      )
    case 'rect':
      return (
        <rect
          x={el.x - el.w / 2}
          y={el.y - el.h / 2}
          width={el.w}
          height={el.h}
          rx={el.radius}
          fill={el.fill ? c(el.color) : 'none'}
          stroke={el.fill ? 'none' : c(el.color)}
          strokeWidth={el.stroke}
        />
      )
    case 'line': {
      const a = (el.angle * Math.PI) / 180
      const dx = (Math.cos(a) * el.length) / 2
      const dy = (Math.sin(a) * el.length) / 2
      return <line x1={el.x - dx} y1={el.y - dy} x2={el.x + dx} y2={el.y + dy} stroke={c(el.color)} strokeWidth={el.stroke} />
    }
    case 'hands': {
      const hA = ((TIME.h % 12) + TIME.m / 60) * 30
      const mA = (TIME.m + TIME.s / 60) * 6
      const hand = (deg: number, len: number, w: number, col: string) => {
        const [x, y] = pt(el.x, el.y, len, deg)
        return <line x1={el.x} y1={el.y} x2={x} y2={y} stroke={c(col)} strokeWidth={w} />
      }
      return (
        <g>
          {hand(hA, el.hourLen, el.width, el.hourColor)}
          {hand(mA, el.minLen, Math.max(1, Math.round(el.width * 0.7)), el.minColor)}
          {!low && el.secLen > 0 && hand(TIME.s * 6, el.secLen, 2, el.secColor)}
          <circle cx={el.x} cy={el.y} r={el.width} fill={c(el.hourColor)} />
        </g>
      )
    }
    case 'ticks': {
      const lines = []
      for (let i = 0; i < el.count; i++) {
        const major = el.count === 12 || i % 5 === 0
        const len = major ? el.majorLen : el.minorLen
        const deg = (i * 360) / el.count
        const [x1, y1] = pt(el.x, el.y, el.r, deg)
        const [x2, y2] = pt(el.x, el.y, el.r - len, deg)
        lines.push(
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c(el.color)} strokeWidth={major ? el.width : Math.max(1, Math.round(el.width * 0.6))} />,
        )
      }
      return <g>{lines}</g>
    }
  }
}

interface Props {
  design: Design
  low: boolean
  selectedId: string | null
  guides: 'none' | 'grid' | 'rings'
  minute: number // preview time of day, minutes after midnight
  onPointerDownEl?: (e: React.PointerEvent, el: El) => void
  onBackgroundDown?: () => void
}

export const Face = forwardRef<SVGSVGElement, Props>(function Face(
  { design, low, selectedId, guides, minute, onPointerDownEl, onBackgroundDown },
  ref,
) {
  const shift = low ? 6 : 0 // show a sample burn-in shift in always-on preview
  // Hide elements outside their time window, but keep the selected one as a ghost so it can still be edited.
  const els = (low ? design.elements.filter((e) => e.aod) : design.elements).filter(
    (e) => inWindow(e.window, minute) || (!low && e.id === selectedId),
  )
  const selected = design.elements.find((e) => e.id === selectedId)
  return (
    <svg ref={ref} viewBox={`0 0 ${SIZE} ${SIZE}`} className="block size-full touch-none select-none" onPointerDown={(e) => e.target === e.currentTarget && onBackgroundDown?.()}>
      <defs>
        <clipPath id="round">
          <circle cx={SIZE / 2} cy={SIZE / 2} r={SIZE / 2} />
        </clipPath>
      </defs>
      <g clipPath="url(#round)">
        <rect width={SIZE} height={SIZE} fill={low ? '#000' : design.background} onPointerDown={() => onBackgroundDown?.()} />
        {guides === 'grid' && (
          <g stroke="#ffffff18" pointerEvents="none">
            {Array.from({ length: 13 }, (_, i) => (i * SIZE) / 12).map((v) => (
              <g key={v}>
                <line x1={v} y1={0} x2={v} y2={SIZE} />
                <line x1={0} y1={v} x2={SIZE} y2={v} />
              </g>
            ))}
            <line x1={SIZE / 2} y1={0} x2={SIZE / 2} y2={SIZE} stroke="#ff7a0055" />
            <line x1={0} y1={SIZE / 2} x2={SIZE} y2={SIZE / 2} stroke="#ff7a0055" />
          </g>
        )}
        {guides === 'rings' && (
          <g fill="none" stroke="#ffffff1c" pointerEvents="none">
            {[45, 90, 135, 180].map((r) => (
              <circle key={r} cx={SIZE / 2} cy={SIZE / 2} r={r} />
            ))}
          </g>
        )}
        <g transform={`translate(${shift} ${-shift})`}>
          {els.map((el) => (
            <g
              key={el.id}
              data-id={el.id}
              style={{ cursor: onPointerDownEl ? 'move' : undefined }}
              opacity={inWindow(el.window, minute) ? 1 : 0.3}
              onPointerDown={onPointerDownEl ? (e) => onPointerDownEl(e, el) : undefined}
            >
              <Element el={el} low={low} aodColor={design.aodColor} minute={minute} />
            </g>
          ))}
        </g>
      </g>
      {selected && !low && <Selection el={selected} />}
      <circle cx={SIZE / 2} cy={SIZE / 2} r={SIZE / 2 - 0.5} fill="none" stroke="#444" pointerEvents="none" />
    </svg>
  )
})

function Selection({ el }: { el: El }) {
  // Simple crosshair + label at the element's anchor point.
  return (
    <g pointerEvents="none">
      <circle cx={el.x} cy={el.y} r={5} fill="none" stroke="#3aa0ff" strokeWidth={2} />
      <line x1={el.x - 12} y1={el.y} x2={el.x + 12} y2={el.y} stroke="#3aa0ff" strokeWidth={1} />
      <line x1={el.x} y1={el.y - 12} x2={el.x} y2={el.y + 12} stroke="#3aa0ff" strokeWidth={1} />
    </g>
  )
}
