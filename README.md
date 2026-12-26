# Bnana Phone demo adapter

## What is this?

The Bnana Phone is a phone for [AmericasM](https://github.com/Vonsek/AmericasM). It knows nothing about the characters, money or vehicles of a server. An **adapter** is the small server resource that tells it: it connects the phone to the framework of the server.

This repository is two things:

- **A demo adapter**, to try the phone without a framework. It is not for a server with players: its characters are not those of a framework, so whoever changes to a real adapter later starts with empty phones.
- **A template** for the adapter of your own server, such as `bnana-phone-adapter-my-framework`.

You write the server script in TypeScript, and [TypeScriptToLua](https://typescripttolua.github.io) compiles it to Lua. The types of AmericasM come from [`@americasm-sdk/tstl-types`](https://www.npmjs.com/package/@americasm-sdk/tstl-types), and those of the phone from `@bnana-phone/contracts` in the [Bnana Phone SDK](https://github.com/fynnhaupt/bnana-phone-sdk).

> **Status: only the setup.** The resource builds, starts, and prints that it is a demo. It provides nothing yet, as the parts of the phone it talks to are not built either. All that this page says about domains is the plan, and it can still change.

## How an adapter fits in

```text
bnana-phone-core ⇄ bnana-phone-data ⇄ adapter ⇄ framework of the server
```

| Resource           | What it does                                                                   |
| ------------------ | ------------------------------------------------------------------------------ |
| `bnana-phone-core` | The phone itself: the model in the hand, the screen and the apps               |
| `bnana-phone-data` | Saves what belongs to the phone, such as messages, and asks the adapter        |
| The adapter        | Answers for what only the server knows: characters, bank, vehicles, city, apps |

An adapter only talks to `bnana-phone-data`, never to `bnana-phone-core`. It depends on `bnana-phone-data` and registers with it. As it is a resource of its own, an update of the phone changes nothing of yours.

A server runs exactly one adapter. A second one will be refused.

### Domains

A domain is one part of the data. An adapter will provide these:

| Domain     | Contents                                                 | Without it                                                                  |
| ---------- | -------------------------------------------------------- | --------------------------------------------------------------------------- |
| `identity` | Which character plays, with its phone number and name    | **Required.** The phone doesn't open, and the console says what is missing  |
| `config`   | Apps, App Store, services, sites, defaults               | All built-in apps with their defaults, no services, sites or App Store apps |
| `world`    | City name, clock, forecast, places such as ATMs, garages | The phone works, without the weather and the places of the city             |
| `bank`     | Balance, bills, activity                                 | The phone works, and Bank is hidden                                         |
| `vehicles` | Vehicles, where they are, impound                        | The phone works, and Garage is hidden                                       |

So leave out what your server doesn't have. Everything else, such as contacts, messages and notes, is saved by `bnana-phone-data`, and an adapter can't provide it.

### The types

`@bnana-phone/contracts` describes what goes back and forth between `bnana-phone-data` and an adapter: `IdentityProvider` for `identity`, and `Provider<'bank'>` and so on for the other domains. `src/server/types/exports.d.ts` tells the script which exports `bnana-phone-data` is going to have for it.

They are only types, and a draft: they let your editor and the build check your code, but there is nothing behind them on a server yet.

### The `characterId` must never change

`identity` gives each character a `characterId`, and everything the phone saves hangs on it. If the id of a character changes, its phone is empty. If another character gets it, that one sees the messages of somebody else.

Take an id that your framework keeps for good, such as the key of the character in its database. Never use `source`, which another player has tomorrow, or a name, a phone number or a slot that can change.

## Getting started

Requires [Node.js](https://nodejs.org) 26 and [pnpm](https://pnpm.io).

1. Create your repository from this template, or clone it.
2. Make it yours, as described in [Using this template](#using-this-template).
3. Install the dependencies:

   ```sh
   pnpm install
   ```

4. Build the resource:

   ```sh
   pnpm build
   ```

The finished resource is in `build/`. Put it into the `resources` folder of your server, in a folder named like the resource. It only starts together with `bnana-phone-data`.

## Using this template

These files still name the demo. Change them for your adapter:

| File                                                        | What to change                                                                                       |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `resource.toml`                                             | `name` and `author` of your resource; the version is set on each release                             |
| `package.json`                                              | `name`, the same as in `resource.toml`, `description` and `repository.url`; set `version` to `0.0.0` |
| `.changeset/config.json`                                    | `repo` in the `changelog` entry, as `owner/repository`, so changelog links work                      |
| `src/server/notice/index.ts` and `tests/lua/notice.test.ts` | The text that is printed at the start, which says that this is a demo                                |
| `README.md` and `AGENTS.md`                                 | Describe your adapter instead of the demo                                                            |

In `resource.toml`, add the resource of your framework to `dependencies`, so that it starts before your adapter. To have calls of its exports type-checked, declare them in `src/server/types/exports.d.ts`.

Keep `bnana-phone-data` in `dependencies`. If your server runs a copy of it under another name, use that name there and in `src/server/types/exports.d.ts`.

If the template came with a `CHANGELOG.md`, delete it, so your changelog starts with your first release. `LICENSE` is the one of the template: keep its notice if you pass your adapter on.

For releases, let GitHub Actions open pull requests: in your repository, go to **Settings → Actions → General** and turn on **Allow GitHub Actions to create and approve pull requests**.

## Releases

Releases are made with [Changesets](https://github.com/changesets/changesets):

1. With each change, run `pnpm changeset`, pick the bump and describe the change. Commit the file it adds to `.changeset/`.
2. When it lands on `main`, the Deploy workflow opens a "Version Packages" pull request that raises the version in `package.json` and `resource.toml` and writes `CHANGELOG.md`.
3. When you merge that pull request, the workflow lints, tests, builds, tags `v<version>` and attaches the packed resource to the GitHub release as `<name>.zip`.

## Layout

| Path            | Contents                                               | Output             |
| --------------- | ------------------------------------------------------ | ------------------ |
| `src/server/`   | Server script, entry `main.ts`, one folder per feature | `dist/server.lua`  |
| `resource.toml` | Resource manifest                                      | Copied to `build/` |
| `tests/lua/`    | Tests of the compiled script, with a fake game         |                    |
| `scripts/`      | Helpers for building, releasing and hot reload         |                    |

An adapter has only a server script. The script runs as Lua, not JavaScript: use the AmericasM API and the language features TypeScriptToLua supports, not Node.js or browser APIs. See TypeScriptToLua's [caveats](https://typescripttolua.github.io/docs/caveats).

The format of `resource.toml` is described in the [manifest docs](https://americasm.tech/docs#manifest).

## Development

Run these from the root:

| Command           | What it does                                                                   |
| ----------------- | ------------------------------------------------------------------------------ |
| `pnpm dev`        | Rebuild the script when a file changes, and restart it on the local server     |
| `pnpm build`      | Clean `dist/`, build the script, and pack the resource into `build/`           |
| `pnpm test`       | Run the tests once; `pnpm test:watch` runs them again with each change         |
| `pnpm type-check` | Check the types of the helpers and tests; the build checks those of the script |
| `pnpm lint`       | Lint with ESLint                                                               |
| `pnpm lint:fix`   | Lint and fix with ESLint                                                       |
| `pnpm format`     | Check formatting with Prettier                                                 |
| `pnpm format:fix` | Fix formatting with Prettier                                                   |

`pnpm dev` restarts the resource through the admin API of the server, so this folder has to be in the `resources` folder of the server. It finds the CLI and `admin_token.txt` there. Set `AMERICASM_ADMIN_URL` if the API is not at `http://127.0.0.1:30123`, and `AMERICASM_ADMIN_TOKEN` to use another token. To only rebuild, run `pnpm dev:server`.

The tests run the compiled script in Lua 5.4. `tests/lua/game.lua` stands in for the game and has only the functions the script uses: when you use another one, the test fails with its name, so add it there.

A pre-commit hook runs ESLint and Prettier on staged files.

## License

[MIT](LICENSE)
