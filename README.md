# Sunshift Racing 7.0 · Velocity

**Turn your hands into a steering wheel.**

Sunshift is a 3D arcade racer that runs in your browser. Hold your hands up to a webcam and tilt them to steer. You can also race with a keyboard or touch controls without granting camera access.

## New in Velocity

Use **All 12 worlds** above the route buttons. Select **Main** for the original course or **Technical** for more turns and changes in elevation. Choose a world to return to the garage. The layouts keep separate records. World Tour uses Main. Previous records, progress and settings remain in your browser on the same site and port.

In **Settings → Transmission and cockpit**, choose automatic or manual gears. Manual uses Q to downshift and E to upshift, or the − and + buttons on touchscreens. Downshifts that would over-rev the engine are blocked. Shift down after slowing and start in first gear. ABS and traction control are enabled initially. For more slip, try disabling traction control on a rear-wheel-drive car. Cosmetic scratches reset when you restart.

Press 2 for cockpit. Adjust seat height, field of view and driver gloves in Settings. Side mirrors show the edges of the rear camera on wide screens. The car determines whether the dash uses needle gauges or a shift light strip. Glove motion represents steering and shifts, independent of webcam video.

Choose **AI wheel → Personalise wheel** and turn comfortably in both directions. The game learns your left and right steering ranges. The camera readout recommends a sampling mode after enough frames. Low power mode under Race and display limits rendering to about 30 FPS and uses Performance graphics. The camera and physics keep their own timing.

Use **Settings → Save offline** while online on HTTPS or localhost. Wait for confirmation, then return to the same URL in the same browser. The offline copy includes the camera model. Your browser may clear cached files if space is low. Opening the HTML directly does not enable this feature.

## Traffic and controls

**Relay** gives you 44 seconds to reach the first checkpoint. Cross the 1.6 km and 3.2 km checkpoints to add 25 seconds each. A clean stage adds another four seconds at these checkpoints. A close pass adds one second. Finish with time left for 100 points per second. Three contacts end the run. Stage splits appear on the results screen.

**Driving and speed** includes corner calls and changing light. An amber LIFT suggests easing off before a bend. Watch the daytime routes change towards dusk. In Endless the light returns as each loop finishes. Choose Neon District in cockpit view for the wet windscreen. Pick Balanced or High graphics and enable speed effects for wipers.

**AI Wheel** can hide the live preview while racing. The camera remains active for steering and the signal indicator stays visible. Select Zero to recalibrate. Quick turns uses a smaller tracking image. If tracking drops frequently, compare it with Adaptive in the steering lab.

## Your first race

For a first drive, choose the Apex GT and Pacific Coast. Select **AI wheel** for camera driving, **Try gestures** for practice or **Drive now** for keyboard or touch. Open Settings to select the AI Wheel preset. The garage throttle switch controls keyboard and touch input.

| Mode | Goal |
| --- | --- |
| Relay | Reach the finish before the clock runs out. |
| Endless | Three lives and continuous traffic on a looping road. Survive as far as possible. |
| Traffic | Dodge moving cars for 4.8 km with three lives. |
| World Tour | Clear 12 events, earn up to 36 stars and unlock three more cars. |
| Gate Rush | Choose a path through 24 gates and chase a personal score on each course. |
| Rival Sprint | Start sixth and overtake five computer-controlled drivers. |
| Time Attack | Set a time, then race a ghost of your best run through three sectors. |

## Precision steering

Start with **Steering lab → Sport → AI Wheel**. The 720 m course accelerates to 108 km/h for three slalom gates, three lane changes and three late barrier openings. Aim for the mint line between the cones. Missing an opening affects the lab score only. Pause to return to the garage. The keyboard and touch option gives a comparison on the same road.

| Profile | Full turn | Dead zone | Intended feel |
| --- | --- | --- | --- |
| Comfortable | 40° | 4° | Gentle, more smoothing |
| Sport | 28° | 2° | Quick corrections, direct response to sharp inputs |
| Competitive | 20° | 1° | Short turns with minimal filtering |

Selecting a preset saves its steering values. Settings lets you customise them further. Camera pedal modes remain independent. Personalising the wheel can adjust the turn range. Short single-hand dropouts use the last measured centre for up to 185 ms.

The lab shows measured hand tilt (or sideways movement for one hand), the steering command and sideways car speed. Hz counts processed camera samples. The camera preview measures time to detection. The lab measures from sampling a video frame to the first physics step using it. Neither includes webcam exposure, earlier buffering or display delay. The game reduces tracking resolution when inference is consistently slow, then raises it when processing speeds up.

## Overdrive

