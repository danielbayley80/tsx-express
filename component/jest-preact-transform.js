const ts = require('typescript');

/** Turns Preact's ESM files into CommonJS so Jest can load them. */
module.exports = {
      process(sourceText, sourcePath) {
            const { outputText } = ts.transpileModule(sourceText, {
                  compilerOptions: {
                        allowJs: true,
                        esModuleInterop: true,
                        module: ts.ModuleKind.CommonJS,
                        target: ts.ScriptTarget.ES2020,
                  },
                  fileName: sourcePath,
            });
            return { code: outputText };
      },
};
