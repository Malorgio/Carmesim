# Instalador Windows x64 (NSIS e MSI). Requer Node, Rust e as Build Tools do Visual Studio (C++).
$ErrorActionPreference = 'Stop'; Set-Location (Split-Path $PSScriptRoot)
node scripts/prepare.mjs; if ($LASTEXITCODE) { exit 1 }
node tests/smoke.mjs; if ($LASTEXITCODE) { exit 1 }
node tests/rules.mjs; if ($LASTEXITCODE) { exit 1 }
rustup target add x86_64-pc-windows-msvc
npx --yes '@tauri-apps/cli@2' build --target x86_64-pc-windows-msvc --bundles nsis,msi