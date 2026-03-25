#!/usr/bin/env node

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const readline = require("readline");

// ─── Config ──────────────────────────────────────────────────────────────────

const TEMPLATE_REPO =
  "https://github.com/Pedro-Luucas/template-estudio.git";

const DEFAULT_THEME = {
  background: "#0c0c0c",
  foreground: "#f0f0f0",
  primary: "#f59e0b",
  primaryLight: "#fbbf24",
  primaryActive: "#d97706",
  primaryText: "#09090b",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function ask(rl, question, fallback) {
  const suffix = fallback ? ` (${fallback})` : "";
  return new Promise((resolve) => {
    rl.question(`${question}${suffix}: `, (answer) => {
      resolve(answer.trim() || fallback || "");
    });
  });
}

function run(cmd, cwd) {
  execSync(cmd, { cwd, stdio: "inherit" });
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n");
}

function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

function lighten(hex, pct) {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, ((num >> 16) & 0xff) + Math.round(255 * pct));
  const g = Math.min(255, ((num >> 8) & 0xff) + Math.round(255 * pct));
  const b = Math.min(255, (num & 0xff) + Math.round(255 * pct));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function darken(hex, pct) {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.max(0, ((num >> 16) & 0xff) - Math.round(255 * pct));
  const g = Math.max(0, ((num >> 8) & 0xff) - Math.round(255 * pct));
  const b = Math.max(0, (num & 0xff) - Math.round(255 * pct));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const projectName = process.argv[2];

  if (!projectName) {
    console.error(
      "\n  Uso: npx create-estudio-app <nome-do-projeto>\n"
    );
    process.exit(1);
  }

  const dest = path.resolve(process.cwd(), projectName);

  if (fs.existsSync(dest)) {
    console.error(`\n  Erro: o diretório "${projectName}" já existe.\n`);
    process.exit(1);
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log();
  console.log("  ┌──────────────────────────────────────┐");
  console.log("  │   create-estudio-app                  │");
  console.log("  │   Configure seu estúdio de ensaio     │");
  console.log("  └──────────────────────────────────────┘");
  console.log();

  // ── Identidade ─────────────────────────────────────────────────────────

  const studioName = await ask(rl, "  Nome do estúdio", "Meu Estúdio");
  const shortName = await ask(rl, "  Nome curto (PWA)", studioName.split(" ")[0]);
  const slogan = await ask(rl, "  Slogan", "Seu estúdio de ensaio");
  const description = await ask(
    rl,
    "  Descrição (SEO)",
    `Sistema de agendamento — ${studioName}`
  );

  // ── Tema (opcional) ────────────────────────────────────────────────────

  const customTheme = await ask(
    rl,
    "  Cor primária da marca (hex, Enter para amber padrão)",
    ""
  );

  let theme = { ...DEFAULT_THEME };
  if (customTheme && /^#?[0-9a-fA-F]{6}$/.test(customTheme)) {
    const hex = customTheme.startsWith("#") ? customTheme : `#${customTheme}`;
    theme.primary = hex;
    theme.primaryLight = lighten(hex, 0.08);
    theme.primaryActive = darken(hex, 0.08);
  }

  rl.close();

  // ── Clone do template ──────────────────────────────────────────────────

  console.log();
  console.log("  ⏳ Baixando template...");

  try {
    run(`git clone --depth=1 "${TEMPLATE_REPO}" "${projectName}"`, process.cwd());
  } catch {
    console.error(
      "\n  Erro ao clonar o template. Verifique sua conexão e se o git está instalado.\n"
    );
    process.exit(1);
  }

  // Remove git history so the user starts fresh
  const gitDir = path.join(dest, ".git");
  fs.rmSync(gitDir, { recursive: true, force: true });

  // ── Preenche config/studio.json ────────────────────────────────────────

  const studioJson = {
    name: studioName,
    shortName,
    slogan,
    description,
    assetVersion: today(),
    assets: {
      logoIcon: "/studio-assets/logo-icon.png",
      logoFull: "/studio-assets/logo-full.png",
    },
    pwa: {
      themeColor: theme.background,
      backgroundColor: theme.background,
    },
  };

  writeJson(path.join(dest, "config", "studio.json"), studioJson);

  // ── Preenche config/theme.json ─────────────────────────────────────────

  writeJson(path.join(dest, "config", "theme.json"), theme);

  // ── Atualiza package.json name ─────────────────────────────────────────

  const pkgPath = path.join(dest, "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
  pkg.name = projectName;
  writeJson(pkgPath, pkg);

  // ── Copia .env.example → .env.local ────────────────────────────────────

  const envExample = path.join(dest, ".env.example");
  const envLocal = path.join(dest, ".env.local");
  if (fs.existsSync(envExample) && !fs.existsSync(envLocal)) {
    fs.copyFileSync(envExample, envLocal);
  }

  // ── npm install ────────────────────────────────────────────────────────

  console.log("  ⏳ Instalando dependências...");
  try {
    run("npm install", dest);
  } catch {
    console.log(
      "  ⚠  npm install falhou — rode manualmente depois.\n"
    );
  }

  // ── git init ───────────────────────────────────────────────────────────

  try {
    run("git init", dest);
    run("git add -A", dest);
    run('git commit -m "chore: init from template-estudio"', dest);
  } catch {
    // git commit may fail if user has no git config — not critical
  }

  // ── Done ───────────────────────────────────────────────────────────────

  console.log();
  console.log("  ✅ Projeto criado com sucesso!");
  console.log();
  console.log(`  Próximos passos:`);
  console.log(`    cd ${projectName}`);
  console.log(`    # Edite .env.local com suas credenciais Supabase/AbacatePay`);
  console.log(`    # Coloque seus logos em public/studio-assets/`);
  console.log(`    # Ajuste config/rooms.json com suas salas`);
  console.log(`    # Ajuste config/copy.json com seus textos`);
  console.log(`    npm run dev`);
  console.log();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
