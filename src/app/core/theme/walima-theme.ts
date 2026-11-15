import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

// Thème PrimeNG de Walima : reprend la charte (docs/CHARTE-GRAPHIQUE.md), pas les couleurs par défaut de PrimeNG.
// Primaire = bleu de marque ; surfaces = fonds bleutés du site ; texte = bleu nuit.
export const WalimaPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#eef2fb',
      100: '#dbe6ff',
      200: '#bccdff',
      300: '#9db6ff',
      400: '#4f7bff',
      500: '#1b44bc',
      600: '#16379a',
      700: '#16306b',
      800: '#11265a',
      900: '#0c1c44',
      950: '#08122d',
    },
    formField: { borderRadius: '0.5rem' },
    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#f4f6fb',
          100: '#eef2fb',
          200: '#dde3ef',
          300: '#c3cde4',
          400: '#8a97b8',
          500: '#6b7a9e',
          600: '#4a5a85',
          700: '#16306b',
          800: '#11265a',
          900: '#0c1c44',
          950: '#08122d',
        },
        primary: {
          color: '{primary.500}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.600}',
          activeColor: '{primary.700}',
        },
      },
    },
  },
});