// TOMBSTONE: AMERICANA - 0.72: season-only fish. The rivers keep their own calendar: alewives crowd up the Hudson in
// spring and white bass run up the creeks of Illinois; gar lie in the warm bayous all summer and freshwater drum grunt
// under the Red River boats; bull red drum gather at the sea island inlets in autumn, eels slip down to the sea on dark
// nights and whitefish spawn in the Carson; in winter the burbot spawn under the Minnesota ice, tomcod come up the
// Hudson with the frost and speckled trout crowd into the deep tidal creeks. Each joins the catch table of its waters
// only in its season (D.addSeasonFish in shared/seasons.js does the work; this file is only the list). Two fish of the
// weird country bite only in one kind of weather: a flathead that comes up in a thunderstorm and a pickerel that
// carries its own light through the fog.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { D } = S;
if (!D.addSeasonFish) return;

// { id, n, lb: [lo, hi] pounds, v (value, like the fish in shared/fishing.js), season, maps (D.WATERS keys),
//   w (weight in that water's catch table), weather (optional: bites only in that weather), d }
const SEASON_FISH = [
  // ---------------- spring ----------------
  { id: 'alewife', n: 'Alewife', lb: [0.2, 0.6], v: 2, season: 'spring', maps: ['hudson', 'nyc', 'washington', 'richmond'], w: 2,
    d: 'When the shadbush blooms the alewives come up the Hudson by the million, so thick in the creek mouths you could scoop them with a hat. Farmers salt them by the barrel and plow the rest into the cornfields.' },
  { id: 'whitebass', n: 'White Bass', lb: [0.5, 4], v: 4, season: 'spring', maps: ['prairie', 'littleegypt', 'delta', 'minneapolis'], w: 2,
    d: 'Silver with dark stripes, they run up the creeks in schools when the redbuds flower. While the run is on, half the county fishes and the other half fries.' },
  { id: 'razorback', n: 'Razorback Sucker', lb: [2, 12], v: 6, season: ['winter', 'spring'], maps: ['phoenix'], w: 1.5,
    d: 'A humpbacked sucker of the Salt and the Gila that gathers on the gravel bars to spawn when the snowmelt comes down. The settlers call it buffalo fish and sell it by the wagonload in town.' },
  // ---------------- summer ----------------
  { id: 'spottedgar', n: 'Spotted Gar', lb: [1, 9], v: 4, season: 'summer', maps: ['bayou', 'atchafalaya', 'nola', 'delta'], w: 2,
    d: 'In the heat of summer it lies still as a stick in the warm shallows and rises to gulp air when the water runs short of it. Its scales are so hard they were once used for arrowheads.' },
  { id: 'fwdrum', n: 'Freshwater Drum', lb: [1, 20], v: 4, season: 'summer', maps: ['redriver', 'prairie', 'chicago', 'minneapolis', 'littleegypt'], w: 2,
    d: 'All summer the males grunt and rumble to each other in the deep water, loud enough that the deckhands on the steamboats hear it through the hull. Its ear-stones are carried for luck.' },
  { id: 'bluefish', n: 'Bluefish', lb: [2, 15], v: 7, season: 'summer', maps: ['nyc'], w: 2,
    d: 'The bluefish come into the harbor with the summer and tear through the bait like wolves through sheep. Mind your fingers. Its teeth are not for show.' },
  // ---------------- autumn ----------------
  { id: 'bullred', n: 'Bull Red Drum', lb: [25, 60], v: 12, season: 'autumn', maps: ['seaislands', 'savannah', 'altamaha', 'nola'], w: 1,
    d: 'When the marsh grass goes gold the big old red drum gather at the inlets to spawn, copper backs showing in the breakers. One will pull a skiff half across the sound.' },
  { id: 'silvereel', n: 'Silver Eel', lb: [2, 8], v: 7, season: 'autumn', maps: ['hudson', 'pines', 'nyc', 'washington', 'richmond'], w: 2,
    d: 'On dark, rainy autumn nights the eels turn silver, grow big eyes and slip down every river to the sea. Nobody has ever seen where they go. Smoked, they sell for a dollar a pound in the city.' },
  { id: 'mtwhitefish', n: 'Mountain Whitefish', lb: [0.5, 4], v: 5, season: 'autumn', maps: ['comstock'], w: 2,
    d: 'When the aspens turn, the whitefish crowd into the Carson riffles to spawn. The Dayton millmen take them on a grasshopper and call them silver trout, though they are no trout at all.' },
  // ---------------- winter ----------------
  { id: 'burbot', n: 'Burbot', lb: [1, 12], v: 7, season: 'winter', maps: ['minnesota', 'minneapolis', 'redriver', 'boundary', 'lakeshore', 'chicago'], w: 2,
    d: 'The only cod that lives in fresh water, and it spawns in a writhing ball under the ice in the dead of winter. The lumber camps call it eelpout and won\'t touch it. Their loss. It eats like lobster.' },
  { id: 'tomcod', n: 'Atlantic Tomcod', lb: [0.1, 0.7], v: 3, season: 'winter', maps: ['hudson', 'nyc'], w: 2,
    d: 'The river men call it frostfish, because it comes up the Hudson to spawn when the ice starts to form. Fried crisp, a dozen make a winter breakfast.' },
  { id: 'specktrout', n: 'Speckled Trout', lb: [1, 9], v: 6, season: 'winter', maps: ['nola', 'seaislands', 'savannah', 'altamaha'], w: 2,
    d: 'When the cold fronts come through, the speckled trout leave the open sound and pack into the deep holes of the tidal creeks. It is no trout either, but nobody on the coast will hear otherwise.' },
  // ---------------- the weird country ----------------
  { id: 'stormflathead', n: 'Thunderhead Flathead', lb: [20, 80], v: 16, season: 'summer', maps: ['prairie', 'delta', 'littleegypt', 'bayou', 'atchafalaya'], weather: 'storm', w: 1.5,
    d: 'Old river men swear a flathead feeds hardest when a storm is coming. This one only comes up when the lightning walks on the water, and its whiskers hum like a telegraph wire.' },
  { id: 'foglightpickerel', n: 'Foglight Pickerel', lb: [2, 8], v: 12, season: ['winter', 'spring'], maps: ['okefenokee', 'altamaha'], weather: 'fog', w: 1.5,
    d: 'It bites only when the fog lies on the blackwater, and it carries a faint green light behind each eye to find its way. The swamp folk at Hag\'s Landing hang one over the door to keep the fog out of the house.' },
];

for (const f of SEASON_FISH) {
  const maps = D.WATERS ? f.maps.filter(m => D.WATERS[m]) : f.maps;
  if (!maps.length) continue;
  D.addSeasonFish(Object.assign({}, f, { maps }));
}

if (typeof module !== 'undefined' && module.exports) module.exports = { SEASON_FISH };
})(typeof window !== 'undefined' ? window : globalThis);
