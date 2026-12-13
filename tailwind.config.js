/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  // App chỉ có giao diện sáng (app.json userInterfaceStyle: light). Với 'media' mặc định,
  // react-native-css-interop trên web gọi colorScheme.set() khi CSS nạp xong và ném
  // "Cannot manually set color scheme, as dark mode is type 'media'".
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: '#FAF7F2',
        surface: {
          DEFAULT: '#FFFDF9',
          muted: '#F4EEE7',
          raised: '#FFFDF9',
        },
        fg: '#2B211E',
        'on-primary': '#FFFDF9',
        muted: '#7A6A61',
        subtle: '#A49389',
        border: {
          DEFAULT: '#E3D8D0',
          strong: '#C9B8AE',
        },
        primary: {
          DEFAULT: '#C65A3A',
          pressed: '#9F3F2A',
          soft: '#F5E3DC',
        },
        accent: {
          DEFAULT: '#F2B66D',
          soft: '#FCEBD4',
        },
        success: {
          DEFAULT: '#6B8E4E',
          soft: '#E8F0DF',
          strong: '#4a6634',
        },
        warning: {
          DEFAULT: '#E9A23B',
          soft: '#FBEDCF',
          strong: '#8a5a10',
        },
        danger: {
          DEFAULT: '#D64545',
          soft: '#F8DFDF',
          strong: '#a32f2f',
        },
      },
      fontFamily: {
        display: ['BeVietnamPro_700Bold'],
        body: ['BeVietnamPro_400Regular'],
        medium: ['BeVietnamPro_500Medium'],
        semibold: ['BeVietnamPro_600SemiBold'],
        bold: ['BeVietnamPro_700Bold'],
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '20px',
        '2xl': '24px',
      },
    },
  },
  plugins: [],
}
