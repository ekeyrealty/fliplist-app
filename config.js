// Public settings for the FlipList website. The publishable key is meant to be public:
// the database only shows leads to signed-in members (row-level security).
window.FLIPLIST_CONFIG = {
  supabaseUrl: 'https://jlpebcuzzqlisgmzcjyf.supabase.co',
  supabaseKey: 'sb_publishable_1_tKtmHUxQzKOhV0fTJexA_wqw_-RTF',
  // Google Street View photo on each lead card. Paste a Google Maps "browser" key here. It is public by design, so in
  // Google Cloud restrict it to the website ekeyrealty.github.io/* and to the Street View Static API only, and set a daily cap.
  // Leave it empty to turn street photos off.
  streetViewKey: 'AIzaSyATiRaE_rf0fre83fBLqF3Je30ilwg7dVM',
  // Flippy's "Talk to a person": the support phone number shown as a tap-to-call button, and the hours shown under it.
  // Leave empty until there's a number; Flippy then offers a call-back form only.
  supportPhone: '',
  supportHours: '',
  // Daily alerts on the Alerts page. Turn each on only when it really sends (see sync/send_alerts.py in the fliplist repo):
  // while emailAlerts is false, only staff see the settings, and texts are never offered while textAlerts is false.
  emailAlerts: false,
  textAlerts: false,
  // Optional: a key with the Maps Embed API turned on, for the map on each lead's page. Empty uses Google's plain embedded map.
  googleEmbedKey: '',
  tiles: {
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=cb1_5kkp_1_172ad3e9e9bc5f12e6fddc22',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>',
    subdomains: 'abcd'
  }
};
