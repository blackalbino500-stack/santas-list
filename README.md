# Santa's List

A playful Solana wallet personality checker. Santa's List requests up to the 100 most recent enhanced transactions for a public Solana address from Helius and builds an explainable personality summary from the returned transaction types. It does not read wallet balances, request private keys or seed phrases, or store wallet addresses.

The cheer score is a light-hearted evidence score from 0–100. A wallet with at least one recognized transaction starts at 50 neutral points. It can earn +4 per swap-tagged transaction (first five), +5 per NFT-tagged transaction (first three), +5 per stake-tagged transaction (first three), and +5 for each observed activity category beyond the first; the total is capped at 100. Every result includes the exact point breakdown. Transfers, low balances, and activity frequency never subtract points. If Helius returns no transactions or no recognized transaction types, the score remains unknown.

Personality assignments use only Helius transaction types in the latest sample of up to 100 transactions. “The Meme Reindeer” means swap-heavy activity; token identity is not assessed, so it does not claim that a wallet used meme coins. “The Silent HODLer” is a playful label for a sample with recognized transactions but no observed swaps, NFT-tagged activity, or staking; it does not prove that the wallet held assets. An empty sample (“The Christmas Ghost”) does not mean the wallet has never been active. Confidence reflects the amount and classification quality of returned sample data, while sample capacity is explicitly not lifetime-history coverage.

The result card is rasterized to PNG for downloads and image sharing, with text/clipboard fallbacks where native image sharing is unavailable. Snowfall, gift reveal, Rudy reactions, and score animation respect `prefers-reduced-motion`.

All results are for entertainment only, not financial or security advice.

## Configuration and running

Set `HELIUS_API_KEY` in the server environment. The key is only read by the Node server and must never be prefixed with `VITE_`.

```sh
npm install
export HELIUS_API_KEY=your-helius-api-key
npm run dev
```

In development, Vite hosts the API middleware. For production, create the static assets and run the included Node server:

```sh
npm run build
npm start
```

The server listens on port `3000` by default; set `PORT` to change it. Configure the production host to run Node and provide `HELIUS_API_KEY`. Without the key, wallet analysis responds with a clear configuration error.

## Deploying to Vercel

The repository includes `vercel.json` for the Vite production build and an `api/analyze.mjs` serverless function. Vercel automatically maps it to `POST /api/analyze`; it runs on Node.js 22 and reuses the same server-only Helius handler used by Vite development and the standalone Node server.

1. Import this GitHub repository into Vercel and keep the project root at the repository root.
2. Use the Vite framework preset, build command `npm run build`, and output directory `dist` (these are also set in `vercel.json`).
3. In **Project Settings → Environment Variables**, add `HELIUS_API_KEY` with your Helius API key. Do not name it `VITE_HELIUS_API_KEY` or otherwise expose it to the browser. Enable it for each environment you intend to use: Production, Preview, and/or Development.
4. Deploy or redeploy after saving the environment variable. Vercel does not make newly added variables available to deployments that are already built.

No Vercel add-on or paid service is required by this application. Helius service availability and any limits on your Helius API key are separate from Vercel configuration. This repository is prepared for deployment; it has not been deployed from this development session.

## Checks

```sh
npm test
npm run build
npm run lint
```
