// The exports of other resources that this one uses, by the name of the resource. So the calls are
// type-checked: `exports['bnana-phone-data'].provide('bank', bank)`.
interface AmericasmServerExports extends AmericasmDefineExports<{
  'bnana-phone-data': import('@bnana-phone/contracts').AdapterExports;
}> {}
