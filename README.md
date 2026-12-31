# Bnana demo adapter

## What is this?

Bnana brings a phone to [AmericasM](https://github.com/Vonsek/AmericasM) servers. It knows nothing about the characters, money or vehicles of a server. An **adapter** is the small server resource that tells it: it connects the phone to the framework of the server.

This repository is two things:

- **A demo adapter**, to try the phone without a framework. It is not for a server with players: its characters are not those of a framework, so whoever changes to a real adapter later starts with empty phones.
- **A template** for the adapter of your own server, such as `bnana-adapter-my-framework`.

You write the server script in TypeScript, and [TypeScriptToLua](https://typescripttolua.github.io) compiles it to Lua. The types of AmericasM come from [`@americasm-sdk/tstl-types`](https://www.npmjs.com/package/@americasm-sdk/tstl-types), and those of Bnana from `@bnana/contracts` in the [Bnana SDK](https://github.com/fynnhaupt/bnana-sdk).

> **Status: built.** The adapter provides all five domains. It needs `bnana-core`, `bnana-phone` and `bnana-data`, each in the first version with this name. The contract between them can still change. What has not been tried in the game yet is in [docs/not-working-yet.md](https://github.com/fynnhaupt/bnana-core/blob/main/docs/not-working-yet.md) of core.

## How an adapter fits in

```text
bnana-phone → bnana-core ⇄ bnana-data ⇄ adapter ⇄ framework of the server
```

| Resource      | What it does                                                                   |
| ------------- | ------------------------------------------------------------------------------ |
| `bnana-core`  | The apps and all that they do. It opens nothing without a device               |
| `bnana-phone` | The device: the model of the phone in the hand, which core puts the apps on    |
| `bnana-data`  | Saves what belongs to the phone, such as messages, and asks the adapter        |
| The adapter   | Answers for what only the server knows: characters, bank, vehicles, city, apps |

A server needs all four. An adapter only talks to `bnana-data`, never to `bnana-core` or `bnana-phone`. It depends on `bnana-data` and registers with it. As it is a resource of its own, an update of the phone changes nothing of yours.

A server runs exactly one adapter. `bnana-data` refuses a second one and prints the names of both.

### Domains

A domain is one part of the data. An adapter can provide these:

| Domain     | Contents                                                                          | Without it                                                                  |
| ---------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `identity` | Which character plays, with its phone number, name and devices                    | **Required.** The phone doesn't open, and the console says what is missing  |
| `config`   | Apps, App Store, services, sites, defaults                                        | All built-in apps with their defaults, no services, sites or App Store apps |
| `world`    | City name, clock, forecast, places such as ATMs, next restart, battery and signal | The phone works, without the weather and the places of the city             |
| `bank`     | Balance, bills, activity                                                          | The phone works, and Bank is hidden                                         |
| `vehicles` | Vehicles, where they are, impound                                                 | The phone works, and Garage is hidden                                       |

So leave out what your server doesn't have. Everything else, such as contacts, messages and notes, is saved by `bnana-data`, and an adapter can't provide it.

### What the demo has

| Domain     | In the demo                                                                                                                                                                                                                                  | Its folder             |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `identity` | One character for each account, with the name of the player and all devices. The number comes from `bnana-data`                                                                                                                              | `src/server/identity/` |
| `config`   | Four services, four sites, three apps in the App Store (only their entries) and some defaults                                                                                                                                                | `src/server/config/`   |
| `world`    | The clock and the weather of the server, with a forecast if the server has [a plan for its weather](#the-weather), and a few places. The next restart, if you [set its times](#the-next-restart), and a battery and a signal for each player | `src/server/world/`    |
| `bank`     | Money, bills and activity for each character. Payments go to other characters, also to those who aren't on the server                                                                                                                        | `src/server/bank/`     |
| `vehicles` | Three vehicles for each character. "Bring it here" takes $150 and puts the vehicle where there is room near the player. One is impounded: five minutes after the phone first asked for the vehicles, $300 release it into the garage         | `src/server/vehicles/` |

Money and vehicles are only in memory: they start anew when the resource or the server restarts. The bank keeps the last 300 entries of each character. A vehicle that disappears from the world is back in the garage.

The battery and the signal are only for show. The battery loses one percent in two minutes while the player is on the server, and is charged in a running vehicle. AmericasM counts an engine as running unless a script turned it off. The signal gets worse far away from the places in `world`.

### The weather

The phones show the weather of the server. If a script plans it with `SetWeatherPlan` of AmericasM, they also get what comes next as the forecast, and warn 10 minutes before a storm. `demo_weather` sets such a plan to try it. Wait until its storm is over before you try it again, as a phone warns only once of storms that are less than 10 minutes apart. The adapter doesn't change the weather by itself.

The plan counts in hours of the game, and one takes two minutes. While the clock of the server is frozen, the plan stands still, so the phones only know the weather of now.

### The next restart

AmericasM doesn't tell scripts when the server restarts next. So write the times of day into `server.cfg`, in the time zone of the server:

```cfg
set bnana_restart_times "06:00,18:00"
```

This only tells the phones. The restarts themselves are up to you, such as with the schedule in the panel of AmericasM. Without this line the phones know of no restart.

### The types

`@bnana/contracts` describes what goes back and forth between `bnana-data` and an adapter: `IdentityProvider` for `identity`, and `Provider<'bank'>` and so on for the other domains. `src/server/types/exports.d.ts` tells the script which exports `bnana-data` has for it.

They are only types: they let your editor and the build check your code, and nothing of them is left in the script.

### The `characterId` must never change

`identity` gives each character a `characterId`, and everything the phone saves hangs on it. If the id of a character changes, its phone is empty. If another character gets it, that one sees the messages of somebody else.

Take an id that your framework keeps for good, such as the key of the character in its database. Never use `source`, which another player has tomorrow, or a name, a phone number or a slot that can change.

### Which devices a character owns

`identity` says with `devices` which devices a character owns. One that isn't in the list doesn't open, and without any, or without `devices`, nothing opens. The demo returns `['phone', 'tablet']`, so that everybody has all that the server runs. There is no tablet yet, and naming it does no harm.

With a framework, return what the character really owns. If everybody should have a phone, keep the list as it is. This example is for one where the phone is an item, with an export `hasItem`, which has to be declared in `src/server/types/exports.d.ts` first:

```ts
import type { DeviceId, Identity } from '@bnana/contracts';

function getDevices(this: void, source: number): DeviceId[] {
  return exports['my-framework'].hasItem(source, 'phone') ? ['phone'] : [];
}

function load(this: void, source: number): Identity | undefined {
  const characterId = getCharacterId(source);
  if (characterId === undefined) return undefined;
  return {
    characterId,
    number: getData().getNumber(characterId),
    name: GetPlayerName(source) ?? 'Somebody',
    devices: getDevices(source)
  };
}
```

The number belongs to the character and not to the phone, so return it either way.

`identity` is only asked again when you say so. So call `playerChanged` each time the player gets or loses the item, after the framework has booked it:

```ts
// An event of your framework, which only server scripts can send.
AddEventHandler('my-framework:itemChanged', (source, item) => {
  if (item === 'phone') getData().playerChanged(source);
});
```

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

The finished resource is in `build/`. It needs AmericasM 6.5.0 or newer. Put it into the `resources` folder of your server, in a folder named like the resource. It only starts together with `bnana-data`. For a phone in the game the server also needs `bnana-core` and `bnana-phone`:

```cfg
ensure bnana-core
ensure bnana-phone
ensure bnana-data
ensure bnana-adapter-demo
```

If you come from `bnana-phone-adapter-demo`, take its folder and its `ensure` line out, as a server runs only one adapter, and rename the convar `bnana_phone_restart_times` to `bnana_restart_times`.

### Trying things out

These commands stand for what a framework would do by itself. They only work in the console of the server, not in the chat. `<player id>` is the id of a player who is on the server.

| Command                                     | What happens                                                                                                                                                                                                             |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `demo_bill <player id> <amount> [text]`     | The player gets a bill                                                                                                                                                                                                   |
| `demo_paycheck <player id> <amount>`        | The player gets money                                                                                                                                                                                                    |
| `demo_duty <service> <on\|off>`             | `police`, `ambulance`, `mechanic` or `taxi` goes on or off duty                                                                                                                                                          |
| `demo_mail <player id>`                     | The player gets a mail, through the export for any other resource. It fails until `bnana-data` has mail                                                                                                                  |
| `demo_park <player id>`                     | The vehicles of the player that are outside go back into the garage                                                                                                                                                      |
| `demo_phone <player id> <battery> <signal>` | The phone shows this battery, 0 to 100, and this signal, 0 to 4. The battery goes on from there, and the signal stays until the resource restarts                                                                        |
| `demo_weather [off]`                        | Plans the weather for all players: sunny at once, clouds after 2 minutes, a storm after 13, which the phones warn of 10 minutes before, rain after 17 and sun after 21. `off` ends the plan and keeps the weather of now |

## Connecting your framework

Go one domain at a time, and start the server in between. What you don't touch keeps working with the values of the demo.

1. **Make the resource yours**, as described in [Using this template](#using-this-template), and add your framework to `dependencies`.
2. **`identity`** first, as all the rest belongs to its characters. In `src/server/identity/index.ts`:
   - `getCharacterId` returns the id of the character from your framework, as a string, and nothing while none is chosen.
   - `load` adds the name, the number and the devices. If your framework has no phone numbers, keep `getNumber`. If it has, return them, and look them up in `findByNumber`, also for characters who aren't on the server. Compare only the digits.
   - Return in `devices` what the character owns, as without any nothing opens: see [Which devices a character owns](#which-devices-a-character-owns).
   - Call `getData().playerChanged(source)` whenever a player chooses or leaves a character, or gets or loses a device.
3. **`bank`**: replace `accounts.ts`, and let your framework hold the money.
   - `actions.ts` checks the balance and books without a wait in between. With a database that has to be one transaction, also for both sides of a payment.
   - Save the `requestId` with the booking, in the same transaction, and answer a known one with the result of the first time. The phone sends it again if it got no answer, and nobody should pay twice. Keep it as long as the booking: `lib/once.ts` forgets it after ten minutes, and with each restart.
   - When money moves elsewhere, such as with a paycheck, a shop or an ATM, call `tell(characterId, 'bank', 'booked', …)`, and `billReceived` or `billGone` for bills. `commands.ts` shows both.
4. **`vehicles`**: replace `owned.ts` with the vehicles of your framework, and what puts one into the world in `bring.ts`. It must take the fee and bring the vehicle, or do neither. The same goes for the fee and the release in `impound.ts`. If your players pay elsewhere, leave out `canPayImpound` and `payImpound`: then the phone only shows the fee. Tell the phone about changes with `vehicleChanged`, `vehicleGone` and `drivingChanged`.
5. **`world`**: put your places into `places.ts`. The clock and the weather follow the server by themselves. So does the forecast, if a resource of yours plans the weather with `SetWeatherPlan`. If it changes the weather by itself, build its plan into `getPlan` of `weather.ts`. If one restarts the server, take the time from it in `restart.ts`. `device.ts` makes up the battery and the signal: replace it if you have a resource for them, or leave `device` out of the snapshot.
6. **`config`**: your services, sites and defaults. Call `setDuty` when somebody goes on or off duty.
7. **Take out the rest**: the notice, the `demo_` commands and `src/server/mail/`. For a domain that your server doesn't have, delete its folder and its line in `main.ts`. The fees in `vehicles/bring.ts` and `vehicles/impound.ts` go through `bank`, and the garage in `owned.ts` from `world`.

`src/server/lib/` is made to stay: `data.ts` registers again when `bnana-data` restarts, and sends news to the phones. An adapter in Lua doesn't need it, as `bnana-data` has a file for that, `kit/server.lua`.

## Using this template

These files still belong to the demo. Change them for your adapter:

| File                                                        | What to change                                                                                       |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `resource.toml`                                             | `name`, `author` and `description` of your resource; the version is set on each release              |
| `package.json`                                              | `name`, the same as in `resource.toml`, `description` and `repository.url`; set `version` to `0.0.0` |
| `.changeset/config.json`                                    | `repo` in the `changelog` entry, as `owner/repository`, so changelog links work                      |
| `src/server/notice/index.ts` and `tests/lua/notice.test.ts` | The text that is printed at the start, which says that this is a demo                                |
| `src/client/`, `src/server/` and `tests/lua/`               | The `bnana-adapter-demo` prefix of the events, in the scripts, in `types/` and in the tests          |
| `src/server/*/` and `tests/lua/`                            | The features, one after the other: see [Connecting your framework](#connecting-your-framework)       |
| `README.md` and `AGENTS.md`                                 | Describe your adapter instead of the demo                                                            |

In `resource.toml`, add the resource of your framework to `dependencies`, so that it starts before your adapter. To have calls of its exports type-checked, declare them in `src/server/types/exports.d.ts`.

Keep `/server:6.5.0` in `dependencies`, the version of AmericasM that the forecast needs, and `bnana-data`. If your server runs a copy of `bnana-data` under another name, use that name there, in `src/server/types/exports.d.ts` and in `src/server/lib/data.ts`. `resource.toml` also asks for `entity_spawn`, which is only for vehicles.

Delete the `.md` files in `.changeset/`, except its `README.md`: they describe changes of the template under its name, and with an unknown name in them no release works. If the template came with a `CHANGELOG.md`, delete it, so your changelog starts with your first release. `LICENSE` is the one of the template: keep its notice if you pass your adapter on.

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

An adapter needs only a server script. The demo also has a small client script, `src/client/room/`, as only the game knows where there is room for a vehicle. The scripts run as Lua, not JavaScript: use the AmericasM API and the language features TypeScriptToLua supports, not Node.js or browser APIs. See TypeScriptToLua's [caveats](https://typescripttolua.github.io/docs/caveats).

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

The tests run the compiled script in Lua 5.4. `tests/lua/game.lua` stands in for the game and for `bnana-data`, and has only the functions the script uses: when you use another one, the test fails with its name, so add it there.

A pre-commit hook runs ESLint and Prettier on staged files.

## License

[MIT](LICENSE)
