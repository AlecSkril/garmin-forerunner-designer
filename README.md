# Garmin Forerunner Designer

Design custom Connect IQ watch faces for the Garmin Forerunner 570 with a drag-and-drop builder. The repo also includes **RunFace**, a ready-to-build starter face. It shows the time, the date, a battery ring, your heart rate and your step count. In always-on mode it draws a dim clock and moves it slightly each minute, which protects the AMOLED screen from burn-in.

## Drag-and-drop builder

`builder/` is a React app for designing the face visually. It writes the Monkey C code for you.

```sh
cd builder
npm install
npm run dev        # open the URL it prints
```

- **Inspiration** (top bar) opens a gallery of 32 ready-made faces in seven styles: Sleek, Bold, Data, Sport, Health, Analog and Outdoor. They're modelled on popular Forerunner 570 and smartwatch face styles, like big-digit minimal, modular layouts, numeral dials, compass and night-vision faces, data grids, activity rings, race predictors, Body Battery, chronographs and retro LCD. Pick one and edit it like any other design.
- The **Blocks** tab (left panel, and in Inspiration) holds ready-made groups, such as activity rings, a weather row, race predictions or an analog dial. Click one to add it to the current face.
- Or pick a starting **Layout** (or Blank), then drag any of the 78 data fields or shapes onto the face. You can also double-click to add one in the centre.
- Drag to move, use the arrow keys to nudge, and press ⌘Z to undo. Data with a ◔ badge can also be shown as a **ring** or **bar**.
- **Change the face through the day.** Under **When to show**, give any element a time window (Morning, Day, Evening, Night or custom times). Elements can share a spot and take turns, like sleep score in the morning, steps at midday and resting heart rate at night. Use the time slider under the watch to preview each part of the day. The **Day planner** layout shows this off.
- Tick **Show in always-on** for anything that should stay visible when your wrist is down. The builder shows how much of the screen is lit and warns above 10%.
- **Save to project** writes `source/RunFaceView.mc`, `design.json` and the permissions in `manifest.xml`.
- **Build & run in simulator** also compiles the face and opens it in the Connect IQ simulator.
- `npm run check` compiles every layout, gallery face and block, plus a design that uses every data field, to catch code-generation bugs.

The data bank lives in `builder/src/dataBank.ts`. Its fields and units were checked against the Connect IQ 9.3 SDK docs. Some fields (Body Battery, stress, race predictor, sunrise and more) come from Garmin's "complications" API, which needs the `ComplicationSubscriber` permission. The builder adds it automatically.

## The FR570 at a glance

| Model | Connect IQ device ID | Screen |
|---|---|---|
| Forerunner 570 42mm | `fr57042mm` | 390×390 round AMOLED |
| Forerunner 570 47mm | `fr57047mm` | 454×454 round AMOLED |

Both run Connect IQ API level 6.0. Check that the device IDs match the names in the SDK Manager's device list.

## One-time setup (macOS)

1. **Install Java**, which the SDK needs: `brew install openjdk@21`. It isn't added to your PATH automatically; see the commands below.
2. **Install the SDK Manager** from https://developer.garmin.com/connect-iq/sdk/. Sign in with your Garmin account. Download the latest SDK, then use the **Devices** tab to download both **Forerunner 570** models.
3. **Install VS Code** and the **Monkey C** extension (`Garmin.monkey-c`).
4. **Generate a developer key.** Every build must be signed with one. Either:
   - use VS Code: Command Palette → `Monkey C: Generate a Developer Key`, or
   - run these commands:
     ```sh
     openssl genrsa -out developer_key.pem 4096
     openssl pkcs8 -topk8 -inform PEM -outform DER -in developer_key.pem -out developer_key.der -nocrypt
     ```
   Keep the key private. `.gitignore` already excludes it.

## Run it in the simulator

**From VS Code:** open this folder, then choose Run → Run Without Debugging and pick an FR570.

**From the terminal.** First put Java and the SDK on your `PATH`. You can add these two lines to `~/.zshrc`:
```sh
export PATH="/opt/homebrew/opt/openjdk@21/bin:$PATH"
export PATH="$PATH:$(cat "$HOME/Library/Application Support/Garmin/ConnectIQ/current-sdk.cfg")/bin"
```
Then:
```sh
monkeyc -d fr57042mm -f monkey.jungle -o bin/RunFace.prg -y developer_key.der
connectiq &                          # starts the simulator
monkeydo bin/RunFace.prg fr57042mm
```
In the simulator, use **Settings → Low Power Mode** to see the always-on view.

## Put it on your watch (sideload)

1. Build for your watch size (`-d fr57042mm` or `-d fr57047mm`).
2. Connect the watch over USB. Newer Garmin watches connect over MTP, so macOS needs a tool such as [OpenMTP](https://openmtp.ganeshrvel.com/) to open them.
3. Copy `RunFace.prg` into the watch's `GARMIN/APPS/` folder, then unplug the watch.
4. On the watch, hold **UP** (or long-press the watch face) → Watch Face → pick **RunFace**.

To share the face, use VS Code's `Monkey C: Export Project` to build an `.iq` file, then upload it to the Connect IQ Store.

## Where to change things

- `source/RunFaceView.mc`: all the drawing, generated by the builder from `design.json`. `drawNormal()` draws the normal face, and `drawLowPower()` draws the always-on view. If you edit it by hand, don't press **Save to project** afterwards, because that overwrites it.
- `manifest.xml`: the supported devices and permissions. A watch face that reads settings or fetches web data needs extra permissions here.
- API docs: [WatchFace](https://developer.garmin.com/connect-iq/api-docs/Toybox/WatchUi/WatchFace.html), [Graphics.Dc](https://developer.garmin.com/connect-iq/api-docs/Toybox/Graphics/Dc.html), [ActivityMonitor](https://developer.garmin.com/connect-iq/api-docs/Toybox/ActivityMonitor.html), [SensorHistory](https://developer.garmin.com/connect-iq/api-docs/Toybox/SensorHistory.html).

## Watch-face rules worth knowing

- When the face is idle, `onUpdate` runs only once a minute. While you're looking at it, it runs once a second for about 10 seconds. Seconds can't be shown all the time.
- On AMOLED screens, the always-on view should light only a small part of the screen (Garmin's guideline is under about 10% of pixels) and must keep moving. Otherwise the watch blanks it.
- Watch faces can't take button presses, so they can't be interactive.

## No-code alternative

Garmin's **Face It** (in the Connect IQ app on your phone) builds a watch face from a photo and a choice of data fields. It's quicker, but much more limited.
