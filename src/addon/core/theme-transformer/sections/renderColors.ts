import { Color } from '../Color';

export function renderColors(colors: Color[]): string {
    const hasColors = colors.length > 0;
    return `
        <Title>Colors</Title>
        ${
            hasColors
                ? `
        <div style={{ marginTop: '20px' }}>
            {${JSON.stringify(colors)}.map((color) => {
                const shadeEntries = Object.entries(color.shades);
                const isSingle = shadeEntries.length === 1;
                const isCustom = color.subtitle === 'Custom color';
                const isExtended = color.subtitle === 'Extended from default Tailwind color';
                return (
                    <div key={color.baseName} style={{ marginBottom: '28px' }}>
                        {isSingle ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{
                                    width: '48px', height: '48px', borderRadius: '8px', flexShrink: 0,
                                    background: String(shadeEntries[0][1]),
                                    border: '1px solid rgba(128,128,128,0.2)',
                                }} />
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                                        <span style={{ fontSize: '13px', fontWeight: 600 }}>{color.baseName}</span>
                                        {isCustom && <CustomBadge>Custom</CustomBadge>}
                                        {isExtended && <CustomBadge>Extended</CustomBadge>}
                                    </div>
                                    <span style={{ fontSize: '11px', opacity: 0.5, fontFamily: 'monospace' }}>{String(shadeEntries[0][1])}</span>
                                </div>
                            </div>
                        ) : (
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                                    <span style={{ fontSize: '13px', fontWeight: 600 }}>{color.baseName}</span>
                                    {isCustom && <CustomBadge>Custom</CustomBadge>}
                                    {isExtended && <CustomBadge>Extended</CustomBadge>}
                                </div>
                                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                    {shadeEntries.map(([shade, value]) => (
                                        <div key={shade} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                                            <div style={{
                                                width: '36px', height: '36px', borderRadius: '4px',
                                                background: String(value),
                                                border: '1px solid rgba(128,128,128,0.15)',
                                            }} title={String(value)} />
                                            <span style={{ fontSize: '10px', opacity: 0.5, fontFamily: 'monospace' }}>{shade}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
        `
                : `
        <div style={{ marginTop: '20px' }}>
            <NoneDetectedText>
                No colors detected. To see a color, add it to your Tailwind configuration, or ensure Tailwind's defaults are not being overridden.
            </NoneDetectedText>
        </div>
        `
        }
    `;
}
