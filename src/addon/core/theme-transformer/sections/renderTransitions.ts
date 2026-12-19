import { Transitions } from '../../../types';

export function renderTransitions(transitions: Transitions): string {
    const durationEntries = transitions.duration;
    const timingEntries = transitions.timing;
    const defaultTheme = require('tailwindcss/defaultTheme');
    const defaultDurationKeys = new Set(
        Object.keys(defaultTheme.transitionDuration || {})
    );
    const defaultTimingKeys = new Set(
        Object.keys(defaultTheme.transitionTimingFunction || {})
    );
    const customDurationKeys = durationEntries
        .filter(([k]) => !defaultDurationKeys.has(k))
        .map(([k]) => k);
    const customTimingKeys = timingEntries
        .filter(([k]) => !defaultTimingKeys.has(k))
        .map(([k]) => k);
    const hasTransitions =
        durationEntries.length > 0 || timingEntries.length > 0;

    return `
        <Title>Transitions</Title>
        ${
            hasTransitions
                ? `
        <style>{\`
            .tw-transition-demo {
                width: 36px;
                height: 36px;
                border-radius: 6px;
                background: currentColor;
                opacity: 0.6;
                transform: translateX(0);
            }
            .tw-transition-track:hover .tw-transition-demo {
                transform: translateX(116px);
            }
        \`}</style>
        ${
            durationEntries.length > 0
                ? `
        <div style={{ marginTop: '20px', marginBottom: '28px' }}>
            <FontHeaderSection style={{ marginBottom: '12px' }}><b>Duration</b></FontHeaderSection>
            {${JSON.stringify(durationEntries)}.map(([name, value]) => (
                <div key={name} style={{ display: 'flex', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid rgba(128,128,128,0.08)', gap: '12px' }}>
                    <div style={{ width: '120px', flexShrink: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '13px', fontWeight: 600 }}>{name === 'DEFAULT' ? 'default' : name}</span>
                            {${JSON.stringify(customDurationKeys)}.includes(name) && <CustomBadge>Custom</CustomBadge>}
                        </div>
                        <span style={{ fontSize: '11px', opacity: 0.5, fontFamily: 'monospace' }}>{value}</span>
                    </div>
                    <div
                        className="tw-transition-track"
                        style={{ position: 'relative', width: '188px', height: '36px', borderRadius: '6px', background: 'rgba(128,128,128,0.1)', flexShrink: 0, overflow: 'hidden' }}
                    >
                        <div className="tw-transition-demo" style={{ transition: \`transform \${value} ease-in-out\` }} />
                    </div>
                    <span style={{ fontSize: '11px', opacity: 0.35, flex: 1 }}>hover to preview</span>
                </div>
            ))}
        </div>
        `
                : ''
        }
        ${
            timingEntries.length > 0
                ? `
        <div style={{ marginTop: '4px' }}>
            <FontHeaderSection style={{ marginBottom: '12px' }}><b>Easing</b></FontHeaderSection>
            {${JSON.stringify(timingEntries)}.map(([name, value]) => (
                <div key={name} style={{ display: 'flex', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid rgba(128,128,128,0.08)', gap: '12px' }}>
                    <div style={{ width: '120px', flexShrink: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '13px', fontWeight: 600 }}>{name === 'DEFAULT' ? 'default' : name}</span>
                            {${JSON.stringify(customTimingKeys)}.includes(name) && <CustomBadge>Custom</CustomBadge>}
                        </div>
                        <span style={{ fontSize: '11px', opacity: 0.5, fontFamily: 'monospace', wordBreak: 'break-all' }}>{value}</span>
                    </div>
                    <div
                        className="tw-transition-track"
                        style={{ position: 'relative', width: '188px', height: '36px', borderRadius: '6px', background: 'rgba(128,128,128,0.1)', flexShrink: 0, overflow: 'hidden' }}
                    >
                        <div className="tw-transition-demo" style={{ transition: \`transform 600ms \${value}\` }} />
                    </div>
                    <span style={{ fontSize: '11px', opacity: 0.35, flex: 1 }}>hover to preview</span>
                </div>
            ))}
        </div>
        `
                : ''
        }
        `
                : `
        <div style={{ marginTop: '20px' }}>
            <NoneDetectedText>No transition values detected.</NoneDetectedText>
        </div>
        `
        }
    `;
}
