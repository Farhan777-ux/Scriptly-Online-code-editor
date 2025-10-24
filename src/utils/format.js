import prettier from "prettier/standalone";
import parserHtml from "prettier/plugins/html";
import parserBabel from "prettier/plugins/babel";
import parserPostcss from "prettier/plugins/postcss";

export function formatCode(code, language) {
  try {
    const map = {
      html: { parser: "html", plugins: [parserHtml] },
      javascript: { parser: "babel", plugins: [parserBabel] },
      css: { parser: "css", plugins: [parserPostcss] },
    };
    const cfg = map[language] || map.javascript;
    return prettier.format(code, { ...cfg, tabWidth: 2, printWidth: 100 });
  } catch (e) {
    console.warn("Prettier format failed (sync)", e);
    return code;
  }
}

// Safer async formatter that dynamically loads plugins; avoids bundler/plugin mismatches
export async function formatCodeAsync(code, language) {
  try {
    const p = await import("prettier/standalone");
    const [html, babel, postcss] = await Promise.all([
      import("prettier/plugins/html"),
      import("prettier/plugins/babel"),
      import("prettier/plugins/postcss"),
    ]);
    const map = {
      html: { parser: "html", plugins: [html.default || html] },
      javascript: { parser: "babel", plugins: [babel.default || babel] },
      css: { parser: "css", plugins: [postcss.default || postcss] },
    };
    const cfg = map[language] || map.javascript;
    return p.format(code, { ...cfg, tabWidth: 2, printWidth: 100 });
  } catch (e) {
    console.warn("Prettier format failed (async)", e);
    return code;
  }
}
