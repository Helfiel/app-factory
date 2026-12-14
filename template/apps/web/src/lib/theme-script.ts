// Applies the `dark` class before first paint when the system prefers dark and keeps it in
// sync (brand.json theme.default "system", 10-ui.md). Inlined in the root layout <head>.
export const THEME_SCRIPT = `(() => {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const apply = () => document.documentElement.classList.toggle('dark', media.matches);
  apply();
  media.addEventListener('change', apply);
})();`;
