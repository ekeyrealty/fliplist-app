# DealandFlip website

(The site was called FlipList until Dec 29, 2026. The repositories, the web address, `FLIPLIST_CONFIG` and the saved-settings keys in the browser keep the old name so links and saved work do not break.)

The member website for DealandFlip: sign in, see this week's pre-foreclosure leads, call owners, and share call notes with your team.

- **Hosting:** GitHub Pages serves these files as they are. There is no build step.
- **Data:** leads, phones and call notes live in the DealandFlip Supabase database. Only signed-in members with an active subscription (or DealandFlip staff) can read them. This repo holds no lead data and no secret keys. The key in `config.js` is the public "publishable" key.
- **Sign-in:** email sign-in link (Supabase Auth). The site's address must be listed in Supabase under Authentication > URL Configuration.
- **Map:** street map tiles from CARTO, using OpenStreetMap data. Each lead also links to Google Maps, Street View and Google turn-by-turn directions.

- **Photos that update on their own:**
  - *Lead cards:* each lead shows Google's Street View photo of its address, loaded live from Google (Google's terms don't allow saving copies). Turn it on by putting a Google Maps browser key in `config.js` (`streetViewKey`), restricted to `ekeyrealty.github.io/*` and the Street View Static API, with a daily cap. Where Google has no street photo, the card says "No photo of this house yet". Photos from the MLS or added by hand come first.
  - *Page banners:* `.github/workflows/banner-photos.yml` picks new Unsplash photos every Monday into `data/banner-photos.json` (needs the repo secret `UNSPLASH_ACCESS_KEY`). Photos load from Unsplash, change daily per page, and credit the photographer. Until the secret exists, the built-in photos stay.

- **Flippy (built-in AI assistant and 24/7 support):** `assets/js/flippy.js` and `assets/css/flippy.css` add an "Ask Flippy" button to every page. Answers come from the `flippy` Supabase Edge Function in the private `fliplist` repo, which holds the AI key and looks up leads with the person's own login. The AI writes its answers as Markdown; `md()` in `flippy.js` turns every format (tables, lists, checklists, headings, quotes, links) into tidy HTML, and a table too wide for the chat window becomes one card per row. "Talk to a person" saves a request that staff see on the Team page. Put the support phone number and hours in `config.js` (`supportPhone`, `supportHours`) to show a tap-to-call button.

- **Visit counting:** `assets/js/visits.js` runs on every page and counts only on the live addresses. It keeps a random number in the browser, and saves no IP address or location.

Files:

- `index.html` holds the screens and styles.
- `app.js` is the app itself.
- `boot.js` handles sign-in, loads the data, and syncs team notes.
- `config.js` holds the database address, the public key and the map tiles.

The weekly lead feed lives in the private `fliplist` repo.
