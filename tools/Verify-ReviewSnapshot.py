"""Check the ignored connector review snapshot against the recorded Git blob IDs."""
import hashlib
import json
from pathlib import Path

project = Path(__file__).resolve().parent.parent
manifest_path = project / '.local/review-manifest.json'
if not manifest_path.is_file():
    raise SystemExit('Local connector snapshot is absent; use the pinned Git checkout instead.')
manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
root = (project / '.local/mechanica-review').resolve()
pin = json.loads((project / 'upstream/mechanica.lock.json').read_text(encoding='utf-8'))
if manifest['commit'] != pin['commit'] or manifest['upstreamUrl'] != pin['repository']:
    raise SystemExit('Snapshot provenance differs from the upstream pin.')
errors = []
for entry in manifest['files']:
    path = (root / entry['path']).resolve()
    if not path.is_relative_to(root):
        raise SystemExit('Invalid path in review manifest.')
    if not path.is_file():
        errors.append(entry['path'] + ': missing')
        continue
    data = path.read_bytes()
    digest = hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()
    if digest != entry['sha'] or len(data) != entry['size']:
        errors.append(entry['path'] + ': bytes differ')
if errors:
    raise SystemExit('\n'.join(errors))
print(f"Verified {len(manifest['files'])} source files at {manifest['commit']}; docs/assets omitted. Not a Git checkout.")
