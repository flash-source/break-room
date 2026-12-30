# breakroom

Short multiplayer games for work breaks. Everyone plays from their own phone browser, with no install or account.

Live: https://flashsource-breakroom.onrender.com/

## How to play

1. Enter your name and create a room.
2. The host picks a game. Others scan the QR code or type the 4-letter room code.
3. The host presses Start (2 to 32 players).

## Games

**Dots and Boxes.** Take turns drawing lines, with 10 seconds per turn. Closing a box gives you another turn. Some boxes are secretly worth 3 points and some cost 1, so the leader isn't safe until the end. With 5 or more players it becomes a tournament: boards of up to 4, winners advance, and tied winners replay.

**Tap Rush.** 30 seconds. Tap the lit tile for +1. A wrong tile is -1.

**Atlas.** 8 rounds. A letter appears and the first valid country, state or city starting with it gets the point. A place can't be used twice.

## Choices I made

- Classic rules that people already know, so a break isn't spent explaining. Dots and Boxes has the hidden-value twist, and Atlas is a race instead of a chain so nobody waits for a turn.
- One Node server serves the React app and runs Socket.IO, which gives one link and one deploy.
- The server owns turns, timers and scores. Phones only send actions, and hidden box values are never sent before a box is claimed.
- Each phone keeps a random token, so a locked or refreshed phone gets its seat back.
- Game state is in memory. A game lasts a few minutes, so I skipped a database.
- I hosted on Render and not Vercel because rooms need to live on a single server process.

## Limits

- A server restart or redeploy wipes all rooms.
- New players can't join while a game is open.
- Only Dots and Boxes has a bracket. The other two are one big free-for-all.
- Atlas uses the `country-state-city` package, so some spellings and places are missing.
- The free Render instance can be slow to wake after being idle.
- No automated tests.

## Run locally

```bash
cd server && npm install && npm run dev
cd client && npm install && npm run dev
```

Run the two in separate terminals, then open http://localhost:5173.

## Stack

React, TypeScript, Vite, Node, Express, Socket.IO.

## Credits

Background photos from Unsplash
