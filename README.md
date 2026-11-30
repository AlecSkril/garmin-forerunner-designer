# RunFace: custom watch face for the Garmin Forerunner 570

A starter Connect IQ watch face. It shows the time, the date, a battery ring, your heart rate and your step count. In always-on mode it draws a dim clock and moves it slightly each minute, which protects the AMOLED screen from burn-in.

## The FR570 at a glance

| Model | Connect IQ device ID | Screen |
|---|---|---|
| Forerunner 570 42mm | `fr57042mm` | 390×390 round AMOLED |
| Forerunner 570 47mm | `fr57047mm` | 454×454 round AMOLED |

Both run Connect IQ API level 6.0. Check that the device IDs match the names in the SDK Manager's device list.

## One-time setup (macOS)

1. **Install Java**, which the SDK needs: `brew install --cask temurin`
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

**From the terminal** (add the SDK's `bin` folder to your `PATH` first):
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

- `source/RunFaceView.mc`: all the drawing. `onUpdate()` draws the normal face, and `drawLowPower()` draws the always-on view.
- `manifest.xml`: the supported devices and permissions. A watch face that reads settings or fetches web data needs extra permissions here.
- API docs: [WatchFace](https://developer.garmin.com/connect-iq/api-docs/Toybox/WatchUi/WatchFace.html), [Graphics.Dc](https://developer.garmin.com/connect-iq/api-docs/Toybox/Graphics/Dc.html), [ActivityMonitor](https://developer.garmin.com/connect-iq/api-docs/Toybox/ActivityMonitor.html), [SensorHistory](https://developer.garmin.com/connect-iq/api-docs/Toybox/SensorHistory.html).

## Watch-face rules worth knowing

- When the face is idle, `onUpdate` runs only once a minute. While you're looking at it, it runs once a second for about 10 seconds. Seconds can't be shown all the time.
- On AMOLED screens, the always-on view should light only a small part of the screen (Garmin's guideline is under about 10% of pixels) and must keep moving. Otherwise the watch blanks it.
- Watch faces can't take button presses, so they can't be interactive.

## No-code alternative

Garmin's **Face It** (in the Connect IQ app on your phone) builds a watch face from a photo and a choice of data fields. It's quicker, but much more limited.
