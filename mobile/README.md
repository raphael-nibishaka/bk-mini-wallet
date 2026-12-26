# BK Mini Wallet mobile

React Native + Expo client for the assessment API. This is a candidate assessment
prototype, not the official Bank of Kigali banking app. No real money is involved.

## Start

Use a supported Node.js LTS release (Node 22.13+ or newer) and Expo Go on your phone.

```sh
cd mobile
npm ci
npm start
```

Scan the Metro QR code using Expo Go on Android or the Camera app on iOS. Use
an Expo Go version compatible with the project's SDK. Native builds are not
included in this repository.

## Connect the API

The Docker server must be reachable from the phone. Publish its port on your
computer's network interface, rather than only on loopback:

```sh
docker build -t mini-wallet .
docker run --rm --name mini-wallet-mobile -p 8000:8000 mini-wallet
```

If the existing demo already occupies port 8000, stop that demo first or use
`-p 8001:8000` and use port 8001 in the app's Connection tab. Starting another
container starts independent account balances.

Keep phone and computer on the same trusted Wi-Fi. Allow access on the private
network if your firewall asks. In the Connection tab enter, for example,
`http://192.168.1.100:8000`, using your computer's Wi-Fi IPv4 address from
`ipconfig`. `localhost` on a physical phone means the phone itself.

The default URL derives from the Expo development host on port 8000. Override
it with `EXPO_PUBLIC_API_URL` in a local `.env` file (see `.env.example`), or use
the Connection tab. The connection setting lasts for the current app session.
An Android emulator can use `http://10.0.2.2:8000`.

## Screens

- Accounts: balance summary, individual account cards, pull to refresh, tap an
  account to choose it as sender.
- Transfer: account selection sheets, positive whole-RWF validation, funds check
  including fee, and a review dialog before submission. Server rules remain final.
- Connection: configure the API and refresh balances.

The wallet is an administrative view of the assessment's ten sample accounts.
It does not implement login or imply that one customer owns all ten accounts.
Balances live in the backend process and reset when it restarts. Transfers are
not automatically retried after a network error; refresh balances before retrying.

## Checks

```sh
npm test
npm run typecheck
npm run lint
npm run export
```

The five mobile tests cover amount validation, fee boundaries, available funds,
and API request/error handling. The backend has its own integration tests.

Verified locally: all five mobile tests, TypeScript, ESLint, and exports for
Android, iOS, and web pass. Expo reports Expo Go compatibility. This verifies
bundling, not a standalone installed native build. Physical Android testing in
Expo Go also passed: all ten balances loaded, a 20,000 RWF transfer from Aline
to Eric charged 200 RWF, and a subsequent 10,000 RWF transfer was free. Final
balances were 219,800 RWF for Aline and 110,000 RWF for Eric, confirmed through
the API. iOS execution on a physical device has not been tested.

For Android over USB, enable USB debugging and authorize the computer, then run:

```sh
adb reverse tcp:8000 tcp:8000
adb reverse tcp:8082 tcp:8082
npx expo start --go --localhost --port 8082 --max-workers 1
```

Open `exp://127.0.0.1:8082` in Expo Go and set the Connection tab to
`http://127.0.0.1:8000`. Keep USB connected. Repeat `adb reverse` after reconnecting
the phone or restarting ADB. Port 8082 was used because 8081 was occupied locally.

## Branding

The unmodified Bank of Kigali SVG comes from BK Group's site:
https://cms.bkgroup.rw/uploads/bklogo_c46c1c727f.svg (linked on
https://bkgroup.rw/about). The blue/gold palette is inspired by BK's visual identity:
https://brandfetch.com/bk.rw. Logos belong to their respective owners and are
included to illustrate this assessment's requested design, without endorsement.

Framework setup references: https://docs.expo.dev/router/installation/ and
https://docs.expo.dev/get-started/set-up-your-environment/.
