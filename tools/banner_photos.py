"""Pick this week's banner photos from Unsplash and write data/banner-photos.json.

Runs weekly from .github/workflows/banner-photos.yml with the UNSPLASH_ACCESS_KEY secret. Follows the Unsplash API rules:
photos are hotlinked from images.unsplash.com (never copied into this repo), each chosen photo's download is reported to
Unsplash, and the website credits and links every photographer. Only free Unsplash License photos are used (no Unsplash+).
"""
import datetime, json, os, pathlib, random, sys, time, urllib.parse, urllib.request

KEY = os.environ.get('UNSPLASH_ACCESS_KEY', '').strip().strip('"\'')
OUT = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'banner-photos.json'
# Southern homes and neighborhoods that suit a realty site. Banners only: lead cards never show stock houses.
QUERIES = ['southern house porch', 'brick house exterior', 'suburban neighborhood street', 'craftsman house exterior',
           'front door keys house', 'aerial view neighborhood houses']
HOW_MANY = 14


def get(url):
    req = urllib.request.Request(url, headers={'Authorization': f'Client-ID {KEY}', 'Accept-Version': 'v1'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def main():
    if not KEY:
        print('::notice::UNSPLASH_ACCESS_KEY is not set yet, so banner photos were not refreshed.')
        return
    pool = {}
    for q in QUERIES:
        qs = urllib.parse.urlencode({'query': q, 'orientation': 'landscape', 'content_filter': 'high', 'per_page': 30})
        for p in get(f'https://api.unsplash.com/search/photos?{qs}').get('results', []):
            if p.get('premium') or p.get('plus') or p.get('width', 0) < 2400:
                continue
            pool[p['id']] = p
        time.sleep(1)
    if len(pool) < HOW_MANY:
        sys.exit(f'Only {len(pool)} usable photos came back from Unsplash; keeping the current file.')
    week = datetime.date.today().isocalendar()
    picks = random.Random(f'{week[0]}-{week[1]}').sample(sorted(pool), HOW_MANY)
    photos = []
    for pid in picks:
        p = pool[pid]
        get(p['links']['download_location'])  # Unsplash asks apps to report each photo they choose to use
        time.sleep(1)
        photos.append({
            'id': pid,
            'src': p['urls']['raw'] + '&w=1800&q=75&fit=crop&auto=format',
            'alt': p.get('alt_description') or '',
            'name': p['user']['name'],
            'user': p['user']['links']['html'],
            'page': p['links']['html'],
        })
    OUT.write_text(json.dumps({'updated': datetime.date.today().isoformat(), 'source': 'Unsplash', 'photos': photos}, indent=1, ensure_ascii=False) + '\n')
    print(f'Wrote {len(photos)} photos to {OUT.name}')


if __name__ == '__main__':
    main()
