This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

Use Node.js 20.9 or newer. Install dependencies and run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3007](http://localhost:3007) with your browser to see the result.

The landing page is at `/`, single-player is at `/single`, and multiplayer is at `/multi`.

## Playing

Play 13 turns, one for each scorecard category. On each turn, roll up to three times, selecting dice to hold between rolls. Choose an available scorecard category after any roll; choosing a category that does not match records zero. Filled categories cannot be reused.

Starting a new solo game asks for confirmation if the current game is unfinished and has begun.

Rolling five matching dice triggers a brief Yahtzee celebration without blocking play.

Scoring 63 or more in the upper section earns a 35-point bonus. After scoring 50 in Yahtzee, each additional Yahtzee earns 100 points. Additional Yahtzees follow the joker rule: score the matching upper category if open, otherwise choose an open lower category (with fixed scores for full house and straights), or an open upper category if the lower section is full. If the Yahtzee box contains zero, joker placement still applies but there is no 100-point bonus.

Run `npm test` for the scoring and turn-rule tests, and `npm run lint` for linting. Components keep their styles in adjacent CSS Modules.

## Multiplayer

Choose **Play multiplayer**, select a nickname and one of six avatars, then either create a private room to share with a friend or browse available online players and send a game request. Requests must be accepted before a game starts; no account is required. Players take turns with separate scorecards, and the game pauses if either player disconnects. Refreshing or returning to the room in the same browser tab restores that player's seat. A finished game shows the winner or a tie.

The invite link grants access to the open seat, so share it only with the intended player. Player seat credentials are kept in the browser tab's session storage; closing the tab can prevent rejoining that seat. Rooms are stored in server memory, are lost on server restart, and expire 24 hours after both players disconnect.

Multiplayer requires a single persistent Node.js server and a proxy that supports WebSockets. Both players must be able to reach the same server: `localhost` links work only on the same computer, so use a publicly reachable HTTPS deployment to play over the internet. `pages/api/socket.ts` attaches Socket.IO to the Node.js HTTP server; serverless deployments such as Vercel functions and multiple independent server instances do not support this in-memory setup.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!
