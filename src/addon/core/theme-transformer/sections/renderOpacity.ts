import { ThemeEntries } from '../../../types';

export function renderOpacity(opacity: ThemeEntries): string {
    const entries = opacity;
    const hasOpacity = entries.length > 0;
    const defaultTheme = require('tailwindcss/defaultTheme');
    const defaultKeys = new Set(Object.keys(defaultTheme.opacity || {}));
    const customKeys = entries
        .filter(([k]) => !defaultKeys.has(k))
        .map(([k]) => k);

    return `
        <Title>Opacity</Title>
        ${
            hasOpacity
                ? `
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', marginTop: '20px' }}>
            {${JSON.stringify(entries)}.map(([name, value]) => {
                const num = parseFloat(value);
                // values like var(--x) can't be previewed, so show them fully opaque
                const opacityValue = !Number.isFinite(num) ? 1 : String(value).trim().endsWith('%') || num > 1 ? num / 100 : num;
                return (
                    <div key={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                        <div style={{ position: 'relative', width: '64px', height: '64px', borderRadius: '8px', overflow: 'hidden' }}>
                            <div style={{
                                position: 'absolute', inset: 0,
                                backgroundImage: 'linear-gradient(45deg, rgba(128,128,128,0.25) 25%, transparent 25%, transparent 75%, rgba(128,128,128,0.25) 75%), linear-gradient(45deg, rgba(128,128,128,0.25) 25%, transparent 25%, transparent 75%, rgba(128,128,128,0.25) 75%)',
                                backgroundSize: '10px 10px',
                                backgroundPosition: '0 0, 5px 5px',
                            }} />
                            <div style={{ position: 'absolute', inset: 0, background: 'currentColor', opacity: opacityValue }} />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 600 }}>{name}</span>
                            {${JSON.stringify(customKeys)}.includes(name) && <CustomBadge>Custom</CustomBadge>}
                        </div>
                        <span style={{ fontSize: '10px', opacity: 0.4, fontFamily: 'monospace' }}>{value}</span>
                    </div>
                );
            })}
        </div>
        `
                : `
        <div style={{ marginTop: '20px' }}>
            <NoneDetectedText>No opacity values detected.</NoneDetectedText>
        </div>
        `
        }
    `;
}
