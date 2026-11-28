// TypeScript 6 (VS Code's built-in version) wants a declaration for the stylesheet import in app/layout.tsx;
// Next.js 15 only declares *.module.css.
declare module "*/globals.css";
