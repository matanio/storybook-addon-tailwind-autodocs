/** @type {import('tailwindcss').Config} */
export default {
    content: ['./src/**/*.{js,ts,jsx,tsx}'],
    theme: {
        extend: {
            colors: {
                lagoon: '#2bb3c9',
                coral: '#ff7f50',
                brand: {
                    100: '#e0f2fe',
                    500: '#0ea5e9',
                    900: '#0c4a6e',
                },
            },
            fontFamily: {
                display: ['Inter', 'sans-serif'],
            },
            fontSize: {
                xxs: '0.625rem',
            },
            spacing: {
                gutter: '2.5rem',
            },
            screens: {
                tablet: '800px',
            },
            boxShadow: {
                glow: '0 0 12px 2px rgba(43, 179, 201, 0.5)',
            },
            borderRadius: {
                pill: '9999px',
            },
            opacity: {
                faint: '0.15',
            },
            transitionDuration: {
                snappy: '120ms',
            },
            transitionTimingFunction: {
                bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
            },
        },
    },
    plugins: [],
};
