import { join, resolve } from 'node:path';
import ts from 'typescript';
import { transpileProject } from 'typescript-to-lua';
import type { TestProject } from 'vitest/node';

const root = resolve(import.meta.dirname, '../..');

/** The bundles for the tests. Not in `dist/`, which the local server runs. */
export const SERVER_BUNDLE = join(root, 'node_modules/.tmp/lua-tests/server.lua');
export const CLIENT_BUNDLE = join(root, 'node_modules/.tmp/lua-tests/client.lua');

/** Compiles a script as `pnpm build` does, so that the tests never run an old bundle. */
function buildSide(side: 'server' | 'client', luaBundle: string): void {
  const { diagnostics } = transpileProject(join(root, `tsconfig.${side}.json`), {
    noEmit: false,
    luaBundle
  });
  const errors = diagnostics.filter(({ category }) => category === ts.DiagnosticCategory.Error);
  if (errors.length > 0) {
    throw new Error(
      ts.formatDiagnostics(errors, {
        getCanonicalFileName: (fileName) => fileName,
        getCurrentDirectory: () => root,
        getNewLine: () => '\n'
      })
    );
  }
}

function build(): void {
  buildSide('server', SERVER_BUNDLE);
  buildSide('client', CLIENT_BUNDLE);
}

export default function setup(project: TestProject): void {
  build();
  project.onTestsRerun(build);
}
