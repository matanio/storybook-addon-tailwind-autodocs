import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { resolve } from 'node:path';
import { ConfigLoader } from '../../../../../core/theme-loader/loaders';
import {
    mockMissingRequireModule,
    mockRequireModule,
    mockThrowingRequireModule,
    restoreRequireModule,
} from '../../mockRequireModule';
import { VIRTUAL_FILE_PREFIX } from '../../../../../constants';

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
        });

        it('passes the new section values through from the resolved config', async () => {
            const theme = {
                colors: {},
                fontSize: {},
                fontFamily: {},
                fontWeight: {},
                spacing: { gutter: '2.5rem' },
                screens: { tablet: '800px' },
                boxShadow: { glow: '0 0 12px #0ff' },
                borderRadius: { pill: '9999px' },
                opacity: { faint: '0.15' },
                transitionDuration: { snappy: '120ms' },
                transitionTimingFunction: { bounce: 'ease-in' },
            };
            mockLoadConfig.mockReturnValue({});
            mockRequireModule('tailwindcss/loadConfig', mockLoadConfig);
            mockRequireModule('tailwindcss/resolveConfig', () => ({ theme }));

            const loader = new ConfigLoader();
            const result = await loader.getTailwindTheme('tailwind.config.js');

            expect(result.theme).toEqual(theme);
        });

        it('uses empty values for sections the resolved config leaves out', async () => {
            mockLoadConfig.mockReturnValue({});
            mockRequireModule('tailwindcss/loadConfig', mockLoadConfig);
            mockRequireModule('tailwindcss/resolveConfig', () => ({
                theme: {},
            }));

            const loader = new ConfigLoader();
            const result = await loader.getTailwindTheme('tailwind.config.js');

            expect(result.theme.spacing).toEqual({});
            expect(result.theme.screens).toEqual({});
            expect(result.theme.boxShadow).toEqual({});
            expect(result.theme.borderRadius).toEqual({});
            expect(result.theme.opacity).toEqual({});
            expect(result.theme.transitionDuration).toEqual({});
            expect(result.theme.transitionTimingFunction).toEqual({});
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

        it('falls back to require when tailwind has no loadConfig', async () => {
            const configPath = resolve(process.cwd(), 'tailwind.config.js');
            const fakeConfig = { theme: { extend: {} } };
            const resolveConfig = vi.fn(() => ({ theme: {} }));
            mockMissingRequireModule('tailwindcss/loadConfig');
            mockRequireModule(configPath, fakeConfig);
            mockRequireModule('tailwindcss/resolveConfig', resolveConfig);

            const loader = new ConfigLoader();
            await loader.getTailwindTheme('tailwind.config.js');

            expect(resolveConfig).toHaveBeenCalledWith(fakeConfig);
        });

        it('rethrows loadConfig errors other than it being missing', async () => {
            const broken = new Error('tailwind is broken');
            mockRequireModule('tailwindcss/resolveConfig', () => ({
                theme: {},
            }));
            mockThrowingRequireModule('tailwindcss/loadConfig', broken);

            const loader = new ConfigLoader();
            await expect(
                loader.getTailwindTheme('tailwind.config.js')
            ).rejects.toBe(broken);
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
