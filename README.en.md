# Dizisso

[Leia em português](README.md)

One clue. Many stories.

Dizisso is a free browser game about clues, illustrated cards, and how different people interpret the same image. It is designed for **3 to 10 people**, each using their own phone. When you are the storyteller, choose an image and give a clue. Everyone else plays cards that might fit the clue, then votes for the storyteller's card.

[Play Dizisso](https://viniciusrp64.github.io/dizisso/)

## Play with friends

1. Open the game, enter a nickname, and create a room.
2. Share the QR code, invitation link, or eight-character room code.
3. When at least three people have joined through their browsers, the host can start the game.

Keep the host's page open throughout the game. A TV, computer, or tablet can display the board without taking up a player slot. Look for **Outras formas de jogar** on the home screen or the shared-screen option in the game menu. The **Como jogar** button opens the full Portuguese rules.

The game needs internet access and uses public test relays by default. Relay availability can interrupt a game. Session information and preferences are stored in the browser so you can resume on the same device. See [Privacy](PRIVACY.md) and the [security policy](SECURITY.en.md).

## Run it locally

Use Node.js 22.12 or newer and npm.

```bash
git clone https://github.com/viniciusrp64/dizisso.git
cd dizisso
npm ci
npm run dev
```

Vite serves the app on loopback port 4190. The app is built with React, TypeScript, and Vite, and the production build is static.

```bash
npm run check
node scripts/check-assets.mjs
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser tests start temporary local servers and relays. The production build also generates third-party notices and copies the license and privacy information into the site.

## Contribute

See the [contribution guide](CONTRIBUTING.en.md) for pull requests, test expectations, and how to report issues. The technical [architecture notes](docs/ARQUITETURA.md) and [networking guide](docs/REDE.md) are in Brazilian Portuguese.

The project's own code, documentation, and materials are available under the [MIT license](LICENSE) to the extent of the rights held by the project. Third-party licenses are listed in the [notices](THIRD_PARTY_NOTICES.md). See [credits](CREDITS.md) for more information about the artwork and other materials.
