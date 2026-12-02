# FlipList website

The member website for FlipList: sign in, see this week's pre-foreclosure leads, call owners, and share call notes with your team.

- **Hosting:** GitHub Pages serves these files as they are. There is no build step.
- **Data:** leads, phones and call notes live in the FlipList Supabase database. Only signed-in members with an active subscription (or FlipList staff) can read them. This repo holds no lead data and no secret keys. The key in `config.js` is the public "publishable" key.
- **Sign-in:** email sign-in link (Supabase Auth). The site's address must be listed in Supabase under Authentication > URL Configuration.
- **Map:** street map tiles from CARTO, using OpenStreetMap data. Each lead also links to Google Maps, Street View and Google turn-by-turn directions.

Files:

- `index.html` holds the screens and styles.
- `app.js` is the app itself.
- `boot.js` handles sign-in, loads the data, and syncs team notes.
- `config.js` holds the database address, the public key and the map tiles.

The weekly lead feed lives in the private `fliplist` repo.
