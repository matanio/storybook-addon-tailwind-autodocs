import { ThemeLoader } from './core/theme-loader';
import { VALID_SECTIONS } from './constants';
import { AddonOptions } from './core/theme-transformer';

export interface PackageJson {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
}

export interface PluginOptions {
    themeLoader: ThemeLoader;
    addonOptions: AddonOptions;
}

export type TailwindConfigSections = (typeof VALID_SECTIONS)[number];

export type SectionInput<NameType extends string> =
    | NameType
    | {
          name: NameType;
          path?: string;
      };

export type TailwindSectionInput = SectionInput<TailwindConfigSections>;
export type CustomSectionInput = SectionInput<string>;

export interface NormalizedSection {
    name: string;
    path: string;
}

export interface ResolvedConfig {
    theme: {
        colors: Record<string, any>;
        fontSize: Record<string, any>;
        fontFamily: Record<string, any>;
        fontWeight: Record<string, any>;
        spacing: Record<string, any>;
        screens: Record<string, any>;
        boxShadow: Record<string, any>;
        borderRadius: Record<string, any>;
        opacity: Record<string, any>;
        transitionDuration: Record<string, any>;
        transitionTimingFunction: Record<string, any>;
    };
}

export interface Typography {
    type: Record<string, string>;
    weight: Record<string, string>;
    size: Record<string, string>;
}

// [name, value] pairs, so the sorted order survives (objects put
// integer-like keys such as '4' before keys like 'px' or '0.5')
export type ThemeEntries = [string, string][];

export interface Transitions {
    duration: ThemeEntries;
    timing: ThemeEntries;
}

export interface ThemeData {
    colors: import('./core/theme-transformer/Color').Color[];
    typography: Typography;
    spacing: ThemeEntries;
    screens: ThemeEntries;
    shadows: ThemeEntries;
    borderRadius: ThemeEntries;
    opacity: ThemeEntries;
    transitions: Transitions;
}

export type ThemeCssVariables = Record<
    string,
    Record<string, string | string[]>
>;

export type SupportedFontUnit =
    | 'rem'
    | 'em'
    | 'px'
    | 'pt'
    | 'cm'
    | 'mm'
    | 'in'
    | 'pc'
    | '%';
