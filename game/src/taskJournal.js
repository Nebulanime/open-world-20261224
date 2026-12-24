// taskJournal.js — the eighteen tasks of the vale and the journal that
// tracks them: deliveries, a rescue, checkpoint races, collections,
// escorts and the great lantern-lighting. Pure logic over worldMap
// data; main.js feeds it player positions and reads completions back.
import { LANDMARKS, DISTRICTS } from './worldMap.js';

const L = (id) => LANDMARKS.find((l) => l.id === id);
const D = (id) => DISTRICTS.find((d) => d.id === id);

// kind: deliver | rescue | race | collect | escort | lanterns | visit
// target: world position the route ribbon points at. need: how many
// pickups / checkpoints / lanterns finish the task (1 = arrive).
export const TASKS = [
  { id: 'tide-charts', kind: 'deliver', title: 'Deliver the tide charts to Lighthouse of Nine Tides', from: 'Saltmarsh Town', targetName: 'Lighthouse of Nine Tides', x: L('lighthouse').x, y: L('lighthouse').y, need: 1, coins: 40, story: 'Keeper Mara needs the new tide charts before the evening fog.' },
  { id: 'bell-rope', kind: 'collect', title: 'Collect 5 bell ropes around Saltmarsh Town', from: 'Clocktower of Bells', targetName: 'Saltmarsh Town', x: D('saltmarsh').x, y: D('saltmarsh').y, need: 5, coins: 30, story: 'The festival bells need fresh rope, wound with salt thread.' },
  { id: 'lost-child', kind: 'rescue', title: 'Rescue little Wren lost in Pinewatch', from: 'Pinewatch', targetName: 'Mother Pine', x: L('watchpine').x, y: L('watchpine').y, need: 1, coins: 50, story: 'Wren followed fireflies too deep under the pines.' },
  { id: 'windmill-race', kind: 'race', title: 'Race 4 checkpoints from Windmill Row', from: 'Windmill Row', targetName: 'Windmill Row', x: L('windmills').x, y: L('windmills').y, need: 4, coins: 45, story: 'Carters race the mill road every market day. Beat the flags!' },
  { id: 'salt-sacks', kind: 'deliver', title: 'Haul salt sacks to Tidepool Port', from: 'Salt Cathedral', targetName: 'Tidepool Port', x: D('tidepool').x, y: D('tidepool').y, need: 1, coins: 35, story: 'Three sacks of cathedral salt for the fish smokers.' },
  { id: 'ember-coals', kind: 'collect', title: 'Gather 6 ember coals on the Terraces', from: 'The Great Kiln', targetName: 'Ember Terraces', x: D('ember').x, y: D('ember').y, need: 6, coins: 40, story: 'Kiln coals that stay warm all night — mind your gloves.' },
  { id: 'escort-astronomer', kind: 'escort', title: 'Escort Astronomer Ilya to the Observatory', from: 'Lantern Hollow', targetName: 'Ember Observatory', x: L('observatory').x, y: L('observatory').y, need: 1, coins: 55, story: 'Ilya carries star charts and fears the dark road.' },
  { id: 'glass-shards', kind: 'collect', title: 'Find 7 glass shards in the Glass Dunes', from: 'Caravan Rest', targetName: 'Glass Dunes', x: D('glass').x, y: D('glass').y, need: 7, coins: 45, story: 'Storm glass, polished by a hundred years of wind.' },
  { id: 'light-lanterns', kind: 'lanterns', title: 'Light the 12 lanterns of Lantern Hollow', from: 'Lantern Tree', targetName: 'Lantern Hollow', x: D('lantern').x, y: D('lantern').y, need: 12, coins: 60, story: 'Every lantern lit means the festival can begin.' },
  { id: 'falls-herbs', kind: 'collect', title: 'Pick 5 mist herbs at Whisper Falls', from: 'Whisper Falls', targetName: 'Whisper Falls', x: L('falls').x, y: L('falls').y, need: 5, coins: 35, story: 'Mist herbs only grow where the falls breathe.' },
  { id: 'port-race', kind: 'race', title: 'Race 5 checkpoints across Port Bridge', from: 'Tidepool Port', targetName: 'Sunken Arch', x: L('arch').x, y: L('arch').y, need: 5, coins: 50, story: 'Sailors bet on cart races over the bridge at low tide.' },
  { id: 'cathedral-candles', kind: 'deliver', title: 'Carry candles to the Salt Cathedral', from: 'Lantern Hollow', targetName: 'Salt Cathedral', x: L('cathedral').x, y: L('cathedral').y, need: 1, coins: 30, story: 'Beeswax candles from the hollow, still warm.' },
  { id: 'stranded-caravan', kind: 'rescue', title: 'Rescue the stranded caravan at Glass Spire', from: 'Glass Dunes', targetName: 'Glass Spire', x: L('glassspire').x, y: L('glassspire').y, need: 1, coins: 55, story: 'A wheel snapped in soft sand under the spire.' },
  { id: 'kiln-clay', kind: 'deliver', title: 'Deliver river clay to the Great Kiln', from: 'Tidepool Port', targetName: 'The Great Kiln', x: L('kiln').x, y: L('kiln').y, need: 1, coins: 40, story: 'Blue river clay makes the strongest festival pots.' },
  { id: 'pine-cones', kind: 'collect', title: 'Collect 8 giant pine cones in Pinewatch', from: 'Mother Pine', targetName: 'Pinewatch', x: D('pinewatch').x, y: D('pinewatch').y, need: 8, coins: 30, story: 'Mother Pine drops cones big as kettles each autumn.' },
  { id: 'escort-keeper', kind: 'escort', title: 'Escort Keeper Mara to the Clocktower', from: 'Lighthouse of Nine Tides', targetName: 'Clocktower of Bells', x: L('clocktower').x, y: L('clocktower').y, need: 1, coins: 55, story: 'Mara rings the festival bell herself, every year.' },
  { id: 'arch-pearls', kind: 'collect', title: 'Dive for 4 tide pearls at the Sunken Arch', from: 'Sunken Arch', targetName: 'Sunken Arch', x: L('arch').x, y: L('arch').y, need: 4, coins: 45, story: 'Pearls gather where the old road drowned.' },
  { id: 'festival-bread', kind: 'deliver', title: 'Bring festival bread to the Lantern Tree', from: 'Saltmarsh Town', targetName: 'Lantern Tree', x: L('lanterntree').x, y: L('lanterntree').y, need: 1, coins: 50, story: 'The last loaf, salted and braided, for the festival table.' },
];

