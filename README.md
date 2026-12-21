# Sunshift Racing 4.6 · Gate Rush

**Turn your hands into a steering wheel.**

Sunshift is a 3D arcade racer that runs in your browser. Hold your hands up to a webcam and tilt them to steer. You can also race with a keyboard or touch controls without granting camera access.

## Your first race

Pick the **Ion RS** and **Pacific Coast** for a forgiving first drive. Choose **Drive now** for keyboard or touch, or **AI wheel** for webcam controls. Manual acceleration is the default. Hold W, ↑, the touch GAS button or grip your hands. Release to coast. Click Throttle in the garage to switch to automatic. For the first few turns, try short steering inputs and save your boost for the straights.

| Mode | Goal |
| --- | --- |
| World Tour | Clear 12 events, earn up to 36 stars and unlock three more cars. |
| Gate Rush | Choose a path through 24 gates and chase a personal score on each course. |
| Rival Sprint | Start sixth and overtake five computer-controlled drivers. |
| Time Attack | Set a time, then race a ghost of your best run through three sectors. |

## Gate Rush

Gold gates score 350. Wider cyan gates score 150 and add 35 boost. Steer the centre of your car through the arch. One gate counts per row. A drift adds 150 points, or a boost adds 100. The multiplier reaches 2× at four consecutive gates and 3× at seven. Missing a row or making contact breaks the chain. Scores are saved separately by course and car.

Bronze requires 4,000 points, silver 8,500 and gold 13,800. Take the same route again to compare scores.

## Rival sprint

Use the Rivals button for Club, Pro (default) or Expert. Opponents plan passes and can spend boost on clear straights in Pro and Expert. Their pace accounts for car class and track conditions. Following a rival 6–22 m behind on the same line charges boost. The first clean pass on each rival awards 12 boost. In Time Attack the live ghost delta shows how far ahead or behind you are in seconds.

## Driving controls

| Action | Keyboard | Default webcam controls |
| --- | --- | --- |
| Accelerate | W or up | Grip with either hand. A loose fist is enough |
| Steer | A / D or left / right | Lower the hand on the side you want to turn toward |
| Brake | S or down | Open your palms and straighten your fingers |
| Drift | Hold Space while turning above 72 km/h | Tilt sharply above 72 km/h |
| Boost | Hold B | Give a thumbs-up from your fist with either hand. Pinching also works |
| Switch view | C | CAM button |
| Pause | Esc | Pause button |
| Restart | R | R |

On a touchscreen, use the on-screen buttons. Landscape orientation gives you more room to steer.

### Camera setup

In even lighting, hold two loose fists level and shoulder-width apart for 1.5 seconds. Your relaxed grip sets where gas starts, so you can steer in the pose that feels natural. Settings lets you adjust sensitivity, change the dead zone, swap gestures, pick the boost gesture, change how strict detection is or choose one-handed steering. In one-handed mode, move your fist sideways from its starting position.

### Gesture tips

The camera preview shows what the game sees. The hand outline turns green for gas, yellow for boost and red for brake. The bar on the left shows your grip, with a green tick where gas starts and a red tick where brake starts. Keep your grip between the ticks to coast.

Gestures are read from the 3D shape of each hand, so they work at an angle. Gas and boost react to either hand, and a short loss of tracking is ignored. Hold a thumbs-up for a moment to boost, like a button press. A quick tap still gives a short burst. A deliberate boost wins over the automatic drift that hard steering starts. Use Settings, Gesture detection to choose Forgiving if gestures are missed or Precise if they trigger by accident.

If tracking drops for more than a moment, the car brakes and then pauses for recalibration. Return to the garage to release the camera. Camera frames are processed locally using MediaPipe. The game does not record or upload video.

## Courses and progression

- **Pacific Coast** has dry roads and sweeping bends at sunset.
- **Neon District** has rain, reduced grip and illuminated city streets.
- **Alpine Fury** has snow, tight turns and the lowest grip of the three courses.

- **Red Canyon** winds between sandstone mesas and desert cacti.
- **Sakura Pass** climbs through flowering trees and vermilion gates.
- **Ember Rift** crosses lava channels and basalt towers at night.

Each course is 4.8 km long. Earn one star to advance to the next World Tour round. Rounds 3, 6 and 9 unlock the Solstice S, Pulse X and Spectre LM. Visit the **Workshop** to change paint, stripes, wheel colour and the rear wing. Spend level-up points on the engine, tyres and brakes, or reassign them to try another setup.

Open **LV** to see your daily course, personal stats and 12 achievements. Progress, preferences and best runs are stored in the current browser and are specific to the site address. Clearing site data removes them.

## Camera troubleshooting in 4.6

Open the game directly in a current Chrome or Edge tab on HTTPS or localhost. Select AI Wheel. Allow camera access. The preview should appear before local hand tracking finishes loading. Keep the tab visible while it loads. A progress label shows the compressed model download. Compatibility mode runs detection on the main thread at a lower rate if the worker fails.

- Permission blocked — check permissions for this specific site and your operating system.
- Camera busy — close other tabs or apps using the same webcam.
- Tracking unavailable — check the displayed asset name and redeploy the entire archive. Keep the .bin files unchanged. They contain the compressed model and WebAssembly runtime.
- Retry restarts the camera and tracker without losing the current race. Choose keyboard or touch to proceed without video. The camera shuts off when you return to the garage.

Performance and Balanced graphics modes lower rendering resolution during sustained slow frames. High retains its full configured resolution. Progress uses the V4 storage keys and stays on the same browser and site address.

## Run locally

Use a modern browser with WebGL enabled. From the folder containing index.html, start a local server with Python 3.

```sh
python -m http.server 8792 --bind 127.0.0.1
```

Open [the local game](http://127.0.0.1:8792/). On systems where the Python command is python3, use that instead. For camera access, use localhost or HTTPS.

## Deploy on Vercel

Import this repository as a static project. Extract this web ZIP. Place all files side by side in the repository root with index.html and vercel.json, including the camera .bin files. There is no separate vision folder in this build. Choose the Other framework preset and leave the build command empty. No environment variables or database are needed for V4.6. Deploy to the same production domain and use the same browser to keep your V4 profile. A different address or port has separate local storage. After deployment, test both Drive now and AI wheel on the production address.

## Technology and credits

The game uses JavaScript, Three.js, WebGL, Web Audio and MediaPipe Hand Landmarker. A Web Worker handles camera inference separately from the race loop.

- [Three.js](https://threejs.org/) · [MIT license](THREE-LICENSE.txt)
- [MediaPipe](https://github.com/google-ai-edge/mediapipe) · [Bundled license](VISION-LICENSE.txt)
