import { ThemeEntries } from '../../../types';

export function renderBorderRadius(borderRadius: ThemeEntries): string {
    const entries = borderRadius;
    const hasBorderRadius = entries.length > 0;
    const defaultTheme = require('tailwindcss/defaultTheme');
    const defaultKeys = new Set(Object.keys(defaultTheme.borderRadius || {}));
    const customKeys = entries
        .filter(([k]) => !defaultKeys.has(k))
        .map(([k]) => k);

    return `
        <Title>Border Radius</Title>
        ${
            hasBorderRadius
                ? `
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', marginTop: '20px' }}>
            {${JSON.stringify(entries)}.map(([name, value]) => (
                <div key={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                        width: '72px', height: '72px',
                        borderRadius: value,
                        background: 'rgba(128,128,128,0.12)',
                        outline: '2px solid currentColor',
                        outlineOffset: '-2px',
                    }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 600 }}>{name === 'DEFAULT' ? 'default' : name}</span>
                        {${JSON.stringify(customKeys)}.includes(name) && <CustomBadge>Custom</CustomBadge>}
                    </div>
                    <span style={{ fontSize: '10px', opacity: 0.4, fontFamily: 'monospace' }}>{value}</span>
                </div>
            ))}
        </div>
        `
                : `
        <div style={{ marginTop: '20px' }}>
            <NoneDetectedText>No border radius values detected.</NoneDetectedText>
        </div>
        `
        }
    `;
}
