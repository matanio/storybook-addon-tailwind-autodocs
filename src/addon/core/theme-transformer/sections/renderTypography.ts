import { Typography } from '../../../types';

export function renderTypography(typography: Typography): string {
    const fontSizeEntries = Object.entries(typography.size);
    const fontWeights = Object.entries(typography.weight);
    const fontFamilies = Object.entries(typography.type);
    const sampleText =
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';
    const hasFontFamily = fontFamilies.length > 0;

    const defaultTheme = require('tailwindcss/defaultTheme');
    const defaultFontKeys = new Set(Object.keys(defaultTheme.fontFamily || {}));
    const customFontKeys = fontFamilies
        .filter(([label]) => !defaultFontKeys.has(label))
        .map(([label]) => label);
    const defaultWeightKeys = new Set(
        Object.keys(defaultTheme.fontWeight || {})
    );
    const customWeightKeys = fontWeights
        .filter(([label]) => !defaultWeightKeys.has(label))
        .map(([label]) => label);
    const defaultSizeKeys = new Set(Object.keys(defaultTheme.fontSize || {}));
    const customSizeKeys = Object.keys(typography.size).filter(
        k => !defaultSizeKeys.has(k)
    );

    return `
        <Title>Typography</Title>
        ${
            hasFontFamily
                ? `
        <div style={{ marginTop: '20px' }}>
        {${JSON.stringify(fontFamilies)}.map(([label, fontFamily], familyIndex) => (
            <div key={label}>
                <FontHeaderSection>
                    <div>
                        <b>Font Face: </b>
                        <span style={{ fontFamily }}>{label}</span>
                        {${JSON.stringify(customFontKeys)}.includes(label) && <CustomBadge>Custom</CustomBadge>}
                    </div>
                    <div>
                        <b>Weights: </b>
                        {${JSON.stringify(fontWeights)}.map(([weightLabel, weightValue], index) => (
                            <span key={weightLabel}>
                                <span style={{ fontWeight: weightValue, fontFamily }}>
                                    {\`\${weightValue} (\${weightLabel})\`}
                                </span>
                                {${JSON.stringify(customWeightKeys)}.includes(weightLabel) && <CustomBadge>Custom</CustomBadge>}
                                {index < ${fontWeights.length} - 1 && <span style={{ opacity: 0.4 }}>{', '}</span>}
                            </span>
                        ))}
                    </div>
                </FontHeaderSection>
                <div style={{ marginTop: '12px' }}>
                    {${JSON.stringify(fontSizeEntries)}.map(([sizeName, sizePx]) => (
                        <div key={sizeName} style={{ display: 'flex', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid rgba(128,128,128,0.08)', gap: '12px' }}>
                            <div style={{ width: '120px', flexShrink: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                                    <span style={{ fontSize: '13px', fontWeight: 600 }}>{sizeName}</span>
                                    {${JSON.stringify(customSizeKeys)}.includes(sizeName) && <CustomBadge>Custom</CustomBadge>}
                                </div>
                                <span style={{ fontSize: '11px', opacity: 0.5, fontFamily: 'monospace' }}>{sizePx}</span>
                            </div>
                            <div style={{ fontSize: sizePx, fontFamily, lineHeight: 1.3, overflow: 'hidden', flex: 1, whiteSpace: 'nowrap', textOverflow: 'ellipsis', maxHeight: '2.6em' }}>
                                ${sampleText}
                            </div>
                        </div>
                    ))}
                </div>
                {familyIndex < ${fontFamilies.length} - 1 && <HorizontalRule />}
            </div>
        ))}
        </div>
        `
                : `
        <div style={{ marginTop: '20px' }}>
            <NoneDetectedText>
                No font families detected. To see typography, add a font family to your Tailwind configuration, or ensure Tailwind's defaults are not being overridden.
            </NoneDetectedText>
        </div>
        `
        }
        `;
}
