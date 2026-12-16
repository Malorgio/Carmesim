# Renders scripts/score.js with Microsoft Edge (headless) and encodes it into assets/audio with Windows Media Foundation. Nothing to install.
param([int]$port = 8137, [string]$only = '.')
$ErrorActionPreference = 'Stop'; $root = Split-Path $PSScriptRoot; $tmp = Join-Path $env:TEMP ('score-' + [guid]::NewGuid().ToString('n')); $null = New-Item -ItemType Directory $tmp
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"; if (-not (Test-Path $edge)) { $edge = "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe" }
$l = New-Object Net.HttpListener; $l.Prefixes.Add("http://localhost:$port/"); $l.Start()
$page = '<!DOCTYPE html><script src="/score.js"></script><script>(async()=>{try{for(const k of NAMES.filter(k=>/ONLY/.test(k))){const r=await renderPiece(k);await fetch("/put?n="+k+"&i="+encodeURIComponent(r.sec+" s, peak "+r.peak+", rms "+r.rms+" dB"),{method:"POST",body:r.wav})}await fetch("/end")}catch(e){await fetch("/end?e="+encodeURIComponent(e.stack))}})()</script>'
$page = $page.Replace('ONLY', $only); $b = Start-Process $edge -PassThru -ArgumentList '--headless=new', "--user-data-dir=`"$tmp\p`"", '--no-first-run', "http://localhost:$port/"; $on = $true; $wavs = @()
while ($on) {
  $c = $l.GetContext(); $u = $c.Request.Url; $o = $null
  if ($u.LocalPath -eq '/') { $o = [Text.Encoding]::UTF8.GetBytes($page); $c.Response.ContentType = 'text/html' } elseif ($u.LocalPath -eq '/score.js') { $o = [IO.File]::ReadAllBytes("$PSScriptRoot\score.js"); $c.Response.ContentType = 'text/javascript; charset=utf-8' }
  elseif ($u.LocalPath -eq '/put') { $n = $c.Request.QueryString['n']; if ($n -notmatch '^[a-z-]+$') { throw 'bad name' }; $f = [IO.File]::Create("$tmp\$n.wav"); $c.Request.InputStream.CopyTo($f); $f.Close(); $wavs += $n; "$n  $($c.Request.QueryString['i'])" } elseif ($u.LocalPath -eq '/end') { $on = $false; if ($c.Request.QueryString['e']) { $c.Request.QueryString['e'] } } else { $c.Response.StatusCode = 404 }
  if ($o) { $c.Response.OutputStream.Write($o, 0, $o.Length) }; $c.Response.Close()
}
$l.Stop(); Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$tmp*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime], [Windows.Storage.StorageFolder, Windows.Storage, ContentType = WindowsRuntime], [Windows.Media.Transcoding.MediaTranscoder, Windows.Media.Transcoding, ContentType = WindowsRuntime], [Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media.MediaProperties, ContentType = WindowsRuntime]
$ext = [WindowsRuntimeSystemExtensions].GetMethods(); $asOp = ($ext | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]; $asAct = ($ext | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' })[0]
function Wait-Op($op, $t) { $k = $asOp.MakeGenericMethod($t).Invoke($null, @($op)); $k.Wait(); $k.Result }
$dir = Wait-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($tmp)) ([Windows.Storage.StorageFolder])
foreach ($n in $wavs) {
  if ($n -notmatch '^(score|opening)') { Copy-Item "$tmp\$n.wav" "$root\assets\audio\$n.wav" -Force; continue }
  $in = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync("$tmp\$n.wav")) ([Windows.Storage.StorageFile]); $of = Wait-Op ($dir.CreateFileAsync("$n.m4a", [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $pf = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateM4a([Windows.Media.MediaProperties.AudioEncodingQuality]::Medium); $pf.Audio.Bitrate = 128000; $pf.Audio.SampleRate = 44100
  $pr = Wait-Op ((New-Object Windows.Media.Transcoding.MediaTranscoder).PrepareFileTranscodeAsync($in, $of, $pf)) ([Windows.Media.Transcoding.PrepareTranscodeResult]); if (-not $pr.CanTranscode) { throw "cannot encode ${n}: $($pr.FailureReason)" }
  $asAct.MakeGenericMethod([double]).Invoke($null, @($pr.TranscodeAsync())).Wait(); Copy-Item "$tmp\$n.m4a" "$root\assets\audio\$n.m4a" -Force; "$n.m4a  $((Get-Item "$tmp\$n.m4a").Length)"
}
Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue