// Inspiration gallery: ready-made faces modelled on the styles that are
// popular on the Forerunner 570, plus reusable "blocks" (small groups of
// elements) you can drop onto any face. All coordinates are in the 390×390
// space, so every face also scales to the 47mm screen.

import { arc, bar, design, hands, line, shape, t, ticks, type Design, type El } from './model'

export const STYLES = ['Sleek', 'Data', 'Sport', 'Health', 'Analog', 'Outdoor'] as const
export type Style = (typeof STYLES)[number]

export interface GalleryFace {
  id: string
  name: string
  style: Style
  blurb: string
  build: () => Design
}

const ORANGE = '#ff7a00'
const BLUE = '#3aa0ff'
const GREEN = '#00c853'
const RED = '#ff3b30'
const PURPLE = '#7c4dff'
const AMBER = '#ff9100'
const GREY = '#8a8a8a'
const DIM = '#5a5a5a'

// A small label with a value under it.
const tile = (label: string, dataId: string, x: number, y: number, color: string, font: 'TINY' | 'SMALL' | 'MEDIUM' = 'SMALL') => [
  t({ text: label, x, y: y - 24, font: 'XTINY', color: DIM }),
  t({ dataId, x, y, font, color, showUnit: false }),
]

export const GALLERY: GalleryFace[] = [
  // ------------------------------------------------------------ Sleek
  {
    id: 'mono',
    name: 'Mono',
    style: 'Sleek',
    blurb: 'One huge clock, the date, and nothing else.',
    build: () =>
      design('Mono', [
        t({ dataId: 'weekday', y: 105, font: 'TINY', color: GREY }),
        t({ dataId: 'time', y: 195, font: 'NUMBER_THAI_HOT', aod: true }),
        t({ dataId: 'dateShort', y: 285, font: 'TINY', color: GREY }),
      ]),
  },
  {
    id: 'split',
    name: 'Split Tone',
    style: 'Sleek',
    blurb: 'Hours in white, minutes in orange, side by side.',
    build: () =>
      design('Split Tone', [
        t({ dataId: 'hour2', x: 188, y: 190, font: 'NUMBER_THAI_HOT', justify: 'right', aod: true }),
        t({ dataId: 'minute', x: 202, y: 190, font: 'NUMBER_THAI_HOT', color: ORANGE, justify: 'left', aod: true }),
        line({ y: 262, length: 60, stroke: 3, color: ORANGE }),
        t({ dataId: 'dateShort', y: 295, font: 'TINY', color: GREY }),
        arc({ dataId: 'battery', r: 190, width: 3, color: '#444444', bg: null }),
      ]),
  },
  {
    id: 'stacked',
    name: 'Stacked',
    style: 'Sleek',
    blurb: 'Big stacked hour and minute with a thin seconds ring.',
    build: () =>
      design('Stacked', [
        t({ dataId: 'hour2', y: 140, font: 'NUMBER_THAI_HOT', aod: true }),
        t({ dataId: 'minute', y: 250, font: 'NUMBER_THAI_HOT', color: BLUE, aod: true }),
        t({ dataId: 'day', x: 320, y: 195, font: 'SMALL', color: GREY }),
        t({ dataId: 'heartRate', x: 70, y: 195, font: 'SMALL', color: RED, showUnit: false }),
        arc({ dataId: 'second', r: 190, width: 3, color: BLUE, bg: null }),
      ]),
  },

  // ------------------------------------------------------------ Data
  {
    id: 'grid',
    name: 'Data Grid',
    style: 'Data',
    blurb: 'Time on top, six stats in a tidy grid below.',
    build: () =>
      design('Data Grid', [
        t({ dataId: 'dateShort', y: 55, font: 'XTINY', color: GREY }),
        t({ dataId: 'time', y: 105, font: 'NUMBER_MEDIUM', aod: true }),
        line({ y: 150, length: 330, color: '#333333' }),
        line({ y: 245, length: 330, color: '#333333' }),
        line({ x: 140, y: 245, length: 180, angle: 90, color: '#333333' }),
        line({ x: 250, y: 245, length: 180, angle: 90, color: '#333333' }),
        ...tile('STEPS', 'steps', 85, 205, BLUE),
        ...tile('HR', 'heartRate', 195, 205, RED),
        ...tile('KCAL', 'calories', 305, 205, AMBER),
        ...tile('BODY', 'bodyBattery', 85, 295, GREEN),
        ...tile('STRESS', 'stress', 195, 295, ORANGE),
        ...tile('TEMP', 'temp', 305, 295, '#ffffff'),
        bar({ dataId: 'battery', y: 345, w: 70, h: 6, color: GREEN }),
      ]),
  },
  {
    id: 'rings',
    name: 'Activity Rings',
    style: 'Data',
    blurb: 'Three nested rings for steps, intensity and floors.',
    build: () =>
      design('Activity Rings', [
        arc({ dataId: 'stepPct', r: 186, width: 10, color: RED, bg: '#3a1210' }),
        arc({ dataId: 'intensityWeek', r: 170, width: 10, color: GREEN, bg: '#0f2e18' }),
        arc({ dataId: 'floorsUp', r: 154, width: 10, color: BLUE, bg: '#0e2238' }),
        t({ dataId: 'weekday', y: 120, font: 'XTINY', color: GREY }),
        t({ dataId: 'time', y: 185, font: 'NUMBER_HOT', aod: true }),
        t({ dataId: 'steps', x: 130, y: 260, font: 'TINY', color: RED, showUnit: false }),
        t({ dataId: 'intensityWeek', x: 260, y: 260, font: 'TINY', color: GREEN, showUnit: false }),
        t({ dataId: 'floorsUp', y: 295, font: 'TINY', color: BLUE, showUnit: false }),
      ]),
  },
  {
    id: 'cockpit',
    name: 'Cockpit',
    style: 'Data',
    blurb: 'Four gauges around the edge, like an instrument panel.',
    build: () =>
      design('Cockpit', [
        arc({ dataId: 'bodyBattery', start: 300, sweep: 120, r: 182, width: 12, color: GREEN }),
        arc({ dataId: 'stress', start: 30, sweep: 120, r: 182, width: 12, color: AMBER }),
        arc({ dataId: 'stepPct', start: 120, sweep: 120, r: 182, width: 12, color: BLUE }),
        arc({ dataId: 'battery', start: 210, sweep: 120, r: 182, width: 12, color: '#cccccc' }),
        t({ dataId: 'bodyBattery', y: 60, font: 'TINY', color: GREEN, showUnit: false }),
        t({ dataId: 'stress', x: 330, y: 195, font: 'TINY', color: AMBER, showUnit: false }),
        t({ dataId: 'steps', y: 330, font: 'TINY', color: BLUE, showUnit: false }),
        t({ dataId: 'battery', x: 62, y: 195, font: 'TINY', color: '#cccccc' }),
        t({ dataId: 'time', y: 180, font: 'NUMBER_HOT', aod: true }),
        t({ dataId: 'dateShort', y: 245, font: 'TINY', color: GREY }),
      ]),
  },

  // ------------------------------------------------------------ Sport
  {
    id: 'race',
    name: 'Race Ready',
    style: 'Sport',
    blurb: 'Race predictions for 5K to marathon, plus VO2 max.',
    build: () =>
      design('Race Ready', [
        t({ dataId: 'time', y: 95, font: 'NUMBER_MEDIUM', aod: true }),
        t({ dataId: 'vo2Run', y: 150, font: 'TINY', color: ORANGE, text: 'VO2 MAX ' }),
        line({ y: 180, length: 280, color: '#333333' }),
        t({ text: '5K', x: 110, y: 210, font: 'TINY', color: GREY, justify: 'left' }),
        t({ dataId: 'race5k', x: 280, y: 210, font: 'TINY', justify: 'right' }),
        t({ text: '10K', x: 110, y: 245, font: 'TINY', color: GREY, justify: 'left' }),
        t({ dataId: 'race10k', x: 280, y: 245, font: 'TINY', justify: 'right' }),
        t({ text: 'HALF', x: 110, y: 280, font: 'TINY', color: GREY, justify: 'left' }),
        t({ dataId: 'racehalf', x: 280, y: 280, font: 'TINY', justify: 'right' }),
        t({ text: 'FULL', x: 110, y: 315, font: 'TINY', color: GREY, justify: 'left' }),
        t({ dataId: 'racemarathon', x: 280, y: 315, font: 'TINY', justify: 'right' }),
      ]),
  },
  {
    id: 'coach',
    name: 'Coach',
    style: 'Sport',
    blurb: 'Training status, recovery time and weekly running distance.',
    build: () =>
      design('Coach', [
        arc({ dataId: 'intensityWeek', start: 220, sweep: 280, r: 185, width: 8, color: ORANGE }),
        t({ dataId: 'trainingStatus', y: 85, font: 'TINY', color: ORANGE }),
        t({ dataId: 'time', y: 165, font: 'NUMBER_HOT', aod: true }),
        ...tile('RECOVERY', 'recovery', 125, 265, '#ffffff'),
        ...tile('THIS WEEK', 'weeklyRun', 265, 265, BLUE),
        t({ dataId: 'heartRate', y: 330, font: 'TINY', color: RED }),
      ]),
  },
  {
    id: 'track',
    name: 'Track',
    style: 'Sport',
    blurb: 'A running-track oval with your step goal as the lap.',
    build: () =>
      design('Track', [
        shape('rect', { w: 300, h: 170, radius: 85, stroke: 10, color: '#7a2a12' }),
        shape('rect', { w: 270, h: 140, radius: 70, stroke: 2, color: '#d9d9d9' }),
        t({ dataId: 'time', y: 190, font: 'NUMBER_HOT', aod: true }),
        bar({ dataId: 'stepPct', y: 320, w: 160, h: 8, color: ORANGE }),
        t({ dataId: 'steps', y: 345, font: 'XTINY', color: GREY }),
        t({ dataId: 'weekday', y: 70, font: 'TINY', color: GREY }),
        t({ dataId: 'distanceDay', y: 290, font: 'TINY', color: ORANGE }),
      ]),
  },

  // ------------------------------------------------------------ Health
  {
    id: 'wellness',
    name: 'Wellness',
    style: 'Health',
    blurb: 'Body Battery ring with sleep, stress and resting heart rate.',
    build: () =>
      design('Wellness', [
        arc({ dataId: 'bodyBattery', r: 186, width: 10, color: GREEN, bg: '#0f2e18' }),
        t({ dataId: 'bodyBattery', y: 70, font: 'SMALL', color: GREEN, showUnit: false }),
        t({ dataId: 'time', y: 160, font: 'NUMBER_HOT', aod: true }),
        t({ dataId: 'dateShort', y: 220, font: 'TINY', color: GREY }),
        ...tile('SLEEP', 'sleepScore', 105, 290, PURPLE),
        ...tile('STRESS', 'stress', 195, 290, AMBER),
        ...tile('REST HR', 'restingHr', 285, 290, RED),
      ]),
  },
  {
    id: 'vitals',
    name: 'Vitals',
    style: 'Health',
    blurb: 'Big live heart rate, with Pulse Ox and breathing rate.',
    build: () =>
      design('Vitals', [
        t({ dataId: 'time', y: 85, font: 'NUMBER_MILD', aod: true }),
        t({ dataId: 'heartRate', y: 190, font: 'NUMBER_HOT', color: RED, showUnit: false }),
        t({ text: 'BPM', y: 250, font: 'XTINY', color: RED }),
        ...tile('SPO2', 'pulseOx', 120, 310, BLUE),
        ...tile('BREATH', 'respiration', 270, 310, '#4dd0e1'),
        bar({ dataId: 'stress', y: 355, w: 90, h: 5, color: AMBER }),
      ]),
  },

  // ------------------------------------------------------------ Analog
  {
    id: 'field',
    name: 'Field Watch',
    style: 'Analog',
    blurb: 'Classic hour markers, hands and a date window at 3.',
    build: () =>
      design('Field Watch', [
        ticks({ count: 12, majorLen: 26, width: 6, color: '#e0e0e0', aod: true }),
        shape('rect', { x: 300, y: 195, w: 52, h: 36, radius: 4, stroke: 2, color: '#666666' }),
        t({ dataId: 'day', x: 300, y: 195, font: 'SMALL', color: ORANGE }),
        t({ dataId: 'steps', y: 280, font: 'TINY', color: GREY, showUnit: false }),
        hands({ hourColor: '#e0e0e0', minColor: '#e0e0e0', secColor: ORANGE, aod: true }),
      ]),
  },
  {
    id: 'chrono',
    name: 'Chronograph',
    style: 'Analog',
    blurb: 'Three subdials for battery, steps and Body Battery.',
    build: () =>
      design('Chronograph', [
        ticks({ aod: true }),
        arc({ dataId: 'battery', x: 195, y: 110, r: 38, width: 6, color: '#cccccc' }),
        arc({ dataId: 'stepPct', x: 110, y: 205, r: 38, width: 6, color: BLUE }),
        arc({ dataId: 'bodyBattery', x: 280, y: 205, r: 38, width: 6, color: GREEN }),
        t({ dataId: 'battery', x: 195, y: 110, font: 'XTINY', color: '#cccccc', showUnit: false }),
        t({ dataId: 'stepPct', x: 110, y: 205, font: 'XTINY', color: BLUE, showUnit: false }),
        t({ dataId: 'bodyBattery', x: 280, y: 205, font: 'XTINY', color: GREEN, showUnit: false }),
        t({ dataId: 'dateShort', y: 290, font: 'XTINY', color: GREY }),
        hands({ hourLen: 90, minLen: 145, secColor: RED, aod: true }),
      ]),
  },

  // ------------------------------------------------------------ Outdoor
  {
    id: 'sun',
    name: 'Sun Tracker',
    style: 'Outdoor',
    blurb: 'Sunrise, sunset, weather and altitude for days outside.',
    build: () =>
      design('Sun Tracker', [
        arc({ dataId: null, start: 270, sweep: 180, r: 180, width: 4, color: '#ffb74d', bg: null }),
        t({ dataId: 'sunrise', x: 70, y: 150, font: 'XTINY', color: '#ffb74d' }),
        t({ dataId: 'sunset', x: 320, y: 150, font: 'XTINY', color: '#ffb74d' }),
        t({ dataId: 'condition', y: 85, font: 'TINY', color: '#ffffff' }),
        t({ dataId: 'time', y: 175, font: 'NUMBER_HOT', aod: true }),
        t({ dataId: 'temp', x: 125, y: 255, font: 'SMALL', color: '#ffffff' }),
        t({ dataId: 'rainChance', x: 265, y: 255, font: 'SMALL', color: BLUE }),
        t({ dataId: 'altitude', y: 305, font: 'TINY', color: GREEN }),
        t({ dataId: 'moon', y: 345, font: 'XTINY', color: GREY }),
      ]),
  },
  {
    id: 'lcd',
    name: 'Retro LCD',
    style: 'Outdoor',
    blurb: 'Green-on-black digital look with boxed data panels.',
    build: () =>
      design(
        'Retro LCD',
        [
          shape('rect', { y: 175, w: 290, h: 110, radius: 8, stroke: 2, color: '#2f6b3f' }),
          t({ dataId: 'weekday', x: 75, y: 95, font: 'TINY', color: '#7cfc9a', justify: 'left' }),
          t({ dataId: 'dateNumeric', x: 315, y: 95, font: 'TINY', color: '#7cfc9a', justify: 'right' }),
          t({ dataId: 'time', y: 175, font: 'NUMBER_HOT', color: '#7cfc9a', aod: true }),
          shape('rect', { x: 130, y: 275, w: 115, h: 50, radius: 6, stroke: 2, color: '#2f6b3f' }),
          shape('rect', { x: 260, y: 275, w: 115, h: 50, radius: 6, stroke: 2, color: '#2f6b3f' }),
          t({ dataId: 'steps', x: 130, y: 275, font: 'TINY', color: '#7cfc9a', showUnit: false }),
          t({ dataId: 'heartRate', x: 260, y: 275, font: 'TINY', color: '#7cfc9a' }),
          t({ dataId: 'battery', y: 335, font: 'XTINY', color: '#4caf6a' }),
        ],
        '#06140a',
      ),
  },
]

