import { ThemeEntries } from '../../../types';
import { UnitConverter } from '../../../util';

export function renderScreens(screens: ThemeEntries): string {
    const entries = screens;
    const hasScreens = entries.length > 0;

    if (!hasScreens) {
        return `
        <Title>Screens</Title>
        <div style={{ marginTop: '20px' }}>
            <NoneDetectedText>No breakpoints detected.</NoneDetectedText>
        </div>
        `;
    }

    const defaultTheme = require('tailwindcss/defaultTheme');
    const defaultKeys = new Set(Object.keys(defaultTheme.screens || {}));
    // breakpoints can mix units, so bar widths are compared in px
    const unitConverter = new UnitConverter();
    const toPx = (value: string) => parseFloat(unitConverter.toPx(value)) || 0;
    const maxPx = Math.max(...entries.map(([, v]) => toPx(v)));
    const enriched = entries.map(([name, value]) => ({
        name,
        value,
        pct: maxPx > 0 ? Math.round((toPx(value) / maxPx) * 100) : 0,
        isCustom: !defaultKeys.has(name),
    }));

    return `
        <Title>Screens</Title>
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
    `;
}
