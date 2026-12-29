# Twinkle mBot Control

A standalone, responsive browser controller for Makeblock mBot. Open `index.html` from a secure HTTPS website (or localhost) in Chrome/Edge. No build step or framework is required.

## Project files

- `index.html` — app structure and page metadata.
- `app.css` — all layout, responsive styling, colours and animations.
- `app.js` — Bluetooth/USB connections, driving, sensors, explore mode, alarms, lights and buzzer logic.
- `favicon.svg` — Twinkle star icon used by the browser tab.
- `manifest.json` — web-app name, colours and standalone install settings.
- `README.md` — setup and compatibility notes.

## Features
- Web Bluetooth device chooser and BLE GATT connection attempt.
- Web Serial USB connection (Chrome/Edge desktop; request permission from the Connect cable button).
- Touch-friendly press-and-hold driving, stop and speed control.
- Explore mode, ultrasonic distance tracker, proximity alarm and visual alert.
- RGB light and buzzer controls.
- Alarm audio asset: add `8footdino_on_scratch-alarm-301729.mp3` to the repository root.

## Important compatibility notes
- Web Bluetooth and Web Serial require a supported browser and a secure context (HTTPS or localhost).
- Browser Bluetooth generally exposes BLE GATT devices; some classic mBot Bluetooth adapters are Bluetooth Classic and cannot be controlled directly by Web Bluetooth.
- The controller sends Makeblock-style serial frames for motors, ultrasonic sensor, RGB LED and buzzer. mBot firmware/module revisions can differ. Verify each function with the robot lifted clear of the floor and at low speed before normal use.
- Sensor tracking and automatic explore depend on the ultrasonic sensor returning valid readings over the selected connection. If your board/module uses a different protocol or serial baud rate, the transport/protocol layer needs adapting.
- The controller cannot be fully hardware-verified without the actual robot connected.

No Owl controller code or dependencies are included.
