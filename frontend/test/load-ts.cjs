const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function loadTs(path, imports = {}, globals = {}) {
  const source = fs.readFileSync(path, 'utf8');
  const { outputText, diagnostics } = ts.transpileModule(source, {
    fileName: path,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
    reportDiagnostics: true,
  });
  if (diagnostics.some(d => d.category === ts.DiagnosticCategory.Error)) throw Error('Transpile failed: ' + path);
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require: name => {
    if (Object.hasOwn(imports, name)) return imports[name];
    throw Error('Unexpected import: ' + name);
  }, crypto: require('node:crypto').webcrypto, ...globals }, { filename: path });
  return module.exports;
}
module.exports = { loadTs };
