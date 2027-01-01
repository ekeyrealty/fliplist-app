"""Stamp script URLs in index.html with a short hash of each file, so a browser loads the new file after every update
instead of a cached old one. Run from the repo root after changing app.js, boot.js, config.js or the Flippy files."""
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

# Flippy (the built-in assistant) loads on every page: stamp its script and style the same way.
for page in ('index.html', 'about.html', 'learn.html', 'how-to.html', 'pricing.html'):
    t = (root / page).read_text()
    for f in ('assets/js/flippy.js', 'assets/js/flippy-staff.js', 'assets/css/flippy.css', 'assets/js/visits.js'):
        t = re.sub(rf'{re.escape(f)}\?v=[0-9a-z]+', f'{f}?v={short(f)}', t)
    (root / page).write_text(t)
print('stamped flippy', short('assets/js/flippy.js'), short('assets/css/flippy.css'))

# The pricing page and the "Pricing" link on the public pages.
for page in ('about.html', 'learn.html', 'how-to.html', 'pricing.html'):
    t = (root / page).read_text()
    for f in ('config.js', 'assets/js/pricing.js', 'assets/js/pricing-link.js'):
        t = re.sub(rf'src="{re.escape(f)}(\?v=[0-9a-f]+)?"', f'src="{f}?v={short(f)}"', t)
    (root / page).write_text(t)
print('stamped pricing', short('assets/js/pricing.js'), short('assets/js/pricing-link.js'))
