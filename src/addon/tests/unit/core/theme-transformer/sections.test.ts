import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mockRequireModule, restoreRequireModule } from '../mockRequireModule';
import {
    renderBorderRadius,
    renderOpacity,
    renderScreens,
    renderShadows,
    renderSpacing,
    renderTransitions,
} from '../../../../core/theme-transformer/sections';

const MOCK_DEFAULT_THEME = {
    spacing: { 1: '0.25rem', 2: '0.5rem' },
    screens: { sm: '640px', md: '768px' },
    boxShadow: { sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)', DEFAULT: '0 1px 3px' },
    borderRadius: { sm: '0.125rem', DEFAULT: '0.25rem' },
    opacity: { 50: '0.5', 100: '1' },
    transitionDuration: { 150: '150ms', DEFAULT: '150ms' },
    transitionTimingFunction: { linear: 'linear' },
};

// the custom keys are passed into the generated story as a JSON list
const customKeysIn = (result: string, keys: string[]) =>
    result.includes(`${JSON.stringify(keys)}.includes(name)`);

describe('section renderers', () => {
    beforeEach(() => {
        mockRequireModule('tailwindcss/defaultTheme', MOCK_DEFAULT_THEME);
    });

    afterEach(() => {
        restoreRequireModule();
    });

    describe('renderSpacing', () => {
        it('renders a fallback when there is no spacing', () => {
            const result = renderSpacing([]);
            expect(result).toContain('<Title>Spacing</Title>');
            expect(result).toContain('No spacing values detected.');
        });

        it('renders each value, scaled to the largest one', () => {
            const result = renderSpacing([
                ['1', '4px'],
                ['2', '8px'],
                ['gutter', '40px'],
            ]);
            expect(result).not.toContain('No spacing values detected.');
            expect(result).toContain(
                '{"name":"1","value":"4px","pct":10,"isCustom":false}'
            );
            expect(result).toContain(
                '{"name":"gutter","value":"40px","pct":100,"isCustom":true}'
            );
        });
    });

    describe('renderScreens', () => {
        it('renders a fallback when there are no breakpoints', () => {
            const result = renderScreens([]);
            expect(result).toContain('<Title>Screens</Title>');
            expect(result).toContain('No breakpoints detected.');
        });

        it('marks custom breakpoints and compares mixed units in px', () => {
            const result = renderScreens([
                ['sm', '640px'],
                ['tablet', '80rem'],
            ]);
            expect(result).toContain(
                '{"name":"sm","value":"640px","pct":50,"isCustom":false}'
            );
            expect(result).toContain(
                '{"name":"tablet","value":"80rem","pct":100,"isCustom":true}'
            );
        });
    });

    describe('renderShadows', () => {
        it('renders a fallback when there are no shadows', () => {
            const result = renderShadows([]);
            expect(result).toContain('<Title>Shadows</Title>');
            expect(result).toContain('No shadows detected.');
        });

        it('renders each shadow and marks custom ones', () => {
            const result = renderShadows([
                ['sm', '0 1px 2px 0 rgb(0 0 0 / 0.05)'],
                ['glow', '0 0 12px 2px #2bb3c9'],
            ]);
            expect(result).toContain('0 0 12px 2px #2bb3c9');
            expect(result).toContain('boxShadow: value');
            expect(customKeysIn(result, ['glow'])).toBe(true);
        });
    });

    describe('renderBorderRadius', () => {
        it('renders a fallback when there is no border radius', () => {
            const result = renderBorderRadius([]);
            expect(result).toContain('<Title>Border Radius</Title>');
            expect(result).toContain('No border radius values detected.');
        });

        it('renders each radius and marks custom ones', () => {
            const result = renderBorderRadius([
                ['DEFAULT', '4px'],
                ['pill', '9999px'],
            ]);
            expect(result).toContain('9999px');
            expect(result).toContain('borderRadius: value');
            expect(customKeysIn(result, ['pill'])).toBe(true);
        });
    });

    describe('renderOpacity', () => {
        it('renders a fallback when there is no opacity', () => {
            const result = renderOpacity([]);
            expect(result).toContain('<Title>Opacity</Title>');
            expect(result).toContain('No opacity values detected.');
        });

        it('renders each opacity and marks custom ones', () => {
            const result = renderOpacity([
                ['50', '0.5'],
                ['faint', '0.15'],
            ]);
            expect(result).toContain('["faint","0.15"]');
            expect(customKeysIn(result, ['faint'])).toBe(true);
        });
    });

    describe('renderTransitions', () => {
        it('renders a fallback when there are no transitions', () => {
            const result = renderTransitions({ duration: [], timing: [] });
            expect(result).toContain('<Title>Transitions</Title>');
            expect(result).toContain('No transition values detected.');
        });

        it('renders durations and easings, marking custom ones', () => {
            const result = renderTransitions({
                duration: [
                    ['150', '150ms'],
                    ['snappy', '120ms'],
                ],
                timing: [
                    ['linear', 'linear'],
                    ['bounce', 'cubic-bezier(0, 1, 0, 1)'],
                ],
            });
            expect(result).toContain('<b>Duration</b>');
            expect(result).toContain('<b>Easing</b>');
            expect(result).toContain('["snappy","120ms"]');
            expect(result).toContain('["bounce","cubic-bezier(0, 1, 0, 1)"]');
            expect(customKeysIn(result, ['snappy'])).toBe(true);
            expect(customKeysIn(result, ['bounce'])).toBe(true);
        });

        it('leaves out the easing list when there are only durations', () => {
            const result = renderTransitions({
                duration: [['150', '150ms']],
                timing: [],
            });
            expect(result).toContain('<b>Duration</b>');
            expect(result).not.toContain('<b>Easing</b>');
        });
    });
});
