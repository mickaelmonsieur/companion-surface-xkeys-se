# companion-surface-xkeys-se

[Bitfocus Companion](https://bitfocus.io/companion) surface module for the
legacy **X-keys SE** keypads from P.I. Engineering.

The official [XKeys surface module](https://github.com/bitfocus/companion-surface-xkeys)
relies on the [`xkeys`](https://github.com/SuperFlyTV/xkeys) library, which only
knows the current X-keys protocol: SE units are not listed and are never offered
to Companion. This module talks to them directly over HID.

| Model                     | Product id | Status               |
| ------------------------- | ---------- | -------------------- |
| Professional SE (58 keys) | `0x0291`   | Verified on hardware |

Features:

- every key as a Companion button, laid out like the keypad (2 × 9 + 5 × 8);
- the green and red indicator LEDs, driven by Companion expressions and/or lit while
  a key is held;
- the side switch position, reported to a custom variable.

User documentation: [companion/HELP.md](companion/HELP.md).
Protocol notes: [mickaelmonsieur/xkeys-se](https://github.com/mickaelmonsieur/xkeys-se).

Requires a Companion version with surface modules (surface API 1.1+). Tested
with Companion 5.1.4 on macOS.

## Installing

1. Download `xkeys-se-<version>.tgz` from the
   [releases](https://github.com/mickaelmonsieur/companion-surface-xkeys-se/releases)
   (or build it, see below).
2. In Companion, open **Modules**, click **Import module package** and pick the
   `.tgz` file.
3. Plug the keypad in: it appears under **Surfaces** as _X-keys Professional SE_.

## Building

Node.js 22 and corepack are required.

```sh
corepack enable
yarn install
yarn build      # compile to dist/
yarn test       # protocol unit tests (needs a build first)
yarn lint
yarn package    # build xkeys-se-<version>.tgz for Companion
```

While developing, `yarn dev` recompiles on change. To load the module straight
from this folder, set Companion's _Developer modules path_ (in the launcher
settings, after ticking _Enable Developer Modules_) to the folder that contains
this repository.

## Adding another SE model

Other SE models (Desktop SE `0x0281`, Jog & Shuttle SE `0x0241`, …) probably use
the same report format with a different number of keys. To add one, map its
keys with the `xkeys-se-listen` tool from the
[protocol notes](https://github.com/mickaelmonsieur/xkeys-se), add an entry to
`SE_MODELS` in [src/protocol.ts](src/protocol.ts) and its product id to
[companion/manifest.json](companion/manifest.json). Reports and pull requests
are welcome.

## License

MIT — see [LICENSE](LICENSE). X-keys is a trademark of P.I. Engineering; this
project is not affiliated with P.I. Engineering or Bitfocus.
