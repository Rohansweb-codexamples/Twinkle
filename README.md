# Twinkle mBot Control

A standalone, responsive browser controller for Makeblock mBot. Open `index.html` from a secure HTTPS website (or localhost) in Chrome/Edge. No build step or framework is required.

## Project files

- `index.html` — app structure and page metadata.
- `app.css` — all layout, responsive styling, colours and animations.
- `app.js` — Bluetooth/USB connections, Makeblock serial motor frames, sensor parsing, explore mode, alarms, lights and buzzer logic. Includes an iM.Master Bluetooth discovery/diagnostics mode; movement commands are intentionally blocked until its protocol is identified.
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


## iM.Master / Mechanical Master

Use **Connect iM.Master** to scan for the powered-on robot. Turn off the included physical remote first, because it may take control of the robot and prevent the app from pairing. Twinkle will connect over Web Bluetooth where the browser and robot permit it, list accessible Bluetooth services and characteristics, and log incoming notification data. It does not send mBot motor commands to an iM.Master device.

The iM.Master app is documented as using Bluetooth, but the exact command protocol and service UUIDs have not yet been confirmed. If the browser reports no accessible services, further protocol identification is needed before safe movement controls can be implemented. Use Chrome or Edge on a supported device over HTTPS.


## Protocol status

The mBot serial command framing and motor/sensor request layout are based on Makeblock's published mBot firmware source. This is not a claim that every Bluetooth adapter or firmware version is compatible; test with the robot raised or in a clear area at low speed. iM.Master remains Bluetooth discovery/inspection only until its own protocol is identified.
