// Turns a Design into a Connect IQ watch face view (Monkey C) plus the
// manifest permissions it needs.

import { DATA_BY_ID } from './dataBank'
import { fmtMinute, SIZE, type Design, type El } from './model'

const f = (v: number) => (v / SIZE).toFixed(4)
const X = (v: number, off: boolean) => `w * ${f(v)}${off ? ' + ox' : ''}`
const Y = (v: number, off: boolean) => `h * ${f(v)}${off ? ' + oy' : ''}`
const L = (v: number) => `w * ${f(v)}` // a length
const PEN = (v: number) => `_pen(w * ${f(v)})`
const hex = (c: string) => '0x' + c.replace('#', '').toUpperCase().padStart(6, '0')
const str = (s: string) => '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'

const WEATHER_CONDITIONS = [
  'CLEAR', 'PARTLY CLOUDY', 'MOSTLY CLOUDY', 'RAIN', 'SNOW', 'WINDY', 'THUNDERSTORMS', 'WINTRY MIX', 'FOG', 'HAZY',
  'HAIL', 'SCATTERED SHOWERS', 'SCATTERED STORMS', 'PRECIPITATION', 'LIGHT RAIN', 'HEAVY RAIN', 'LIGHT SNOW',
  'HEAVY SNOW', 'LIGHT RAIN/SNOW', 'HEAVY RAIN/SNOW', 'CLOUDY', 'RAIN/SNOW', 'PARTLY CLEAR', 'MOSTLY CLEAR',
  'LIGHT SHOWERS', 'SHOWERS', 'HEAVY SHOWERS', 'CHANCE OF SHOWERS', 'CHANCE OF STORMS', 'MIST', 'DUST', 'DRIZZLE',
  'TORNADO', 'SMOKE', 'ICE', 'SAND', 'SQUALL', 'SANDSTORM', 'VOLCANIC ASH', 'HAZE', 'FAIR', 'HURRICANE',
  'TROPICAL STORM', 'CHANCE OF SNOW', 'CHANCE OF RAIN/SNOW', 'CLOUDY, RAIN LIKELY', 'CLOUDY, SNOW LIKELY',
  'CLOUDY, RAIN/SNOW LIKELY', 'FLURRIES', 'FREEZING RAIN', 'SLEET', 'ICE/SNOW', 'THIN CLOUDS', 'UNKNOWN',
]

const COMP_HELPER = `    private function _comp(type) {
        try {
            return Complications.getComplication(new Complications.Id(type)).value;
        } catch (e) {
            return null;
        }
    }

`

const WINDOW_HELPERS = `    private function _minuteOfDay() as Number {
        var c = System.getClockTime();
        return c.hour * 60 + c.min;
    }

    // True if minute-of-day t is in [from, until). Wraps past midnight when from > until.
    private function _inWin(t as Number, from as Number, until as Number) as Boolean {
        return from <= until ? (t >= from && t < until) : (t >= from || t < until);
    }

`

export const fnName = (id: string) => `d_${id}`
export const progName = (id: string) => `p_${id}`

// The text an element shows, as a Monkey C String expression.
function textExpr(el: Extract<El, { type: 'text' }>): string {
  if (!el.dataId) return str(el.text)
  const item = DATA_BY_ID[el.dataId]
  const parts: string[] = []
  if (el.text) parts.push(str(el.text))
  parts.push(`${fnName(el.dataId)}()`)
  if (el.showUnit && item?.unit) parts.push(str(item.unit))
  if (el.suffix) parts.push(str(el.suffix))
  return parts.join(' + ')
}

const progress = (dataId: string | null) =>
  dataId && DATA_BY_ID[dataId]?.progress ? `${progName(dataId)}()` : dataId ? 'null' : '1.0'

