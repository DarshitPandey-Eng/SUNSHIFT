# SUNSHIFT 04 • World Tour

Extract the full ZIP. The game runs entirely in the browser. It includes the 3D renderer, vision model and source. Keep the files together.

## Start a race

1. For keyboard or touch, open **index.html** in a modern browser with WebGL enabled.
2. For webcam steering on Windows, install Python 3.8 or newer if needed, then double-click **Start-Windows.bat**. Keep the console open. On macOS or Linux run `python3 launch.py` from this folder. Use Chrome or Edge and allow camera access. The launcher serves only to the local machine. Close the console to stop the server.
3. Pick a course. Drag across the garage to rotate the camera. Change cars with the arrows.
4. Choose **Rival sprint** for a six-car race or **Time attack** for three timed sectors against your own best ghost. Press **Drive now** or **AI wheel**.

For the first run, try the Ion RS on Pacific Coast. The Ion has the quickest launch and highest grip. The Apex GT balances speed and grip. The Vanta R has the highest top speed but slides more.

## World Tour

Open **World Tour** in the header. Choose the first unlocked round or press **Continue**. Pick your car and control method in the garage. A single star opens the next round. Reach the finish for your result to count. Open World Tour and choose **Free play** to pick any route and mode.

| Round | 1 star | 2 stars | 3 stars |
| --- | --- | --- | --- |
| First light | Finish | 1:40 | 1:21 |
| Street lights | 1:50 | 1:32 | 1:17 |
| Snow line | Top 5 | Top 3 | Win |
| Sideways | Drift 100 m | 300 m | 600 m |
| Clean sweep | At most 8 hits | At most 4 hits | No hits |
| Thin air | 1:42 | 1:28 | 1:16 |
| Breakaway | Top 3 | Top 2 | Win |
| Midnight rush | Reach 255 km/h | 280 km/h | 310 km/h |
| Crown run | Win | Win with at most 6 hits | Win without contact |

Rounds 3, 6 and 9 unlock the Solstice S, Pulse X and Spectre LM respectively. The garage arrows cycle through unlocked cars. For Midnight rush, try the Vanta R with a full boost meter on a straight.

## Driver profile and workshop

Select the **LV** button for your level, lifetime stats, daily course and 12 achievements. The daily course rotates at midnight UTC. Finish there once each day for 100 bonus XP. Every finish awards 100 XP. A sprint victory adds 60 XP, a clean run adds 40 XP, and each new career star adds 70 XP. Replays retain the highest star rating.

Every 300 XP grants a level. Levels 2 through 7 each grant one upgrade point per car. Open **Workshop** to allocate those points. A car can use at most three points in any single category. Minus buttons refund points so you can change your setup. Paint, wheel colour, stripes and rear wing are free cosmetic options. All workshop changes save automatically.

V4 uses a fresh browser profile and keeps V3 separate. Use the same launcher and browser each time for consistent access to your progress. Clearing site data removes local progress.

## Courses

| 4.8 km course | Conditions | How to approach it |
| --- | --- | --- |
| Pacific Coast | Dry, sunset | Save boost for the straights. Practise steering through the long bends. |
| Neon District | Night rain, 90% base grip | Slow down before the bend. Accelerating through the tightest part can push you wide. |
| Alpine Fury | Snow, 82% base grip | Turn in early and use shorter steering inputs. Leave space when passing. |

Braking, cornering and rival speed respond to grip. Auto throttle is on. Drifting charges boost. An empty boost meter must recover to 12% before it can fire again.

| Action | Keyboard | Default AI wheel |
| --- | --- | --- |
| Turn | A / D or left / right | Lower the hand on the side you want to turn toward |
| Brake | S or down | Open both palms |
| Drift | Hold Space while steering above 72 km/h | Tilt sharply above 72 km/h |
| Boost | Hold B | Pinch each thumb to its index finger |
| View | C | CAM |
| Pause | Esc | Pause button |
| Restart | R | R |
| Sound | M | Note button |

Touch devices show on-screen controls. Landscape is recommended. Use **Settings** in the garage to save preferences for this browser.

## AI wheel

- **Two hands** — use even lighting and keep both hands in view. Hold two loose fists level for 1.5 seconds to establish the centre. Choose a smaller full-turn angle if tilting is uncomfortable.
- **One hand** — select one hand before starting. Hold one fist near the centre and keep the other out of frame. Move sideways to steer. Open or pinch the visible hand for the pedals.
- **Tuning** — increase the dead zone if your car wanders. Lower sensitivity if you overshoot. Motion prediction adds a small, bounded correction for tracking delay. Open palm and pinch can exchange roles.
- **Preview** — the skeleton shows detected landmarks. Inference loop time includes browser frame transfer and processing. It is not a measurement of total input latency.
- **Tracking loss** — the car brakes after a brief interruption and pauses for recalibration after about a second. Pausing keeps camera access active. Return to the garage or close the tab to release it.
- The bundled MediaPipe worker processes one frame at a time locally. Video is not recorded or sent to an external service. If camera setup fails, check browser permission, close other camera apps and use the launcher or HTTPS.

## Performance and saves

Performance mode lowers rendering resolution and particle count and disables skid marks and projected road lighting. Balanced is the default. High adds real-time shadows. Reduce quality if frame rate is low. The environments use procedural low-poly scenery, stylized light effects and preset weather.

Times are kept separately by mode, course and car. In Time Attack the first run creates a local replay. Look for the turquoise wireframe once it is clear of your car. A negative split at 1.6 or 3.2 km means you are ahead. Only the first 15 minutes of a replay are captured. Records stay in the browser and are tied to the address, including the port. Direct file play and the local launcher use separate storage.

## Source

The project uses plain JavaScript and a 120 Hz arcade simulation. No build step is needed. For static hosting, serve .mjs as JavaScript and .wasm as application/wasm over HTTPS.

- progression.js and tour.js manage championship rules, driver progression, tuning and rewards.
- routes.js and road.js define scenery, geometry, elevations and bend profiles.
- cars.js and effects.js draw the cars, tyre marks, lighting and weather.
- drivers.js contains the five rival profiles and lane decisions.
- controls.js, wheel.js and tracker.js manage settings and camera processing.
- game.js controls the race, vehicle dynamics, ghost, audio, HUD and menus.

Third-party components include Three.js r128 (MIT, THREE-LICENSE.txt) and Google MediaPipe Tasks Vision and hand landmark model (vision/LICENSE.txt).
