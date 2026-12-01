# ROUVXI Assets Directory

Replace the placeholder media in this folder with your final exported files using the exact filenames below:

| File | Purpose | Format & Size |
| :--- | :--- | :--- |
| `logo.png` | Transparent PNG brand logo (`512×512`) — preloader, navbar, footer & favicon | RGBA PNG |
| `logo-studio.png` | Transparent PNG studio lockup (`1024×341`) — hero showcase | RGBA PNG |
| `feastables-reel.mp4` | Sample Reel 01 (vertical) | MP4 (H.264 + AAC), `720×1280` (9:16), ~15s |
| `feastables-poster.jpg` | Poster frame for Sample Reel 01 | JPG, `720×1280` (9:16) |
| `the-man-company-film.mp4` | Sample Reel 02 (widescreen) & Hero 4s loop | MP4 (H.264 + AAC), `1280×720` (16:9), ~15s |
| `the-man-company-poster.jpg` | Poster frame for Sample Reel 02 & Hero | JPG, `1280×720` (16:9) |

## Quick Video Compression Tip (FFmpeg)

If your exported MP4 files are larger than 5 MB, compress them with fast-start web streaming enabled:

```bash
ffmpeg -i input.mp4 -c:v libx264 -crf 24 -preset slow -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 128k output.mp4
```

## Text & Email Customization

Search `index.html` for `REPLACE` comments to quickly update:
- Turnaround time (`#turnaround-time`, currently `2–3 days`)
- Contact email (`rouvxi.studio@gmail.com`)
- Hero background loop (`#hero-video`)
