/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#24231F',
    textSecondary: '#6D6A62',
    background: '#F2EFE8',
    surface: '#FAF8F3',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#E8E3DA',
    border: '#D1CBC0',
    controlBorder: '#938D84',
    accent: '#355C6B',
    onAccent: '#FFFFFF',
    accentSoft: '#DCE7E9',
    mapMarker: '#9B573C',
    mapMarkerBorder: '#6F3E2D',
  },
  dark: {
    text: '#ECEAE4',
    textSecondary: '#A9AAA2',
    background: '#161714',
    surface: '#1D1F1C',
    surfaceElevated: '#252824',
    surfaceMuted: '#2B2E29',
    border: '#3B3F39',
    controlBorder: '#6C7268',
    accent: '#84ACB8',
    onAccent: '#161714',
    accentSoft: '#263B41',
    mapMarker: '#D2866A',
    mapMarkerBorder: '#F1B199',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radii = {
    one: 4,
    two: 8,
    three: 16,
    four: 24,
    five: 32,
    six: 64,
}

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