function elementCode(el: El, low: boolean): string[] {
  const off = low
  const col = (c: string) => (low ? 'aod' : hex(c))
  switch (el.type) {
    case 'text': {
      const just = { left: 'LEFT', center: 'CENTER', right: 'RIGHT' }[el.justify]
      return [
        `dc.setColor(${col(el.color)}, Graphics.COLOR_TRANSPARENT);`,
        `dc.drawText(${X(el.x, off)}, ${Y(el.y, off)}, Graphics.FONT_${el.font}, ${textExpr(el)}, Graphics.TEXT_JUSTIFY_${just} | Graphics.TEXT_JUSTIFY_VCENTER);`,
      ]
    }
    case 'arc':
      return [
        `_gauge(dc, ${X(el.x, off)}, ${Y(el.y, off)}, ${L(el.r)}, ${PEN(el.width)}, ${el.start}, ${el.sweep}, ${progress(el.dataId)}, ${col(el.color)}, ${low || !el.bg ? -1 : hex(el.bg)});`,
      ]
    case 'bar':
      return [
        `_bar(dc, ${X(el.x - el.w / 2, off)}, ${Y(el.y - el.h / 2, off)}, ${L(el.w)}, ${L(el.h)}, ${progress(el.dataId)}, ${col(el.color)}, ${low || !el.bg ? -1 : hex(el.bg)});`,
      ]
    case 'circle':
      return [
        `dc.setColor(${col(el.color)}, Graphics.COLOR_TRANSPARENT);`,
        el.fill
          ? `dc.fillCircle(${X(el.x, off)}, ${Y(el.y, off)}, ${L(el.w / 2)});`
          : `dc.setPenWidth(${PEN(el.stroke)});\ndc.drawCircle(${X(el.x, off)}, ${Y(el.y, off)}, ${L(el.w / 2)});`,
      ]
    case 'rect': {
      const args = `${X(el.x - el.w / 2, off)}, ${Y(el.y - el.h / 2, off)}, ${L(el.w)}, ${L(el.h)}, ${L(el.radius)}`
      return [
        `dc.setColor(${col(el.color)}, Graphics.COLOR_TRANSPARENT);`,
        el.fill ? `dc.fillRoundedRectangle(${args});` : `dc.setPenWidth(${PEN(el.stroke)});\ndc.drawRoundedRectangle(${args});`,
      ]
    }
    case 'line': {
      const a = (el.angle * Math.PI) / 180
      const dx = (Math.cos(a) * el.length) / 2
      const dy = (Math.sin(a) * el.length) / 2
      return [
        `dc.setColor(${col(el.color)}, Graphics.COLOR_TRANSPARENT);`,
        `dc.setPenWidth(${PEN(el.stroke)});`,
        `dc.drawLine(${X(el.x - dx, off)}, ${Y(el.y - dy, off)}, ${X(el.x + dx, off)}, ${Y(el.y + dy, off)});`,
      ]
    }
    case 'hands':
      return [
        `_hands(dc, ${X(el.x, off)}, ${Y(el.y, off)}, ${L(el.hourLen)}, ${L(el.minLen)}, ${L(el.secLen)}, ${PEN(el.width)}, ${col(el.hourColor)}, ${col(el.minColor)}, ${col(el.secColor)}, ${low ? 'false' : '_awake'});`,
      ]
    case 'ticks':
      return [
        `dc.setColor(${col(el.color)}, Graphics.COLOR_TRANSPARENT);`,
        `_ticks(dc, ${X(el.x, off)}, ${Y(el.y, off)}, ${L(el.r)}, ${el.count}, ${L(el.majorLen)}, ${L(el.minorLen)}, ${PEN(el.width)});`,
      ]
  }
}

const indent = (lines: string[], n: number) =>
  lines.flatMap((l) => l.split('\n')).map((l) => ' '.repeat(n) + l).join('\n')

export function usedDataIds(design: Design): string[] {
  const ids = new Set<string>()
  for (const el of design.elements) if ('dataId' in el && el.dataId && DATA_BY_ID[el.dataId]) ids.add(el.dataId)
  return [...ids]
}

export function requiredPermissions(design: Design): string[] {
  const p = new Set<string>()
  for (const id of usedDataIds(design)) {
    const perm = DATA_BY_ID[id].permission
    if (perm) p.add(perm)
  }
  return [...p].sort()
}

