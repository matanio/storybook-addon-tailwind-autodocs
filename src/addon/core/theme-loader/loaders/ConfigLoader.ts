import { isAbsolute, resolve } from 'node:path';
import { ThemeLoader } from './ThemeLoader';
import { TAILWIND_CONFIG_REGEX, VIRTUAL_FILE_PREFIX } from '../../../constants';
import { ResolvedConfig } from '../../../types';

export class ConfigLoader extends ThemeLoader {
    public matchingRegex: RegExp = TAILWIND_CONFIG_REGEX;

    public isVersionSupported(version: number): boolean {
        return version === 3;
    }

    public supportedVersionLabel(): string {
        return 'v3';
    }

    public baseResolveId(filePath: string): string | null {
        if (this.isRegexMatch(filePath)) {
            return VIRTUAL_FILE_PREFIX + filePath;
        }
        return null;
    }

    public async getTailwindTheme(filePath: string): Promise<ResolvedConfig> {
        const resolveConfig = require('tailwindcss/resolveConfig');
        const config = await this.loadConfigFile(filePath);
        const resolvedConfig = resolveConfig(config);

        return {
            theme: {
                colors: resolvedConfig.theme.colors,
                fontSize: resolvedConfig.theme.fontSize,
                fontFamily: resolvedConfig.theme.fontFamily,
                fontWeight: resolvedConfig.theme.fontWeight,
            },
        };
    }

    // load the config the same way tailwind does, so esm and ts configs work
    // without storybook's serverRequire (it needs esbuild-register, which
    // storybook 10 no longer ships)
    private async loadConfigFile(filePath: string): Promise<unknown> {
        const absolutePath = isAbsolute(filePath)
            ? filePath
            : resolve(process.cwd(), filePath);

        let loadConfig: ((path: string) => unknown) | undefined;
        try {
            loadConfig = require('tailwindcss/loadConfig');
        } catch {
            // tailwind < 3.3 has no loadConfig
        }
        if (loadConfig) return loadConfig(absolutePath);

        const { serverRequire } = await import('storybook/internal/common');
        return serverRequire(absolutePath);
    }
}
