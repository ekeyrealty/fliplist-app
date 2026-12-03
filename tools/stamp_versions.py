"""Stamp script URLs in index.html with a short hash of each file, so a browser loads the new file after every update
instead of a cached old one. Run from the repo root after changing app.js, boot.js or config.js."""
import hashlib, re, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
short = lambda f: hashlib.sha256((root / f).read_bytes()).hexdigest()[:10]
html = (root / 'index.html').read_text()
for f in ('config.js', 'boot.js'):
    html, n = re.subn(rf'<script src="{re.escape(f)}(\?v=[0-9a-f]+)?">', f'<script src="{f}?v={short(f)}">', html)
    assert n == 1, f
stamp = f"<script>window.FLIPLIST_VERSION='{short('app.js')}'</script>"
html, n = re.subn(r"<script>window\.FLIPLIST_VERSION='[0-9a-f]+'</script>", stamp, html)
if n == 0:
    html = html.replace('<script src="config.js', stamp + '\n<script src="config.js', 1)
(root / 'index.html').write_text(html)
print('stamped', short('config.js'), short('boot.js'), short('app.js'))