Select the car name in the garage for the full lineup. Six new models are immediately available alongside your original cars. The garage shows top speeds with your workshop upgrades.

| Model | Drive | Base top speed | Character |
| --- | --- | --- | --- |
| Rook V8 | RWD | 273 km/h | High torque, loose rear |
| Kite 4X | AWD | 238 km/h | Fast launch and high grip |
| Prism P1 | RWD | 304 km/h | Long straights |
| Bison ST | AWD | 224 km/h | Quick pickup from low speeds |
| Echo LX | FWD | 258 km/h | Stable turns |
| Mica Spyder | RWD | 261 km/h | Agile open-top car |

**Keyboard** — Use short taps for corrections or hold to reach full steering. Shift and B both activate boost. Choose Smooth, Balanced or Quick under Settings → Driving and speed.

**Touch** — Hold gas on the right and slide your other thumb between the two arrows. The outer edges give full steering and the centre releases it.

**Standard gamepad** — Choose Drive now. Use the left stick, right trigger for throttle, left trigger for brakes, A for boost, X for drift and Start for pause or resume. Button labels use the Xbox layout. Browser support and mappings vary.

**Speed effects** — Full adds peripheral streaks and changes the chase camera as speed increases. Select Subtle or Off to reduce movement. The default follows the browser’s reduced-motion preference on first use.

## Endless and Traffic

Endless is selected by default. Every 4.8 km the road loops seamlessly and the traffic pattern keeps changing. Amber turn signals warn of lane changes. Keep your three hearts through as many stretches as you can. For a fixed finish line, use Traffic.

In either mode, pass within 2.85 m centre to centre without contact to start a combo. Another close pass within five seconds increases the bonus multiplier up to 5×. A hit breaks the combo. Open the review on the results screen to play back the last 12 seconds from above or scrub through them. Only positions, time, speed and lives are kept in memory.


Select Traffic in the garage and choose Light, Busy or Dense. Each new collision with a vehicle or barrier takes one heart. A sustained scrape counts once. The third hit ends the run. The radar straightens out the next 130 m of road. Your car is green and traffic is orange. Red warns of a vehicle in your path.

Earn a point per metre, 50 for a clean pass and an extra 100–500 points plus 10 boost for a close pass. Each remaining life adds 500 points at the finish. V5 scores are separate by mode, car, route and density. Older Traffic scores stay in their original save slot.

## Gate Rush

Gold gates score 350. Wider cyan gates score 150 and add 35 boost. Steer the centre of your car through the arch. One gate counts per row. A drift adds 150 points, or a boost adds 100. The multiplier reaches 2× at four consecutive gates and 3× at seven. Missing a row or making contact breaks the chain. Scores are saved separately by course and car.

Bronze requires 4,000 points, silver 8,500 and gold 13,800. Take the same route again to compare scores.

## Rival sprint

Use the Rivals button for Club, Pro (default) or Expert. Opponents plan passes and can spend boost on clear straights in Pro and Expert. Their pace accounts for car class and track conditions. Following a rival 6–22 m behind on the same line charges boost. The first clean pass on each rival awards 12 boost. In Time Attack the live ghost delta shows how far ahead or behind you are in seconds.

## Handling and settings

AWD cars launch faster, FWD cars turn more gently at speed and RWD cars rotate more in a drift. Braking pressure builds progressively. Steering assist offsets part of the pull on bends and helps recover from slides. Turn on Performance display for FPS, render scale and AI inference time.

## Driving controls

| Action | Keyboard | Default webcam controls |
| --- | --- | --- |
| Accelerate | W or up | Automatic in Assisted |
| Steer | A / D or left / right | Tilt the wheel, keeping its centre steady |
| Brake | S or down | Open either palm |
| Drift | Hold Space while turning above 72 km/h | Optional sustained hard turn above 72 km/h |
| Boost | Hold B or Shift | Extend one thumb from a fist |
| Switch view | C or 1–4 | CAM button |
| Look back | Hold Z | Rear-view mirror in cockpit |
| Pause | Esc | Pause button |
| Restart | R | R |

On a touchscreen, use the on-screen buttons. Landscape orientation gives you more room to steer.

### Inside the car
Use 1 for chase, 2 for cockpit, 3 for bonnet or 4 for far chase. Your browser remembers your choice. Look for amber arrows on the windshield when a car is alongside or just behind you. The collision warnings setting controls those arrows. On wider screens, traffic also appears on the dashboard route map.

The six-speed automatic shifts under load. Listen for the change in engine pitch and watch the revs fall. Brake before the bend to leave grip for turning. Release the drift button and ease the steering back to straighten out. Speed effects control camera lean.

