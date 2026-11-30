import { CATEGORIES, DATA_BANK, DATA_BY_ID } from './dataBank'
import { fmtMinute, FONTS, makeElement, WINDOW_PRESETS, type El, type FontId, type Justify, type TimeWindow } from './model'

interface Props {
  el: El
  onChange: (patch: Partial<El>, merge?: boolean) => void
  onReplace: (el: El) => void
  onDuplicate: () => void
  onDelete: () => void
  onShowAt?: (minute: number) => void // move the preview clock so the element is visible
}

const toMinute = (v: string) => {
  const [h, m] = v.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

function Schedule({ value, onChange }: { value: TimeWindow | null | undefined; onChange: (w: TimeWindow | null) => void }) {
  const same = (a: TimeWindow, b: TimeWindow) => a.from === b.from && a.until === b.until
  const presetMatch = value ? WINDOW_PRESETS.find((p) => same(p.window, value)) : undefined
  return (
    <>
      <div className="section-title">When to show</div>
      <div className="seg small wrap">
        <button className={!value ? 'on' : ''} onClick={() => onChange(null)}>
          All day
        </button>
        {WINDOW_PRESETS.map((p) => (
          <button key={p.label} className={presetMatch === p ? 'on' : ''} onClick={() => onChange(p.window)} title={`${fmtMinute(p.window.from)}–${fmtMinute(p.window.until)}`}>
            {p.label}
          </button>
        ))}
      </div>
      {value && (
        <div className="row">
          From / until
          <span>
            <input type="time" value={fmtMinute(value.from)} onChange={(e) => onChange({ ...value, from: toMinute(e.target.value) })} />{' '}
            <input type="time" value={fmtMinute(value.until)} onChange={(e) => onChange({ ...value, until: toMinute(e.target.value) })} />
          </span>
        </div>
      )}
      {value && value.from === value.until && <div className="hint">From and until are the same, so this never shows.</div>}
    </>
  )
}

function Num({ label, value, onChange, min, max, step = 1 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <label className="row">
      {label}
      <input type="number" value={Math.round(value * 100) / 100} min={min} max={max} step={step} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

function Slider({ label, value, onChange, min, max }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number }) {
  return (
    <label className="row">
      {label}
      <span className="slider">
        <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        <span className="val">{value}</span>
      </span>
    </label>
  )
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="row">
      {label}
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

function OptColor({ label, value, onChange }: { label: string; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <label className="row">
      {label}
      <span>
        <input type="checkbox" checked={value !== null} onChange={(e) => onChange(e.target.checked ? '#333333' : null)} />{' '}
        {value !== null && <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />}
      </span>
    </label>
  )
}

function DataSelect({ value, onChange, progressOnly, allowNone }: { value: string | null; onChange: (v: string | null) => void; progressOnly?: boolean; allowNone?: string }) {
  return (
    <label className="row">
      Data
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
        {allowNone && <option value="">{allowNone}</option>}
        {CATEGORIES.map((cat) => (
          <optgroup key={cat} label={cat}>
            {DATA_BANK.filter((d) => d.category === cat && (!progressOnly || d.progress)).map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  )
}

export function Inspector({ el, onChange, onReplace, onDuplicate, onDelete, onShowAt }: Props) {
  const set = (patch: Partial<El>) => onChange(patch)
  const setM = (patch: Partial<El>) => onChange(patch, true) // merged into one undo step
  const dataId = 'dataId' in el ? el.dataId : null
  const item = dataId ? DATA_BY_ID[dataId] : undefined

  // Switch a data element between text, ring gauge and bar.
  const showAs = (type: 'text' | 'arc' | 'bar') => {
    if (type === el.type) return
    const next = makeElement(type, el.x, el.y, dataId)
    onReplace({ ...next, id: el.id, aod: el.aod, window: el.window, ...(type === 'arc' ? {} : { x: el.x, y: el.y }) } as El)
  }

  return (
    <section className="inspector">
      <div className="section-title">
        {el.type === 'text' ? (item ? item.label : 'Text') : el.type}
        {item && <span className="cat-tag">{item.category}</span>}
      </div>
      {item && <div className="hint">{item.description}{item.awakeOnly ? ' Only updates while you look at the watch.' : ''}{item.permission ? ` Needs ${item.permission} permission.` : ''}</div>}

      {item?.progress && (
        <div className="seg small">
          {(['text', 'arc', 'bar'] as const).map((t) => (
            <button key={t} className={el.type === t ? 'on' : ''} onClick={() => showAs(t)}>
              {t === 'text' ? 'Text' : t === 'arc' ? 'Ring' : 'Bar'}
            </button>
          ))}
        </div>
      )}

      <Num label="X" value={el.x} onChange={(x) => set({ x })} />
      <Num label="Y" value={el.y} onChange={(y) => set({ y })} />

      {el.type === 'text' && (
        <>
          <DataSelect value={el.dataId} onChange={(v) => set({ dataId: v })} allowNone="(static text)" />
          <label className="row">
            {el.dataId ? 'Prefix' : 'Text'}
            <input value={el.text} onChange={(e) => setM({ text: e.target.value })} />
          </label>
          {el.dataId && (
            <>
              <label className="row">
                Suffix
                <input value={el.suffix} onChange={(e) => setM({ suffix: e.target.value })} />
              </label>
              {item?.unit && (
                <label className="row">
                  Show unit “{item.unit.trim()}”
                  <input type="checkbox" checked={el.showUnit} onChange={(e) => set({ showUnit: e.target.checked })} />
                </label>
              )}
            </>
          )}
          <label className="row">
            Font
            <select value={el.font} onChange={(e) => set({ font: e.target.value as FontId })}>
              {FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                  {f.numeric ? ' (digits only)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="row">
            Align
            <select value={el.justify} onChange={(e) => set({ justify: e.target.value as Justify })}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </label>
          <Color label="Colour" value={el.color} onChange={(color) => setM({ color })} />
        </>
      )}

      {el.type === 'arc' && (
        <>
          <DataSelect value={el.dataId} onChange={(v) => set({ dataId: v })} progressOnly allowNone="(always full)" />
          <Slider label="Radius" value={el.r} min={10} max={195} onChange={(r) => setM({ r })} />
          <Slider label="Thickness" value={el.width} min={1} max={40} onChange={(width) => setM({ width })} />
          <Slider label="Start (°)" value={el.start} min={0} max={359} onChange={(start) => setM({ start })} />
          <Slider label="Length (°)" value={el.sweep} min={10} max={360} onChange={(sweep) => setM({ sweep })} />
          <Color label="Colour" value={el.color} onChange={(color) => setM({ color })} />
          <OptColor label="Track" value={el.bg} onChange={(bg) => setM({ bg })} />
        </>
      )}

      {el.type === 'bar' && (
        <>
          <DataSelect value={el.dataId} onChange={(v) => set({ dataId: v })} progressOnly allowNone="(always full)" />
          <Slider label="Width" value={el.w} min={10} max={360} onChange={(w) => setM({ w })} />
          <Slider label="Height" value={el.h} min={2} max={40} onChange={(h) => setM({ h })} />
          <Color label="Colour" value={el.color} onChange={(color) => setM({ color })} />
          <OptColor label="Track" value={el.bg} onChange={(bg) => setM({ bg })} />
        </>
      )}

      {(el.type === 'circle' || el.type === 'rect') && (
        <>
          <Slider label={el.type === 'circle' ? 'Diameter' : 'Width'} value={el.w} min={4} max={390} onChange={(w) => setM(el.type === 'circle' ? { w, h: w } : { w })} />
          {el.type === 'rect' && <Slider label="Height" value={el.h} min={4} max={390} onChange={(h) => setM({ h })} />}
          {el.type === 'rect' && <Slider label="Corner radius" value={el.radius} min={0} max={60} onChange={(radius) => setM({ radius })} />}
          <label className="row">
            Filled
            <input type="checkbox" checked={el.fill} onChange={(e) => set({ fill: e.target.checked })} />
          </label>
          {!el.fill && <Slider label="Stroke" value={el.stroke} min={1} max={20} onChange={(stroke) => setM({ stroke })} />}
          <Color label="Colour" value={el.color} onChange={(color) => setM({ color })} />
        </>
      )}

      {el.type === 'line' && (
        <>
          <Slider label="Length" value={el.length} min={4} max={390} onChange={(length) => setM({ length })} />
          <Slider label="Angle" value={el.angle} min={0} max={179} onChange={(angle) => setM({ angle })} />
          <Slider label="Stroke" value={el.stroke} min={1} max={20} onChange={(stroke) => setM({ stroke })} />
          <Color label="Colour" value={el.color} onChange={(color) => setM({ color })} />
        </>
      )}

      {el.type === 'hands' && (
        <>
          <Slider label="Hour length" value={el.hourLen} min={10} max={190} onChange={(hourLen) => setM({ hourLen })} />
          <Slider label="Minute length" value={el.minLen} min={10} max={190} onChange={(minLen) => setM({ minLen })} />
          <Slider label="Second length" value={el.secLen} min={0} max={190} onChange={(secLen) => setM({ secLen })} />
          <Slider label="Thickness" value={el.width} min={2} max={20} onChange={(width) => setM({ width })} />
          <Color label="Hour colour" value={el.hourColor} onChange={(hourColor) => setM({ hourColor })} />
          <Color label="Minute colour" value={el.minColor} onChange={(minColor) => setM({ minColor })} />
          <Color label="Second colour" value={el.secColor} onChange={(secColor) => setM({ secColor })} />
        </>
      )}

      {el.type === 'ticks' && (
        <>
          <label className="row">
            Marks
            <select value={el.count} onChange={(e) => set({ count: Number(e.target.value) as 12 | 60 })}>
              <option value={12}>12 (hours)</option>
              <option value={60}>60 (minutes)</option>
            </select>
          </label>
          <Slider label="Radius" value={el.r} min={20} max={195} onChange={(r) => setM({ r })} />
          <Slider label="Major length" value={el.majorLen} min={2} max={60} onChange={(majorLen) => setM({ majorLen })} />
          <Slider label="Minor length" value={el.minorLen} min={0} max={40} onChange={(minorLen) => setM({ minorLen })} />
          <Slider label="Thickness" value={el.width} min={1} max={12} onChange={(width) => setM({ width })} />
          <Color label="Colour" value={el.color} onChange={(color) => setM({ color })} />
        </>
      )}

      <Schedule
        value={el.window}
        onChange={(window) => {
          set({ window })
          if (window) onShowAt?.(window.from + Math.min(60, ((window.until - window.from + 1440) % 1440) / 2))
        }}
      />

      <label className="row">
        Show in always-on
        <input type="checkbox" checked={el.aod} onChange={(e) => set({ aod: e.target.checked })} />
      </label>

      <div className="btn-row">
        <button onClick={onDuplicate}>Duplicate (⌘D)</button>
        <button className="danger" onClick={onDelete}>
          Delete
        </button>
      </div>
    </section>
  )
}
