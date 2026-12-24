// landmarkLore.js — what the vale says about itself: one lore card per
// landmark, the villagers' spoken lines, and district greetings. The
// journal, dialog box and map all read their words from here.
export const LANDMARK_LORE = {
  clocktower: 'Nine bells, one for each tide. The smallest rings only at festival.',
  cathedral: 'Built of salt blocks that weep on humid mornings and heal by noon.',
  windmills: 'Five mills grind salt, grain, and gossip — in that order.',
  arch: 'The old coast road drowned here a century ago. Pearls remember it.',
  lighthouse: 'Keeper Mara counts nine tides where charts say two. She is right.',
  kiln: 'The Great Kiln has not cooled in forty years. Potters sleep beside it.',
  observatory: 'Astronomer Ilya charts stars the dunes reflect back at night.',
  watchpine: 'Mother Pine is older than the town. Pinewatch swears by her shade.',
  falls: 'Whisper Falls repeats the last thing said to it, softer.',
  glassspire: 'Lightning fused a dune into a spire. It hums before storms.',
  caravan: 'Caravan Rest: tea, shade, and news from beyond the glass.',
  lanterntree: 'Every family hangs one lantern. The tree carries the whole vale.',
};
export const VILLAGER_LINES = [
  'Wind-cart handles best with the sail half open, friend.',
  'Follow the golden ribbon — the roads know the way.',
  'Mara at the lighthouse counts tides nobody else can see.',
  'Press M and the whole vale unrolls like a chart.',
  'Lantern Hollow at night? Nothing else like it.',
  'Salt in your boots means a good day in Saltmarsh.',
  'The kiln coals stay warm till dawn. Mind your gloves!',
  'Wren chases fireflies again. Someone should fetch her.',
  'Glass shards sing when the dune wind rises.',
  'Festival bread, braided and salted — worth every step.',
  'Bridges are for crossing, the river is for looking.',
  'Mother Pine dropped a cone big as a kettle yesterday.',
];
export const DISTRICT_GREETINGS = {
  saltmarsh: 'Saltmarsh Town — market bells and white roofs',
  pinewatch: 'Pinewatch — pine shade and watch-posts',
  ember: 'Ember Terraces — kilns glowing on the hill',
  glass: 'Glass Dunes — wind-polished sand and storm glass',
  tidepool: 'Tidepool Port — boats, gulls and tide charts',
  lantern: 'Lantern Hollow — a thousand small lights',
};
export function loreFor(landmarkId) {
  return LANDMARK_LORE[landmarkId] || 'A named place in the vale.';
}
