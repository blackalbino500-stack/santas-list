# Santa's List

A playful Solana wallet personality checker. Santa's List requests up to the 100 most recent enhanced transactions for a public Solana address from Helius and builds an explainable personality summary from the returned transaction types. It does not read wallet balances, request private keys or seed phrases, or store wallet addresses.

The cheer score is a light-hearted activity-variety score: a neutral 50-point starting score plus 10 points for each observed category among swaps, NFT-tagged transactions, and staking-tagged transactions, capped at 80. It never subtracts points for transfers, transaction frequency, or low balances. If there are no transactions or no supported activity signals, the score remains unknown. The sample is limited to the latest 100 transactions and is not a full wallet history.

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

## Checks

```sh
npm test
npm run build
npm run lint
```
