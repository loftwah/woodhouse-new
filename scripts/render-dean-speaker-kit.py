"""Build the author page's downloadable speaker kit and social preview."""
from pathlib import Path
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
assets = root / "public/dean"
portrait = assets / "dean-lofts-headshot.jpg"
font = root / "scripts/assets/BricolageGrotesque-Variable.ttf"
bio = (root / "src/data/dean-speaker-bio.txt").read_text().strip()
notes = f"""Dean Lofts (Loftwah)

{bio}

Full link collection on Linkarooie
https://composer.loftwah.com/showcase/

Talk and workshop examples
DOOM on a Cloudflare Durable Object
https://composer.loftwah.com/doom-edge

A hands-on CI feedback loop for coding agents
https://composer.loftwah.com/articles/depot-agent-feedback-loop

Contact
https://www.linkedin.com/in/deanlofts/

Profile and music
https://loftwah.com/dean/
https://fm.loftwah.com/

The included 460 × 460 JPEG is Dean’s public speaker headshot.
"""
with ZipFile(assets / "dean-lofts-speaker-kit.zip", "w") as bundle:
    for name, data in [("Dean Lofts - speaker bio.txt", notes.encode()), (portrait.name, portrait.read_bytes())]:
        info = ZipInfo(name, date_time=(2026, 12, 1, 0, 0, 0))
        bundle.writestr(info, data, compress_type=ZIP_DEFLATED)

subprocess.run([
    "magick", "-size", "1200x630", "xc:#080d19",
    str(portrait), "-geometry", "+676+85", "-composite",
    "-font", str(font), "-gravity", "NorthWest",
    "-fill", "#e9ff49", "-pointsize", "39", "-annotate", "+58+106", "Loftwah",
    "-fill", "#f4f7fd", "-pointsize", "88", "-annotate", "+54+163", "Dean Lofts",
    "-fill", "#c3cede", "-pointsize", "38", "-annotate", "+60+300", "DevOps engineer",
    "-annotate", "+60+351", "and music producer",
    "-fill", "#e9ff49", "-pointsize", "27", "-annotate", "+60+489", "loftwah.com/dean/",
    "-strip", "-quality", "90", str(root / "public/og/dean-lofts-portrait.jpg")
], check=True)
