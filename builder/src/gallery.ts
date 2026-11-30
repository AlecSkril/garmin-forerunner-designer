// Inspiration gallery: ready-made faces modelled on the styles that are
// popular on the Forerunner 570, plus reusable "blocks" (small groups of
// elements) you can drop onto any face. All coordinates are in the 390×390
// space, so every face also scales to the 47mm screen.

import { arc, bar, design, hands, line, shape, t, ticks, type Design, type El, type FontId } from './model'

export const STYLES = ['Sleek', 'Bold', 'Data', 'Sport', 'Health', 'Analog', 'Outdoor'] as const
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

// Point on a circle around the centre, `deg` clockwise from 12 o'clock.
const polar = (r: number, deg: number) => ({ x: 195 + r * Math.sin((deg * Math.PI) / 180), y: 195 - r * Math.cos((deg * Math.PI) / 180) })

// Hour numerals around the dial. `only` limits which hours are shown.
const numerals = (r: number, color: string, font: FontId = 'SMALL', only?: number[]) =>
  (only ?? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).map((h) => t({ text: String(h), ...polar(r, (h % 12) * 30), font, color }))

// N / E / S / W around the edge, with N highlighted.
const compass = (r: number, color: string, north = RED) =>
  ['N', 'E', 'S', 'W'].map((c, i) => t({ text: c, ...polar(r, i * 90), font: 'TINY', color: i === 0 ? north : color }))

// Five coloured heart-rate zone segments in a row.
const zoneStrip = (y: number, w = 200) => {
  const cols = ['#9e9e9e', BLUE, GREEN, AMBER, RED]
  const seg = w / 5
  return cols.map((color, i) => shape('rect', { x: 195 - w / 2 + seg * (i + 0.5), y, w: seg - 4, h: 8, radius: 3, fill: true, color }))
}

