// Public settings for the FlipList website. The publishable key is meant to be public:
// the database only shows leads to signed-in members (row-level security).
window.FLIPLIST_CONFIG = {
  supabaseUrl: 'https://jlpebcuzzqlisgmzcjyf.supabase.co',
  supabaseKey: 'sb_publishable_1_tKtmHUxQzKOhV0fTJexA_wqw_-RTF',
  tiles: {
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=cb1_5kkp_1_172ad3e9e9bc5f12e6fddc22',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>',
    subdomains: 'abcd'
  }
};
