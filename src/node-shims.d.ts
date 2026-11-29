declare const process: {
  exit(code?: number): never;
  env: Record<string, string | undefined>;
};

declare module 'node:test' {
  export function describe(name: string, fn: () => void): void;
  export function it(name: string, fn: () => void): void;
}

declare module 'node:assert/strict' {
  const assert: {
    equal(actual: unknown, expected: unknown, message?: string): void;
    deepEqual(actual: unknown, expected: unknown, message?: string): void;
    match(value: string, regExp: RegExp, message?: string): void;
    ok(value: unknown, message?: string): void;
  };
  export default assert;
}

declare module 'node:fs' {
  export function writeFileSync(path: string, data: string): void;
}
