# The Veil

Camelot Studios · v0.3.0 · One to five hunters

The family left Blackthorn Manor in 1891. Last night the groundskeeper counted nine faces at the dining table. Choose the manor, Mercy Hospital or Greywake Light. Inside you have eight rounds to find the spirit, identify its anchor and decide whether to offer closure or perform an exorcism.

## Updating an existing Render game

1. Finish any active investigations before deploying. Version 0.3 keeps your hunter's name, portrait, frame, specialty and settings in the same browser on the same website. Older decks and cases use different rules. You'll start with a new starter deck for each specialty and a fresh case.
2. Extract the ZIP and copy the contents into the root of your existing GitHub repository. Replace the game files and keep the folders intact. If present, the old `public/waltz.mp3` and `public/storm.mp3` files are unused and can be removed.
3. Commit the changes to the branch connected to Render. Keep your existing service and commands. If automatic deploys are off, deploy the latest commit manually. Once it's live, reload the game and check for **v0.3.0** in Settings.

## Your first investigation

1. Open **My Hunter** and choose a specialty. In **Edit deck**, select seven different cards from nine shared options and two exclusive cards. Bring at least four tools and at least one exclusive. A specialty tool can satisfy both requirements. Tap a selected card to remove it. Choose **Done** and then **Save hunter**.
2. Choose **Play Game** and select a location. Blackthorn Manor grants a free floor change each round. Mercy Hospital adds a heart to healing. Greywake Light grants an extra exchange each round.
3. Start solo or choose **Host co-op**. Friends on the same website can choose **Join Room** and enter the six-character code. Each specialty can be taken once. If yours is taken, you get another available specialty with its own deck. Open **Deck** or **Your party** to change cards for this assignment. Wait until everyone is ready. Moving, playing a card, exchanging a card or ending a turn locks the party and decks.
4. Choose a floor and tap a room to step inside. Drop a card onto the scene or tap the card to inspect it and choose a target. Dragging directly onto a room tile moves you there and plays the card. Tap the floor name to see the rooms again. **Room map** shows where everyone is and which rooms you've searched.
5. You have three actions and four cards each round. Your first move is free. Extra moves normally cost one action. Tap a card and choose **Exchange free** to redraw once per round. Everyone gets a fresh hand when all hunters end their turns. Discards automatically reshuffle when the draw pile runs out.
6. Tools have hidden matches that change every case. A successful tool checks the room as a hiding place and gives a reading. A successful **Lantern** also rules out another false room and lights your next move for free. **Spirit Camera** clears the entire floor or pins down the spirit's room. You still need a reading in the spirit's room before the ritual.
7. Gather one sign on each floor. Normally you need one reading per floor solo, two in different rooms with two or three hunters, and three with four or five hunters. Some specialties reveal a sign early. A ruled-out room can still provide evidence.
8. A miss spends the card and actions. Only the hunter who missed sees the apparition. Every second unprotected miss costs one of five shared hearts unless the party calms down first. **Blood Ward** costs two actions and stops one miss's scare and fear or one spirit attack. **Provoke** and **Pact Blade** bypass wards. Attacks begin at the end of round two, or round one with three or more hunters.
9. Open the **Journal** for signs, the anchor clue, spirit records and the investigation log. Get a reading in the spirit's room and return there for **Begin Ritual**. Match the signs, object and rite. The ritual costs no actions. A wrong answer costs two hearts. At zero hearts or after the eighth round, the investigation fails.

## Choose a specialty

| Hunter | Ability | Exclusive cards |
| --- | --- | --- |
| Medium | The first successful reading tells you which floor holds the spirit. | Crystal Gaze, Soul Moth |
| Detective | Even a failed tool rules out a false hiding place when one remains. | Fingerprint, Compass |
| Occultist | The first successful reading reveals the sign and anchor clue and refunds an action. | Salt Circle, Pact Blade |
| Technician | Spirit Camera and Skeleton Key cost one action each. Get an extra exchange every round. | Tesla Coil, Field Meter |
| Guardian | Start protected. Blood Ward costs one action and also heals a heart. | Aegis, Vigil |

The jukebox includes **The House Remembers**, **Beneath the Bell** and **The Drowned Signal**. Press play to begin. Settings let you turn off jump scares, sound effects or motion individually. Switching off ghost images leaves the penalties in place.

## First deployment with GitHub and Render

1. Extract the ZIP. Upload its **contents** to the root of your GitHub repository. Keep the folder structure and check that `server.js`, `package.json`, `render.yaml` and the `public` directory are at the top level.
2. In Render, create a Blueprint from that repository using the supplied `render.yaml`. It selects one free Node web service for playtesting. You can also create a Web Service manually with the settings below.
3. Wait for deployment and open your Render URL. Send friends that URL and the game room code privately. The private preview and the Render game have separate rooms.

| Setting | Value |
| --- | --- |
| Service | Web Service |
| Runtime | Node.js 22 or newer |
| Build command | `node --version` |
| Start command | `node server.js` |
| Health check path | `/health` |
| Instances | 1 |

The browser bundle is included. The build command checks the runtime. The server listens on all interfaces using Render's PORT. You do not need an API key or an external music service.

This playtest server keeps co-op rooms in memory. Restarts, redeployments and free service sleep can clear active rooms. Rooms expire after 12 hours without game actions. For a persistent service or multiple instances, use shared database storage. A room code admits anyone with the code until a case starts.

## Local play and saves

With Node.js 22 or newer, run `node server.js` in this folder. Open http://localhost:3000 on the same computer. On a phone on the same trusted network use your computer's local address and port 3000. Opening the HTML file by itself will not start the server.

One hunter profile, one seven-card deck per specialty, settings and one solo case are saved locally in this browser for this website. New profile edits apply to future cases. Clearing site data clears those saves. Separate co-op lobbies pick independently. Solo replays and rematches within the same lobby avoid repeating the last spirit and room at each site.

## Development

- Run `node --test` to check the rules, simulated hunts, co-op room protocol, static files and music playback ranges.
- Edit `src/play.jsx` for the UI and `public/globals.css` for the card transforms, lighting and layout. The rooms and portraits are illustrations. The cards use CSS perspective, layered edges and front and back art.
- `lib/game.js` contains the rules and `lib/table.js` handles co-op. Server-side co-op responses hide room matches and other hunters' hands. Solo play runs entirely in the browser.
- After changing browser JavaScript, run `npm install` and `npm run build` before committing the regenerated `public/client.js`. No install is needed to play the included build.
- React and Lucide licenses are in `licenses`. See `public/fonts/OFL.txt` for the font. Illustrations and original audio were created for The Veil with ImageGen and Sound.
