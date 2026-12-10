import { Color } from './Color';
import { Typography, Transitions } from '../../types';
import { UnitConverter } from '../../util';

export class ThemePreparer {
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

    public prepareSpacingForCsf(
        spacing: Record<string, any>
    ): Record<string, string> {
        const result: Record<string, string> = {};
        for (const key in spacing) {
            const val = spacing[key];
            if (typeof val === 'string') {
                result[key] = this.unitConverter.toPx(val);
            }
        }
        return Object.fromEntries(
            Object.entries(result).sort(
                ([, a], [, b]) => parseFloat(a) - parseFloat(b)
            )
        );
    }

    public prepareScreensForCsf(
        screens: Record<string, any>
    ): Record<string, string> {
        const result: Record<string, string> = {};
        for (const key in screens) {
            const val = screens[key];
            if (typeof val === 'string') {
                result[key] = val;
            } else if (val && typeof val === 'object' && val.min) {
                result[key] = val.min;
            }
        }
        return Object.fromEntries(
            Object.entries(result).sort(
                ([, a], [, b]) => parseFloat(a) - parseFloat(b)
            )
        );
    }

    public prepareShadowsForCsf(
        boxShadow: Record<string, any>
    ): Record<string, string> {
        const result: Record<string, string> = {};
        for (const key in boxShadow) {
            const val = boxShadow[key];
            if (typeof val === 'string') result[key] = val;
        }
        return result;
    }

    public prepareBorderRadiusForCsf(
        borderRadius: Record<string, any>
    ): Record<string, string> {
        const result: Record<string, string> = {};
        for (const key in borderRadius) {
            const val = borderRadius[key];
            if (typeof val === 'string') {
                result[key] = this.unitConverter.toPx(val);
            }
        }
        return result;
    }

    public prepareOpacityForCsf(
        opacity: Record<string, any>
    ): Record<string, string> {
        const result: Record<string, string> = {};
        for (const key in opacity) {
            const val = opacity[key];
            if (typeof val === 'string' || typeof val === 'number') {
                result[key] = String(val);
            }
        }
        return Object.fromEntries(
            Object.entries(result).sort(
                ([, a], [, b]) => parseFloat(a) - parseFloat(b)
            )
        );
    }

    public prepareTransitionsForCsf(
        duration: Record<string, any>,
        timing: Record<string, any>
    ): Transitions {
        const durationResult: Record<string, string> = {};
        for (const key in duration) {
            const val = duration[key];
            if (typeof val === 'string' || typeof val === 'number') {
                durationResult[key] = String(val);
            }
        }
        const timingResult: Record<string, string> = {};
        for (const key in timing) {
            const val = timing[key];
            if (typeof val === 'string') timingResult[key] = val;
        }
        return {
            duration: Object.fromEntries(
                Object.entries(durationResult).sort(
                    ([, a], [, b]) => parseFloat(a) - parseFloat(b)
                )
            ),
            timing: timingResult,
        };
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
