import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

let tsModulePromise;

async function loadTypeScript() {
  if (!tsModulePromise) {
    tsModulePromise = importFromCandidates([
      new URL('../node_modules/typescript/lib/typescript.js', import.meta.url),
      new URL('../../../ready/find-the-rule/node_modules/typescript/lib/typescript.js', import.meta.url),
      new URL('../../../ready/sharsheret/node_modules/typescript/lib/typescript.js', import.meta.url),
    ]);
  }

  return tsModulePromise;
}

async function importFromCandidates(candidates) {
  for (const candidate of candidates) {
    try {
      return await import(candidate.href);
    } catch {
      // Try the next candidate.
    }
  }

  throw new Error('Unable to locate a TypeScript runtime for the test loader.');
}

export async function resolve(specifier, context, nextResolve) {
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.endsWith('.ts')) {
    const source = await fs.readFile(fileURLToPath(url), 'utf8');
    const ts = await loadTypeScript();
    const transpiled = ts.transpileModule(source, {
      fileName: fileURLToPath(url),
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        allowImportingTsExtensions: true,
      },
    });

    return {
      format: 'module',
      shortCircuit: true,
      source: transpiled.outputText,
    };
  }

  return nextLoad(url, context);
}
