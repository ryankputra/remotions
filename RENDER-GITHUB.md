# Render di GitHub (tanpa PC, tanpa STB)

Semua render video proyek ini jalan di GitHub Actions. Tidak ada render di STB
(RAM 930 MB, pernah tumbang karena build) dan tidak wajib di PC.

## Cara memicu

Tab **Actions** -> **Render ad** -> **Run workflow** (branch `main`), isi:

| Input | Arti |
|---|---|
| `composition` | ID komposisi di `src/Root.tsx`, mis. `IklanRyt` |
| `total_frames` | durasi x fps. 20 detik @30fps = `600` |
| `block_frames` | frame per job. `60` aman; `120` lebih cepat tapi lebih mahal bila gagal |
| `audio` | path audio relatif di repo, mis. `audio/mix.wav`. Kosongkan = tanpa suara |
| `max_blocks` | pengaman biaya menit Actions (default 40) |

Atau lewat API:

```bash
curl -X POST -H "Authorization: Bearer <token>" -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/ryankputra/remotions/actions/workflows/render-ad.yml/dispatches \
  -d '{"ref":"main","inputs":{"composition":"IklanRyt","total_frames":"600","block_frames":"60","audio":"audio/mix.wav","max_blocks":"40"}}'
```

## Alur job

1. `plan` - hitung blok, `npm ci`, lalu `npx remotion compositions` untuk memastikan
   ID komposisi benar. Salah nama = berhenti dalam ~1 menit, bukan setelah render.
2. `render` - satu job per blok frame (`--gl=swangle --concurrency=3`, 3 percobaan),
   karena runner tidak punya GPU.
3. `assemble` - gabung blok (re-encode, bukan stream copy), gabung audio bila ada,
   cek jumlah frame, unggah artifact `ad-video`, dan terbitkan release publik.

## Hasil

- Artifact: tab Actions, run terakhir, `ad-video` (disimpan 14 hari).
- Unduhan publik tanpa login: `https://github.com/ryankputra/remotions/releases/download/ad-<nomor-run>/iklan.mp4`

## Biaya waktu (terukur, komposisi 3D berat)

Blok 60 frame butuh ~45 menit (0,75 frame/detik). Komposisi 2D motion-graphics
jauh lebih cepat. Video 20 detik: 10 blok paralel, jadi sekitar 45-90 menit total,
bukan 10x lipat, karena blok jalan bersamaan.

## Batas

- Jangan naikkan `max_blocks` tanpa alasan; setiap blok satu runner berjam-jam.
- Workflow lama `render.yml` dipaku ke `InvisibleShort` (1183 frame). Pakai yang baru
  untuk video lain; keduanya tidak saling mengganggu.