// Small value in each corner area of a round face.
const corners = (ids: [string, string, string, string], colors: [string, string, string, string]) =>
  ids.map((dataId, i) => t({ dataId, ...polar(150, 315 + i * 90), font: 'TINY', color: colors[i], showUnit: false }))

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
  // ------------------------------------------------------------ More: inspired by smartwatch classics
  {
    id: 'modular',
    name: 'Modular',
    style: 'Data',
    blurb: 'Date and time on top, one wide panel, three small stats.',
    build: () =>
      design('Modular', [
        t({ dataId: 'dateShort', x: 80, y: 95, font: 'TINY', color: ORANGE, justify: 'left' }),
        t({ dataId: 'time', x: 310, y: 95, font: 'NUMBER_MILD', justify: 'right', aod: true }),
        shape('rect', { y: 185, w: 300, h: 90, radius: 14, stroke: 2, color: '#333333' }),
        t({ text: 'STEPS TODAY', x: 60, y: 160, font: 'XTINY', color: DIM, justify: 'left' }),
        t({ dataId: 'steps', x: 60, y: 195, font: 'MEDIUM', color: BLUE, justify: 'left', showUnit: false }),
        bar({ dataId: 'stepPct', y: 218, w: 260, h: 6, color: BLUE }),
        ...tile('HR', 'heartRate', 110, 290, RED),
        ...tile('TEMP', 'temp', 195, 290, '#ffffff'),
        ...tile('BATT', 'battery', 280, 290, GREEN),
      ]),
  },
  {
    id: 'compactDial',
    name: 'Compact',
    style: 'Analog',
    blurb: 'A small analog dial beside a column of stats.',
    build: () =>
      design('Compact', [
        ticks({ x: 130, y: 195, r: 85, count: 12, majorLen: 10, width: 3, aod: true }),
        hands({ x: 130, y: 195, hourLen: 45, minLen: 70, secLen: 75, width: 5, aod: true }),
        t({ dataId: 'weekday', x: 240, y: 120, font: 'XTINY', color: ORANGE, justify: 'left' }),
        t({ dataId: 'day', x: 240, y: 150, font: 'MEDIUM', justify: 'left' }),
        t({ dataId: 'heartRate', x: 240, y: 205, font: 'TINY', color: RED, justify: 'left' }),
        t({ dataId: 'steps', x: 240, y: 240, font: 'TINY', color: BLUE, justify: 'left', showUnit: false }),
        t({ dataId: 'temp', x: 240, y: 275, font: 'TINY', justify: 'left' }),
      ]),
  },
  {
    id: 'infodial',
    name: 'Info Dial',
    style: 'Analog',
    blurb: 'Analog hands with a stat in every corner and three subdials.',
    build: () =>
      design('Info Dial', [
        ticks({ r: 190, majorLen: 14, minorLen: 5, width: 2, color: '#777777', aod: true }),
        ...corners(['bodyBattery', 'temp', 'steps', 'heartRate'], [GREEN, '#ffffff', BLUE, RED]),
        arc({ dataId: 'battery', x: 195, y: 120, r: 30, width: 5, color: '#cccccc' }),
        arc({ dataId: 'stepPct', x: 120, y: 195, r: 30, width: 5, color: BLUE }),
        arc({ dataId: 'stress', x: 270, y: 195, r: 30, width: 5, color: AMBER }),
        t({ dataId: 'dateShort', y: 270, font: 'XTINY', color: ORANGE }),
        hands({ hourLen: 85, minLen: 140, secColor: ORANGE, aod: true }),
      ]),
  },
  {
    id: 'numerals',
    name: 'Numerals',
    style: 'Analog',
    blurb: 'All twelve hour numbers around a clean dial.',
    build: () =>
      design('Numerals', [
        ...numerals(160, '#e8e8e8', 'MEDIUM'),
        t({ dataId: 'dateShort', y: 260, font: 'XTINY', color: ORANGE }),
        hands({ hourLen: 90, minLen: 135, secLen: 150, width: 7, secColor: ORANGE, aod: true }),
      ]),
  },
  {
    id: 'cardinal',
    name: 'Cardinal',
    style: 'Analog',
    blurb: 'Big 12, 3, 6 and 9 with fine minute ticks.',
    build: () =>
      design('Cardinal', [
        ticks({ r: 192, count: 60, majorLen: 0, minorLen: 6, width: 2, color: '#666666' }),
        ...numerals(150, '#ffffff', 'NUMBER_MILD', [12, 3, 6, 9]),
        t({ dataId: 'weekday', y: 255, font: 'XTINY', color: GREY }),
        hands({ hourLen: 80, minLen: 125, secLen: 0, width: 9, hourColor: '#ffffff', minColor: ORANGE, aod: true }),
      ]),
  },
  {
    id: 'xl',
    name: 'X-Large',
    style: 'Bold',
    blurb: 'Time so big it fills the screen. Nothing else.',
    build: () =>
      design('X-Large', [
        t({ dataId: 'hour2', y: 130, font: 'NUMBER_THAI_HOT', color: ORANGE, aod: true }),
        t({ dataId: 'minute', y: 260, font: 'NUMBER_THAI_HOT', color: ORANGE, aod: true }),
      ]),
  },
  {
    id: 'colorblock',
    name: 'Colour Block',
    style: 'Bold',
    blurb: 'Solid orange face with black type. Loud on purpose.',
    build: () =>
      design(
        'Colour Block',
        [
          t({ dataId: 'weekday', y: 105, font: 'TINY', color: '#000000' }),
          t({ dataId: 'time', y: 195, font: 'NUMBER_THAI_HOT', color: '#000000', aod: true }),
          t({ dataId: 'steps', y: 290, font: 'TINY', color: '#000000', showUnit: false }),
        ],
        ORANGE,
      ),
  },
  {
    id: 'stripes',
    name: 'Stripes',
    style: 'Bold',
    blurb: 'Diagonal colour stripes behind a big clock.',
    build: () =>
      design('Stripes', [
        ...[RED, AMBER, '#ffd600', GREEN, BLUE, PURPLE].map((color, i) => line({ x: 195 + (i - 2.5) * 36, y: 195, length: 420, angle: 60, stroke: 30, color })),
        shape('circle', { w: 230, h: 230, fill: true, color: '#000000' }),
        t({ dataId: 'time', y: 185, font: 'NUMBER_HOT', aod: true }),
        t({ dataId: 'dateShort', y: 245, font: 'TINY', color: GREY }),
      ]),
  },
  {
    id: 'bighour',
    name: 'Big Hour',
    style: 'Bold',
    blurb: 'A giant hour number, with minutes and date tucked beside it.',
    build: () =>
      design('Big Hour', [
        t({ dataId: 'hour', x: 215, y: 195, font: 'NUMBER_THAI_HOT', justify: 'right', aod: true }),
        t({ dataId: 'minute', x: 230, y: 170, font: 'NUMBER_MILD', color: ORANGE, justify: 'left', aod: true }),
        t({ dataId: 'weekday', x: 232, y: 225, font: 'XTINY', color: GREY, justify: 'left' }),
        t({ dataId: 'day', x: 290, y: 225, font: 'XTINY', color: GREY, justify: 'left' }),
      ]),
  },
  {
    id: 'type',
    name: 'Typewriter',
    style: 'Sleek',
    blurb: 'Everything written out in small type, left aligned.',
    build: () =>
      design('Typewriter', [
        t({ dataId: 'dateLong', x: 70, y: 140, font: 'TINY', color: GREY, justify: 'left' }),
        t({ dataId: 'time', x: 66, y: 200, font: 'NUMBER_HOT', justify: 'left', aod: true }),
        t({ dataId: 'condition', x: 70, y: 260, font: 'XTINY', color: GREY, justify: 'left' }),
        t({ dataId: 'temp', x: 70, y: 285, font: 'TINY', justify: 'left' }),
      ]),
  },
  {
    id: 'zones',
    name: 'Heart Zones',
    style: 'Sport',
    blurb: 'Live heart rate over a five-zone colour strip.',
    build: () =>
      design('Heart Zones', [
        t({ dataId: 'time', y: 95, font: 'NUMBER_MEDIUM', aod: true }),
        t({ dataId: 'heartRate', y: 200, font: 'NUMBER_HOT', color: RED, showUnit: false }),
        t({ text: 'BPM', y: 255, font: 'XTINY', color: DIM }),
        ...zoneStrip(285),
        t({ dataId: 'restingHr', y: 320, font: 'XTINY', color: GREY, text: 'REST ' }),
      ]),
  },
  {
    id: 'pace',
    name: 'Pace Chart',
    style: 'Sport',
    blurb: 'Predicted pace per km for 5K up to marathon.',
    build: () =>
      design('Pace Chart', [
        t({ dataId: 'time', y: 90, font: 'NUMBER_MEDIUM', aod: true }),
        t({ text: 'PREDICTED PACE', y: 145, font: 'XTINY', color: ORANGE }),
        ...(['5k', '10k', 'half', 'marathon'] as const).flatMap((k, i) => [
          t({ text: ['5K', '10K', 'HALF', 'FULL'][i], x: 105, y: 185 + i * 35, font: 'TINY', color: GREY, justify: 'left' }),
          t({ dataId: `pace${k}`, x: 285, y: 185 + i * 35, font: 'TINY', justify: 'right' }),
        ]),
      ]),
  },
  {
    id: 'breathe',
    name: 'Calm',
    style: 'Health',
    blurb: 'Soft overlapping circles with stress and breathing rate.',
    build: () =>
      design('Calm', [
        ...[0, 60, 120, 180, 240, 300].map((deg) => shape('circle', { ...polar(55, deg), w: 120, h: 120, stroke: 2, color: '#26a69a' })),
        t({ dataId: 'time', y: 195, font: 'NUMBER_MILD', aod: true }),
        t({ dataId: 'stress', x: 140, y: 330, font: 'XTINY', color: AMBER, text: 'STRESS ', showUnit: false }),
        t({ dataId: 'respiration', x: 250, y: 330, font: 'XTINY', color: '#4dd0e1', text: 'BREATH ', showUnit: false }),
      ]),
  },
  {
    id: 'sleep',
    name: 'Morning Report',
    style: 'Health',
    blurb: 'Sleep score, Body Battery and recovery to start the day.',
    build: () =>
      design('Morning Report', [
        arc({ dataId: 'sleepScore', start: 225, sweep: 270, r: 180, width: 12, color: PURPLE, bg: '#1e1438' }),
        t({ text: 'SLEEP', y: 75, font: 'XTINY', color: DIM }),
        t({ dataId: 'sleepScore', y: 110, font: 'MEDIUM', color: PURPLE, showUnit: false }),
        t({ dataId: 'time', y: 195, font: 'NUMBER_HOT', aod: true }),
        ...tile('BODY', 'bodyBattery', 140, 285, GREEN),
        ...tile('RECOVER', 'recovery', 250, 285, '#ffffff'),
      ]),
  },
  {
    id: 'compass',
    name: 'Wayfinder',
    style: 'Outdoor',
    blurb: 'Compass ring with altitude, pressure and sunset.',
    build: () =>
      design('Wayfinder', [
        ticks({ r: 192, majorLen: 12, minorLen: 5, width: 2, color: '#666666' }),
        ...compass(160, '#bbbbbb'),
        t({ dataId: 'time', y: 185, font: 'NUMBER_HOT', aod: true }),
        t({ dataId: 'altitude', x: 140, y: 250, font: 'TINY', color: GREEN }),
        t({ dataId: 'sunset', x: 250, y: 250, font: 'TINY', color: '#ffb74d' }),
        t({ dataId: 'pressure', y: 115, font: 'XTINY', color: GREY }),
      ]),
  },
  {
    id: 'night',
    name: 'Night Vision',
    style: 'Outdoor',
    blurb: 'All-red display that keeps your eyes adjusted to the dark.',
    build: () =>
      design('Night Vision', [
        ...compass(170, '#7f1d1d', '#ef4444'),
        t({ dataId: 'time', y: 180, font: 'NUMBER_HOT', color: '#ef4444', aod: true }),
        t({ dataId: 'dateShort', y: 240, font: 'TINY', color: '#991b1b' }),
        t({ dataId: 'moon', y: 280, font: 'XTINY', color: '#991b1b' }),
      ]),
  },
  {
    id: 'lunar',
    name: 'Lunar',
    style: 'Outdoor',
    blurb: 'Moon phase, sunrise and sunset around a quiet clock.',
    build: () =>
      design('Lunar', [
        shape('circle', { y: 95, w: 56, h: 56, fill: true, color: '#d8d4c8' }),
        shape('circle', { x: 210, y: 90, w: 50, h: 50, fill: true, color: '#000000' }),
        t({ dataId: 'moon', y: 145, font: 'XTINY', color: GREY }),
        t({ dataId: 'time', y: 205, font: 'NUMBER_HOT', aod: true }),
        t({ dataId: 'sunrise', x: 130, y: 275, font: 'TINY', color: '#ffb74d' }),
        t({ dataId: 'sunset', x: 260, y: 275, font: 'TINY', color: '#ff7043' }),
      ]),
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

  { id: 'numerals', name: 'Hour numerals', blurb: '1 to 12 around the dial.', build: () => numerals(160, '#e8e8e8', 'SMALL') },
  { id: 'cardinal', name: '12 · 3 · 6 · 9', blurb: 'Just the four main numerals, big.', build: () => numerals(150, '#ffffff', 'NUMBER_MILD', [12, 3, 6, 9]) },
  { id: 'compass', name: 'Compass letters', blurb: 'N, E, S and W around the edge.', build: () => compass(165, '#bbbbbb') },
  { id: 'corners', name: 'Corner stats', blurb: 'A small value in each corner.', build: () => corners(['bodyBattery', 'temp', 'steps', 'heartRate'], [GREEN, '#ffffff', BLUE, RED]) },
  {
    id: 'subdials',
    name: 'Three subdials',
    blurb: 'Battery, steps and stress as small rings.',
    build: () => [
      arc({ dataId: 'battery', x: 195, y: 120, r: 30, width: 5, color: '#cccccc' }),
      arc({ dataId: 'stepPct', x: 120, y: 195, r: 30, width: 5, color: BLUE }),
      arc({ dataId: 'stress', x: 270, y: 195, r: 30, width: 5, color: AMBER }),
    ],
  },
  { id: 'zones', name: 'Heart-zone strip', blurb: 'Five coloured zones with heart rate.', build: () => [...zoneStrip(300), t({ dataId: 'heartRate', y: 270, font: 'SMALL', color: RED })] },
  {
    id: 'modularRow',
    name: 'Three-stat row',
    blurb: 'Three labelled stats side by side.',
    build: () => [...tile('HR', 'heartRate', 110, 290, RED), ...tile('TEMP', 'temp', 195, 290, '#ffffff'), ...tile('BATT', 'battery', 280, 290, GREEN)],
  },
  {
    id: 'widePanel',
    name: 'Wide panel',
    blurb: 'Boxed stat with a progress bar.',
    build: () => [
      shape('rect', { y: 185, w: 300, h: 90, radius: 14, stroke: 2, color: '#333333' }),
      t({ text: 'STEPS TODAY', x: 60, y: 160, font: 'XTINY', color: DIM, justify: 'left' }),
      t({ dataId: 'steps', x: 60, y: 195, font: 'MEDIUM', color: BLUE, justify: 'left', showUnit: false }),
      bar({ dataId: 'stepPct', y: 218, w: 260, h: 6, color: BLUE }),
    ],
  },
  {
    id: 'dateWindow',
    name: 'Date window',
    blurb: 'Boxed day number at 3 o’clock.',
    build: () => [shape('rect', { x: 300, y: 195, w: 52, h: 36, radius: 4, stroke: 2, color: '#666666' }), t({ dataId: 'day', x: 300, y: 195, font: 'SMALL', color: ORANGE })],
  },
  { id: 'secondsRing', name: 'Seconds ring', blurb: 'Thin ring that sweeps with the seconds.', build: () => [arc({ dataId: 'second', r: 190, width: 3, color: ORANGE, bg: null })] },
  {
    id: 'moonBlock',
    name: 'Moon phase',
    blurb: 'Crescent moon with the phase name.',
    build: () => [
      shape('circle', { y: 95, w: 56, h: 56, fill: true, color: '#d8d4c8' }),
      shape('circle', { x: 210, y: 90, w: 50, h: 50, fill: true, color: '#000000' }),
      t({ dataId: 'moon', y: 145, font: 'XTINY', color: GREY }),
    ],
  },
  {
    id: 'paceBlock',
    name: 'Pace predictions',
    blurb: '5K and 10K predicted pace.',
    build: () => [
      t({ dataId: 'pace5k', x: 125, y: 330, font: 'XTINY', text: '5K ', color: ORANGE }),
      t({ dataId: 'pace10k', x: 265, y: 330, font: 'XTINY', text: '10K ', color: ORANGE }),
    ],
  },
  {
    id: 'outdoorRow',
    name: 'Altitude + pressure',
    blurb: 'Two outdoor readings side by side.',
    build: () => [t({ dataId: 'altitude', x: 130, y: 300, font: 'TINY', color: GREEN }), t({ dataId: 'pressure', x: 265, y: 300, font: 'TINY', color: GREY })],
  },
  { id: 'sleepBlock', name: 'Sleep ring', blurb: 'Sleep score as a ring with its value.', build: () => [arc({ dataId: 'sleepScore', start: 225, sweep: 270, r: 180, width: 10, color: PURPLE, bg: '#1e1438' }), t({ dataId: 'sleepScore', y: 75, font: 'SMALL', color: PURPLE, showUnit: false })] },
]
