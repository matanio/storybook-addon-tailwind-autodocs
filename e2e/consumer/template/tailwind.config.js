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
        },
    },
    plugins: [],
};
