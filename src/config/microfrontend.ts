/**
 * URL do microfrontend principal, carregado em /inicio.
 * Pode ser sobrescrita no build com VITE_MAIN_MICROFRONTEND_URL.
 */
const DEFAULT_MAIN_MICROFRONTEND_URL =
  'https://script.google.com/a/macros/aflengenharia.com/s/AKfycbyadiTW0lpy0lTVZPL8bYraA6N9TI2I-LnBw8Ekv_BksbwVBg-vuWcr5Lxjg5vdsME/exec';

const envUrl = import.meta.env.VITE_MAIN_MICROFRONTEND_URL as
  | string
  | undefined;

export const MAIN_MICROFRONTEND_URL =
  typeof envUrl === 'string' && envUrl.trim()
    ? envUrl.trim()
    : DEFAULT_MAIN_MICROFRONTEND_URL;
