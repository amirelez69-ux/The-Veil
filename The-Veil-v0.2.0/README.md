# The Veil
Camelot Studios · v0.2.0 · One to five hunters

Choose Blackthorn Manor, Mercy Hospital or Greywake Light. Nine rooms hide a spirit. You have eight rounds to discover what it is, what holds it here and where to perform a ritual. Play solo or split up with friends in a browser.

## Start a hunt

1. Open **My Hunter** to change your name, portrait, frame or specialty. **Edit deck** lets you trade cards before a new case. Remove a copy to make space, add a card, select **Done** and then **Save hunter**.
2. Choose **Play Game** and select a location. Start solo or choose **Host co-op**. Have everyone open the same website and choose **Join Room** with your six-character code. Wait for the whole group before moving, playing or ending a turn. Each specialty can be taken once. If yours is taken, you get an available one.
3. Pick a floor. Tap a room to enter, or drag a tool onto a room to enter and use it together. Tap any card to enlarge it, flip it, read its effect or play it by tapping a room name. Each hunter has three actions. Your first move each round is free. Further room changes cost one action each.
4. Search for a sign on each floor. Get one successful reading per floor in solo, or readings in two different rooms per floor as a team. Even rooms ruled out as hiding places can give a sign. **Track** tells you how many hiding places you can rule out. Read the journal to see the results.
5. A tool that fails costs the card and its actions. Only its user sees the apparition. Every second unprotected miss across the party costs one of your five shared hearts. The journal records what failed. The working combinations change from case to case. A Blood Ward stops one tool scare and its fear penalty, or one spirit attack. Provoke bypasses wards and trades a heart for a guaranteed reading.
6. End your turn when finished. When everyone is ready you get five fresh cards and three actions. Attacks begin at the end of round two, or round one in groups of three or more. The case ends at zero hearts or at the end of round eight.
7. Check the journal for all three signs and the anchor clue. Confirm the spirit's room by getting a successful reading there. Enter that room and choose **Begin Ritual**. Match the signs to a spirit, choose the object described in the clue and offer closure or exorcise it. A wrong answer costs two hearts. The ritual itself is free.

The jukebox has three original tracks. Music starts on request. The gear menu has independent switches for sudden ghost images, sound effects and motion. Turning off scares keeps the game penalties in place.

## GitHub and Render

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

One hunter profile, its 15-card deck, settings and one solo case are saved locally in the current browser for that website. New hunter edits apply to future cases. Clearing site data clears those saves. Version 0.1 investigations use different rules and cannot resume in 0.2. Separate co-op lobbies pick independently. Solo replays and rematches within the same lobby avoid repeating the last spirit and room at each site.

## Development

- Run `node --test` to check the rules, simulated hunts, co-op room protocol, static files and music playback ranges.
- Edit `src/play.jsx` for the UI and `public/globals.css` for the card transforms, lighting and layout. The rooms and portraits are illustrations. The cards use CSS perspective, layered edges and front and back art.
- `lib/game.js` contains the rules and `lib/table.js` handles co-op. Server-side co-op responses hide the pairs and other hunters' hands. Solo play runs entirely in the browser.
- After changing browser JavaScript, run `npm install` and `npm run build` before committing the regenerated `public/client.js`. No install is needed to play the included build.
- React and Lucide licenses are in `licenses`. See `public/fonts/OFL.txt` for the font. Illustrations and original audio were created for The Veil with ImageGen and Sound.

