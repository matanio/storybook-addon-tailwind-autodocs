import { ThemeEntries } from '../../../types';

export function renderSpacing(spacing: ThemeEntries): string {
    const entries = spacing;
    const hasSpacing = entries.length > 0;
    const defaultTheme = require('tailwindcss/defaultTheme');
    const defaultKeys = new Set(Object.keys(defaultTheme.spacing || {}));
    const maxPxVal = Math.max(...entries.map(([, v]) => parseFloat(v) || 0), 1);
    const enriched = entries.map(([name, value]) => ({
        name,
        value,
        pct: Math.max(
            1,
            Math.round(((parseFloat(value) || 0) / maxPxVal) * 100)
        ),
        isCustom: !defaultKeys.has(name),
    }));

    return `
        <Title>Spacing</Title>
        ${
            hasSpacing
                ? `
        <div style={{ marginTop: '20px' }}>
            {${JSON.stringify(enriched)}.map(({ name, value, pct, isCustom }) => (
                <div key={name} style={{ display: 'flex', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid rgba(128,128,128,0.08)', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '96px', flexShrink: 0 }}>
                        <span style={{ fontSize: '13px', fontWeight: 600 }}>{name}</span>
                        {isCustom && <CustomBadge>Custom</CustomBadge>}
                    </div>
                    <div style={{ flex: 1, background: 'currentColor', opacity: 0.15, height: '20px', borderRadius: '3px', maxWidth: pct + '%' }} />
                    <span style={{ fontSize: '11px', opacity: 0.5, fontFamily: 'monospace', width: '72px', textAlign: 'right', flexShrink: 0 }}>{value}</span>
                </div>
            ))}
        </div>
        `
                : `
        <div style={{ marginTop: '20px' }}>
            <NoneDetectedText>No spacing values detected.</NoneDetectedText>
        </div>
        `
        }
    `;
}
