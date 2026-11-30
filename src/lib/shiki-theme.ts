import { createCssVariablesTheme } from 'shiki';

/**
 * Brand code theme: every colour is a `var(--shiki-*)` reference; global.css maps
 * those variables to brand tokens, so light and dark follow the page tokens.
 */
export const brandTheme = createCssVariablesTheme({
  name: 'brand',
  variablePrefix: '--shiki-',
  variableDefaults: {},
  fontStyle: true,
});
