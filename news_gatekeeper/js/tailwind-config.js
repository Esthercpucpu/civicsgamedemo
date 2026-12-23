// Tailwind（Play CDN）的自訂字型、顏色與陰影。要放在 Tailwind CDN 的 <script> 之後載入。
tailwind.config = {
    future: { hoverOnlyWhenSupported: true },
    theme: {
        extend: {
            fontFamily: {
                sans: ['Noto Sans TC', 'sans-serif'],
                serif: ['Noto Serif TC', 'serif'],
            },
            colors: {
                cozy: {
                    paper: '#faf6f0',
                    card: '#ffffff',
                    charcoal: '#2d2319',
                    shadow: '#ded2c3',
                    rose: '#e29b8c',
                    sky: '#8faebf',
                    amber: '#dfb76c',
                    blush: '#f5b5a6',
                }
            },
            boxShadow: {
                'cozy-flat': '4px 4px 0px 0px #2d2319',
                'cozy-flat-lg': '8px 8px 0px 0px #2d2319',
                'cozy-flat-sm': '2px 2px 0px 0px #2d2319',
                'cozy-inset': 'inset 2px 2px 5px rgba(45, 35, 25, 0.05)',
            }
        }
    }
}
