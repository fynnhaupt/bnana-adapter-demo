// The exports of other resources that this one uses, by the name of the resource. So the calls are
// type-checked: `exports['bnana-data'].provide('bank', bank)`.
interface AmericasmServerExports extends AmericasmDefineExports<{
  'bnana-data': import('@bnana/contracts').AdapterExports;
}> {}
