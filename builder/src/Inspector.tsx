import { AlignCenter, AlignLeft, AlignRight, Copy, Moon, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator, FieldSet, FieldLegend } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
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

const NONE = '__none'
const toMinute = (v: string) => {
  const [h, m] = v.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

// ------------------------------------------------------------ small fields

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Field orientation="horizontal" className="items-center justify-between gap-3">
      <FieldLabel className="shrink-0 font-normal text-muted-foreground">{label}</FieldLabel>
      <div className="flex min-w-0 items-center justify-end">{children}</div>
    </Field>
  )
}

function SliderRow({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <Field className="gap-2">
      <div className="flex items-center justify-between">
        <FieldLabel className="font-normal text-muted-foreground">{label}</FieldLabel>
        <span className="text-xs tabular-nums text-muted-foreground">{value}</span>
      </div>
      <Slider value={[value]} min={min} max={max} step={1} onValueChange={([v]) => onChange(v)} />
    </Field>
  )
}

export function ColorSwatch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="relative size-7 cursor-pointer overflow-hidden rounded-md border shadow-xs" style={{ background: value }}>
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
    </label>
  )
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Row label={label}>
      <ColorSwatch value={value} onChange={onChange} />
    </Row>
  )
}

function TrackRow({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  return (
    <Row label="Track">
      <div className="flex items-center gap-2">
        {value !== null && <ColorSwatch value={value} onChange={onChange} />}
        <Switch checked={value !== null} onCheckedChange={(on) => onChange(on ? '#333333' : null)} />
      </div>
    </Row>
  )
}

function DataSelect({ value, onChange, progressOnly, noneLabel }: { value: string | null; onChange: (v: string | null) => void; progressOnly?: boolean; noneLabel: string }) {
  return (
    <Field className="gap-2">
      <FieldLabel className="font-normal text-muted-foreground">Data</FieldLabel>
      <Select value={value ?? NONE} onValueChange={(v) => onChange(v === NONE ? null : v)}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-80">
          <SelectItem value={NONE}>{noneLabel}</SelectItem>
          {CATEGORIES.map((cat) => {
            const items = DATA_BANK.filter((d) => d.category === cat && (!progressOnly || d.progress))
            if (!items.length) return null
            return (
              <SelectGroup key={cat}>
                <SelectLabel>{cat}</SelectLabel>
                {items.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            )
          })}
        </SelectContent>
      </Select>
    </Field>
  )
}

function Schedule({ value, onChange }: { value: TimeWindow | null | undefined; onChange: (w: TimeWindow | null) => void }) {
  const preset = value ? WINDOW_PRESETS.find((p) => p.window.from === value.from && p.window.until === value.until) : undefined
  const current = !value ? 'all' : preset ? preset.label : 'custom'
  return (
    <FieldSet className="gap-3">
      <FieldLegend variant="label" className="mb-0">When to show</FieldLegend>
      <Select
        value={current}
        onValueChange={(v) => {
          if (v === 'all') onChange(null)
          else if (v === 'custom') onChange(value ?? { from: 9 * 60, until: 17 * 60 })
          else onChange(WINDOW_PRESETS.find((p) => p.label === v)!.window)
        }}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All day</SelectItem>
          {WINDOW_PRESETS.map((p) => (
            <SelectItem key={p.label} value={p.label}>
              {p.label}
              <span className="text-muted-foreground">
                {fmtMinute(p.window.from)}–{fmtMinute(p.window.until)}
              </span>
            </SelectItem>
          ))}
          <SelectItem value="custom">Custom times…</SelectItem>
        </SelectContent>
      </Select>
      {value && (
        <div className="grid grid-cols-2 gap-2">
          <Field className="min-w-0 gap-1.5">
            <FieldLabel className="text-xs font-normal text-muted-foreground">From</FieldLabel>
            <Input className="min-w-0" type="time" value={fmtMinute(value.from)} onChange={(e) => onChange({ ...value, from: toMinute(e.target.value) })} />
          </Field>
          <Field className="min-w-0 gap-1.5">
            <FieldLabel className="text-xs font-normal text-muted-foreground">Until</FieldLabel>
            <Input className="min-w-0" type="time" value={fmtMinute(value.until)} onChange={(e) => onChange({ ...value, until: toMinute(e.target.value) })} />
          </Field>
        </div>
      )}
      {value && value.from === value.until && <FieldDescription className="text-destructive">From and until are the same, so this never shows.</FieldDescription>}
    </FieldSet>
  )
}

const TYPE_LABEL: Record<El['type'], string> = {
  text: 'Text',
  arc: 'Ring gauge',
  bar: 'Progress bar',
  circle: 'Circle',
  rect: 'Rectangle',
  line: 'Line',
  hands: 'Analog hands',
  ticks: 'Tick marks',
}

// ------------------------------------------------------------ inspector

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
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <h3 className="font-medium">{item ? item.label : TYPE_LABEL[el.type]}</h3>
          {item && <Badge variant="secondary">{item.category}</Badge>}
        </div>
        {item && (
          <p className="text-xs text-muted-foreground">
            {item.description}.{item.awakeOnly ? ' Only updates while you look at the watch.' : ''}
          </p>
        )}
      </div>

      <FieldGroup className="gap-4">
        {item?.progress && (
          <Field className="gap-2">
            <FieldLabel className="font-normal text-muted-foreground">Show as</FieldLabel>
            <ToggleGroup type="single" variant="outline" size="sm" spacing={0} className="w-full" value={el.type} onValueChange={(v) => v && showAs(v as 'text' | 'arc' | 'bar')}>
              <ToggleGroupItem value="text" className="flex-1">
                Text
              </ToggleGroupItem>
              <ToggleGroupItem value="arc" className="flex-1">
                Ring
              </ToggleGroupItem>
              <ToggleGroupItem value="bar" className="flex-1">
                Bar
              </ToggleGroupItem>
            </ToggleGroup>
          </Field>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Field className="gap-1.5">
            <FieldLabel className="text-xs font-normal text-muted-foreground">X</FieldLabel>
            <Input type="number" value={Math.round(el.x)} onChange={(e) => set({ x: Number(e.target.value) })} />
          </Field>
          <Field className="gap-1.5">
            <FieldLabel className="text-xs font-normal text-muted-foreground">Y</FieldLabel>
            <Input type="number" value={Math.round(el.y)} onChange={(e) => set({ y: Number(e.target.value) })} />
          </Field>
        </div>

        {el.type === 'text' && (
          <>
            <DataSelect value={el.dataId} onChange={(v) => set({ dataId: v })} noneLabel="Static text" />
            <div className="grid grid-cols-2 gap-2">
              <Field className="gap-1.5">
                <FieldLabel className="text-xs font-normal text-muted-foreground">{el.dataId ? 'Prefix' : 'Text'}</FieldLabel>
                <Input value={el.text} onChange={(e) => setM({ text: e.target.value })} />
              </Field>
              {el.dataId && (
                <Field className="gap-1.5">
                  <FieldLabel className="text-xs font-normal text-muted-foreground">Suffix</FieldLabel>
                  <Input value={el.suffix} onChange={(e) => setM({ suffix: e.target.value })} />
                </Field>
              )}
            </div>
            {el.dataId && item?.unit && (
              <Row label={`Show unit “${item.unit.trim()}”`}>
                <Switch checked={el.showUnit} onCheckedChange={(showUnit) => set({ showUnit })} />
              </Row>
            )}
            <Field className="gap-2">
              <FieldLabel className="font-normal text-muted-foreground">Font</FieldLabel>
              <Select value={el.font} onValueChange={(v) => set({ font: v as FontId })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Text</SelectLabel>
                    {FONTS.filter((f) => !f.numeric).map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Numbers (digits and : only)</SelectLabel>
                    {FONTS.filter((f) => f.numeric).map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Row label="Align">
              <ToggleGroup type="single" variant="outline" size="sm" spacing={0} value={el.justify} onValueChange={(v) => v && set({ justify: v as Justify })}>
                <ToggleGroupItem value="left" aria-label="Align left">
                  <AlignLeft />
                </ToggleGroupItem>
                <ToggleGroupItem value="center" aria-label="Align center">
                  <AlignCenter />
                </ToggleGroupItem>
                <ToggleGroupItem value="right" aria-label="Align right">
                  <AlignRight />
                </ToggleGroupItem>
              </ToggleGroup>
            </Row>
            <ColorRow label="Colour" value={el.color} onChange={(color) => setM({ color })} />
          </>
        )}

        {el.type === 'arc' && (
          <>
            <DataSelect value={el.dataId} onChange={(v) => set({ dataId: v })} progressOnly noneLabel="Always full" />
            <SliderRow label="Radius" value={el.r} min={10} max={195} onChange={(r) => setM({ r })} />
            <SliderRow label="Thickness" value={el.width} min={1} max={40} onChange={(width) => setM({ width })} />
            <SliderRow label="Start angle" value={el.start} min={0} max={359} onChange={(start) => setM({ start })} />
            <SliderRow label="Length (degrees)" value={el.sweep} min={10} max={360} onChange={(sweep) => setM({ sweep })} />
            <ColorRow label="Colour" value={el.color} onChange={(color) => setM({ color })} />
            <TrackRow value={el.bg} onChange={(bg) => setM({ bg })} />
          </>
        )}

        {el.type === 'bar' && (
          <>
            <DataSelect value={el.dataId} onChange={(v) => set({ dataId: v })} progressOnly noneLabel="Always full" />
            <SliderRow label="Width" value={el.w} min={10} max={360} onChange={(w) => setM({ w })} />
            <SliderRow label="Height" value={el.h} min={2} max={40} onChange={(h) => setM({ h })} />
            <ColorRow label="Colour" value={el.color} onChange={(color) => setM({ color })} />
            <TrackRow value={el.bg} onChange={(bg) => setM({ bg })} />
          </>
        )}

        {(el.type === 'circle' || el.type === 'rect') && (
          <>
            <SliderRow label={el.type === 'circle' ? 'Diameter' : 'Width'} value={el.w} min={4} max={390} onChange={(w) => setM(el.type === 'circle' ? { w, h: w } : { w })} />
            {el.type === 'rect' && <SliderRow label="Height" value={el.h} min={4} max={390} onChange={(h) => setM({ h })} />}
            {el.type === 'rect' && <SliderRow label="Corner radius" value={el.radius} min={0} max={60} onChange={(radius) => setM({ radius })} />}
            <Row label="Filled">
              <Switch checked={el.fill} onCheckedChange={(fill) => set({ fill })} />
            </Row>
            {!el.fill && <SliderRow label="Stroke" value={el.stroke} min={1} max={20} onChange={(stroke) => setM({ stroke })} />}
            <ColorRow label="Colour" value={el.color} onChange={(color) => setM({ color })} />
          </>
        )}

        {el.type === 'line' && (
          <>
            <SliderRow label="Length" value={el.length} min={4} max={390} onChange={(length) => setM({ length })} />
            <SliderRow label="Angle" value={el.angle} min={0} max={179} onChange={(angle) => setM({ angle })} />
            <SliderRow label="Stroke" value={el.stroke} min={1} max={20} onChange={(stroke) => setM({ stroke })} />
            <ColorRow label="Colour" value={el.color} onChange={(color) => setM({ color })} />
          </>
        )}

        {el.type === 'hands' && (
          <>
            <SliderRow label="Hour hand" value={el.hourLen} min={10} max={190} onChange={(hourLen) => setM({ hourLen })} />
            <SliderRow label="Minute hand" value={el.minLen} min={10} max={190} onChange={(minLen) => setM({ minLen })} />
            <SliderRow label="Second hand (0 = off)" value={el.secLen} min={0} max={190} onChange={(secLen) => setM({ secLen })} />
            <SliderRow label="Thickness" value={el.width} min={2} max={20} onChange={(width) => setM({ width })} />
            <ColorRow label="Hour colour" value={el.hourColor} onChange={(hourColor) => setM({ hourColor })} />
            <ColorRow label="Minute colour" value={el.minColor} onChange={(minColor) => setM({ minColor })} />
            <ColorRow label="Second colour" value={el.secColor} onChange={(secColor) => setM({ secColor })} />
          </>
        )}

        {el.type === 'ticks' && (
          <>
            <Row label="Marks">
              <ToggleGroup type="single" variant="outline" size="sm" spacing={0} value={String(el.count)} onValueChange={(v) => v && set({ count: Number(v) as 12 | 60 })}>
                <ToggleGroupItem value="12">12</ToggleGroupItem>
                <ToggleGroupItem value="60">60</ToggleGroupItem>
              </ToggleGroup>
            </Row>
            <SliderRow label="Radius" value={el.r} min={20} max={195} onChange={(r) => setM({ r })} />
            <SliderRow label="Major length" value={el.majorLen} min={2} max={60} onChange={(majorLen) => setM({ majorLen })} />
            <SliderRow label="Minor length" value={el.minorLen} min={0} max={40} onChange={(minorLen) => setM({ minorLen })} />
            <SliderRow label="Thickness" value={el.width} min={1} max={12} onChange={(width) => setM({ width })} />
            <ColorRow label="Colour" value={el.color} onChange={(color) => setM({ color })} />
          </>
        )}

        <FieldSeparator />

        <Schedule
          value={el.window}
          onChange={(window) => {
            set({ window })
            if (window) onShowAt?.(window.from + Math.min(60, ((window.until - window.from + 1440) % 1440) / 2))
          }}
        />

        <Field orientation="horizontal" className="items-center justify-between">
          <div className="flex flex-col gap-0.5">
            <FieldLabel className="flex items-center gap-1.5">
              <Moon className="size-3.5" /> Always-on
            </FieldLabel>
            <FieldDescription className="text-xs">Keep visible when your wrist is down</FieldDescription>
          </div>
          <Switch checked={el.aod} onCheckedChange={(aod) => set({ aod })} />
        </Field>
      </FieldGroup>

      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="flex-1" onClick={onDuplicate}>
          <Copy /> Duplicate
        </Button>
        <Button variant="destructive" size="sm" className="flex-1" onClick={onDelete}>
          <Trash2 /> Delete
        </Button>
      </div>
    </div>
  )
}
