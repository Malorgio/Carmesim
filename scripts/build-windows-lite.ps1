# Executavel leve para Windows x64, so com o que ja vem no Windows (csc do .NET Framework). Saida: release\Carmesim.exe
$ErrorActionPreference = 'Stop'; $root = Split-Path $PSScriptRoot; $out = Join-Path $root 'release'; $null = New-Item -ItemType Directory -Force $out
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$zip = Join-Path $out 'game.zip'; if (Test-Path $zip) { Remove-Item $zip }
$z = [IO.Compression.ZipFile]::Open($zip, 'Create')
$files = @('index.html', 'style.css', 'table.css', 'gate.css', 'play.css', 'stage.css', 'noir.css', 'lineage.css', 'CREDITS_AUDIO.md' | ForEach-Object { Get-Item (Join-Path $root $_) }) + @('js', 'data', 'assets' | ForEach-Object { Get-ChildItem (Join-Path $root $_) -Recurse -File })
foreach ($f in $files) { $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($z, $f.FullName, $f.FullName.Substring($root.Length + 1).Replace('\', '/'), 'Optimal') }
$z.Dispose()
$exe = Join-Path $out 'Carmesim.exe'
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/out:$exe" "/win32icon:$root\src-tauri\icons\icon.ico" "/resource:$zip,game.zip" /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll /r:System.Windows.Forms.dll "$root\desktop\Launcher.cs"
if ($LASTEXITCODE) { exit 1 }
Remove-Item $zip; Get-Item $exe | Select-Object Name, Length
