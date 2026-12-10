# Lanternfall desktop

The standalone Windows version of Lanternfall. It needs no Claude account, and updates itself from this project's GitHub releases.

**Download:** the newest `Lanternfall-Setup-<version>.exe` is on the [Releases page](https://github.com/Chogro/lanternfall/releases/latest).

The game itself is developed in `../Lanternfall` and is shared with the claude.ai version: its code is split into `src/NN-*.js`, which `node build.js` joins into `game.js`. `npm run sync` builds it and copies it into `web/`, adding two scripts that give the app its own online play. `web/` is kept in the repository, so it always holds the game as last built.

## Online play

The claude.ai version plays online through Claude. This app connects players' computers directly (WebRTC through PeerJS): the host's game accepts up to three friends, and each friend connects to the host. PeerJS's free public server only introduces the computers to each other; the game then flows directly between them. Some school or work networks block direct connections.

## Commands

- `npm start`: run the game from source.
- `npm run dist`: build the installer into `dist/`.
- `npm run icon`: redraw `build/icon.png` from the game's own icon drawing.
- `npx electron scripts/test-online.js`: development check that hosts a game in one hidden window, joins it from three more, plays a little and drops one player.
- `npm run release -- [patch|minor|major] "What changed"`: raise the version, build, push the source and publish a GitHub release.

## How updates reach players

Each installed copy checks this repository's GitHub releases when it starts and every 30 minutes. A new version downloads in the background. The title screen then offers "Restart to update", and the update installs anyway when the game is closed.

When a change touches online play, also raise `PROTO` in `game.js`. Players on different versions then see a message to update instead of a broken game.

Updates come from `github.com/Chogro/lanternfall` (`build.publish` in `package.json`). The repository must stay public, so installed copies can download updates without a password. Releasing needs the GitHub CLI, signed in with `gh auth login`.

Friends download `Lanternfall-Setup-<version>.exe` from the repository's Releases page. The installer is not code-signed, so Windows shows "Windows protected your PC" the first time. They click **More info**, then **Run anyway**.
