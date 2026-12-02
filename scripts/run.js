// Tiny TypeScript loader for Node scripts (uses the project's Babel; no extra deps).
const Module = require('module');
const path = require('path');
const babel = require('@babel/core');
const root = path.join(__dirname, '..');
// `~/x` -> src/x, same alias as tsconfig / metro / jest
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request.startsWith('~/')) {
    request = path.join(root, 'src', request.slice(2));
  }
  return origResolve.call(this, request, ...rest);
};
Module._extensions['.ts'] = (mod, filename) => {
  const {code} = babel.transformFileSync(filename, {
    cwd: root,
    configFile: false,
    babelrc: false,
    presets: [
      ['@react-native/babel-preset', {disableImportExportTransform: false}],
    ],
    sourceMaps: 'inline',
  });
  mod._compile(code, filename);
};
const script = process.argv[2];
process.argv.splice(1, 2, path.resolve(script));
require(path.resolve(script));
