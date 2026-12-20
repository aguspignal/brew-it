import type { ImageSourcePropType } from 'react-native';

import type { BrewMethod } from '@/domain/drinks/home-brew';

/**
 * Outline icon per brewing method (24 dp vector drawables in assets/icons, tinted where shown).
 * Drawn from filled paths only: the `@expo/ui` vector parser skips strokes.
 */
export const BREW_METHOD_ICONS: Record<BrewMethod, ImageSourcePropType> = {
  pourOver: require('@/assets/icons/brew_pour_over.xml'),
  drip: require('@/assets/icons/brew_drip.xml'),
  aeropress: require('@/assets/icons/brew_aeropress.xml'),
  frenchPress: require('@/assets/icons/brew_french_press.xml'),
  coldBrew: require('@/assets/icons/brew_cold_brew.xml'),
  moka: require('@/assets/icons/brew_moka.xml'),
  espresso: require('@/assets/icons/brew_espresso.xml'),
  lungo: require('@/assets/icons/brew_lungo.xml'),
  ristretto: require('@/assets/icons/brew_ristretto.xml'),
};

/** For drinks not logged by brewing method. */
export const COFFEE_CUP_ICON: ImageSourcePropType = require('@/assets/icons/coffee_cup.xml');

export const drinkIconFor = (method: BrewMethod | null): ImageSourcePropType =>
  method ? BREW_METHOD_ICONS[method] : COFFEE_CUP_ICON;