### Camera sampling
Start with Adaptive. For fast hand movements, try Quick turns with the Sport steering profile. It asks for 60 fps and processes up to 384 pixels across. Actual frame rate depends on the camera and computer. For small or distant hands, Extra detail processes up to 768 pixels across. One-hand mode uses a single-hand detector. Run the steering lab to compare modes on your device.

### Camera setup

The first AI Wheel race offers a guided setup. Centre the wheel, steer left, steer right, open the palms and extend one thumb from a loose fist. Hold each pose until the next prompt. Return to centre to drive. The sequence is skippable. Open **Try gestures → Personalise wheel** to repeat it. Gesture thresholds and steering preferences are saved in this browser. No photos are stored.

| Preset | Steering | Throttle | Brake | Boost |
| --- | --- | --- | --- | --- |
| Assisted | Tilt two hands | Automatic | Either palm | Thumb out |
| Realistic | Tilt two hands | Move hands closer, pull back to coast | Either palm | Thumb out |
| Classic | Tilt two hands | Grip | Both palms | Pinch |
| One-handed | Move sideways | Grip | Open palm | Thumb out |

Realistic estimates distance from the apparent size of your palms. Start with room to move forward and keep your wrists visible. This estimate can change as you rotate your palms. The thumb and pinch options override preset defaults. Open palm can be swapped with boost. Choose Keys or touch to control the pedals separately while steering with your hands.

For quick changes of direction, keep the imaginary wheel shoulder-width apart. The filter responds faster to large movements and reversals. During a brief dropout the remaining hand can steer for up to 185 ms using the last known centre. A longer dropout brakes the car and triggers recalibration. Use Zero to recentre manually. L and R are mirrored grip readings. Stable indicates consistent detections. The practice preview reports steering percentage. During a run the speed display shows throttle and brake pressure.

**Driver assists** lets you switch lane centring, collision warnings, emergency braking, corner speed control, slide recovery and camera auto drift independently. Automatic drift is off by default so quick evasive moves keep their grip. When enabled, hold a hard turn for 0.26 seconds above 72 km/h. Realistic also requires braking. Emergency braking responds to slower cars directly ahead and releases when steering away. These assists are game mechanics and may miss collisions.

If tracking drops, the car brakes and then pauses for recalibration. Return to the garage to release the camera. Camera frames are processed locally using MediaPipe. The game does not record or upload video.

## Courses and progression

- **Pacific Coast** has dry roads and sweeping bends at sunset.
- **Neon District** has rain, reduced grip and illuminated city streets.
- **Alpine Fury** has snow, tight turns and reduced grip.

- **Red Canyon** winds between sandstone mesas and desert cacti.
- **Sakura Pass** climbs through flowering trees and vermilion gates.
- **Ember Rift** crosses lava channels and basalt towers at night.

- **Mumbai Expressway** has wet stretches, flyovers and denser traffic.
- **Tokyo Midnight** runs alongside an elevated train line.
- **Swiss Alps** adds steep climbs, waterfalls and hairpins.
- **Dubai Skyline** has long straights with changing dust visibility.
- **Nordic Aurora** has bright ice patches with very low grip.
- **Italian Riviera** combines coastal villages with cliffside tunnels.

Each course is 4.8 km long. Earn one star to advance to the next World Tour round. Rounds 3, 6 and 9 unlock the Solstice S, Pulse X and Spectre LM. Visit the **Workshop** to change paint, stripes, wheel colour and the rear wing. Spend level-up points on the engine, tyres and brakes, or reassign them to try another setup.

Open **LV** to see your daily course, personal stats and 12 achievements. Progress, preferences and best runs are stored in the current browser and are specific to the site address. Clearing site data removes them.

## Camera troubleshooting in 7.0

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

Import this repository as a static project. Extract this web ZIP. Place all files side by side in the repository root with index.html and vercel.json, including the camera .bin files. There is no separate vision folder in this build. Choose the Other framework preset and leave the build command empty. No environment variables or database are needed for V5.3. Deploy to the same production domain and use the same browser to keep your existing profile. A different address or port has separate local storage. After deployment, test both Drive now and AI wheel on the production address.

## Technology and credits

The game uses JavaScript, Three.js, WebGL, Web Audio and MediaPipe Hand Landmarker. A Web Worker handles camera inference separately from the race loop.

- [Three.js](https://threejs.org/) · [MIT license](THREE-LICENSE.txt)
- [MediaPipe](https://github.com/google-ai-edge/mediapipe) · [Bundled license](VISION-LICENSE.txt)
