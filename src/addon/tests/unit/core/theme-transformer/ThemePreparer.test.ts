import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest';
import { mockRequireModule, restoreRequireModule } from '../mockRequireModule';
import { ThemePreparer } from '../../../../core/theme-transformer';
import { UnitConverter } from '../../../../util';

const MOCK_TAILWIND_COLORS = {
    red: {
        '100': 'oklch(93.6% 0.032 17.717)',
        '200': 'oklch(88.5% 0.062 18.334)',
        '300': 'oklch(80.8% 0.114 19.571)',
    },
    black: '#000',
    white: '#fff',
};

describe('ThemePreparer', () => {
    let preparer: ThemePreparer;
    let mockToPx: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        mockToPx = vi.fn().mockImplementation(size => {
            // Mock here is just (rem value) * 16 = (px val)
            if (size === '0.875rem') return '14px';
            if (size === '1.125rem') return '18px';
            if (size === '2rem') return '32px';
            if (size === '5rem') return '80px';
            if (size === '1rem') return '16px';
        });
        const mockUnitConverter = { toPx: mockToPx };
        preparer = new ThemePreparer(mockUnitConverter as any);
        mockRequireModule('tailwindcss/colors', MOCK_TAILWIND_COLORS);
    });

    afterAll(() => {
        restoreRequireModule();
    });

    describe('prepareColorsForCsf', () => {
        it('returns empty array for empty input', () => {
            expect(preparer.prepareColorsForCsf({})).toEqual([]);
        });

        it('returns empty array for null or undefined', () => {
            expect(preparer.prepareColorsForCsf(null)).toEqual([]);
            expect(preparer.prepareColorsForCsf(undefined)).toEqual([]);
        });

        it('prepares colors where all values are strings', () => {
            const colors = {
                brandPrimary: '#ff0000',
                brandSecondary: '#0000ff',
            };
            const result = preparer.prepareColorsForCsf(colors);
            expect(
                result.map(c => ({
                    baseName: c.baseName,
                    shades: c.shades,
                }))
            ).toEqual([
                {
                    baseName: 'brandPrimary',
                    shades: { brandPrimary: '#ff0000' },
                },
                {
                    baseName: 'brandSecondary',
                    shades: { brandSecondary: '#0000ff' },
                },
            ]);
        });

        it('prepares colors where some values are objects', () => {
            const colors = {
                brandPrimary: { 500: '#ff0000' },
                brandSecondary: '#0000ff',
            };
            const result = preparer.prepareColorsForCsf(colors);
            expect(
                result.map(c => ({
                    baseName: c.baseName,
                    shades: c.shades,
                }))
            ).toEqual([
                {
                    baseName: 'brandPrimary',
                    shades: { 500: '#ff0000' },
                },
                {
                    baseName: 'brandSecondary',
                    shades: { brandSecondary: '#0000ff' },
                },
            ]);
        });

        it('prepares colors with a mix of strings and objects', () => {
            const colors = {
                brandPrimary: { 500: '#ff0000', 400: '#ff3e49' },
                brandSecondary: '#0000ff',
                accentColor: { 300: '#00ff00' },
            };
            const result = preparer.prepareColorsForCsf(colors);
            expect(
                result.map(c => ({
                    baseName: c.baseName,
                    shades: c.shades,
                }))
            ).toEqual([
                {
                    baseName: 'brandPrimary',
                    shades: { 500: '#ff0000', 400: '#ff3e49' },
                },
                {
                    baseName: 'brandSecondary',
                    shades: { brandSecondary: '#0000ff' },
                },
                {
                    baseName: 'accentColor',
                    shades: { 300: '#00ff00' },
                },
            ]);
        });
    });

    describe('prepareTypographyForCsf', () => {
        it('converts font sizes with array and string values', () => {
            const fontSizes = {
                sm: ['0.875rem', { lineHeight: '1.25rem' }],
                lg: '1.125rem',
            };
            const result = preparer.prepareTypographyForCsf(fontSizes, {}, {});
            expect(result.size).toEqual({ sm: '14px', lg: '18px' });
        });

        it('handles font sizes with only string values', () => {
            const fontSizes = { md: '2rem' };
            const result = preparer.prepareTypographyForCsf(fontSizes, {}, {});
            expect(result.size).toEqual({ md: '32px' });
        });

        it('returns empty size object for empty fontSizes', () => {
            const result = preparer.prepareTypographyForCsf({}, {}, {});
            expect(result.size).toEqual({});
        });

        it('sorts font sizes by pixel value ascending', () => {
            const fontSizes = {
                lg: '2rem', // 32px
                sm: '1rem', // 16px
                xxs: '5rem', // 80px
            };
            const result = preparer.prepareTypographyForCsf(fontSizes, {}, {});
            expect(Object.keys(result.size)).toEqual(['sm', 'lg', 'xxs']); // 16px, 32px, 80px
            expect(result.size).toEqual({
                sm: '16px',
                lg: '32px',
                xxs: '80px',
            });
        });

        it('sorts font weights with named values', () => {
            const fontWeights = {
                bold: 'bold',
                light: '300',
                normal: 'normal',
                extraBold: '800',
            };
            const result = preparer.prepareTypographyForCsf(
                {},
                fontWeights,
                {}
            );
            expect(Object.keys(result.weight)).toEqual([
                'light',
                'normal',
                'bold',
                'extraBold',
            ]);
        });

        it('sorts font weights with numeric strings', () => {
            const fontWeights = {
                extraBold: '800',
                light: '300',
                normal: '400',
                semiBold: '600',
            };
            const result = preparer.prepareTypographyForCsf(
                {},
                fontWeights,
                {}
            );
            expect(Object.keys(result.weight)).toEqual([
                'light',
                'normal',
                'semiBold',
                'extraBold',
            ]);
        });

        it('handles edge case numeric font weights (1-1000 range)', () => {
            const fontWeights = {
                custom950: '950',
                thin: '100',
                medium: '500',
            };
            const result = preparer.prepareTypographyForCsf(
                {},
                fontWeights,
                {}
            );
            expect(Object.keys(result.weight)).toEqual([
                'thin',
                'medium',
                'custom950',
            ]);
        });

        it('returns empty weight object for empty fontWeights', () => {
            const result = preparer.prepareTypographyForCsf({}, {}, {});
            expect(result.weight).toEqual({});
        });

        it('joins font families with multiple values', () => {
            const fontFamilies = {
                sans: ['Helvetica', 'Arial'],
                serif: ['Georgia', 'Times'],
            };
            const result = preparer.prepareTypographyForCsf(
                {},
                {},
                fontFamilies
            );
            expect(result.type).toEqual({
                sans: 'Helvetica, Arial',
                serif: 'Georgia, Times',
            });
        });

        it('joins font families with single value', () => {
            const fontFamilies = { mono: ['Menlo'] };
            const result = preparer.prepareTypographyForCsf(
                {},
                {},
                fontFamilies
            );
            expect(result.type).toEqual({ mono: 'Menlo' });
        });

        it('handles empty font family arrays', () => {
            const fontFamilies: Record<string, string[]> = {
                sans: [],
                serif: [],
            };
            const result = preparer.prepareTypographyForCsf(
                {},
                {},
                fontFamilies
            );
            expect(result.type).toEqual({ sans: '', serif: '' });
        });

        it('handles font family names with spaces', () => {
            const fontFamilies = {
                sans: ['Helvetica Neue', 'Arial Black'],
                serif: ['Times New Roman', 'Courier New'],
            };
            const result = preparer.prepareTypographyForCsf(
                {},
                {},
                fontFamilies
            );
            expect(result.type).toEqual({
                sans: 'Helvetica Neue, Arial Black',
                serif: 'Times New Roman, Courier New',
            });
        });

        it('handles all fields together', () => {
            const fontSizes = {
                sm: '1rem',
                lg: ['2rem', { lineHeight: '2.5rem' }],
            };
            const fontWeights = { normal: '400', bold: '700' };
            const fontFamilies = {
                fancy: ['Caveat'],
                sans: ['Arial', 'sans-serif'],
            };
            const result = preparer.prepareTypographyForCsf(
                fontSizes,
                fontWeights,
                fontFamilies
            );
            expect(result.size).toEqual({ sm: '16px', lg: '32px' });
            expect(result.weight).toEqual(fontWeights);
            expect(result.type).toEqual({
                fancy: 'Caveat',
                sans: 'Arial, sans-serif',
            });
        });
    });

    describe('new sections', () => {
        // these use the real converter, so unit handling is covered too
        let realPreparer: ThemePreparer;

        beforeEach(() => {
            realPreparer = new ThemePreparer(new UnitConverter());
        });

        describe('prepareSpacingForCsf', () => {
            it('converts sizes to px and sorts them, whatever the key', () => {
                expect(
                    realPreparer.prepareSpacingForCsf({
                        0: '0px',
                        1: '0.25rem',
                        8: '2rem',
                        px: '1px',
                        '0.5': '0.125rem',
                        zero: '0',
                    })
                ).toEqual([
                    ['0', '0px'],
                    ['zero', '0'],
                    ['px', '1px'],
                    ['0.5', '2px'],
                    ['1', '4px'],
                    ['8', '32px'],
                ]);
            });

            it('keeps values that are not plain sizes, after the rest', () => {
                expect(
                    realPreparer.prepareSpacingForCsf({
                        dynamic: 'calc(100% - 2rem)',
                        2: '0.5rem',
                    })
                ).toEqual([
                    ['2', '8px'],
                    ['dynamic', 'calc(100% - 2rem)'],
                ]);
            });

            it('keeps relative units as they are instead of guessing px', () => {
                expect(
                    realPreparer.prepareSpacingForCsf({
                        screen: '100vw',
                        half: '50%',
                        4: '1rem',
                    })
                ).toEqual([
                    ['4', '16px'],
                    ['screen', '100vw'],
                    ['half', '50%'],
                ]);
                expect(
                    realPreparer.prepareBorderRadiusForCsf({ circle: '50%' })
                ).toEqual([['circle', '50%']]);
            });

            it('skips values that are not strings', () => {
                expect(
                    realPreparer.prepareSpacingForCsf({ 1: '0.25rem', bad: 4 })
                ).toEqual([['1', '4px']]);
            });
        });

        describe('prepareScreensForCsf', () => {
            it('sorts breakpoints in px even with mixed units', () => {
                expect(
                    realPreparer.prepareScreensForCsf({
                        '3xl': '1920px',
                        sm: '40rem',
                        xs: '480px',
                    })
                ).toEqual([
                    ['xs', '480px'],
                    ['sm', '40rem'],
                    ['3xl', '1920px'],
                ]);
            });

            it('uses min for object breakpoints and skips the rest', () => {
                expect(
                    realPreparer.prepareScreensForCsf({
                        md: { min: '768px' },
                        print: { raw: 'print' },
                    })
                ).toEqual([['md', '768px']]);
            });
        });

        describe('prepareShadowsForCsf', () => {
            it('keeps string shadows as they are', () => {
                expect(
                    realPreparer.prepareShadowsForCsf({
                        sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
                        none: 'none',
                        bad: ['0 1px 2px'],
                    })
                ).toEqual([
                    ['sm', '0 1px 2px 0 rgb(0 0 0 / 0.05)'],
                    ['none', 'none'],
                ]);
            });
        });

        describe('prepareBorderRadiusForCsf', () => {
            it('converts sizes to px and keeps their order', () => {
                expect(
                    realPreparer.prepareBorderRadiusForCsf({
                        none: '0px',
                        lg: '0.5rem',
                        full: '9999px',
                        DEFAULT: '0.25rem',
                    })
                ).toEqual([
                    ['none', '0px'],
                    ['lg', '8px'],
                    ['full', '9999px'],
                    ['DEFAULT', '4px'],
                ]);
            });
        });

        describe('prepareOpacityForCsf', () => {
            it('sorts decimals and percentages together', () => {
                expect(
                    realPreparer.prepareOpacityForCsf({
                        85: '85%',
                        faint: 0.15,
                        50: '0.5',
                    })
                ).toEqual([
                    ['faint', '0.15'],
                    ['50', '0.5'],
                    ['85', '85%'],
                ]);
            });
        });

        describe('prepareTransitionsForCsf', () => {
            it('sorts durations in ms, including ones in seconds', () => {
                const result = realPreparer.prepareTransitionsForCsf(
                    { slow: '1s', 150: '150ms', 0: '0s', DEFAULT: '150ms' },
                    { linear: 'linear', bad: 3 }
                );
                expect(result.duration).toEqual([
                    ['0', '0s'],
                    ['150', '150ms'],
                    ['DEFAULT', '150ms'],
                    ['slow', '1s'],
                ]);
                expect(result.timing).toEqual([['linear', 'linear']]);
            });

            it('keeps durations without a unit after the rest', () => {
                const result = realPreparer.prepareTransitionsForCsf(
                    { fast: 'var(--fast)', 75: '75ms' },
                    {}
                );
                expect(result.duration).toEqual([
                    ['75', '75ms'],
                    ['fast', 'var(--fast)'],
                ]);
            });
        });
    });
});
