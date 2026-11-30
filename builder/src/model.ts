// Design model for the watch face builder. Coordinates are in a 390×390
// space (the 42mm screen); generated code scales them to the real screen.

export const SIZE = 390

export type FontId =
  | 'XTINY' | 'TINY' | 'SMALL' | 'MEDIUM' | 'LARGE'
  | 'NUMBER_MILD' | 'NUMBER_MEDIUM' | 'NUMBER_HOT' | 'NUMBER_THAI_HOT'

// Approximate rendered height (px) of each Garmin system font on a 390px AMOLED.
// The simulator is the source of truth; these are close enough for layout.
export const FONTS: { id: FontId; label: string; px: number; numeric: boolean }[] = [
  { id: 'XTINY', label: 'X-Tiny', px: 20, numeric: false },
  { id: 'TINY', label: 'Tiny', px: 24, numeric: false },
  { id: 'SMALL', label: 'Small', px: 29, numeric: false },
  { id: 'MEDIUM', label: 'Medium', px: 35, numeric: false },
  { id: 'LARGE', label: 'Large', px: 42, numeric: false },
  { id: 'NUMBER_MILD', label: 'Number mild', px: 46, numeric: true },
  { id: 'NUMBER_MEDIUM', label: 'Number medium', px: 64, numeric: true },
  { id: 'NUMBER_HOT', label: 'Number hot', px: 88, numeric: true },
  { id: 'NUMBER_THAI_HOT', label: 'Number huge', px: 112, numeric: true },
]
export const FONT_BY_ID = Object.fromEntries(FONTS.map((f) => [f.id, f])) as Record<FontId, (typeof FONTS)[number]>

export type Justify = 'left' | 'center' | 'right'

// A time-of-day window in minutes after midnight. If `from` > `until` the
// window wraps past midnight (e.g. 22:00-05:00).
export interface TimeWindow {
  from: number
  until: number
}

export const WINDOW_PRESETS: { label: string; window: TimeWindow }[] = [
  { label: 'Morning', window: { from: 5 * 60, until: 10 * 60 } },
  { label: 'Day', window: { from: 10 * 60, until: 18 * 60 } },
  { label: 'Evening', window: { from: 18 * 60, until: 22 * 60 } },
  { label: 'Night', window: { from: 22 * 60, until: 5 * 60 } },
]

export const inWindow = (w: TimeWindow | null | undefined, minute: number) =>
  !w || (w.from <= w.until ? minute >= w.from && minute < w.until : minute >= w.from || minute < w.until)

export const fmtMinute = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

interface Base {
  id: string
  aod: boolean // also drawn in always-on (low power) mode
  window?: TimeWindow | null // only shown during this time of day
}

export interface TextEl extends Base {
  type: 'text'
  x: number
  y: number
  dataId: string | null // null = static label
  text: string // static text, or prefix when dataId is set
  suffix: string
  showUnit: boolean
  font: FontId
  color: string
  justify: Justify
}

export interface ArcEl extends Base {
  type: 'arc'
  x: number
  y: number
  r: number
  width: number
  start: number // degrees clockwise from 12 o'clock
  sweep: number // degrees
  dataId: string | null // progress source; null = always full
  color: string
  bg: string | null
}

export interface BarEl extends Base {
  type: 'bar'
  x: number // centre
  y: number
  w: number
  h: number
  dataId: string | null
  color: string
  bg: string | null
}

export interface ShapeEl extends Base {
  type: 'circle' | 'rect'
  x: number // centre
  y: number
  w: number // diameter for circle
  h: number
  fill: boolean
  stroke: number
  radius: number // rect corner radius
  color: string
}

export interface LineEl extends Base {
  type: 'line'
  x: number // centre
  y: number
  length: number
  angle: number // degrees, 0 = horizontal
  stroke: number
  color: string
}

export interface HandsEl extends Base {
  type: 'hands'
  x: number
  y: number
  hourLen: number
  minLen: number
  secLen: number // 0 = no second hand (it only shows while awake anyway)
  width: number
  hourColor: string
  minColor: string
  secColor: string
}

export interface TicksEl extends Base {
  type: 'ticks'
  x: number
  y: number
  r: number
  count: 12 | 60
  majorLen: number
  minorLen: number
  width: number
  color: string
}

export type El = TextEl | ArcEl | BarEl | ShapeEl | LineEl | HandsEl | TicksEl
export type ElType = El['type']

export interface Design {
  name: string
  background: string
  aodColor: string // colour used for everything in always-on mode
  elements: El[]
}

