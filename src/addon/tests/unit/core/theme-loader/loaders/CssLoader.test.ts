import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'fs';
import { CssLoader } from '../../../../../core/theme-loader/loaders';
import {
    mockRequireModule,
    restoreRequireModule,
} from '../../mockRequireModule';
import { ParsedTheme } from '../../../../../core/theme-loader/parsers';
import { VIRTUAL_FILE_PREFIX } from '../../../../../constants';
import { ThemeCssVariables } from '../../../../../types';

vi.mock('fs', () => ({
    readFileSync: vi.fn(),
}));

const mockReadFileSync = vi.mocked(readFileSync);
const makeMockParser = (variables: ThemeCssVariables) => {
    return {
        parseTheme: vi.fn().mockReturnValue(new ParsedTheme(variables)),
    };
};

describe('CssLoader', () => {
    describe('getTailwindTheme', () => {
        beforeEach(() => {
            vi.clearAllMocks();
            mockReadFileSync.mockReturnValue('irrelevant');
            mockRequireModule('tailwindcss/defaultTheme', {
                colors: { gray: { 100: '#eee' }, black: '#000', white: '#fff' },
                fontSize: { sm: ['0.875rem', { lineHeight: '1.25rem' }] },
                fontFamily: { mono: ['Menlo', 'monospace'] },
                fontWeight: { normal: '400' },
            });
        });

        afterEach(() => {
            restoreRequireModule();
        });

        const emptyNewSections = {
            spacing: {},
            screens: {},
            boxShadow: {},
            borderRadius: {},
            opacity: {},
            transitionDuration: {},
            transitionTimingFunction: {},
        };

        it('maps theme variables to Tailwind config', async () => {
            const mockParser = makeMockParser({
                color: { 'primary-100': '#f00', 'primary-200': '#c00' },
                font: { sans: ['Arial', 'sans-serif'] },
                'font-weight': { bold: '700' },
                text: { lg: '1.125rem' },
            });
            const loader = new CssLoader(mockParser as any);
            const result = await loader.getTailwindTheme('fake/path/theme.css');
            expect(result.theme).toStrictEqual({
                colors: {
                    gray: { 100: '#eee' },
                    black: '#000',
                    white: '#fff',
                    primary: { '100': '#f00', '200': '#c00' },
                },
                fontFamily: {
                    mono: ['Menlo', 'monospace'],
                    sans: ['Arial', 'sans-serif'],
                },
                fontWeight: { normal: '400', bold: '700' },
                fontSize: {
                    sm: ['0.875rem', { lineHeight: '1.25rem' }],
                    lg: '1.125rem',
                },
                ...emptyNewSections,
            });
        });

        it('discards previous variables after a global reset', async () => {
            const mockParser = makeMockParser({
                '*': { '*': 'initial' },
                color: { secondary: '#000' },
                font: {},
                'font-weight': {},
                text: {},
            });
            const loader = new CssLoader(mockParser as any);
            const result = await loader.getTailwindTheme('fake/path/theme.css');
            expect(result.theme).toStrictEqual({
                colors: { secondary: '#000' },
                fontFamily: {},
                fontWeight: {},
                fontSize: {},
                ...emptyNewSections,
            });
        });

        it('does not resolve references to variables defined before a namespace reset', async () => {
            const mockParser = makeMockParser({
                font: { '*': 'initial', sans: ['var(--font-inter)'] },
            });
            const loader = new CssLoader(mockParser as any);
            const result = await loader.getTailwindTheme('fake/path/theme.css');
            expect(result.theme).toStrictEqual({
                colors: { gray: { 100: '#eee' }, black: '#000', white: '#fff' },
                fontFamily: { sans: ['var(--font-inter)'] },
                fontWeight: { normal: '400' },
                fontSize: { sm: ['0.875rem', { lineHeight: '1.25rem' }] },
                ...emptyNewSections,
            });
        });

        it('does not resolve references to color variables defined before a namespace reset', async () => {
            const mockParser = makeMockParser({
                color: { '*': 'initial', secondary: 'var(--color-primary)' },
            });
            const loader = new CssLoader(mockParser as any);
            const result = await loader.getTailwindTheme('fake/path/theme.css');
            expect(result.theme).toStrictEqual({
                colors: { secondary: 'var(--color-primary)' },
                fontFamily: { mono: ['Menlo', 'monospace'] },
                fontWeight: { normal: '400' },
                fontSize: { sm: ['0.875rem', { lineHeight: '1.25rem' }] },
                ...emptyNewSections,
            });
        });

        it('maps the new section namespaces and merges them with the defaults', async () => {
            mockRequireModule('tailwindcss/defaultTheme', {
                colors: {},
                fontSize: {},
                fontFamily: {},
                fontWeight: {},
                spacing: { 1: '0.25rem' },
                screens: { sm: '640px' },
                boxShadow: { sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)' },
                borderRadius: { sm: '0.125rem' },
                opacity: { 50: '0.5' },
                transitionDuration: { 150: '150ms' },
                transitionTimingFunction: { linear: 'linear' },
            });
            const mockParser = makeMockParser({
                spacing: { gutter: '2.5rem' },
                breakpoint: { tablet: '50rem' },
                shadow: { glow: '0 0 12px #0ff' },
                radius: { pill: '9999px' },
                opacity: { faint: '0.15' },
                duration: { snappy: '120ms' },
                ease: { bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
            });
            const loader = new CssLoader(mockParser as any);
            const result = await loader.getTailwindTheme('fake/path/theme.css');
            expect(result.theme.spacing).toStrictEqual({
                1: '0.25rem',
                gutter: '2.5rem',
            });
            expect(result.theme.screens).toStrictEqual({
                sm: '640px',
                tablet: '50rem',
            });
            expect(result.theme.boxShadow).toStrictEqual({
                sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
                glow: '0 0 12px #0ff',
            });
            expect(result.theme.borderRadius).toStrictEqual({
                sm: '0.125rem',
                pill: '9999px',
            });
            expect(result.theme.opacity).toStrictEqual({
                50: '0.5',
                faint: '0.15',
            });
            expect(result.theme.transitionDuration).toStrictEqual({
                150: '150ms',
                snappy: '120ms',
            });
            expect(result.theme.transitionTimingFunction).toStrictEqual({
                linear: 'linear',
                bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
            });
        });

        it('reads durations from both --duration-* and --transition-duration-*', async () => {
            const mockParser = makeMockParser({
                duration: { snappy: '120ms' },
                'transition-duration': { slow: '700ms' },
            });
            const loader = new CssLoader(mockParser as any);
            const result = await loader.getTailwindTheme('fake/path/theme.css');
            expect(result.theme.transitionDuration).toStrictEqual({
                snappy: '120ms',
                slow: '700ms',
            });
        });

        it('drops the defaults of a new section namespace after its reset', async () => {
            mockRequireModule('tailwindcss/defaultTheme', {
                colors: {},
                fontSize: {},
                fontFamily: {},
                fontWeight: {},
                spacing: { 1: '0.25rem' },
                boxShadow: { sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)' },
            });
            const mockParser = makeMockParser({
                spacing: { '*': 'initial', gutter: '2.5rem' },
                shadow: { '*': 'initial' },
            });
            const loader = new CssLoader(mockParser as any);
            const result = await loader.getTailwindTheme('fake/path/theme.css');
            expect(result.theme.spacing).toStrictEqual({ gutter: '2.5rem' });
            expect(result.theme.boxShadow).toStrictEqual({});
        });

        it('overrides defaultTheme values with CSS variables', async () => {
            const mockParser = makeMockParser({
                color: { black: '#111' },
                font: { mono: ['Fira Mono', 'monospace'] },
            });
            const loader = new CssLoader(mockParser as any);
            const result = await loader.getTailwindTheme('fake/path/theme.css');
            expect(result.theme).toStrictEqual({
                colors: { gray: { 100: '#eee' }, black: '#111', white: '#fff' },
                fontFamily: { mono: ['Fira Mono', 'monospace'] },
                fontWeight: { normal: '400' },
                fontSize: { sm: ['0.875rem', { lineHeight: '1.25rem' }] },
                ...emptyNewSections,
            });
        });
    });
    describe('resolveId', () => {
        beforeEach(() => {
            vi.clearAllMocks();
        });
        it('returns virtual file path if @import tailwindcss is present', () => {
            mockReadFileSync.mockReturnValue('@import "tailwindcss";');
            const loader = new CssLoader();
            const result = loader.baseResolveId('styles.css');
            expect(result).toBe(VIRTUAL_FILE_PREFIX + 'styles.css');
        });
        it('returns null if @import tailwindcss is not present', () => {
            mockReadFileSync.mockReturnValue('body { color: red; }');
            const loader = new CssLoader();
            const result = loader.baseResolveId('styles.css');
            expect(result).toBeNull();
        });
    });
});
