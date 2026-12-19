import { Color } from './Color';
import { ThemeEntries, Typography, Transitions } from '../../types';
import { UnitConverter } from '../../util';

export class ThemePreparer {
    // absolute units the converter handles; % and viewport units (vw, dvh…)
    // depend on context, so they're shown as they are
    private static readonly sizeRegex =
        /^[+-]?[\d.]+(px|rem|em|pt|pc|in|cm|mm)$/i;

    constructor(private unitConverter: UnitConverter = new UnitConverter()) {}

    public prepareColorsForCsf(colors: Record<string, any>): Color[] {
        const groupedColors: Record<string, Record<string, string>> = {};
        for (const key in colors) {
            const values = colors[key];
            if (typeof values === 'object') {
                groupedColors[key] = values;
            } else {
                // if it's a string, just pair it as object with color name to string
                groupedColors[key] = { [key]: values };
            }
        }
        return Object.entries(groupedColors).map(
            ([key, value]) => new Color(key, value)
        );
    }

    public prepareTypographyForCsf(
        fontSizes: Record<string, any>,
        fontWeights: Record<string, any>,
        fontFamilies: Record<string, any>
    ): Typography {
        const extractedFontSizes = this.extractFontSizes(fontSizes);
        const fontFamilyStrings = this.getFontFamiliesAsStrings(fontFamilies);
        return {
            type: fontFamilyStrings,
            weight: this.sortFontWeights(fontWeights),
            size: extractedFontSizes,
        };
    }

    private getFontFamiliesAsStrings(
        fontFamilies: Record<string, any>
    ): Record<string, string> {
        return Object.fromEntries(
            Object.entries(fontFamilies).map(([key, value]) => [
                key,
                value.join(', '),
            ])
        );
    }

    private sortFontWeights(
        fontWeights: Record<string, string>
    ): Record<string, string> {
        return Object.fromEntries(
            Object.entries(fontWeights).sort(([, weightA], [, weightB]) => {
                const numA =
                    weightA === 'normal'
                        ? 400
                        : weightA === 'bold'
                          ? 700
                          : parseFloat(weightA);
                const numB =
                    weightB === 'normal'
                        ? 400
                        : weightB === 'bold'
                          ? 700
                          : parseFloat(weightB);
                return numA - numB;
            })
        );
    }

    public prepareSpacingForCsf(spacing: Record<string, any>): ThemeEntries {
        const result: ThemeEntries = [];
        for (const key in spacing) {
            const val = spacing[key];
            if (typeof val === 'string') {
                result.push([key, this.toPxIfSize(val)]);
            }
        }
        return this.sortByPx(result);
    }

    public prepareScreensForCsf(screens: Record<string, any>): ThemeEntries {
        const result: ThemeEntries = [];
        for (const key in screens) {
            const val = screens[key];
            if (typeof val === 'string') {
                result.push([key, val]);
            } else if (val && typeof val === 'object' && val.min) {
                result.push([key, val.min]);
            }
        }
        // breakpoints can mix units (e.g. 40rem and 1920px), so compare in px
        return this.sortByPx(result);
    }

    public prepareShadowsForCsf(boxShadow: Record<string, any>): ThemeEntries {
        const result: ThemeEntries = [];
        for (const key in boxShadow) {
            const val = boxShadow[key];
            if (typeof val === 'string') result.push([key, val]);
        }
        return result;
    }

    public prepareBorderRadiusForCsf(
        borderRadius: Record<string, any>
    ): ThemeEntries {
        const result: ThemeEntries = [];
        for (const key in borderRadius) {
            const val = borderRadius[key];
            if (typeof val === 'string') {
                result.push([key, this.toPxIfSize(val)]);
            }
        }
        return result;
    }

    public prepareOpacityForCsf(opacity: Record<string, any>): ThemeEntries {
        const result: ThemeEntries = [];
        for (const key in opacity) {
            const val = opacity[key];
            if (typeof val === 'string' || typeof val === 'number') {
                result.push([key, String(val)]);
            }
        }
        return this.sortBy(result, value => {
            const num = parseFloat(value);
            return value.trim().endsWith('%') ? num / 100 : num;
        });
    }

    public prepareTransitionsForCsf(
        duration: Record<string, any>,
        timing: Record<string, any>
    ): Transitions {
        const durationResult: ThemeEntries = [];
        for (const key in duration) {
            const val = duration[key];
            if (typeof val === 'string' || typeof val === 'number') {
                durationResult.push([key, String(val)]);
            }
        }
        const timingResult: ThemeEntries = [];
        for (const key in timing) {
            const val = timing[key];
            if (typeof val === 'string') timingResult.push([key, val]);
        }
        return {
            // durations can be in s or ms, so compare in ms
            duration: this.sortBy(durationResult, value => {
                const match = /^([\d.]+)(ms|s)$/.exec(value.trim());
                if (!match) return NaN;
                const num = parseFloat(match[1]);
                return match[2] === 's' ? num * 1000 : num;
            }),
            timing: timingResult,
        };
    }

    // only convert plain sizes; keep things like calc() or var() as they are
    private toPxIfSize(value: string): string {
        return ThemePreparer.sizeRegex.test(value.trim())
            ? this.unitConverter.toPx(value)
            : value;
    }

    private sortByPx(values: ThemeEntries): ThemeEntries {
        return this.sortBy(values, value => {
            const trimmed = value.trim();
            if (trimmed === '0') return 0;
            return ThemePreparer.sizeRegex.test(trimmed)
                ? parseFloat(this.unitConverter.toPx(trimmed))
                : NaN;
        });
    }

    // values that can't be compared keep their order, after the rest
    private sortBy(
        values: ThemeEntries,
        toNumber: (value: string) => number
    ): ThemeEntries {
        const comparable = values.filter(([, v]) => !isNaN(toNumber(v)));
        const rest = values.filter(([, v]) => isNaN(toNumber(v)));
        comparable.sort(([, a], [, b]) => toNumber(a) - toNumber(b));
        return [...comparable, ...rest];
    }

    private extractFontSizes(
        fontSizes: Record<string, any>
    ): Record<string, string> {
        const extractedFontSizes: Record<string, string> = {};
        for (const key in fontSizes) {
            const fontSize = Array.isArray(fontSizes[key])
                ? fontSizes[key][0]
                : fontSizes[key];
            extractedFontSizes[key] = this.unitConverter.toPx(fontSize);
        }

        // Return sorted
        return Object.fromEntries(
            Object.entries(extractedFontSizes).sort(
                ([, sizeA], [, sizeB]) => parseFloat(sizeA) - parseFloat(sizeB)
            )
        );
    }
}
