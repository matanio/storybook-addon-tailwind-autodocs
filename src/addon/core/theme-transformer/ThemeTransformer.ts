import { ResolvedConfig, ThemeData } from '../../types';
import { ThemePreparer } from './ThemePreparer';
import { CsfGenerator } from './CsfGenerator';

export class ThemeTransformer {
    private preparer: ThemePreparer;
    private generator: CsfGenerator;

    constructor(generator: CsfGenerator, preparer?: ThemePreparer) {
        this.generator = generator;
        this.preparer = preparer || new ThemePreparer();
    }

    public transformToCsf(config: ResolvedConfig): string {
        const t = config.theme;
        const themeData: ThemeData = {
            colors: this.preparer.prepareColorsForCsf(t.colors),
            typography: this.preparer.prepareTypographyForCsf(
                t.fontSize,
                t.fontWeight,
                t.fontFamily
            ),
            spacing: this.preparer.prepareSpacingForCsf(t.spacing),
            screens: this.preparer.prepareScreensForCsf(t.screens),
            shadows: this.preparer.prepareShadowsForCsf(t.boxShadow),
            borderRadius: this.preparer.prepareBorderRadiusForCsf(
                t.borderRadius
            ),
            opacity: this.preparer.prepareOpacityForCsf(t.opacity),
            transitions: this.preparer.prepareTransitionsForCsf(
                t.transitionDuration,
                t.transitionTimingFunction
            ),
        };
        return this.generator.generate(themeData);
    }
}