let counter = 0
export const uid = () => `e${Date.now().toString(36)}${(counter++).toString(36)}`

const C = SIZE / 2

export function makeElement(type: ElType, x = C, y = C, dataId: string | null = null): El {
  const base = { id: uid(), aod: false }
  switch (type) {
    case 'text':
      return { ...base, type, x, y, dataId, text: dataId ? '' : 'LABEL', suffix: '', showUnit: true, font: 'SMALL', color: '#ffffff', justify: 'center' }
    case 'arc':
      return { ...base, type, x: C, y: C, r: 165, width: 8, start: 0, sweep: 360, dataId, color: '#ff7a00', bg: '#333333' }
    case 'bar':
      return { ...base, type, x, y, w: 120, h: 8, dataId, color: '#3aa0ff', bg: '#333333' }
    case 'circle':
      return { ...base, type, x, y, w: 60, h: 60, fill: false, stroke: 3, radius: 0, color: '#ffffff' }
    case 'rect':
      return { ...base, type, x, y, w: 120, h: 50, fill: false, stroke: 3, radius: 10, color: '#ffffff' }
    case 'line':
      return { ...base, type, x, y, length: 160, angle: 0, stroke: 2, color: '#555555' }
    case 'hands':
      return { ...base, type, x: C, y: C, hourLen: 95, minLen: 150, secLen: 165, width: 8, hourColor: '#ffffff', minColor: '#ffffff', secColor: '#ff3b30' }
    case 'ticks':
      return { ...base, type, x: C, y: C, r: 190, count: 60, majorLen: 22, minorLen: 8, width: 3, color: '#aaaaaa' }
  }
}

// ------------------------------------------------------------------ presets

export const t = (o: Partial<TextEl>): TextEl => ({ ...(makeElement('text', C, C, o.dataId ?? null) as TextEl), ...o })
export const arc = (o: Partial<ArcEl>): ArcEl => ({ ...(makeElement('arc') as ArcEl), ...o })
export const bar = (o: Partial<BarEl>): BarEl => ({ ...(makeElement('bar') as BarEl), ...o })

export interface Preset {
  id: string
  name: string
  build: () => Design
}

export const design = (name: string, elements: El[], background = '#000000'): Design => ({ name, background, aodColor: '#808080', elements })
export const shape = (type: 'circle' | 'rect', o: Partial<ShapeEl>): ShapeEl => ({ ...(makeElement(type) as ShapeEl), ...o })
export const line = (o: Partial<LineEl>): LineEl => ({ ...(makeElement('line') as LineEl), ...o })
export const ticks = (o: Partial<TicksEl> = {}): TicksEl => ({ ...(makeElement('ticks') as TicksEl), ...o })
export const hands = (o: Partial<HandsEl> = {}): HandsEl => ({ ...(makeElement('hands') as HandsEl), ...o })

