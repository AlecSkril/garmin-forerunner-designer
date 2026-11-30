// Every piece of data a Connect IQ watch face can show on the Forerunner 570.
// Fields and units were checked against the Connect IQ SDK 9.3.0 API docs.
//
// `body` is the Monkey C body of a function that returns the value as a String.
// `progress` (optional) is the body of a function that returns a Float 0..1 or
// null, so the item can also drive ring gauges and bars.
// Helper functions used in bodies (_s, _hr, _dist, _comp, ...) live in codegen.ts.

export type Category =
  | 'Time'
  | 'Date'
  | 'Status'
  | 'Activity'
  | 'Health'
  | 'Running'
  | 'Weather'
  | 'Environment'

export interface DataItem {
  id: string
  category: Category
  label: string
  description: string
  sample: string // preview value (without unit)
  unit?: string // static unit appended when "show unit" is on
  body: string
  progress?: string
  sampleProgress?: number
  permission?: 'UserProfile' | 'SensorHistory' | 'ComplicationSubscriber'
  numeric?: boolean // only digits, ':' and '.', so the big number fonts work
  awakeOnly?: boolean // only updates while the wrist is raised
}

const comp = (t: string) => `_comp(Complications.COMPLICATION_TYPE_${t})`
const C = 'ComplicationSubscriber' as const

