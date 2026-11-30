This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

Use Node.js 20.9 or newer. Install dependencies and run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3007](http://localhost:3007) with your browser to see the result.

The game uses the App Router: edit `app/page.tsx` to modify the page and `app/layout.tsx` for the shared layout.

The example endpoint is available at [http://localhost:3007/api/hello](http://localhost:3007/api/hello) and implemented in `app/api/hello/route.ts`.

`pages/api/socket.ts` remains a Pages API route because it attaches Socket.IO to the Node.js HTTP server, which App Router route handlers do not expose. Run the app with a persistent Node.js server for Socket.IO; serverless deployments such as Vercel functions do not support this setup.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
