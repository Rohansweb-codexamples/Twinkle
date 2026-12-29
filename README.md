# Twinkle Robot Control

A standalone browser robot dashboard. Open `index.html` from a secure HTTPS website (or localhost) in Chrome/Edge. No build step or framework is required.

## Project files
- `index.html` — dashboard structure and robot setup dialog.
- `styles.css` — visual design, central tracker, responsive layout and themes.
- `controller.js` — Bluetooth/USB connections, robot profiles, driving, sensors, alarms, lights and buzzer.
- `favicon.svg` — Twinkle browser-tab icon.
- `manifest.json` — web-app name and display settings.
- `README.md` — project notes.

## Robot setup
Press Connect robot or Connect by cable and choose a robot profile before the browser opens its connection chooser.
- **Makeblock mBot** — uses the current mBot-compatible command profile.
- **My AI Bot · mBot-compatible** — for your own AI version of the mBot, using the same motor and sensor protocol. Select only if its firmware really implements that protocol; otherwise its command profile needs adapting.
- **iM.Master** — Bluetooth discovery and service inspection only. Movement is disabled until its protocol is identified.

## Compatibility and safety
Web Bluetooth and Web Serial require a supported browser and HTTPS (or localhost). Some mBot adapters use Bluetooth Classic, which Web Bluetooth cannot access. Test motor controls at low speed in a clear area. The tracker requires valid ultrasonic sensor readings. Hardware compatibility has not been physically verified. Add `8footdino_on_scratch-alarm-301729.mp3` to the repository root for alarm audio.
