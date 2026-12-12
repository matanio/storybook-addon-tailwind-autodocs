// TODO: Figure out what needs to happen to this + usages of this on SB10 migration (ESM)
// Inspired by https://github.com/vitest-dev/vitest/discussions/3134#discussioncomment-7135147
const Module = require('module').Module;

const stubs = new Map<string, any>();
const MISSING = Symbol('missing module');

export function mockRequireModule(mockedUri: string, stub: any) {
    stubs.set(mockedUri, stub);
    if (Module._load_original) return;

    Module._load_original = Module._load;
    Module._load = function (uri: string, parent: any) {
        if (stubs.has(uri)) {
            const stub = stubs.get(uri);
            if (stub === MISSING) {
                const error: any = new Error(`Cannot find module '${uri}'`);
                error.code = 'MODULE_NOT_FOUND';
                throw error;
            }
            return stub;
        }
        return Module._load_original(uri, parent);
    };
}

// make require() fail as if the package (or path) isn't installed
export function mockMissingRequireModule(mockedUri: string) {
    mockRequireModule(mockedUri, MISSING);
}

export function restoreRequireModule() {
    stubs.clear();
    if (Module._load_original) {
        Module._load = Module._load_original;
        delete Module._load_original;
    }
}