export const DATA_BANK: DataItem[] = [
  // ---------------------------------------------------------------- Time
  {
    id: 'time', category: 'Time', label: 'Time', description: 'Hours and minutes (follows 12/24h setting)',
    sample: '10:08', numeric: true,
    body: `var c = System.getClockTime();\nreturn _hr(c.hour) + ":" + c.min.format("%02d");`,
  },
  {
    id: 'hour', category: 'Time', label: 'Hour', description: 'Hour only (12/24h)', sample: '10', numeric: true,
    body: `return _hr(System.getClockTime().hour);`,
    progress: `var c = System.getClockTime();\nreturn ((c.hour % 12) + c.min / 60.0) / 12.0;`, sampleProgress: 0.84,
  },
  {
    id: 'hour2', category: 'Time', label: 'Hour (2-digit)', description: 'Hour, zero padded (e.g. 09)', sample: '10', numeric: true,
    body: `return _hrN(System.getClockTime().hour).format("%02d");`,
  },
  {
    id: 'minute', category: 'Time', label: 'Minute', description: 'Minutes', sample: '08', numeric: true,
    body: `return System.getClockTime().min.format("%02d");`,
    progress: `return System.getClockTime().min / 60.0;`, sampleProgress: 0.13,
  },
  {
    id: 'second', category: 'Time', label: 'Seconds', description: 'Seconds. Only ticks while you look at the watch', sample: '42', numeric: true, awakeOnly: true,
    body: `return System.getClockTime().sec.format("%02d");`,
    progress: `return System.getClockTime().sec / 60.0;`, sampleProgress: 0.7,
  },
  {
    id: 'ampm', category: 'Time', label: 'AM / PM', description: 'AM or PM (blank in 24h mode)', sample: 'AM',
    body: `if (System.getDeviceSettings().is24Hour) { return ""; }\nreturn System.getClockTime().hour < 12 ? "AM" : "PM";`,
  },

  // ---------------------------------------------------------------- Date
  {
    id: 'weekday', category: 'Date', label: 'Weekday', description: 'Day of week, e.g. MON', sample: 'MON',
    body: `return _s(Gregorian.info(Time.now(), Time.FORMAT_MEDIUM).day_of_week).toUpper();`,
  },
  {
    id: 'day', category: 'Date', label: 'Day of month', description: 'e.g. 30', sample: '30', numeric: true,
    body: `return _s(Gregorian.info(Time.now(), Time.FORMAT_SHORT).day);`,
  },
  {
    id: 'monthName', category: 'Date', label: 'Month name', description: 'e.g. NOV', sample: 'NOV',
    body: `return _s(Gregorian.info(Time.now(), Time.FORMAT_MEDIUM).month).toUpper();`,
  },
  {
    id: 'monthNum', category: 'Date', label: 'Month number', description: 'e.g. 11', sample: '11', numeric: true,
    body: `return _s(Gregorian.info(Time.now(), Time.FORMAT_SHORT).month);`,
  },
  {
    id: 'year', category: 'Date', label: 'Year', description: 'e.g. 2026', sample: '2026', numeric: true,
    body: `return _s(Gregorian.info(Time.now(), Time.FORMAT_SHORT).year);`,
  },
  {
    id: 'dateShort', category: 'Date', label: 'Weekday + day', description: 'e.g. MON 30', sample: 'MON 30',
    body: `var d = Gregorian.info(Time.now(), Time.FORMAT_MEDIUM);\nreturn (_s(d.day_of_week) + " " + _s(d.day)).toUpper();`,
  },
  {
    id: 'dateLong', category: 'Date', label: 'Full date', description: 'e.g. MON, NOV 30', sample: 'MON, NOV 30',
    body: `var d = Gregorian.info(Time.now(), Time.FORMAT_MEDIUM);\nreturn (_s(d.day_of_week) + ", " + _s(d.month) + " " + _s(d.day)).toUpper();`,
  },
  {
    id: 'dateNumeric', category: 'Date', label: 'Date (M/D)', description: 'e.g. 11/30', sample: '11/30',
    body: `var d = Gregorian.info(Time.now(), Time.FORMAT_SHORT);\nreturn _s(d.month) + "/" + _s(d.day);`,
  },
  {
    id: 'dayOfYear', category: 'Date', label: 'Day of year', description: '1-366', sample: '334', numeric: true,
    body: `return _doy().toString();`,
    progress: `return _doy() / 365.0;`, sampleProgress: 0.91,
  },
  {
    id: 'weekNum', category: 'Date', label: 'Week number', description: 'ISO week of the year', sample: '49', numeric: true,
    body: `var d = Gregorian.info(Time.now(), Time.FORMAT_SHORT);\nvar iso = ((d.day_of_week as Number) + 5) % 7 + 1;\nvar wk = (_doy() - iso + 10) / 7;\nreturn (wk < 1 ? 52 : (wk > 52 ? 1 : wk)).toString();`,
  },

  // ---------------------------------------------------------------- Status
  {
    id: 'battery', category: 'Status', label: 'Battery %', description: 'Watch battery level', sample: '76', unit: '%', numeric: true,
    body: `return System.getSystemStats().battery.toNumber().toString();`,
    progress: `return System.getSystemStats().battery / 100.0;`, sampleProgress: 0.76,
  },
  {
    id: 'batteryDays', category: 'Status', label: 'Battery days left', description: 'Estimated days of battery remaining', sample: '9', unit: 'd', numeric: true,
    body: `var s = System.getSystemStats();\nreturn (s has :batteryInDays) ? s.batteryInDays.toNumber().toString() : "--";`,
  },
  {
    id: 'charging', category: 'Status', label: 'Charging', description: 'Shows CHG while charging', sample: 'CHG',
    body: `return System.getSystemStats().charging ? "CHG" : "";`,
  },
  {
    id: 'phone', category: 'Status', label: 'Phone connected', description: 'Shows BT when your phone is connected', sample: 'BT',
    body: `return System.getDeviceSettings().phoneConnected ? "BT" : "";`,
  },
  {
    id: 'notifications', category: 'Status', label: 'Notifications', description: 'Unread notification count', sample: '3', numeric: true,
    body: `return System.getDeviceSettings().notificationCount.toString();`,
  },
  {
    id: 'alarms', category: 'Status', label: 'Alarms set', description: 'Number of alarms', sample: '1', numeric: true,
    body: `return System.getDeviceSettings().alarmCount.toString();`,
  },
  {
    id: 'dnd', category: 'Status', label: 'Do Not Disturb', description: 'Shows DND when on', sample: 'DND',
    body: `return System.getDeviceSettings().doNotDisturb ? "DND" : "";`,
  },
  {
    id: 'calendar', category: 'Status', label: 'Next calendar event', description: 'Time of your next event', sample: '2:30 PM', permission: C,
    body: `return _s(${comp('CALENDAR_EVENTS')});`,
  },

  // ---------------------------------------------------------------- Activity
  {
    id: 'steps', category: 'Activity', label: 'Steps', description: 'Steps today', sample: '8432', numeric: true,
    body: `return _s(ActivityMonitor.getInfo().steps);`,
    progress: `var i = ActivityMonitor.getInfo();\nreturn _ratio(i.steps, i.stepGoal);`, sampleProgress: 0.84,
  },
  {
    id: 'stepGoal', category: 'Activity', label: 'Step goal', description: 'Daily step goal', sample: '10000', numeric: true,
    body: `return _s(ActivityMonitor.getInfo().stepGoal);`,
  },
  {
    id: 'stepPct', category: 'Activity', label: 'Step goal %', description: 'Percent of daily step goal', sample: '84', unit: '%', numeric: true,
    body: `var i = ActivityMonitor.getInfo();\nreturn _pct(i.steps, i.stepGoal);`,
    progress: `var i = ActivityMonitor.getInfo();\nreturn _ratio(i.steps, i.stepGoal);`, sampleProgress: 0.84,
  },
  {
    id: 'distanceDay', category: 'Activity', label: 'Distance today', description: 'Walked/run today (km or mi)', sample: '6.1 km',
    body: `var d = ActivityMonitor.getInfo().distance;\nreturn d == null ? "--" : _dist(d / 100.0);`,
  },
  {
    id: 'calories', category: 'Activity', label: 'Calories', description: 'Calories burned today', sample: '1840', unit: ' kcal', numeric: true,
    body: `return _s(ActivityMonitor.getInfo().calories);`,
  },
  {
    id: 'floorsUp', category: 'Activity', label: 'Floors climbed', description: 'Floors climbed today', sample: '7', numeric: true,
    body: `return _s(ActivityMonitor.getInfo().floorsClimbed);`,
    progress: `var i = ActivityMonitor.getInfo();\nreturn _ratio(i.floorsClimbed, i.floorsClimbedGoal);`, sampleProgress: 0.7,
  },
  {
    id: 'floorsGoal', category: 'Activity', label: 'Floors goal', description: 'Daily floors goal', sample: '10', numeric: true,
    body: `return _s(ActivityMonitor.getInfo().floorsClimbedGoal);`,
  },
  {
    id: 'floorsDown', category: 'Activity', label: 'Floors descended', description: 'Floors descended today', sample: '5', numeric: true,
    body: `return _s(ActivityMonitor.getInfo().floorsDescended);`,
  },
  {
    id: 'ascent', category: 'Activity', label: 'Ascent today', description: 'Meters/feet climbed today', sample: '42 m',
    body: `var m = ActivityMonitor.getInfo().metersClimbed;\nreturn m == null ? "--" : _elev(m);`,
  },
  {
    id: 'intensityDay', category: 'Activity', label: 'Intensity min (today)', description: 'Moderate + vigorous minutes today', sample: '32', unit: ' min', numeric: true,
    body: `var a = ActivityMonitor.getInfo().activeMinutesDay;\nreturn a == null ? "--" : a.total.toString();`,
  },
  {
    id: 'intensityWeek', category: 'Activity', label: 'Intensity min (week)', description: 'Intensity minutes this week', sample: '118', unit: ' min', numeric: true,
    body: `var a = ActivityMonitor.getInfo().activeMinutesWeek;\nreturn a == null ? "--" : a.total.toString();`,
    progress: `var i = ActivityMonitor.getInfo();\nvar a = i.activeMinutesWeek;\nreturn a == null ? null : _ratio(a.total, i.activeMinutesWeekGoal);`, sampleProgress: 0.79,
  },
  {
    id: 'intensityGoal', category: 'Activity', label: 'Intensity goal', description: 'Weekly intensity minute goal', sample: '150', numeric: true,
    body: `return _s(ActivityMonitor.getInfo().activeMinutesWeekGoal);`,
  },
  {
    id: 'moveBar', category: 'Activity', label: 'Move bar', description: 'Inactivity level 0-5', sample: '2', numeric: true,
    body: `return _s(ActivityMonitor.getInfo().moveBarLevel);`,
    progress: `return _ratio(ActivityMonitor.getInfo().moveBarLevel, ActivityMonitor.MOVE_BAR_LEVEL_MAX);`, sampleProgress: 0.4,
  },

  // ---------------------------------------------------------------- Health
  {
    id: 'heartRate', category: 'Health', label: 'Heart rate', description: 'Current heart rate', sample: '58', unit: ' bpm', numeric: true, permission: C,
    body: `var a = Activity.getActivityInfo();\nvar v = (a != null) ? a.currentHeartRate : null;\nif (v == null) { v = ${comp('HEART_RATE')}; }\nreturn _s(v);`,
  },
  {
    id: 'restingHr', category: 'Health', label: 'Resting HR', description: "Today's resting heart rate", sample: '46', unit: ' bpm', numeric: true, permission: 'UserProfile',
    body: `return _s(UserProfile.getProfile().restingHeartRate);`,
  },
  {
    id: 'avgRestingHr', category: 'Health', label: '7-day resting HR', description: 'Average resting heart rate', sample: '48', unit: ' bpm', numeric: true, permission: 'UserProfile',
    body: `return _s(UserProfile.getProfile().averageRestingHeartRate);`,
  },
  {
    id: 'bodyBattery', category: 'Health', label: 'Body Battery', description: 'Energy level 0-100', sample: '72', numeric: true, permission: C,
    body: `return _s(${comp('BODY_BATTERY')});`,
    progress: `return _ratio(${comp('BODY_BATTERY')}, 100);`, sampleProgress: 0.72,
  },
  {
    id: 'stress', category: 'Health', label: 'Stress', description: 'Current stress level 0-100', sample: '24', numeric: true, permission: C,
    body: `return _s(${comp('STRESS')});`,
    progress: `return _ratio(${comp('STRESS')}, 100);`, sampleProgress: 0.24,
  },
  {
    id: 'pulseOx', category: 'Health', label: 'Pulse Ox', description: 'Blood oxygen %', sample: '97', unit: '%', numeric: true, permission: C,
    body: `return _s(${comp('PULSE_OX')});`,
    progress: `return _ratio(${comp('PULSE_OX')}, 100);`, sampleProgress: 0.97,
  },
  {
    id: 'respiration', category: 'Health', label: 'Respiration', description: 'Breaths per minute', sample: '14', unit: ' brpm', numeric: true, permission: C,
    body: `return _s(${comp('RESPIRATION_RATE')});`,
  },
  {
    id: 'sleepScore', category: 'Health', label: 'Sleep score', description: "Last night's sleep score", sample: '84', numeric: true, permission: C,
    body: `return _s(${comp('SLEEP_SCORE')});`,
    progress: `return _ratio(${comp('SLEEP_SCORE')}, 100);`, sampleProgress: 0.84,
  },
  {
    id: 'recovery', category: 'Health', label: 'Recovery time', description: 'Hours until fully recovered', sample: '18', unit: 'h', numeric: true, permission: C,
    body: `var m = ${comp('RECOVERY_TIME')};\nreturn m == null ? "--" : ((m + 59) / 60).toNumber().toString();`,
  },
  {
    id: 'trainingStatus', category: 'Health', label: 'Training status', description: 'e.g. PRODUCTIVE', sample: 'PRODUCTIVE', permission: C,
    body: `return _s(${comp('TRAINING_STATUS')}).toUpper();`,
  },

  // ---------------------------------------------------------------- Running
  {
    id: 'vo2Run', category: 'Running', label: 'VO2 max (run)', description: 'Running VO2 max', sample: '52', numeric: true, permission: C,
    body: `return _s(${comp('VO2MAX_RUN')});`,
  },
  {
    id: 'vo2Bike', category: 'Running', label: 'VO2 max (bike)', description: 'Cycling VO2 max', sample: '49', numeric: true, permission: C,
    body: `return _s(${comp('VO2MAX_BIKE')});`,
  },
  ...(
    [
      ['5k', '5K', '21:48', '4:22'],
      ['10k', '10K', '45:30', '4:33'],
      ['half', 'Half marathon', '1:41:12', '4:48'],
      ['marathon', 'Marathon', '3:34:05', '5:04'],
    ] as const
  ).flatMap(([key, name, time, pace]) => {
    const t = key === 'half' ? 'HALF_MARATHON' : key === 'marathon' ? 'MARATHON' : key.toUpperCase()
    return [
      {
        id: `race${key}`, category: 'Running' as const, label: `${name} prediction`, description: `Predicted ${name} finish time`,
        sample: time, numeric: true, permission: C,
        body: `return _hms(${comp(`RACE_PREDICTOR_${t}`)});`,
      },
      {
        id: `pace${key}`, category: 'Running' as const, label: `${name} pace`, description: `Predicted ${name} pace per km/mi`,
        sample: `${pace}/km`, permission: C,
        body: `return _pace(${comp(`RACE_PACE_PREDICTOR_${t}`)});`,
      },
    ]
  }),
  {
    id: 'weeklyRun', category: 'Running', label: 'Weekly run distance', description: 'Distance run this week', sample: '32.4 km', permission: C,
    body: `var m = ${comp('WEEKLY_RUN_DISTANCE')};\nreturn m == null ? "--" : _dist(m);`,
  },
  {
    id: 'weeklyBike', category: 'Running', label: 'Weekly bike distance', description: 'Distance cycled this week', sample: '48.0 km', permission: C,
    body: `var m = ${comp('WEEKLY_BIKE_DISTANCE')};\nreturn m == null ? "--" : _dist(m);`,
  },

  // ---------------------------------------------------------------- Weather
  {
    id: 'temp', category: 'Weather', label: 'Temperature', description: 'Current temperature (°C or °F)', sample: '12°',
    body: `var w = Weather.getCurrentConditions();\nreturn w == null ? "--" : _temp(w.temperature);`,
  },
  {
    id: 'feelsLike', category: 'Weather', label: 'Feels like', description: 'Feels-like temperature', sample: '10°',
    body: `var w = Weather.getCurrentConditions();\nreturn w == null ? "--" : _temp(w.feelsLikeTemperature);`,
  },
  {
    id: 'tempHigh', category: 'Weather', label: 'High', description: "Today's high", sample: '15°',
    body: `var w = Weather.getCurrentConditions();\nreturn w == null ? "--" : _temp(w.highTemperature);`,
  },
  {
    id: 'tempLow', category: 'Weather', label: 'Low', description: "Today's low", sample: '6°',
    body: `var w = Weather.getCurrentConditions();\nreturn w == null ? "--" : _temp(w.lowTemperature);`,
  },
  {
    id: 'condition', category: 'Weather', label: 'Conditions', description: 'e.g. PARTLY CLOUDY', sample: 'PARTLY CLOUDY',
    body: `var w = Weather.getCurrentConditions();\nreturn w == null ? "--" : _cond(w.condition);`,
  },
  {
    id: 'rainChance', category: 'Weather', label: 'Chance of rain', description: 'Precipitation chance', sample: '20', unit: '%', numeric: true,
    body: `var w = Weather.getCurrentConditions();\nreturn w == null ? "--" : _s(w.precipitationChance);`,
    progress: `var w = Weather.getCurrentConditions();\nreturn w == null ? null : _ratio(w.precipitationChance, 100);`, sampleProgress: 0.2,
  },
  {
    id: 'humidity', category: 'Weather', label: 'Humidity', description: 'Relative humidity', sample: '64', unit: '%', numeric: true,
    body: `var w = Weather.getCurrentConditions();\nreturn w == null ? "--" : _s(w.relativeHumidity);`,
  },
  {
    id: 'wind', category: 'Weather', label: 'Wind speed', description: 'km/h or mph', sample: '14 km/h',
    body: `var w = Weather.getCurrentConditions();\nif (w == null) { return "--"; }\nvar v = w.windSpeed;\nreturn v == null ? "--" : _speed(v);`,
  },
  {
    id: 'uv', category: 'Weather', label: 'UV index', description: 'Current UV index', sample: '3.0', numeric: true,
    body: `var w = Weather.getCurrentConditions();\nif (w == null) { return "--"; }\nvar v = w.uvIndex;\nreturn v == null ? "--" : v.format("%.1f");`,
  },
  {
    id: 'location', category: 'Weather', label: 'Location', description: 'Weather location name', sample: 'BOULDER',
    body: `var w = Weather.getCurrentConditions();\nreturn w == null ? "--" : _s(w.observationLocationName).toUpper();`,
  },
  {
    id: 'hiLo', category: 'Weather', label: 'High / Low', description: 'e.g. H 15° / L 6°', sample: 'H 15° / L 6°', permission: C,
    body: `return _s(${comp('HIGH_LOW_TEMPERATURE')});`,
  },
  ...([1, 2, 3] as const).map((n) => ({
    id: `forecast${n}`, category: 'Weather' as const, label: `Forecast +${n} day`, description: `Conditions ${n} day(s) from now`,
    sample: ['SUNNY', 'RAIN', 'CLOUDY'][n - 1], permission: C,
    body: `var c = ${comp(`FORECAST_WEATHER_${n}DAY`)};\nreturn c == null ? "--" : _cond(c);`,
  })),
  {
    id: 'sunrise', category: 'Weather', label: 'Sunrise', description: 'Sunrise time today', sample: '7:02', permission: C,
    body: `return _tod(${comp('SUNRISE')});`,
  },
  {
    id: 'sunset', category: 'Weather', label: 'Sunset', description: 'Sunset time today', sample: '4:41', permission: C,
    body: `return _tod(${comp('SUNSET')});`,
  },

  // ---------------------------------------------------------------- Environment
  {
    id: 'altitude', category: 'Environment', label: 'Altitude', description: 'Current altitude (m or ft)', sample: '1655 m', permission: C,
    body: `var m = ${comp('ALTITUDE')};\nreturn m == null ? "--" : _elev(m);`,
  },
  {
    id: 'pressure', category: 'Environment', label: 'Sea-level pressure', description: 'Barometric pressure in hPa', sample: '1013', unit: ' hPa', numeric: true, permission: C,
    body: `var p = ${comp('SEA_LEVEL_PRESSURE')};\nreturn p == null ? "--" : (p / 100.0).toNumber().toString();`,
  },
  {
    id: 'moon', category: 'Environment', label: 'Moon phase', description: 'e.g. WAXING GIBBOUS', sample: 'WAXING GIBBOUS',
    body: `var names = ["NEW MOON", "WAXING CRESCENT", "FIRST QUARTER", "WAXING GIBBOUS", "FULL MOON", "WANING GIBBOUS", "LAST QUARTER", "WANING CRESCENT"];\nreturn names[((_moon() * 8.0 + 0.5).toNumber()) % 8];`,
    progress: `return _moon();`, sampleProgress: 0.62,
  },
]

export const CATEGORIES: Category[] = ['Time', 'Date', 'Status', 'Activity', 'Health', 'Running', 'Weather', 'Environment']

export const DATA_BY_ID: Record<string, DataItem> = Object.fromEntries(DATA_BANK.map((d) => [d.id, d]))