export function createJournal() {
  return {
    activeIndex: 0,
    done: TASKS.map(() => false),
    progress: TASKS.map(() => 0),
    coins: 25,
    festivalSeen: false,
  };
}
export function activeTask(journal) {
  const chosen = journal.activeIndex;
  const i = (chosen >= 0 && chosen < TASKS.length && !journal.done[chosen])
    ? chosen : journal.done.findIndex((d) => !d);
  return i < 0 ? null : { ...TASKS[i], index: i, progress: journal.progress[i] };
}
export function doneCount(journal) { return journal.done.filter(Boolean).length; }
export function allTasksDone(journal) { return doneCount(journal) === TASKS.length; }

// Advance the active task by one pickup/checkpoint/lantern, or finish
// an arrive-task. Returns an event describing what happened so main.js
// can play sounds, award coins and show the banner.
export function advanceTask(journal, amount = 1) {
  const task = activeTask(journal);
  if (!task) return { type: 'none' };
  journal.progress[task.index] = Math.min(task.need, journal.progress[task.index] + amount);
  if (journal.progress[task.index] >= task.need) {
    journal.done[task.index] = true;
    journal.coins += task.coins;
    return { type: 'complete', task, coins: task.coins, festival: allTasksDone(journal) };
  }
  return { type: 'progress', task, progress: journal.progress[task.index] };
}
export function setActiveTask(journal, index) {
  if (index < 0 || index >= TASKS.length || journal.done[index]) return false;
  // Journal selection reorders attention only: move the chosen task's
  // progress slot to the front by swapping done/progress bookkeeping
  // is confusing, so instead we rotate a pointer list.
  journal.activeIndex = index;
  return true;
}
export function taskSummary(journal) {
  return TASKS.map((t, i) => ({
    title: t.title, kind: t.kind, coins: t.coins,
    done: journal.done[i], progress: journal.progress[i], need: t.need,
  }));
}
