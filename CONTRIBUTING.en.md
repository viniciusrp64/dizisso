# Contributing to Dizisso

[Leia em português](CONTRIBUTING.md)

Accessibility suggestions, tests on real devices, and improvements to the player experience are welcome. Read the [Code of Conduct](CODE_OF_CONDUCT.md) and use the [GitHub issue forms](https://github.com/viniciusrp64/dizisso/issues/new/choose). Use the [security policy](SECURITY.en.md) for vulnerability reports.

In bug reports, describe the observed behavior, your device or browser, and how to reproduce the issue using synthetic player data. Discuss substantial rules or networking changes in an issue first.

Work on a branch and fill out the pull request template. Run `npm run check`, `node scripts/check-assets.mjs`, `npm run build`, and the browser tests relevant to your change. The full CI must pass before merge. Keep environment files, tokens, local snapshots, logs from real matches, and unauthorized images out of the repository.

When changing production dependencies, run `npm run licenses` and commit the updated notices. Preserve third-party licenses. Your original contributions use the project's [MIT license](LICENSE). Contribute material you are authorized to share under it.

Record notable changes in the [changelog](CHANGELOG.md). Dizisso is a personal project, maintained as time permits.
