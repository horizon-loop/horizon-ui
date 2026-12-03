import { INSTALL_GUIDES } from "./snippets";

/** How a coding agent tells which install a project needs: the files to look for, per framework id in INSTALL_GUIDES. */
const DETECT: Record<string, string> = {
  react: "package.json with react (Vite, Next.js or another React 19 app)",
  android: "build.gradle.kts with the com.android.application or com.android.library plugin, no Kotlin Multiplatform",
  ios: "an .xcodeproj or Package.swift targeting iOS, SwiftUI views",
  kmp: "build.gradle.kts with kotlin(\"multiplatform\") and iosArm64() / android targets sharing Compose UI",
  compose: "build.gradle.kts with the Compose Multiplatform plugin and compose.desktop (a JVM desktop app)",
  macos: "an .xcodeproj or Package.swift targeting macOS, SwiftUI views",
  gpui: "Cargo.toml depending on gpui (or a Zed-style Rust app)",
  zgx: "zgx.json and a ui/ folder of .luau scripts with a .luaurc",
};

/** The code fence's language: the site reads Swift through the Kotlin tokenizer and TOML and Luau as plain; an
 * agent's reader should see the real language. */
function fence(file: string, language: string): string {
  if (file.endsWith(".swift")) return "swift";
  if (file.endsWith(".toml")) return "toml";
  if (file.endsWith(".luau")) return "lua";
  if (file.endsWith(".luaurc")) return "json";
  return language === "plain" ? "" : language;
}

/** install.md at the site root: the setup guide the Prompt tab points coding agents at. One section per framework, from
 * the same INSTALL_GUIDES the home page shows, so its versions and steps never drift from the site's. */
export function installMd(siteUrl: string): string {
  const out = [
    "# Install HorizonUI (for coding agents)",
    "",
    "HorizonUI is one design system for IDEs, agent consoles and dense tools, on the web and natively on Android, iOS, macOS, Windows and Linux. You are adding it to the user's project.",
    "",
    "## How to proceed",
    "",
    "1. Find the platform and UI framework from the project's files (table below). Use the versions on this page, not ones you remember.",
    "2. If there is no project yet, or it matches more than one row, ask the user which platform and framework to use before installing anything.",
    "3. Follow that framework's steps below, then render one HorizonUI component (a Button) to check that it builds and shows.",
    "4. Tell the user what you changed and where the docs are.",
    "",
    "## Find the framework",
    "",
    "| Framework | Platform | Look for |",
    "| --- | --- | --- |",
  ];
  for (const g of INSTALL_GUIDES) for (const v of g.variants) out.push(`| ${v.label} (${v.stack}) | ${g.label} | ${DETECT[v.id] ?? ""} |`);
  out.push("");
  for (const g of INSTALL_GUIDES) {
    for (const v of g.variants) {
      out.push(`## ${g.label}: ${v.label}`, "", `${v.stack}.${v.a2ui ? ` A2UI renderer (agents' generated UI): ${v.a2ui}.` : ""}`, "");
      v.steps.forEach((s, i) => {
        out.push(`${i + 1}. ${s.title} (${s.file})`, "", "```" + fence(s.file, s.language), s.code, "```", "");
      });
    }
  }
  out.push(
    "## Where the docs are",
    "",
    `- Component index for agents: ${siteUrl}llms.txt`,
    `- Docs, one page per component with props and examples: ${siteUrl}docs/`,
    `- Every component live, light and dark: ${siteUrl}kitchensink/`,
    `- Generative UI (A2UI catalog and renderers): ${siteUrl}a2ui/`,
    "",
  );
  return out.join("\n");
}