export const PRESETS: Preset[] = [
  { id: 'blank', name: 'Blank (custom)', build: () => design('My Face', []) },
  {
    id: 'runface',
    name: 'RunFace (starter)',
    build: () =>
      design('RunFace', [
        arc({ dataId: 'battery', r: 189, width: 8, color: '#ff7a00' }),
        t({ dataId: 'dateShort', y: 86, font: 'SMALL', color: '#bbbbbb' }),
        t({ dataId: 'time', y: 195, font: 'NUMBER_THAI_HOT', aod: true }),
        t({ dataId: 'heartRate', x: 125, y: 285, color: '#ff3b30' }),
        t({ dataId: 'steps', x: 265, y: 285, color: '#3aa0ff', showUnit: false }),
      ]),
  },
  {
    id: 'runner',
    name: 'Runner dashboard',
    build: () =>
      design('Runner', [
        arc({ dataId: 'bodyBattery', start: 210, sweep: 120, r: 180, width: 10, color: '#00c853' }),
        arc({ dataId: 'stress', start: 30, sweep: 120, r: 180, width: 10, color: '#ff9100' }),
        t({ dataId: 'weekday', y: 70, font: 'TINY', color: '#aaaaaa' }),
        t({ dataId: 'time', y: 150, font: 'NUMBER_HOT', aod: true }),
        t({ dataId: 'dateLong', y: 215, font: 'TINY', color: '#aaaaaa' }),
        t({ text: 'RECOVERY', y: 255, font: 'XTINY', color: '#777777' }),
        t({ dataId: 'recovery', y: 285, font: 'MEDIUM', color: '#ffffff' }),
        t({ dataId: 'race5k', x: 110, y: 320, font: 'TINY', text: '5K ', color: '#3aa0ff' }),
        t({ dataId: 'vo2Run', x: 280, y: 320, font: 'TINY', text: 'VO2 ', color: '#3aa0ff' }),
        t({ dataId: 'bodyBattery', x: 60, y: 195, font: 'TINY', color: '#00c853' }),
        t({ dataId: 'stress', x: 330, y: 195, font: 'TINY', color: '#ff9100' }),
      ]),
  },
  {
    id: 'analog',
    name: 'Analog classic',
    build: () =>
      design('Analog', [
        { ...(makeElement('ticks') as TicksEl), aod: true },
        t({ dataId: 'day', x: 290, y: 195, font: 'SMALL', color: '#ff7a00' }),
        t({ dataId: 'steps', y: 270, font: 'TINY', color: '#888888', showUnit: false }),
        t({ dataId: 'heartRate', y: 120, font: 'TINY', color: '#888888' }),
        { ...(makeElement('hands') as HandsEl), aod: true },
      ]),
  },
  {
    id: 'quad',
    name: 'Four quadrants',
    build: () =>
      design('Quads', [
        { ...(makeElement('line') as LineEl), length: 340 },
        { ...(makeElement('line') as LineEl), length: 340, angle: 90 },
        t({ dataId: 'time', x: 130, y: 145, font: 'NUMBER_MILD', aod: true }),
        t({ dataId: 'dateShort', x: 270, y: 150, font: 'SMALL', color: '#ff7a00' }),
        t({ dataId: 'heartRate', x: 130, y: 245, font: 'SMALL', color: '#ff3b30' }),
        t({ dataId: 'temp', x: 270, y: 245, font: 'SMALL', color: '#3aa0ff' }),
        bar({ dataId: 'steps', x: 130, y: 285, w: 90, color: '#3aa0ff' }),
        bar({ dataId: 'battery', x: 270, y: 285, w: 90, color: '#00c853' }),
      ]),
  },
  {
    id: 'dayplanner',
    name: 'Day planner (changes by time)',
    build: () => {
      const MORNING = { from: 5 * 60, until: 10 * 60 }
      const DAY = { from: 10 * 60, until: 18 * 60 }
      const EVENING = { from: 18 * 60, until: 5 * 60 }
      return design('Day Planner', [
        // Morning: how did I sleep, how charged am I?
        arc({ dataId: 'bodyBattery', r: 185, width: 10, color: '#00c853', window: MORNING }),
        t({ text: 'SLEEP', y: 255, font: 'XTINY', color: '#777777', window: MORNING }),
        t({ dataId: 'sleepScore', y: 290, font: 'MEDIUM', color: '#7c4dff', window: MORNING }),
        t({ text: 'GOOD MORNING', y: 95, font: 'TINY', color: '#ffb74d', window: MORNING }),
        // Day: am I moving, what's the weather?
        arc({ dataId: 'steps', r: 185, width: 10, color: '#3aa0ff', window: DAY }),
        t({ dataId: 'steps', y: 290, font: 'MEDIUM', color: '#3aa0ff', showUnit: false, window: DAY }),
        t({ text: 'STEPS', y: 255, font: 'XTINY', color: '#777777', window: DAY }),
        t({ dataId: 'temp', y: 95, font: 'SMALL', color: '#ffffff', window: DAY }),
        // Evening/night: wind down
        arc({ dataId: 'stress', r: 185, width: 10, color: '#ff9100', window: EVENING }),
        t({ text: 'RESTING HR', y: 255, font: 'XTINY', color: '#777777', window: EVENING }),
        t({ dataId: 'restingHr', y: 290, font: 'MEDIUM', color: '#ff3b30', window: EVENING }),
        t({ dataId: 'forecast1', y: 95, font: 'TINY', color: '#aaaaaa', text: 'TMRW ', window: EVENING }),
        // Always
        t({ dataId: 'time', y: 175, font: 'NUMBER_HOT', aod: true }),
        t({ dataId: 'dateShort', y: 225, font: 'TINY', color: '#aaaaaa' }),
      ])
    },
  },
  {
    id: 'minimal',
    name: 'Minimal',
    build: () =>
      design('Minimal', [
        t({ dataId: 'hour2', y: 150, font: 'NUMBER_THAI_HOT', aod: true }),
        t({ dataId: 'minute', y: 250, font: 'NUMBER_THAI_HOT', color: '#ff7a00', aod: true }),
        arc({ dataId: 'second', r: 190, width: 4, color: '#ff7a00', bg: null }),
      ]),
  },
]
