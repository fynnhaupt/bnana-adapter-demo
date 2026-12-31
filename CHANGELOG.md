# bnana-phone-adapter-demo

## 0.2.0

### Minor Changes

- [#14](https://github.com/fynnhaupt/bnana-adapter-demo/pull/14) [`65cd1ee`](https://github.com/fynnhaupt/bnana-adapter-demo/commit/65cd1eeebe2b5f7988af6befa98228444e353252) Thanks [@fynnhaupt](https://github.com/fynnhaupt)! - The adapter is called `bnana-adapter-demo` now, and needs `bnana-data` in place of `bnana-phone-data`. A server also needs `bnana-core` and `bnana-phone`, the phone itself. Change the `ensure` lines in `server.cfg`, and rename the convar `bnana_phone_restart_times` to `bnana_restart_times`.

- [#15](https://github.com/fynnhaupt/bnana-adapter-demo/pull/15) [`d2e407b`](https://github.com/fynnhaupt/bnana-adapter-demo/commit/d2e407b4910cdaec9fd09b60c05faf2bd287737e) Thanks [@fynnhaupt](https://github.com/fynnhaupt)! - The yellow phone is a default of the phone only, with `defaultDeviceSettings`, as each device has its own colour now. An adapter has to say with `devices` of `identity` which devices a character owns, as nothing opens without any. The demo gives everybody all of them, and the README shows how to do it when the phone is an item.

- [#12](https://github.com/fynnhaupt/bnana-adapter-demo/pull/12) [`8f2d751`](https://github.com/fynnhaupt/bnana-adapter-demo/commit/8f2d751127456684c519025c0b9318f4bbc99577) Thanks [@fynnhaupt](https://github.com/fynnhaupt)! - The phone gets the forecast when the server has a plan for its weather. The command `demo_weather` sets one with a storm in it, to try the forecast and the storm warning. The adapter needs AmericasM 6.5.0 now.

## 0.1.0

### Minor Changes

- [#3](https://github.com/fynnhaupt/bnana-phone-adapter-demo/pull/3) [`0a2568b`](https://github.com/fynnhaupt/bnana-phone-adapter-demo/commit/0a2568b8e8a261e00d1a09a35cb2715542469c0e) Thanks [@fynnhaupt](https://github.com/fynnhaupt)! - The demo adapter now provides characters, services and sites, the clock, weather and places of the city, a bank, and vehicles that can be brought to the player. Commands in the server console send a bill, a paycheck or a mail, change who is on duty, and park vehicles.

- [#6](https://github.com/fynnhaupt/bnana-phone-adapter-demo/pull/6) [`15ee7be`](https://github.com/fynnhaupt/bnana-phone-adapter-demo/commit/15ee7bef7086fb38c5695a6c9318ab28885a67db) Thanks [@fynnhaupt](https://github.com/fynnhaupt)! - An impounded vehicle can be paid for on the phone, which releases it into the garage. The phone gets the time of the next restart from the convar `bnana_phone_restart_times`, and a battery and a signal for each player, which the command `demo_phone` changes.
