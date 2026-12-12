# One still per scene of the kentut short, named in order: stills/scene-01.png ...
# Frames sit a second into each shot, so every overlay card has popped in.
$ErrorActionPreference = 'Stop'
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
New-Item -ItemType Directory -Force stills | Out-Null
$frames = @(60, 155, 260, 380, 470, 540, 615, 700, 790, 900, 990, 1090)
for ($i = 0; $i -lt $frames.Count; $i++) {
  $n = '{0:d2}' -f ($i + 1)
  if (Test-Path "stills/scene-$n.png") { continue }
  npx remotion still src/index.ts InvisibleShort "stills/scene-$n.png" --frame=$($frames[$i]) --gl=angle --timeout=120000 --browser-executable=$chrome 2>&1 | Select-Object -Last 1
}
ffmpeg -y -v error -i stills/scene-%02d.png -vf "scale=360:-2,tile=4x3" -frames:v 1 stills/sheet.jpg
'stills done'
