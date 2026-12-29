# Twinkle Robot Control

A standalone browser robot dashboard. Open the site over HTTPS in a supported Chrome/Edge browser. No build step is required.

## Robot selection
Press **Connect robot** and choose a model:
- **mBot 1** — mCore profile. The existing Makeblock serial command path is used for M1/M2 motors and the mCore sensor features.
- **mBot NEO** — CyberPi + mBot2 Shield hardware profile.
- **mBot 2** — CyberPi + mBot2 Shield hardware profile. NEO and mBot 2 use the same core hardware family but remain separate choices in the picker.

The repository's cartoon robot artwork is used on the model cards as Twinkle's illustration.

## Important compatibility status
The mBot 1 profile is the only profile that currently sends motor, LED, buzzer and ultrasonic commands. NEO and mBot 2 can be selected and Bluetooth-discovered, but their CyberPi control bridge has not yet been implemented. Twinkle deliberately blocks mCore commands for those models so it does not send the wrong motor protocol to a CyberPi robot. USB control for NEO/mBot 2 also requires a CyberPi command bridge.

## Project files
- `index.html` — dashboard and model picker.
- `styles.css` — responsive dashboard and model cards.
- `controller.js` — connection and robot-profile logic.
- `favicon.svg` — browser-tab icon.
- `manifest.json` — web-app metadata.
- `8footdino_on_scratch-alarm-301729.mp3` — proximity alarm audio.

## Safety
Web Bluetooth and Web Serial require a supported browser and HTTPS (or localhost). Test movement at low speed in a clear area and supervise the robot. Hardware testing has not been performed from this code update.
