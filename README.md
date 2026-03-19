# playglobe™

![playglobe](playglobe.png)

Real-time 3D globe visualization of live plays happening on the [Open Audio Protocol](https://openaudio.org).

**[playglobe.vercel.app](https://playglobe.vercel.app)**

## How it works

playglobe connects directly to the Open Audio Protocol RPC (`rpc.audius.co`) via [ConnectRPC](https://connectrpc.com), polling for new blocks and unpacking `TrackPlays` transactions. Each play contains geolocation data (city, region, country) which gets mapped onto a 3D globe as pulsing markers.

- Polls `GetStatus` for current block height
- Fetches blocks via `GetBlock` and extracts play transactions
- Geocodes `city`/`country` fields to lat/lng coordinates
- Renders markers that pulse in and fade out over 8 seconds

## Stack

- [COBE](https://cobe.vercel.app) — 5KB WebGL globe
- React + Vite
- Open Audio Protocol RPC

## Run locally

```
npm install
npm run dev
```

## License

MIT
