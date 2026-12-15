"use client";

const STYLES = `
:root { --bg: #faf8f5; --ink: #1c1917; --muted: #78716c; --accent: #e8590c; --accent-ink: #fff; }
@media (prefers-color-scheme: dark) {
  :root { --bg: #131110; --ink: #f5f5f4; --muted: #a8a29e; --accent: #fb8a3c; --accent-ink: #1c1917; }
}
html, body { margin: 0; min-height: 100%; background: var(--bg); color: var(--ink);
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
main { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 16px; box-sizing: border-box; text-align: center; }
h1 { font-size: 20px; margin: 12px 0 4px; }
p { color: var(--muted); margin: 0 0 20px; }
button { background: var(--accent); color: var(--accent-ink); border: 0; border-radius: 999px;
  padding: 10px 20px; font: inherit; font-weight: 600; cursor: pointer; }
`;

/** Last resort when the root layout itself fails: a plain page (no app styles) so the screen is never left blank. */
export default function GlobalError() {
  return (
    <html lang="en">
      <head>
        <meta name="color-scheme" content="light dark" />
        <style dangerouslySetInnerHTML={{ __html: STYLES }} />
      </head>
      <body>
        <main role="alert">
          <div style={{ fontSize: 48 }}>⭐</div>
          <h1>Something went wrong</h1>
          <p>Tipster couldn&apos;t load. Please try again.</p>
          <button type="button" onClick={() => location.reload()}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