// ------------------------------------------------------------------ blocks

export interface Block {
  id: string
  name: string
  blurb: string
  build: () => El[]
}

export const BLOCKS: Block[] = [
  { id: 'bigTime', name: 'Big time + date', blurb: 'Large clock with the date under it.', build: () => [t({ dataId: 'time', y: 180, font: 'NUMBER_HOT', aod: true }), t({ dataId: 'dateShort', y: 245, font: 'TINY', color: GREY })] },
  {
    id: 'stackedTime',
    name: 'Stacked time',
    blurb: 'Hour above minute, two colours.',
    build: () => [t({ dataId: 'hour2', y: 140, font: 'NUMBER_THAI_HOT', aod: true }), t({ dataId: 'minute', y: 250, font: 'NUMBER_THAI_HOT', color: ORANGE, aod: true })],
  },
  { id: 'batteryRing', name: 'Battery ring', blurb: 'Thin ring around the edge.', build: () => [arc({ dataId: 'battery', r: 189, width: 6, color: GREEN })] },
  {
    id: 'activityRings',
    name: 'Activity rings',
    blurb: 'Steps, intensity and floors as nested rings.',
    build: () => [
      arc({ dataId: 'stepPct', r: 186, width: 8, color: RED, bg: '#3a1210' }),
      arc({ dataId: 'intensityWeek', r: 173, width: 8, color: GREEN, bg: '#0f2e18' }),
      arc({ dataId: 'floorsUp', r: 160, width: 8, color: BLUE, bg: '#0e2238' }),
    ],
  },
  {
    id: 'sideGauges',
    name: 'Body Battery + stress',
    blurb: 'Two side arcs with their values.',
    build: () => [
      arc({ dataId: 'bodyBattery', start: 210, sweep: 120, r: 182, width: 10, color: GREEN }),
      arc({ dataId: 'stress', start: 30, sweep: 120, r: 182, width: 10, color: AMBER }),
      t({ dataId: 'bodyBattery', x: 58, y: 195, font: 'TINY', color: GREEN, showUnit: false }),
      t({ dataId: 'stress', x: 332, y: 195, font: 'TINY', color: AMBER, showUnit: false }),
    ],
  },
  { id: 'hrTile', name: 'Heart rate tile', blurb: 'Label with live heart rate.', build: () => tile('HEART RATE', 'heartRate', 195, 300, RED) },
  { id: 'sleepTile', name: 'Sleep score tile', blurb: 'Label with last night’s sleep score.', build: () => tile('SLEEP', 'sleepScore', 195, 300, PURPLE) },
  {
    id: 'stepsBar',
    name: 'Steps bar',
    blurb: 'Step count over a goal progress bar.',
    build: () => [t({ dataId: 'steps', y: 300, font: 'TINY', color: BLUE, showUnit: false }), bar({ dataId: 'stepPct', y: 330, w: 140, h: 6, color: BLUE })],
  },
  {
    id: 'weather',
    name: 'Weather row',
    blurb: 'Condition, temperature and rain chance.',
    build: () => [
      t({ dataId: 'condition', y: 70, font: 'XTINY', color: GREY }),
      t({ dataId: 'temp', x: 150, y: 100, font: 'SMALL' }),
      t({ dataId: 'rainChance', x: 240, y: 100, font: 'SMALL', color: BLUE }),
    ],
  },
  {
    id: 'sun',
    name: 'Sunrise / sunset',
    blurb: 'Both times on either side.',
    build: () => [t({ dataId: 'sunrise', x: 90, y: 260, font: 'XTINY', color: '#ffb74d' }), t({ dataId: 'sunset', x: 300, y: 260, font: 'XTINY', color: '#ffb74d' })],
  },
  {
    id: 'race',
    name: 'Race predictions',
    blurb: '5K and 10K predicted times.',
    build: () => [
      t({ dataId: 'race5k', x: 125, y: 300, font: 'TINY', text: '5K ', color: BLUE }),
      t({ dataId: 'race10k', x: 265, y: 300, font: 'TINY', text: '10K ', color: BLUE }),
    ],
  },
  {
    id: 'status',
    name: 'Status icons row',
    blurb: 'Phone link, notifications and alarms.',
    build: () => [
      t({ dataId: 'phone', x: 150, y: 50, font: 'XTINY', color: GREY }),
      t({ dataId: 'notifications', x: 195, y: 50, font: 'XTINY', color: GREY }),
      t({ dataId: 'alarms', x: 240, y: 50, font: 'XTINY', color: GREY }),
    ],
  },
  { id: 'dial', name: 'Analog dial', blurb: 'Minute ticks and hands.', build: () => [ticks({ aod: true }), hands({ aod: true })] },
  {
    id: 'cross',
    name: 'Quadrant lines',
    blurb: 'Split the face into four.',
    build: () => [line({ length: 340, color: '#333333' }), line({ length: 340, angle: 90, color: '#333333' })],
  },
]
