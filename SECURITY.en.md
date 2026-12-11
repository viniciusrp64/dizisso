# Security

[Leia em português](SECURITY.md)

Security reports are welcome. Dizisso is a personal project and has had no independent security audit. Use it for games and keep sensitive information out of it.

If **Security → Report a vulnerability** is available on GitHub, use it to submit a private report. Otherwise, open an issue requesting a private channel and wait for the maintainer to provide one before sharing details. Keep tokens, browser storage snapshots, keys, active room codes, and other people's data private.

Test only in rooms you own and with the consent of their players. Keep traffic to public relays within normal use. The host is a trusted authority and can see the hands it deals.

The lockfile pins the dependencies and CI checks them. Browser compromise, social engineering, malicious extensions, and physical access remain outside the protections of message encryption. See [Privacy](PRIVACY.md) and the [trust and identity model](docs/IDENTIDADE.md).

The published build uses a [Content Security Policy in a meta tag](docs/CSP.md) to complement its other validation. Pages on the same origin share a storage origin.
