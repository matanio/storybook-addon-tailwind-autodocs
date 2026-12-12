import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { resolve } from 'node:path';
import { ConfigLoader } from '../../../../../core/theme-loader/loaders';
import {
    mockMissingRequireModule,
    mockRequireModule,
    restoreRequireModule,
} from '../../mockRequireModule';
import { serverRequire } from 'storybook/internal/common';
import { VIRTUAL_FILE_PREFIX } from '../../../../../constants';

vi.mock('storybook/internal/common', () => ({
    serverRequire: vi.fn(),
}));

const mockServerRequire = vi.mocked(serverRequire);
const mockLoadConfig = vi.fn();

describe('ConfigLoader', () => {
    describe('getTailwindTheme', () => {
        beforeEach(() => {
            vi.clearAllMocks();
        });

        afterEach(() => {
            restoreRequireModule();
        });

        it('loads and resolves extended Tailwind config', async () => {
            const fakeConfig = {
                content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
                theme: {
                    extend: {
                        colors: {
                            'red-ish': {
                                100: '#ff0040',
                                200: '#f12000',
                                300: '#ff3202',
                                400: '#ff0220',
                            },
                        },
                        fontSize: {
                            xxs: '5rem',
                        },
                        fontFamily: {
                            inter: ['Inter', 'sans-serif'],
                        },
                    },
                },
                // TODO: Ignoring the type error for now until I do SB10 migration work.
                // @ts-ignore
                plugins: [],
            };
            mockLoadConfig.mockReturnValue(fakeConfig);
            mockRequireModule('tailwindcss/loadConfig', mockLoadConfig);
            mockRequireModule('tailwindcss/resolveConfig', () => {
                const defaultTheme = {
                    colors: {
                        gray: { 100: '#eee', 200: '#ddd' },
                        black: '#000',
                        white: '#fff',
                    },
                    fontSize: { sm: ['0.875rem', { lineHeight: '1.25rem' }] },
                    fontFamily: { mono: ['Menlo', 'monospace'] },
                    fontWeight: { normal: '400' },
                };
                return {
                    theme: {
                        colors: {
                            ...defaultTheme.colors,
                            ...fakeConfig.theme.extend.colors,
                        },
                        fontSize: {
                            ...defaultTheme.fontSize,
                            ...fakeConfig.theme.extend.fontSize,
                        },
                        fontFamily: {
                            ...defaultTheme.fontFamily,
                            ...fakeConfig.theme.extend.fontFamily,
                        },
                        fontWeight: {
                            ...defaultTheme.fontWeight,
                        },
                    },
                };
            });

            const loader = new ConfigLoader();
            const result = await loader.getTailwindTheme('tailwind.config.js');

            expect(result.theme.colors).toEqual({
                gray: { 100: '#eee', 200: '#ddd' },
                black: '#000',
                white: '#fff',
                'red-ish': {
                    100: '#ff0040',
                    200: '#f12000',
                    300: '#ff3202',
                    400: '#ff0220',
                },
            });
            expect(result.theme.fontSize).toEqual({
                sm: ['0.875rem', { lineHeight: '1.25rem' }],
                xxs: '5rem',
            });
            expect(result.theme.fontFamily).toEqual({
                mono: ['Menlo', 'monospace'],
                inter: ['Inter', 'sans-serif'],
            });
            expect(result.theme.fontWeight).toEqual({
                normal: '400',
            });
            expect(mockServerRequire).not.toHaveBeenCalled();
        });

        it('loads the config with tailwind loadConfig from the project root', async () => {
            const fakeConfig = { theme: { extend: {} } };
            const resolveConfig = vi.fn(() => ({ theme: {} }));
            mockLoadConfig.mockReturnValue(fakeConfig);
            mockRequireModule('tailwindcss/loadConfig', mockLoadConfig);
            mockRequireModule('tailwindcss/resolveConfig', resolveConfig);

            const loader = new ConfigLoader();
            await loader.getTailwindTheme('./tailwind.config.js');

            expect(mockLoadConfig).toHaveBeenCalledWith(
                resolve(process.cwd(), 'tailwind.config.js')
            );
            expect(resolveConfig).toHaveBeenCalledWith(fakeConfig);
            expect(mockServerRequire).not.toHaveBeenCalled();
        });

        it('keeps absolute config paths as they are', async () => {
            const absolutePath = resolve('/project', 'tailwind.config.ts');
            mockLoadConfig.mockReturnValue({});
            mockRequireModule('tailwindcss/loadConfig', mockLoadConfig);
            mockRequireModule('tailwindcss/resolveConfig', () => ({
                theme: {},
            }));

            const loader = new ConfigLoader();
            await loader.getTailwindTheme(absolutePath);

            expect(mockLoadConfig).toHaveBeenCalledWith(absolutePath);
        });

        it('falls back to serverRequire when tailwind has no loadConfig', async () => {
            const fakeConfig = { theme: { extend: {} } };
            const resolveConfig = vi.fn(() => ({ theme: {} }));
            mockServerRequire.mockResolvedValue(fakeConfig);
            mockMissingRequireModule('tailwindcss/loadConfig');
            mockRequireModule('tailwindcss/resolveConfig', resolveConfig);

            const loader = new ConfigLoader();
            await loader.getTailwindTheme('tailwind.config.js');

            expect(mockServerRequire).toHaveBeenCalledWith(
                resolve(process.cwd(), 'tailwind.config.js')
            );
            expect(resolveConfig).toHaveBeenCalledWith(fakeConfig);
        });
    });
    describe('resolveId', () => {
        beforeEach(() => {
            vi.clearAllMocks();
        });
        it('returns virtual file path for matching config', () => {
            const loader = new ConfigLoader();
            const result = loader.baseResolveId('tailwind.config.js');
            expect(result).toBe(VIRTUAL_FILE_PREFIX + 'tailwind.config.js');
        });

        it('returns null for non-matching file', () => {
            const loader = new ConfigLoader();
            const result = loader.baseResolveId('not-tailwind.js');
            expect(result).toBeNull();
        });
    });
});
