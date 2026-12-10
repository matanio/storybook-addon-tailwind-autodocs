/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
    theme: {
        // A small example of what might be included in a custom theme
        extend: {
            colors: {
                'red-ish': {
                    100: '#ff0040',
                    200: '#f12000',
                    300: '#ff3202',
                    400: '#ff0220',
                },
            },
            fontSize: {
                xxs: '5rem',
            },
            fontFamily: {
                Inter: ['Inter', 'sans-serif'],
            },
            spacing: {
                128: '32rem',
                144: '36rem',
            },
            borderRadius: {
                '4xl': '2rem',
                '5xl': '3rem',
            },
            boxShadow: {
                'brand': '0 4px 24px 0 rgba(255, 0, 64, 0.25)',
            },
            opacity: {
                15: '0.15',
                35: '0.35',
                85: '0.85',
            },
        },
    },
    plugins: [],
};