export function generateView(design: Design): string {
  const ids = usedDataIds(design)
  const perms = requiredPermissions(design)
  const progIds = new Set<string>()
  for (const el of design.elements)
    if ((el.type === 'arc' || el.type === 'bar') && el.dataId && DATA_BY_ID[el.dataId]?.progress) progIds.add(el.dataId)

  // Elements with a time window are wrapped in an `if` on the minute of the day.
  const scheduled = (el: El, code: string[]) =>
    el.window
      ? [`if (_inWin(now, ${el.window.from}, ${el.window.until})) { // ${fmtMinute(el.window.from)}-${fmtMinute(el.window.until)}`, ...code.flatMap((l) => l.split('\n')).map((l) => '    ' + l), '}']
      : code
  const nowLine = (els: El[]) => (els.some((e) => e.window) ? ['var now = _minuteOfDay();'] : [])
  const lowEls = design.elements.filter((el) => el.aod)
  const normal = [
    ...nowLine(design.elements),
    ...design.elements.map(
      (el) => `// ${el.type}${'dataId' in el && el.dataId ? ` (${el.dataId})` : ''}\n` + scheduled(el, elementCode(el, false)).join('\n'),
    ),
  ]
  const low = [...nowLine(lowEls), ...lowEls.map((el) => scheduled(el, elementCode(el, true)).join('\n'))]
  const hasWindows = design.elements.some((e) => e.window)

  const dataFns = ids.map((id) => `    private function ${fnName(id)}() as String {\n${indent(DATA_BY_ID[id].body.split('\n'), 8)}\n    }`)
  const progFns = [...progIds].map((id) => `    private function ${progName(id)}() {\n${indent(DATA_BY_ID[id].progress!.split('\n'), 8)}\n    }`)

  const imports = ['Activity', 'ActivityMonitor', 'Graphics', 'Lang', 'Math', 'System', 'Time', 'Time.Gregorian', 'WatchUi', 'Weather']
  if (perms.includes('UserProfile')) imports.push('UserProfile')
  if (perms.includes('ComplicationSubscriber')) imports.push('Complications')

  return `// GENERATED by Garmin Forerunner Designer (builder/). Edits here are overwritten
// the next time you press "Save to project". Design: ${design.name}
${imports.sort().map((m) => `import Toybox.${m};`).join('\n')}

class RunFaceView extends WatchUi.WatchFace {

    private var _awake as Boolean = true;

    function initialize() {
        WatchFace.initialize();
    }

    function onLayout(dc as Dc) as Void {
    }

    function onUpdate(dc as Dc) as Void {
        var w = dc.getWidth().toFloat();
        var h = dc.getHeight().toFloat();
        dc.setColor(${hex(design.background)}, ${hex(design.background)});
        dc.clear();
        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }
        if (!_awake && System.getDeviceSettings().requiresBurnInProtection) {
            dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
            dc.clear();
            drawLowPower(dc, w, h);
        } else {
            drawNormal(dc, w, h);
        }
    }

    // Always-on mode on AMOLED: only elements marked "always-on", one dim
    // colour, shifted a few pixels each minute to prevent burn-in.
    private function drawLowPower(dc as Dc, w as Float, h as Float) as Void {
${lowEls.length ? `        var m = System.getClockTime().min;
        var ox = ((m % 7) * 4 - 12).toFloat();
        var oy = ((m % 5) * 6 - 12).toFloat();
        var aod = ${hex(design.aodColor)};
${indent(low, 8)}` : '        // (no elements marked always-on)'}
    }

    private function drawNormal(dc as Dc, w as Float, h as Float) as Void {
${design.elements.length ? indent(normal, 8) : '        // (empty design)'}
    }

    function onExitSleep() as Void {
        _awake = true;
        WatchUi.requestUpdate();
    }

    function onEnterSleep() as Void {
        _awake = false;
        WatchUi.requestUpdate();
    }

    // ------------------------------------------------------------ data

${[...dataFns, ...progFns].join('\n\n')}

    // ------------------------------------------------------------ helpers

    private function _s(v) as String {
        return v == null ? "--" : v.toString();
    }

    private function _hrN(hr as Number) as Number {
        if (!System.getDeviceSettings().is24Hour) {
            hr = hr % 12;
            if (hr == 0) { hr = 12; }
        }
        return hr;
    }

    private function _hr(hr as Number) as String {
        return _hrN(hr).toString();
    }

    private function _ratio(a, b) {
        if (a == null || b == null || b == 0) { return null; }
        var r = a.toFloat() / b;
        return r < 0 ? 0.0 : (r > 1 ? 1.0 : r);
    }

    private function _pct(a, b) as String {
        if (a == null || b == null || b == 0) { return "--"; }
        return (a * 100 / b).toNumber().toString();
    }

${perms.includes('ComplicationSubscriber') ? COMP_HELPER : ''}${hasWindows ? WINDOW_HELPERS : ''}    private function _metric() as Boolean {
        return System.getDeviceSettings().distanceUnits == System.UNIT_METRIC;
    }

    private function _dist(meters) as String {
        if (_metric()) { return (meters / 1000.0).format("%.1f") + " km"; }
        return (meters / 1609.344).format("%.1f") + " mi";
    }

    private function _elev(meters) as String {
        if (System.getDeviceSettings().elevationUnits == System.UNIT_METRIC) {
            return meters.toNumber().toString() + " m";
        }
        return (meters * 3.28084).toNumber().toString() + " ft";
    }

    private function _speed(mps) as String {
        if (_metric()) { return (mps * 3.6).toNumber().toString() + " km/h"; }
        return (mps * 2.23694).toNumber().toString() + " mph";
    }

    private function _temp(c) as String {
        if (c == null) { return "--"; }
        if (System.getDeviceSettings().temperatureUnits != System.UNIT_METRIC) {
            c = c * 9.0 / 5.0 + 32;
        }
        return Math.round(c).toNumber().toString() + "°";
    }

    private function _hms(sec) as String {
        if (sec == null) { return "--"; }
        var s = sec.toNumber();
        if (s <= 0) { return "--"; }
        var hrs = s / 3600;
        var mins = (s % 3600) / 60;
        if (hrs > 0) {
            return hrs.toString() + ":" + mins.format("%02d") + ":" + (s % 60).format("%02d");
        }
        return mins.toString() + ":" + (s % 60).format("%02d");
    }

    private function _pace(mps) as String {
        if (mps == null || mps <= 0) { return "--"; }
        var s = ((_metric() ? 1000.0 : 1609.344) / mps).toNumber();
        return (s / 60).toString() + ":" + (s % 60).format("%02d") + (_metric() ? "/km" : "/mi");
    }

    private function _tod(sec) as String {
        if (sec == null) { return "--"; }
        var s = sec.toNumber();
        return _hr(s / 3600) + ":" + ((s % 3600) / 60).format("%02d");
    }

    private function _doy() as Number {
        var d = Gregorian.info(Time.now(), Time.FORMAT_SHORT);
        var cum = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
        var y = d.year as Number;
        var mo = d.month as Number;
        var n = cum[mo - 1] + (d.day as Number);
        if (mo > 2 && y % 4 == 0 && (y % 100 != 0 || y % 400 == 0)) { n += 1; }
        return n;
    }

    // 0..1 through the lunar cycle (0 = new moon).
    private function _moon() {
        var p = (Time.now().value() - 947182440) / 86400.0 / 29.530588;
        return p - Math.floor(p);
    }

    private function _cond(c) as String {
        var names = [${WEATHER_CONDITIONS.map(str).join(', ')}];
        if (c == null || c < 0 || c >= names.size()) { return "--"; }
        return names[c];
    }

    private function _pen(v) as Number {
        var n = v.toNumber();
        return n < 1 ? 1 : n;
    }

    // Arc gauge. start/sweep are clock degrees (0 = 12 o'clock, clockwise).
    private function _gauge(dc as Dc, cx, cy, r, pen, start, sweep, frac, fg, bg) as Void {
        dc.setPenWidth(pen);
        if (bg != -1) {
            dc.setColor(bg, Graphics.COLOR_TRANSPARENT);
            _arc(dc, cx, cy, r, start, sweep);
        }
        if (frac == null || frac <= 0) { return; }
        if (frac > 1.0) { frac = 1.0; }
        dc.setColor(fg, Graphics.COLOR_TRANSPARENT);
        _arc(dc, cx, cy, r, start, sweep * frac);
    }

    private function _arc(dc as Dc, cx, cy, r, start, sweep) as Void {
        if (sweep < 1) { return; }
        if (sweep >= 359.5) {
            dc.drawCircle(cx, cy, r);
            return;
        }
        var a = 90 - start.toNumber();
        var b = a - sweep.toNumber();
        dc.drawArc(cx, cy, r, Graphics.ARC_CLOCKWISE, (a % 360 + 360) % 360, (b % 360 + 360) % 360);
    }

    private function _bar(dc as Dc, x, y, bw, bh, frac, fg, bg) as Void {
        var r = bh / 2;
        if (bg != -1) {
            dc.setColor(bg, Graphics.COLOR_TRANSPARENT);
            dc.fillRoundedRectangle(x, y, bw, bh, r);
        }
        if (frac == null || frac <= 0) { return; }
        if (frac > 1.0) { frac = 1.0; }
        var fw = bw * frac;
        if (fw < bh) { fw = bh; }
        dc.setColor(fg, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(x, y, fw, bh, r);
    }

    private function _hand(dc as Dc, cx, cy, deg, len, pen, col) as Void {
        var a = Math.toRadians(deg);
        dc.setPenWidth(pen);
        dc.setColor(col, Graphics.COLOR_TRANSPARENT);
        dc.drawLine(cx, cy, cx + len * Math.sin(a), cy - len * Math.cos(a));
    }

    private function _hands(dc as Dc, cx, cy, hl, ml, sl, pen, hc, mc, sc, showSec) as Void {
        var c = System.getClockTime();
        _hand(dc, cx, cy, ((c.hour % 12) + c.min / 60.0) * 30.0, hl, pen, hc);
        _hand(dc, cx, cy, (c.min + c.sec / 60.0) * 6.0, ml, _pen(pen * 0.7), mc);
        if (showSec && sl > 0) {
            _hand(dc, cx, cy, c.sec * 6.0, sl, 2, sc);
        }
        dc.setColor(hc, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(cx, cy, pen);
    }

    private function _ticks(dc as Dc, cx, cy, r, count, major, minor, pen) as Void {
        for (var i = 0; i < count; i++) {
            var a = Math.toRadians(i * 360.0 / count);
            var isMajor = (count == 12) || (i % 5 == 0);
            var len = isMajor ? major : minor;
            dc.setPenWidth(isMajor ? pen : _pen(pen * 0.6));
            var s = Math.sin(a);
            var co = Math.cos(a);
            dc.drawLine(cx + r * s, cy - r * co, cx + (r - len) * s, cy - (r - len) * co);
        }
    }
}
`
}
