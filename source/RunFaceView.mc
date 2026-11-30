import Toybox.Activity;
import Toybox.ActivityMonitor;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.System;
import Toybox.Time;
import Toybox.Time.Gregorian;
import Toybox.WatchUi;

// Digital watch face: time, date, battery ring, heart rate, steps.
// The FR570 has an AMOLED screen, so in always-on (sleep) mode we draw only a
// small dim clock and move it each minute to avoid screen burn-in.
class RunFaceView extends WatchUi.WatchFace {

    private var _isAwake as Boolean = true;

    function initialize() {
        WatchFace.initialize();
    }

    function onLayout(dc as Dc) as Void {
    }

    // Called once a minute in sleep mode, once a second when awake.
    function onUpdate(dc as Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var cy = h / 2;

        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();

        var timeStr = formatTime(System.getClockTime());

        if (!_isAwake && System.getDeviceSettings().requiresBurnInProtection) {
            drawLowPower(dc, cx, cy, timeStr);
            return;
        }

        // Battery ring around the edge.
        var battery = System.getSystemStats().battery; // 0-100
        var sweep = battery * 3.6;
        if (sweep > 359.0) { sweep = 359.0; }
        dc.setPenWidth(8);
        dc.setColor(Graphics.COLOR_DK_GRAY, Graphics.COLOR_TRANSPARENT);
        dc.drawCircle(cx, cy, cx - 6);
        if (sweep > 0) {
            dc.setColor(battery < 20 ? Graphics.COLOR_RED : Graphics.COLOR_ORANGE, Graphics.COLOR_TRANSPARENT);
            dc.drawArc(cx, cy, cx - 6, Graphics.ARC_CLOCKWISE, 90, 90 - sweep);
        }

        // Time.
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, cy, Graphics.FONT_NUMBER_THAI_HOT, timeStr,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);

        // Date above the time.
        var date = Gregorian.info(Time.now(), Time.FORMAT_MEDIUM);
        var dateStr = Lang.format("$1$ $2$ $3$", [date.day_of_week, date.month, date.day]);
        dc.setColor(Graphics.COLOR_LT_GRAY, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, h * 0.22, Graphics.FONT_SMALL, dateStr.toUpper(), Graphics.TEXT_JUSTIFY_CENTER);

        // Heart rate (left) and steps (right) below the time.
        var hr = Activity.getActivityInfo().currentHeartRate;
        var steps = ActivityMonitor.getInfo().steps;
        var y = h * 0.70;
        dc.setColor(Graphics.COLOR_RED, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx - w * 0.18, y, Graphics.FONT_SMALL,
            (hr != null ? hr.toString() : "--") + " bpm", Graphics.TEXT_JUSTIFY_CENTER);
        dc.setColor(Graphics.COLOR_BLUE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx + w * 0.18, y, Graphics.FONT_SMALL,
            (steps != null ? steps.toString() : "--"), Graphics.TEXT_JUSTIFY_CENTER);
    }

    private function drawLowPower(dc as Dc, cx as Number, cy as Number, timeStr as String) as Void {
        // Shift up to +/-12 px, changing every minute, so the same pixels aren't always lit.
        var min = System.getClockTime().min;
        var dx = (min % 7) * 4 - 12;
        var dy = (min % 5) * 6 - 12;
        dc.setColor(Graphics.COLOR_DK_GRAY, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx + dx, cy + dy, Graphics.FONT_NUMBER_MEDIUM, timeStr,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
    }

    private function formatTime(clock as System.ClockTime) as String {
        var hour = clock.hour;
        if (!System.getDeviceSettings().is24Hour) {
            hour = hour % 12;
            if (hour == 0) { hour = 12; }
        }
        return Lang.format("$1$:$2$", [hour, clock.min.format("%02d")]);
    }

    function onExitSleep() as Void {
        _isAwake = true;
        WatchUi.requestUpdate();
    }

    function onEnterSleep() as Void {
        _isAwake = false;
        WatchUi.requestUpdate();
    }
}
