import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CsfGenerator } from '../../../../core/theme-transformer';
import { Color, AddonOptions } from '../../../../core/theme-transformer';
import { ThemeData } from '../../../../types';

vi.mock('../../../../core/theme-transformer/AddonOptions');

const emptyData = (): ThemeData => ({
    colors: [],
    typography: { type: {}, weight: {}, size: {} },
    spacing: [],
    screens: [],
    shadows: [],
    borderRadius: [],
    opacity: [],
    transitions: { duration: [], timing: [] },
});

describe('CsfGenerator', () => {
    let mockAddonOptions: AddonOptions;

    beforeEach(() => {
        mockAddonOptions = {
            sections: [
                { name: 'Colors', path: 'Theme/Colors' },
                { name: 'Typography', path: 'Theme/Typography' },
            ],
            forceSingleDoc: undefined,
        } as AddonOptions;

        vi.mocked(AddonOptions).mockReturnValue(mockAddonOptions);
    });

    it('renders fallback message when colors are empty', () => {
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate(emptyData());
        expect(result).toContain(
            'No colors detected. To see a color, add it to your Tailwind configuration'
        );
    });

    it('renders color swatches when colors are present', () => {
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate({
            ...emptyData(),
            colors: [
                new Color('brandPrimary', { brandPrimary: '#ff0000' }),
                new Color('brandSecondary', { brandSecondary: '#0000ff' }),
            ],
        });
        expect(result).toContain('brandPrimary');
        expect(result).toContain('brandSecondary');
    });

    it('renders fallback message when typography is empty', () => {
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate(emptyData());
        expect(result).toContain(
            'No font families detected. To see typography, add a font family to your Tailwind configuration,'
        );
    });

    it('renders font families when typography is present', () => {
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate({
            ...emptyData(),
            typography: {
                type: { sans: 'Helvetica, Arial', serif: 'Georgia, Times' },
                weight: { normal: '400', bold: '700' },
                size: { sm: '16px', lg: '32px' },
            },
        });
        expect(result).toContain('FontHeaderSection');
        expect(result).toContain('Helvetica, Arial');
        expect(result).toContain('Georgia, Times');
        expect(result).toContain('400');
        expect(result).toContain('700');
        expect(result).toContain('16px');
        expect(result).toContain('32px');
    });

    it('generates multi-story when forceSingleDoc is not set', () => {
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate(emptyData());
        expect(result).toContain('export const Colors');
        expect(result).toContain('export const Typography');
    });

    it('generates single story when forceSingleDoc is set', () => {
        mockAddonOptions.forceSingleDoc = {
            name: 'All Theme',
            path: 'Theme/All Theme',
        };
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate(emptyData());
        expect(result).toContain('export const AllTheme');
        expect(result).not.toContain('export const Colors');
        expect(result).not.toContain('export const Typography');
    });

    it('includes HorizontalRule between sections in single story', () => {
        mockAddonOptions.forceSingleDoc = {
            name: 'AllTheme',
            path: 'Theme/AllTheme',
        };
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate({
            ...emptyData(),
            colors: [new Color('primary', { primary: '#ff0000' })],
            typography: {
                type: { sans: 'Helvetica' },
                weight: { normal: '400' },
                size: { sm: '16px' },
            },
        });
        expect(result).toContain('<HorizontalRule />');
    });

    it('does not include HorizontalRule after last section in single story', () => {
        mockAddonOptions.sections = [{ name: 'Colors', path: 'Theme/Colors' }];
        mockAddonOptions.forceSingleDoc = {
            name: 'AllTheme',
            path: 'Theme/AllTheme',
        };
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate({
            ...emptyData(),
            colors: [new Color('primary', { primary: '#ff0000' })],
        });
        const hrCount = (result.match(/<HorizontalRule \/>/g) || []).length;
        expect(hrCount).toBe(0);
    });

    it('only generates enabled sections in multi-story', () => {
        mockAddonOptions.sections = [{ name: 'Colors', path: 'Theme/Colors' }];
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate(emptyData());
        expect(result).toContain('export const Colors');
        expect(result).not.toContain('export const Typography');
    });

    it('only generates enabled sections in single story', () => {
        mockAddonOptions.sections = [
            { name: 'Typography', path: 'Theme/Typography' },
        ];
        mockAddonOptions.forceSingleDoc = {
            name: 'All Theme',
            path: 'Theme/All Theme',
        };
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate({
            ...emptyData(),
            typography: {
                type: { sans: 'Helvetica' },
                weight: { normal: '400' },
                size: { sm: '16px' },
            },
        });
        expect(result).toContain('export const AllTheme');
        expect(result).toContain('FontHeaderSection');
        expect(result).not.toContain('<ColorItem');
        expect(result).not.toContain('<Title>Colors</Title>');
    });

    it('generates a story for each new section', () => {
        mockAddonOptions.sections = [
            { name: 'Spacing', path: 'Theme/Spacing' },
            { name: 'Screens', path: 'Theme/Screens' },
            { name: 'Shadows', path: 'Theme/Shadows' },
            { name: 'Border Radius', path: 'Theme/Border Radius' },
            { name: 'Opacity', path: 'Theme/Opacity' },
            { name: 'Transitions', path: 'Theme/Transitions' },
        ];
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate(emptyData());
        expect(result).toContain('export const Spacing');
        expect(result).toContain('export const Screens');
        expect(result).toContain('export const Shadows');
        expect(result).toContain('export const BorderRadius');
        expect(result).toContain('export const Opacity');
        expect(result).toContain('export const Transitions');
        expect(result).not.toContain('export const Colors');
        expect(result).toContain('<Title>Border Radius</Title>');
        expect(result).toContain('No spacing values detected.');
    });

    it('renders the new sections in order in a single story', () => {
        mockAddonOptions.sections = [
            { name: 'Shadows', path: 'Theme/Shadows' },
            { name: 'Spacing', path: 'Theme/Spacing' },
        ];
        mockAddonOptions.forceSingleDoc = {
            name: 'All Theme',
            path: 'Theme/All Theme',
        };
        const generator = new CsfGenerator(mockAddonOptions);
        const result = generator.generate({
            ...emptyData(),
            spacing: [['gutter', '40px']],
            shadows: [['glow', '0 0 12px #0ff']],
        });
        expect(result).toContain('export const AllTheme');
        expect(result).toContain('gutter');
        expect(result).toContain('0 0 12px #0ff');
        expect(result.indexOf('<Title>Shadows</Title>')).toBeLessThan(
            result.indexOf('<Title>Spacing</Title>')
        );
        expect((result.match(/<HorizontalRule \/>/g) || []).length).toBe(1);
    });
});
