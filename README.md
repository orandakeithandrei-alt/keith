Online Rock Paper Scissors

Run locally

1. Install Node.js 18+.
2. Install dependencies:
   npm install
3. Start the server:
   npm run dev
4. Open http://localhost:3000 in two browsers or share the URL.

How to play

- Enter your name.
- Enter a Room ID to join, or leave blank to create a new one.
- Share the Room ID or use Copy Invite Link to invite your friend.
- Both players click a choice; results and scores update automatically.

Deploy (Railway/Render/Fly/Heroku)

- Deploy as a Node app. Ensure the start command is:
  npm start
- Expose port 3000 or the platform-provided PORT.
- Socket.IO is served from the same origin, no extra config needed.

Notes

- This demo keeps state in memory. For persistence across restarts, add a store.
- For more than 2 players, extend room logic to queue or spectate.