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
                spacing: resolvedConfig.theme.spacing || {},
                screens: resolvedConfig.theme.screens || {},
                boxShadow: resolvedConfig.theme.boxShadow || {},
                borderRadius: resolvedConfig.theme.borderRadius || {},
                opacity: resolvedConfig.theme.opacity || {},
                transitionDuration:
                    resolvedConfig.theme.transitionDuration || {},
                transitionTimingFunction:
                    resolvedConfig.theme.transitionTimingFunction || {},
            },
        };
    }

    // load the config the same way tailwind does, so esm configs work without
    // storybook's serverRequire (it needs esbuild-register, which storybook 10
    // no longer ships)
    private async loadConfigFile(filePath: string): Promise<unknown> {
        const absolutePath = isAbsolute(filePath)
            ? filePath
            : resolve(process.cwd(), filePath);

        const loadConfig = this.requireTailwindLoadConfig();
        if (loadConfig) return loadConfig(absolutePath);

        // tailwind < 3.3 has no loadConfig, and only supports commonjs configs
        const config = require(absolutePath);
        return config?.default ?? config;
    }

    private requireTailwindLoadConfig(): ((path: string) => unknown) | null {
        try {
            return require('tailwindcss/loadConfig');
        } catch (error: any) {
            // only the first line, the require stack can mention loadConfig
            // when one of its own imports is the missing module
            const isMissing =
                error?.code === 'MODULE_NOT_FOUND' &&
                String(error.message).startsWith(
                    "Cannot find module 'tailwindcss/loadConfig'"
                );
            if (isMissing) return null;
            throw error;
        }
    }
}
