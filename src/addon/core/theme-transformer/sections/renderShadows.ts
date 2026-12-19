import { ThemeEntries } from '../../../types';

export function renderShadows(shadows: ThemeEntries): string {
    const entries = shadows;
    const hasShadows = entries.length > 0;
    const defaultTheme = require('tailwindcss/defaultTheme');
    const defaultKeys = new Set(Object.keys(defaultTheme.boxShadow || {}));
    const customKeys = entries
        .filter(([k]) => !defaultKeys.has(k))
        .map(([k]) => k);

    return `
        <Title>Shadows</Title>
        ${
            hasShadows
                ? `
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', marginTop: '20px' }}>
            {${JSON.stringify(entries)}.map(([name, value]) => (
                <div key={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                        width: '80px', height: '80px', borderRadius: '10px',
                        boxShadow: value,
                        background: 'rgba(128,128,128,0.1)',
                        border: '1px solid rgba(128,128,128,0.15)',
                    }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 600 }}>{name === 'DEFAULT' ? 'default' : name}</span>
                        {${JSON.stringify(customKeys)}.includes(name) && <CustomBadge>Custom</CustomBadge>}
                    </div>
                    <span style={{ fontSize: '10px', opacity: 0.4, fontFamily: 'monospace', textAlign: 'center', maxWidth: '120px', wordBreak: 'break-all' }}>{value}</span>
                </div>
            ))}
        </div>
        `
                : `
        <div style={{ marginTop: '20px' }}>
            <NoneDetectedText>No shadows detected.</NoneDetectedText>
        </div>
        `
        }
    `;
}
