"""Install only the first phase's pinned production media in the local lab."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import re
root = Path(__file__).resolve().parents[2]
packages = root / 'art-reference/espacio-094/R03'
target = root / 'lab/espacio/media'
rules = {
    'ESP02-R03': r'assets/(?:landing|crystal|factory|citadel|throne)/atlas\.(?:json|png)|environment/(?:landing|crystal|factory|citadel|throne)/margin-[0-2]\.png|environment-placements\.json',
    'ESP03-R03': r'assets/[a-z0-9-]+/(?:atlas\.(?:json|png)|clips\.json)',
    'ESP04-R03': r'effects/[a-z0-9-]+/atlas\.(?:json|png)|portal/(?:energy|frame)\.png',
    'ESP05': r'(?:music/planet-[a-z0-9-]+|ambience/planet-ambience-[a-z]+|sfx/planet-[a-z0-9-]+-(?:warning|impact))\.ogg',
}
hashes = dict(reversed(line.split()) for line in (packages/'Wildverse-v0.9.4-R03-SHA256.txt').read_text().splitlines() if line.strip())
for label, rule in rules.items():
    path = packages / f'Wildverse-v0.9.4-{label}.zip'
    if sha256(path.read_bytes()).hexdigest() != hashes[path.name]:
        raise SystemExit(f'Unexpected checksum: {path.name}')
    with ZipFile(path) as archive:
        for name in archive.namelist():
            if re.fullmatch(rule, name):
                out = target / name
                out.parent.mkdir(parents=True, exist_ok=True)
                payload = archive.read(name)
                if not out.exists() or out.read_bytes() != payload:
                    out.write_bytes(payload)
