// The exports of other resources that this one is going to use, by the name of the resource. So the
// calls are type-checked: `exports['bnana-phone-data'].provide('bank', bank)`.
//
// `bnana-phone-data` doesn't have them yet: a call compiles, but fails on a server.
interface AmericasmServerExports extends AmericasmDefineExports<{
  'bnana-phone-data': import('@bnana-phone/contracts').AdapterExports;
}> {}
