# The Veil

Camelot Studios · v0.7.1 · One to five hunters

The family left Blackthorn Manor in 1891. Last night the groundskeeper counted nine faces at the dining table. Choose the manor, Mercy Hospital or Greywake Light. Find the spirit before the eighth round ends and settle the haunting with a ritual unique to your specialty.

## Updating an existing Render game

1. Finish active co-op cases before deploying. Render restarts clear in-memory rooms. Existing profiles, decks and solo saves work in 0.7.1 in the same browser on the same site. Finish any active rituals before updating for the cleanest transition.
2. Extract the ZIP and copy the contents into the root of your existing GitHub repository. Replace the game files and keep the folders intact. Keep the new `public/scenes` directory intact. The old `public/manorWide.webp`, `public/hospitalWide.webp` and `public/towerWide.webp` atlases are no longer used and can be removed.
3. Commit the changes to the branch connected to Render. Keep your existing service and commands. If automatic deploys are off, deploy the latest commit manually. Once it's live, reload the game and check for **v0.7.1** in Settings.

## Your first investigation

1. Open **My Hunter** and choose a specialty. Both exclusive cards are pictured with their costs and effects right in the selector. Choose any of 23 portraits and five frame colors. In **Edit deck**, select seven different cards from nine shared options and two exclusive cards. Bring at least four tools and at least one exclusive. A specialty tool can satisfy both requirements. Tap a selected card to remove it. Choose **Done** and then **Save hunter**.
2. Choose **Play Game** and select a location. Blackthorn Manor grants a free floor change each round. Mercy Hospital adds a heart to healing. Greywake Light grants an extra exchange each round.
3. Start solo or choose **Host co-op**. Friends on the same website can choose **Join Room** and enter the six-character code. Each specialty can be taken once. If yours is taken, you get another available specialty with its own deck. Open **Deck** or **Your party** to change cards for this assignment. Wait until everyone is ready. Moving, playing a card, exchanging a card or ending a turn locks the party and decks.
4. Choose a floor and tap a room to step inside. Drop a card onto the scene or tap the card to inspect it and choose a target. Dragging directly onto a room tile moves you there and plays the card. Every room has its own high-resolution 1672 × 941 scene. Tap the floor name to see the rooms again. **Room map** shows where everyone is and which rooms you've searched.
5. The persistent **Investigation results** panel shows your latest card, what it did, costs, clues and any penalties or ruled-out rooms. On phones, tap the compact results box for details and recent team results. The journal is beside your deck. You have three actions and four cards each round. Your first move is free. Extra moves normally cost one action. Tap a card and choose **Exchange free** to redraw once per round. Everyone gets a fresh hand when all hunters end their turns. Discards automatically reshuffle when the draw pile runs out.
6. Tools have hidden matches that change every case. A successful tool checks the room as a hiding place and gives a reading. A successful **Lantern** also rules out another false room and lights your next move for free. **Spirit Camera** clears the entire floor or pins down the spirit's room. Once only one possible room remains, the ritual is available immediately.
7. Finding two optional signs makes the first seal shorter. Each floor has one sign. Normally you need one reading per floor solo, two in different rooms with two or three hunters, and three with four or five hunters. Some specialties reveal a sign early. A ruled-out room can still provide evidence.
8. A miss spends the card and actions. Only the hunter who missed sees the apparition. Every second unprotected miss costs one of five shared hearts unless the party calms down first. **Blood Ward** costs two actions and stops one miss's scare and fear or one spirit attack. **Provoke** and **Vow Blade** bypass wards. Attacks begin at the end of round two, or round one with three or more hunters.
9. When the spirit is located, choose **Begin ritual · Free**. Any hunter can lead from any room with no actions, investigation tools or additional clues. If you prefer to collect more evidence, choose **Keep searching**. You can reopen **Begin Ritual** to end your turn or begin the ritual later.

## The ritual

The round pauses. Your investigation hand is set aside and you use the four illustrated cards in your specialty's ritual deck. Complete two seals to win. The first shows four cards, reduced to three if you find at least two signs. The final seal always shows five cards. Specialty powers still apply.

After a three-second warning, the first sequence is visible for three seconds and the five-card final sequence for five seconds. Cards automatically disappear. Rebuild the sequence according to your specialty; there is no time limit for entering your answer. Use **Undo** before submitting. Refreshing the page or switching tabs does not reset the reveal timer.

| Lead hunter | Ritual | What to do |
| --- | --- | --- |
| Medium | Last Farewell | Guide the spirit home by repeating the sequence. Request one more timed reveal per seal. |
| Detective | Cold Case | Reconstruct events in reverse order. The first answer is already filled. |
| Priest | Exorcism | Drive out the spirit by repeating the sequence without the card marked ×. |
| Technician | Break the Signal | Repeat the frequency pattern. Tune a slot once per seal to fill it. |
| Guardian | Seal the Gate | Repeat the pattern to seal the threshold. Start with an extra ward. |

**Support from any room.** Each ally gets a three-second warning and a three-second timed reveal. Repeat the private sequence in order to send one ward. Your first ward uses three cards, the second five, and all subsequent wards seven. After success, choose **Attempt next ward** or wait. Progress is personal and carries across both seals and lead handoffs. A wrong answer deals a new sequence of the same length and never awards a ward. A new ritual after escape resets progression. The leader can wait for help or finish alone. Use **Pass lead** to let a different hunter try the current seal. If the leader leaves, another hunter takes over. After a minute without a leader action, a teammate can take the lead.

**Mistakes and escape.** The circle starts with one ritual ward. The anchor clue adds another. Ritual wards are separate from personal protection. A wrong submission spends one ward and deals a fresh pattern for the same seal. With no ward, a mistake costs two hearts and triggers a personal scare for the leader if enabled. At zero hearts, the case ends.

If you survive, the same spirit moves to one of three other rooms. Your signs, anchor clue and journal remain. The three rooms reopen with new tool rolls. Everyone draws a fresh hand, gets a free move and has enough actions for at least one tool. The round stays the same, even in round eight. Find the spirit again to attempt both seals anew.

## Choose a specialty

| Hunter | Ability | Exclusive cards |
| --- | --- | --- |
| Medium | The first successful reading tells you which floor holds the spirit. | Crystal Gaze, Soul Moth |
| Detective | Even a failed tool rules out a false hiding place when one remains. | Fingerprint, Compass |
| Priest | The first successful reading reveals the sign and anchor clue and refunds an action. | Salt Circle, Vow Blade |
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
- Edit `src/play.jsx` and `src/ritual.jsx` for the UI and `public/globals.css` for the card transforms, lighting and layout. The rooms and portraits are illustrations. The cards use CSS perspective, layered edges and front and back art.
- `lib/game.js` and `lib/rites.js` contain the rules and `lib/table.js` handles co-op. Server-side co-op responses hide room matches and other hunters' hands. Solo play runs entirely in the browser.
- After changing browser JavaScript, run `npm install` and `npm run build` before committing the regenerated `public/client.js`. No install is needed to play the included build.
- React and Lucide licenses are in `licenses`. See `public/fonts/OFL.txt` for the font. Illustrations and original audio were created for The Veil with ImageGen and Sound.
