# Checkpointed full render: 100-frame blocks into part files, then concat.
$ErrorActionPreference = 'Continue'
$env:REMOTION_TMP = 'C:\Users\Ryan\AppData\Local\Temp\remotion-tmp-air'
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$out = 'renders/video-1.mp4'
$dir = 'renders\parts'
New-Item -ItemType Directory -Force -Path $dir | Out-Null

$total = 1338
$block = 100
$log = 'render-parts.log'

for ($start = 0; $start -lt $total; $start += $block) {
    $end = [Math]::Min($start + $block - 1, $total - 1)
    $part = Join-Path $dir ("part-{0:d4}.mp4" -f $start)
    if (Test-Path $part) { continue }
    $attempt = 0
    while ($attempt -lt 2) {
        $attempt++
        "=== block $start-$end attempt $attempt $(Get-Date -Format HH:mm:ss) ===" | Out-File -Append -Encoding utf8 $log
        & npx remotion render src/index.ts InvisibleShort $part --gl=angle --browser-executable=$chrome --concurrency=2 --timeout=900000 --frames=$start-$end 2>&1 | Out-File -Append -Encoding utf8 $log
        if ($LASTEXITCODE -eq 0 -and (Test-Path $part)) { break }
        "block $start-$end FAILED (exit $LASTEXITCODE), retrying" | Out-File -Append -Encoding utf8 $log
        Start-Sleep -Seconds 10
    }
    if ($LASTEXITCODE -ne 0) { "GAVE UP on block $start-$end"; break }
}

$parts = Get-ChildItem $dir -Filter 'part-*.mp4' | Sort-Object Name
if ($parts.Count -eq 0) { 'NO PARTS'; exit 1 }
$concat = Join-Path $dir 'concat.txt'
$parts | ForEach-Object { "file '$($_.FullName)'" } | Out-File -Encoding ascii $concat
ffmpeg -y -v error -f concat -safe 0 -i $concat -c copy $out
if (Test-Path $out) { "DONE: $out"; exit 0 } else { 'CONCAT FAILED'; exit 1 }