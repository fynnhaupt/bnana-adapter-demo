## Project

Demo adapter of Bnana, which brings a phone to servers of [AmericasM](https://github.com/Vonsek/AmericasM), and the template for the adapter of a server: a resource with a server script and a small client script, in TypeScript compiled to Lua by TypeScriptToLua.

It provides all five domains of an adapter, with money and vehicles only in memory. The README says what works; don't write there that something works before it does.

## Stack

pnpm, Node 26.

- Language: TypeScript 6
- Script: `typescript-to-lua`, Lua 5.4 target, one Lua bundle per side
- Types: `@americasm-sdk/tstl-types` (AmericasM), `@bnana/contracts` (the contract with `bnana-data`, from [bnana-sdk](https://github.com/fynnhaupt/bnana-sdk); from a commit of it until the package is on npm)
- Tooling: `eslint` (`typescript-eslint`), `prettier`, `husky`, `lint-staged`, Changesets

Tests: Vitest, which runs the compiled script in Lua 5.4 through `wasmoon`.

## Layout

- `src/client/` — client script, bundled to `dist/client.lua`: only `room/`, which looks for free room for a vehicle when the server asks
- `src/server/` — server script, bundled to `dist/server.lua`
  - `main.ts` — the entry, only starts the features
  - `<feature>/` — one folder per feature, with its `index.ts`: `identity/`, `config/`, `world/`, `bank/` and `vehicles/` are the domains, `notice/` prints that this is a demo, `mail/` shows a public export
  - `lib/` — helpers that belong to no feature: `data.ts` (registering with `bnana-data` and news to the phones), `once.ts` (no action happens twice), `console.ts` (commands), `values.ts` (times and ids)
  - `types/` — declaration files: `exports.d.ts` has the exports of `bnana-data`
- `tests/lua/` — tests of the script, with a fake game; not in `src/server`, where TSTL would compile them into the bundle
- `scripts/` — Node helpers: `clean.ts` removes `dist/`, `pack.ts` copies `dist/`, `resource.toml`, README, changelog and license into `build/`, `version.ts` copies the version of `package.json` into `resource.toml`, `hot-reload.ts` restarts the resource on the local server
- `resource.toml` — the resource manifest; see https://americasm.tech/docs#manifest
- `tsconfig.*.json` — `client` and `server` (TSTL) and `node` (`vitest.config.ts`, `scripts/` and `tests/`)

`dist/` and `build/` are generated; do not edit them. When you add a script file, check that `resource.toml` still lists what the resource needs.

## Commands

| Command           | Purpose                                                                    |
| ----------------- | -------------------------------------------------------------------------- |
| `pnpm dev`        | Watch and rebuild the script, and restart the resource on the local server |
| `pnpm build`      | Clean `dist/`, build the script, pack into `build/`                        |
| `pnpm test`       | Run all tests once; `test:watch` watches                                   |
| `pnpm type-check` | Types of `vitest.config.ts`, `scripts/` and `tests/`                       |
| `pnpm lint`       | ESLint, zero warnings allowed                                              |
| `pnpm lint:fix`   | ESLint with fixes                                                          |
| `pnpm format`     | Prettier check                                                             |
| `pnpm format:fix` | Prettier                                                                   |

TSTL reports type errors of the script when it compiles, so `pnpm build` and `pnpm test` check them.

A Husky pre-commit hook runs lint-staged: ESLint with fixes and Prettier on staged code, Prettier on other staged files.

## Conventions

- Run `pnpm lint`, `pnpm format`, `pnpm type-check`, `pnpm test` and `pnpm build` before you call a change done.
- Add a changeset with `pnpm changeset` to each change that a user of the resource notices.
- This is a template: when a new place names the demo, add it to the table under "Using this template" in the README. Keep each feature small and easy to copy. When you change what somebody has to replace, update "Connecting your framework" there.
- All sample content is made up and in our own words: no names of real people or brands. Only the spots in `world/places.ts` are where they are in the game. Businesses have numbers from 555-0000 to 555-0999, as `bnana-data` gives characters those from 555-1000 on.

### The adapter

- It only talks to `bnana-data`, never to `bnana-core` or to a device such as `bnana-phone`.
- Its types come from `@bnana/contracts`; never write them again here. That package has only types, so use `import type`.
- Register with `onDataStart` of `lib/data.ts`, so that it happens again when `bnana-data` restarts. Send news with `tell` or `tellAll`, which never stop the caller: what they tell has happened already.
- The `characterId` of a character never changes. All data belongs to it, never to `source`.
- Money is only held by the framework of a server. An action that moves it gets a `requestId`: save it together with the booking, and answer a known one with the result of the first time. The demo does it in memory, with `answerOnce`: put every action that changes something into it.
- Whatever waits, such as an export of another resource, `Wait` or a database, lets other requests in between. So check and book without a wait in between, or check again after it.
- An action that takes money in another domain than `bank`, such as `bringHere` or `payImpound`, does it with `pay` of `bank/`, which also sends `booked`.
- Commands to try something out go through `onConsole`, which refuses players, and are named `demo_…`.

### Script

- `main.ts` only calls the `start<Feature>()` of each feature, in the order they have to start. It has no logic of its own.
- A feature is a folder, also when it is small. Its `index.ts` exports `start<Feature>()`, which registers its commands, events, exports and threads, or calls the files of the feature that do.
- Nothing happens on import: a file has only constants, state and functions at its top level. What registers something is in a function that `start<Feature>()` calls.
- Split a feature into files by task, each with its own state, which others reach only through its functions; never export a `let`.
- A feature imports from another one only through its `index.ts`. What several need without belonging to one goes in `lib/`, which never imports from a feature.
- Use only what TypeScriptToLua supports, and no Node or DOM APIs. Don't use `americasm-compat-fivem`: call AmericasM's own functions, and game natives by hash, which are only in `src/client/room/natives.ts`.
- A client can send anything: check the type of every argument of a net event, and take the player from `source`, never from the arguments.
- Declare own events, exports and `GlobalState` keys in `src/server/types/`, and prefix their names with the resource name.
- Write `this: void` first in every named function, so TypeScriptToLua calls it with `.` and not `:`.
- File names are in kebab-case and don't repeat the name of their folder: `notice/text.ts`, not `notice/notice-text.ts`.

### Tests

Tests run the bundle, compiled anew before each run, and use it from outside. `startServer` of `game.ts` starts it in a Lua VM of its own, and asks it as the phone would, with `load` and `begin`. Time passes only with `advance` and while an answer is awaited. `game.lua` stands in for AmericasM and for `bnana-data`, and has only the functions the script uses: a missing one fails the test with its name, so add it there, as AmericasM documents it.
