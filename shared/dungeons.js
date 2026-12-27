// SUNDOWN REACH - 0.53: the capital dungeons. Each capital outside the Reach now has a dungeon for a posse of four at
// levels 12 and 13, with three bosses apiece, every one with its own fight:
//   New York:     the Octagon of Blackwell's Island (the asylum on the East River)
//   New Orleans:  the Calaboose of the Cabildo (the old Spanish jail behind the Cathedral, its lower cells flooded)
//   Chicago:      the Killing Floor of the Union Stock Yards
//   Minneapolis:  the Washburn A Mill, under St. Anthony Falls (eight years before the dust blew it apart in 1878)
//   Savannah:     the casemates of Fort Pulaski on Cockspur Island
// Every boss has its own mechanics (telegraphed blasts, adds, burns, enrage), named loot for every Calling, a kill quest
// from the keeper at the door, and the deeds. Bosses that are animals are drawn with the Blender creatures.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const C = isNode ? require('./content.js') : root.WWC;
const { World, D, W } = S;

// ---------------- the floor plan: an entry stair, three halls, three boss rooms ----------------
// mirror flips east and west so no two dungeons walk the same way
function plan(mx) {
  const R = (x0, z0, x1, z1) => mx > 0 ? [x0, z0, x1, z1] : [-x1, z0, -x0, z1];
  return [R(-12, -10, 12, 14), R(-4, -42, 4, -8), R(-30, -84, 30, -38), R(26, -68, 70, -56), R(66, -116, 122, -40), R(90, -156, 100, -112), R(58, -214, 132, -152)];
}
const P = (mx, x, z) => [x * mx, z];

// [id, name, capital, door, mirror, theme, keeper, keeper title, keeper colour, blurb, trash [[mob, room, x, z]...], bosses, mobs, quest text, quest done]
const DUN = [
  { id: 'octagon', hello: "The night ferry to Blackwell's Island leaves from this landing. I nursed in the Octagon for nine years. I will not go back over, but you can.", n: 'The Octagon of Blackwell\'s Island', zone: 'nyc', door: { x: 36, z: -101 }, mx: 1, theme: 'asylum',
    keeper: ['oct_keeper', 'Nurse Adelaide Burke', 'Ferry to Blackwell\'s Island', 0x2a2a3a, 'f'], state: 'New York', lon: -73.95, lat: 40.76,
    blurb: 'The lunatic asylum on Blackwell\'s Island in the East River. Three bosses: Head Attendant Cudahy, the Matron of the Smallpox Hospital and the Rat Mother.',
    mobs: {
      oct_inmate: { n: 'Raving Inmate', kind: 'undead', model: 'human', col: 0xd8d4c8, hat: null, hunch: true, elite: true, speed: 1.05, atk: 2.2 },
      oct_attendant: { n: 'Asylum Attendant', kind: 'human', model: 'human', col: 0xe8e4d8, hat: 0x2a2a2a, elite: true, speed: 1.0, atk: 2.3 },
      oct_rat: { n: 'Octagon Rat', kind: 'beast', model: 'coyote', beast: 'rat', beastLen: 1.2, col: 0x4a443c, elite: true, speed: 1.15, atk: 2.0 },
      oct_pox: { n: 'Pox Shade', kind: 'undead', model: 'wraith', col: 0xc8c0a0, speed: 0.9, atk: 2.4, add: 1, school: 'shadow' },
      oct_ratling: { n: 'Ratling', kind: 'beast', model: 'coyote', beast: 'rat', beastLen: 0.7, col: 0x3a342e, speed: 1.2, atk: 1.6, add: 1 },
      oct_cudahy: { n: 'Head Attendant Bryce Cudahy', boss: 1, kind: 'human', model: 'human', col: 0xe8e4d8, hat: 0x1a1a1a, kerchief: 0x6a2a2a, scale: 1.8, hpMul: 14,
        mech: { blast: [8, 5, 0.32, 'Hold still. This will only take a moment.'], adds: [['oct_inmate', 3, 0.5, 'Open the ward! Let them have some air!']], enrage: 0.25 } },
      oct_matron: { n: 'The Matron of the Smallpox Hospital', boss: 1, kind: 'undead', model: 'wraith', col: 0xc8c4b0, glow: 0xd0d8a0, scale: 2.0, hpMul: 14, ranged: 20, school: 'shadow',
        mech: { burn: [12, 8, 'Variola', 'Rest now. The fever will take care of everything.'], adds: [['oct_pox', 2, 0.66, 'More patients for the ward.'], ['oct_pox', 3, 0.33, 'Nobody leaves quarantine.']], enrage: 0.2 } },
      oct_ratmother: { n: 'The Rat Mother of the Octagon', boss: 1, kind: 'beast', model: 'coyote', beast: 'rat', beastLen: 6, col: 0x2a2420, scale: 3.0, hpMul: 18,
        mech: { blast: [7, 6, 0.3, '*The Rat Mother rears and slams down.*'], swarm: [10, 'oct_ratling', 3, '*The walls of the Octagon boil with rats.*'], enrage: 0.25 } },
    },
    trash: [['oct_inmate', -1.5, -22], ['oct_attendant', 1.5, -34], ['oct_inmate', -16, -56], ['oct_inmate', -10, -60], ['oct_attendant', 16, -58], ['oct_rat', 48, -62],
      ['oct_pox', 80, -60], ['oct_pox', 84, -66], ['oct_attendant', 108, -60], ['oct_inmate', 104, -70], ['oct_rat', 95, -130],
      ['oct_rat', 76, -168], ['oct_rat', 82, -172], ['oct_rat', 112, -168], ['oct_rat', 118, -172], ['oct_attendant', 70, -190], ['oct_attendant', 120, -190]],
    bosses: [['oct_cudahy', 0, -76], ['oct_matron', 94, -104], ['oct_ratmother', 95, -200]],
    loot: {
      oct_cudahy: [['Attendant\'s Restraint Gauntlets', 'hands', 'warden', 'bulwark'], ['Ward Key Ring', 'trinket1', 'drifter', 'sidewinder'], ['Asylum Orderly\'s Coat', 'chest', 'lamplighter', 'preacher'], ['Blackwell Island Pistol', 'weapon', 'gunslinger', 'rattler'], ['Straitjacket Buckles', 'wrist', 'hexer', 'prophet']],
      oct_matron: [['Matron\'s Starched Cap', 'head', 'lamplighter', 'preacher'], ['Quarantine Scalpel', 'weapon', 'drifter', 'sidewinder'], ['Fever Ward Shroud', 'back', 'hexer', 'raven'], ['Smallpox Ward Pistol', 'weapon', 'gunslinger', 'rattler'], ['Hospital Ferryman\'s Boots', 'feet', 'warden', 'buffalo']],
      oct_ratmother: [['Rat-Fur Mantle', 'shoulders', 'drifter', 'hawk'], ['Tail-Braid Necklace', 'neck', 'hexer', 'prophet'], ['Octagon Stair Rifle', 'weapon', 'gunslinger', 'sidewinder'], ['Gnawed Iron Breastplate', 'chest', 'warden', 'bulwark'], ['Ratcatcher\'s Lamp', 'weapon', 'lamplighter', 'preacher']],
    },
    quest: ['The Octagon', 'The asylum on Blackwell\'s Island used to send its reports every week. The last three came back unsigned, in handwriting nobody on the staff will own. The night ferry still goes over. Head Attendant Cudahy runs the wards now, the old smallpox hospital has lit its windows again, and the inmates say something in the Octagon\'s cellar has babies every night. Go over with a posse and put an end to all three.',
      'The night ferry came back with the lamps lit and the wards quiet. I will write the report myself, and I will sign it.'] },
  { id: 'calaboose', hello: 'Behind that gate is the old Spanish jail. The watch will not walk past it after dark any more, and I do not blame them.', n: 'The Calaboose of the Cabildo', zone: 'nola', door: { x: -110, z: 89 }, mx: -1, theme: 'calaboose',
    keeper: ['cal_keeper', 'Officer Achille Duplantier', 'Calaboose Gate', 0x2a3a5a], state: 'Louisiana', lon: -90.064, lat: 29.958,
    blurb: 'The old Spanish jail behind the Cabildo in New Orleans, its lower cells under the river. Three bosses: the Keeper, Dead Man\'s Ned and Old Mortimer.',
    mobs: {
      cal_prisoner: { n: 'Chained Prisoner', kind: 'undead', model: 'human', col: 0x6a5a48, hunch: true, elite: true, speed: 1.0, atk: 2.2 },
      cal_guard: { n: 'Spanish Guard of the Calaboose', kind: 'undead', model: 'human', col: 0xc8b890, hat: 0x2a2018, kerchief: 0xa02020, elite: true, ranged: 20, speed: 1.0, atk: 2.4 },
      cal_snake: { n: 'Cell Cottonmouth', kind: 'beast', model: 'gator', beast: 'serpent', beastLen: 2.6, col: 0x2a2a24, elite: true, speed: 1.0, atk: 2.2, school: 'shadow' },
      cal_corsair: { n: 'Drowned Corsair', kind: 'undead', model: 'human', col: 0x3a4a4a, hat: 0x1a1a1a, kerchief: 0x6a2a6a, speed: 1.0, atk: 2.3, add: 1 },
      cal_gatorling: { n: 'Calaboose Gator', kind: 'beast', model: 'gator', beast: 'gator', beastLen: 2.4, col: 0x3a4a2a, speed: 1.1, atk: 1.8, add: 1 },
      cal_jailer: { n: 'Don Esteban Mirò, Keeper of the Calaboose', boss: 1, kind: 'undead', model: 'human', col: 0xc8b890, hat: 0x1a1410, kerchief: 0xa02020, scale: 1.8, hpMul: 14,
        mech: { blast: [8, 5, 0.32, 'To the stocks with you!'], stun: [11, 'Irons', 'Chain that one.'], enrage: 0.25 } },
      cal_pirate: { n: 'Dead Man\'s Ned, Baratarian Corsair', boss: 1, kind: 'undead', model: 'human', col: 0x2a3a3a, hat: 0x0a0a0a, kerchief: 0x6a2a6a, scale: 1.8, hpMul: 14, ranged: 22,
        mech: { blast: [9, 6, 0.3, 'Powder monkey! Light the fuse!'], adds: [['cal_corsair', 2, 0.66, 'All hands, boys! There\'s gold in it!'], ['cal_corsair', 3, 0.33, 'Board them!']], enrage: 0.2 } },
      cal_mortimer: { n: 'Old Mortimer of the Flooded Cells', boss: 1, kind: 'beast', model: 'gator', beast: 'gator', beastLen: 10, col: 0x2e3a24, scale: 3.2, hpMul: 18,
        mech: { blast: [7, 7, 0.32, '*Old Mortimer\'s tail sweeps the flooded cell.*'], swarm: [12, 'cal_gatorling', 2, '*Something else moves under the black water.*'], enrage: 0.25 } },
    },
    trash: [['cal_prisoner', -1.5, -22], ['cal_guard', 1.5, -34], ['cal_prisoner', -16, -56], ['cal_prisoner', -10, -60], ['cal_guard', 16, -58], ['cal_snake', 48, -62],
      ['cal_guard', 80, -60], ['cal_prisoner', 84, -66], ['cal_guard', 108, -60], ['cal_snake', 104, -70], ['cal_snake', 95, -130],
      ['cal_snake', 76, -168], ['cal_snake', 82, -172], ['cal_prisoner', 112, -168], ['cal_prisoner', 118, -172], ['cal_guard', 70, -190], ['cal_guard', 120, -190]],
    bosses: [['cal_jailer', 0, -76], ['cal_pirate', 94, -104], ['cal_mortimer', 95, -200]],
    loot: {
      cal_jailer: [['Keeper\'s Iron Key', 'trinket1', 'lamplighter', 'preacher'], ['Calaboose Shackles', 'wrist', 'warden', 'bulwark'], ['Spanish Officer\'s Sword', 'weapon', 'drifter', 'sidewinder'], ['Cabildo Musketoon', 'weapon', 'gunslinger', 'rattler'], ['Jailer\'s Black Cloak', 'back', 'hexer', 'raven']],
      cal_pirate: [['Corsair\'s Brace of Pistols', 'weapon', 'gunslinger', 'sidewinder'], ['Barataria Sash', 'waist', 'drifter', 'hawk'], ['Drowned Doubloon', 'trinket1', 'hexer', 'prophet'], ['Boarding Axe', 'weapon', 'warden', 'buffalo'], ['Ship\'s Lantern of the Pride', 'weapon', 'lamplighter', 'preacher']],
      cal_mortimer: [['Mortimer-Hide Coat', 'chest', 'warden', 'bulwark'], ['Black Water Fetish', 'weapon', 'hexer', 'whirlwind'], ['Gator-Tooth Dagger', 'weapon', 'drifter', 'sidewinder'], ['Flooded Cell Waders', 'legs', 'gunslinger', 'rattler'], ['River Lamp', 'weapon', 'lamplighter', 'prophet']],
    },
    quest: ['The Calaboose', 'The old Spanish jail behind the Cabildo has been shut for years. Now the night watch hears the Keeper calling the roll again, a pirate who hanged in 1814 is recruiting in the cells, and the lower floor, the one under the river, has something big living in it. Take a posse through the Calaboose and close it for good.',
      'The bell in the Cabildo rang by itself at dawn, once. I think that was the old jail saying thank you.'] },
  { id: 'killingfloor', hello: 'The Yards never close, mister. But the night shift on the killing floor has not clocked out in a week, and nobody goes down to see why.', n: 'The Killing Floor of the Union Stock Yards', zone: 'chicago', door: { x: 143, z: 23 }, mx: 1, theme: 'stockyard',
    keeper: ['kf_keeper', 'Inspector Thaddeus Moran', 'Union Stock Yards Gate', 0x3a3a2a], state: 'Illinois', lon: -87.66, lat: 41.82,
    blurb: 'The packing houses of the Union Stock Yards, Chicago. Three bosses: Knocker Flynn, the Packing House Hog and Old Dutch the Rendering Man.',
    mobs: {
      kf_butcher: { n: 'Night-Shift Butcher', kind: 'human', model: 'human', col: 0xd8d0c0, hat: 0x3a2a22, kerchief: 0x8a1a1a, elite: true, speed: 1.0, atk: 2.4 },
      kf_hog: { n: 'Stockyard Hog', kind: 'beast', model: 'coyote', beast: 'boar', beastLen: 1.7, col: 0x8a7a70, elite: true, speed: 1.05, atk: 2.2 },
      kf_rat: { n: 'Packing House Rat', kind: 'beast', model: 'coyote', beast: 'rat', beastLen: 1.1, col: 0x5a4a40, elite: true, speed: 1.15, atk: 2.0 },
      kf_piglet: { n: 'Runaway Shoat', kind: 'beast', model: 'coyote', beast: 'boar', beastLen: 1.0, col: 0xa89080, speed: 1.2, atk: 1.6, add: 1 },
      kf_renderer: { n: 'Rendering Tank Ghoul', kind: 'undead', model: 'human', col: 0x8a7a5a, hunch: true, speed: 0.9, atk: 2.3, add: 1 },
      kf_flynn: { n: 'Knocker Sean Flynn', boss: 1, kind: 'human', model: 'human', col: 0xd8d0c0, hat: null, kerchief: 0x8a1a1a, scale: 1.9, hpMul: 14,
        mech: { blast: [7, 5, 0.34, 'One swing. That\'s all it takes, every time.'], cleave: [10, 'Knocked Senseless'], enrage: 0.25 } },
      kf_hogboss: { n: 'The Packing House Hog', boss: 1, kind: 'beast', model: 'coyote', beast: 'boar', beastLen: 7, col: 0x9a8070, scale: 3.0, hpMul: 16,
        mech: { charge: [9, 0.3, '*The Packing House Hog lowers its tusks and charges.*'], swarm: [14, 'kf_piglet', 3, '*Shoats squeal out of the pens.*'], enrage: 0.25 } },
      kf_dutch: { n: 'Old Dutch, the Rendering Man', boss: 1, kind: 'undead', model: 'human', col: 0x6a5a3a, hat: 0x2a2018, hunch: true, scale: 2.0, hpMul: 16, school: 'shadow',
        mech: { burn: [12, 7, 'Scalding Steam', 'Into the tank. Everything goes in the tank.'], adds: [['kf_renderer', 2, 0.66, 'Up out of the vats, boys.'], ['kf_renderer', 3, 0.33, 'Up! Up! There\'s more to render!']], blast: [10, 6, 0.28, 'The boiler\'s going!'], enrage: 0.2 } },
    },
    trash: [['kf_butcher', -1.5, -22], ['kf_rat', 1.5, -34], ['kf_butcher', -16, -56], ['kf_hog', -10, -60], ['kf_hog', 16, -58], ['kf_rat', 48, -62],
      ['kf_hog', 80, -60], ['kf_hog', 84, -66], ['kf_butcher', 108, -60], ['kf_butcher', 104, -70], ['kf_rat', 95, -130],
      ['kf_butcher', 76, -168], ['kf_rat', 82, -172], ['kf_butcher', 112, -168], ['kf_rat', 118, -172], ['kf_hog', 70, -190], ['kf_hog', 120, -190]],
    bosses: [['kf_flynn', 0, -76], ['kf_hogboss', 94, -104], ['kf_dutch', 95, -200]],
    loot: {
      kf_flynn: [['Knocker\'s Sledge', 'weapon', 'warden', 'buffalo'], ['Blood-Stiff Apron', 'chest', 'drifter', 'sidewinder'], ['Stunning Hammer Charm', 'trinket1', 'hexer', 'prophet'], ['Stockman\'s Rifle', 'weapon', 'gunslinger', 'rattler'], ['Packinghouse Saint Medal', 'neck', 'lamplighter', 'preacher']],
      kf_hogboss: [['Hog-Bristle Gloves', 'hands', 'gunslinger', 'sidewinder'], ['Tusk Charm', 'trinket1', 'hexer', 'prophet'], ['Pen-Gate Shield', 'offhand', 'warden', 'bulwark'], ['Drover\'s Boots', 'feet', 'drifter', 'hawk'], ['Gas Lamp of Packingtown', 'weapon', 'lamplighter', 'preacher']],
      kf_dutch: [['Rendering Man\'s Hook', 'weapon', 'hexer', 'whirlwind'], ['Tallow-Soaked Mantle', 'shoulders', 'lamplighter', 'prophet'], ['Boiler Plate Cuirass', 'chest', 'warden', 'bulwark'], ['Steam Whistle', 'trinket1', 'gunslinger', 'rattler'], ['Rendering Knife', 'weapon', 'drifter', 'sidewinder']],
    },
    quest: ['The Killing Floor', 'Packingtown runs all night, but lately the night shift doesn\'t clock out. Knocker Flynn still swings his hammer on the killing floor, there is a hog in the pens nobody will go near, and the men who went down to the rendering tanks came back up wrong. Take a posse through the packing house. The Yards will pay.',
      'The night shift came off the floor this morning. Some of them, anyway. The Yards will want a word with you about the hog.'] },
  { id: 'amill', hello: 'The A Mill is the biggest flour mill in the world. It is also, since Tuesday, the quietest. The door to the lower floors is there.', n: 'The Washburn A Mill', zone: 'minneapolis', door: { x: -254, z: 95 }, mx: -1, theme: 'mill',
    keeper: ['am_keeper', 'Mrs. Ingrid Sorensen', 'Washburn A Mill Office', 0x3a4a5a, 'f'], state: 'Minnesota', lon: -93.257, lat: 44.979,
    blurb: 'The Washburn A Mill and the tailrace tunnels under St. Anthony Falls. Three bosses: Millwright Lindqvist, the Tailrace Muskellunge and the Flour Dust Wraith.',
    mobs: {
      am_miller: { n: 'Dusted Miller', kind: 'undead', model: 'human', col: 0xe8e4d8, hat: 0xd8d4c8, elite: true, speed: 1.0, atk: 2.3 },
      am_rat: { n: 'Mill Rat', kind: 'beast', model: 'coyote', beast: 'rat', beastLen: 1.0, col: 0xb8b0a0, elite: true, speed: 1.15, atk: 2.0 },
      am_dustshade: { n: 'Flour Dust Shade', kind: 'undead', model: 'wraith', col: 0xf0ece4, elite: true, ranged: 18, speed: 0.95, atk: 2.4, school: 'shadow' },
      am_spark: { n: 'Mill Spark', kind: 'undead', model: 'wraith', col: 0xffd080, glow: 0xffa040, speed: 1.1, atk: 2.2, add: 1, school: 'shadow' },
      am_gear: { n: 'Runaway Gearman', kind: 'undead', model: 'human', col: 0xa0988a, hunch: true, speed: 1.0, atk: 2.2, add: 1 },
      am_lindqvist: { n: 'Millwright Gustav Lindqvist', boss: 1, kind: 'undead', model: 'human', col: 0x5a5048, hat: 0x2a2420, scale: 1.9, hpMul: 14,
        mech: { blast: [8, 5, 0.32, 'Mind the gears!'], adds: [['am_gear', 2, 0.5, 'Back to your stations! The rollers don\'t stop!']], enrage: 0.25 } },
      am_muskie: { n: 'The Tailrace Muskellunge', boss: 1, kind: 'beast', model: 'gator', beast: 'gar', beastLen: 9, col: 0x7a8060, scale: 3.0, hpMul: 16,
        mech: { charge: [9, 0.3, '*The muskellunge drives up the tailrace like a log in flood.*'], blast: [10, 6, 0.28, '*Falls water crashes down the race.*'], enrage: 0.25 } },
      am_dust: { n: 'The Flour Dust Wraith', boss: 1, kind: 'undead', model: 'wraith', col: 0xf4f0e8, glow: 0xffc070, scale: 2.4, hpMul: 18, ranged: 20, school: 'shadow',
        mech: { burn: [12, 7, 'Choking Dust', 'Breathe it in. Every mill has a heart of dust.'], blast: [9, 8, 0.36, 'One spark. That\'s all it ever takes.'], swarm: [13, 'am_spark', 2, '*Sparks drift up out of the millstones.*'], enrage: 0.2 } },
    },
    trash: [['am_miller', -1.5, -22], ['am_rat', 1.5, -34], ['am_miller', -16, -56], ['am_miller', -10, -60], ['am_rat', 16, -58], ['am_rat', 48, -62],
      ['am_dustshade', 80, -60], ['am_miller', 84, -66], ['am_dustshade', 108, -60], ['am_rat', 104, -70], ['am_rat', 95, -130],
      ['am_dustshade', 76, -168], ['am_miller', 82, -172], ['am_dustshade', 112, -168], ['am_miller', 118, -172], ['am_rat', 70, -190], ['am_rat', 120, -190]],
    bosses: [['am_lindqvist', 0, -76], ['am_muskie', 94, -104], ['am_dust', 95, -200]],
    loot: {
      am_lindqvist: [['Millwright\'s Spanner', 'weapon', 'warden', 'buffalo'], ['Bolting Cloth Wraps', 'wrist', 'hexer', 'prophet'], ['Gear-Tooth Knives', 'weapon', 'drifter', 'sidewinder'], ['Falls Engineer\'s Carbine', 'weapon', 'gunslinger', 'rattler'], ['Mill Office Lamp', 'weapon', 'lamplighter', 'preacher']],
      am_muskie: [['Muskellunge-Scale Vest', 'chest', 'gunslinger', 'sidewinder'], ['Tailrace Hook', 'trinket1', 'drifter', 'hawk'], ['Lunker\'s Jaw Fetish', 'weapon', 'hexer', 'whirlwind'], ['Wet Stone Greaves', 'legs', 'warden', 'bulwark'], ['Riverman\'s Lantern', 'weapon', 'lamplighter', 'prophet']],
      am_dust: [['Dust-White Mantle', 'shoulders', 'hexer', 'prophet'], ['Millstone Pendant', 'neck', 'warden', 'bulwark'], ['Flourdust Duster', 'chest', 'gunslinger', 'rattler'], ['Grain Elevator Boots', 'feet', 'drifter', 'sidewinder'], ['Lamp That Did Not Spark', 'weapon', 'lamplighter', 'preacher']],
    },
    quest: ['The A Mill', 'The Washburn A Mill grinds day and night, but the night crew in the lower floors stopped answering the speaking tube. Mr. Lindqvist, our millwright, went down to see to the rollers and has not come up. Something has got into the tailrace from the river, and the men swear the flour dust on the top floor moves by itself. If it catches a spark the whole mill goes. Please, take a posse and clear it.',
      'The speaking tube rang this morning and it was just the night crew asking for coffee. Mr. Lindqvist I will have to tell his wife about myself.'] },
  { id: 'pulaski', hello: "The boat to Cockspur Island goes from here. The fort's been empty since the war. Mostly empty. Bring friends.", n: 'The Casemates of Fort Pulaski', zone: 'savannah', door: { x: -149, z: 88 }, mx: 1, theme: 'fort',
    keeper: ['fp_keeper', 'Sergeant Major Lewis Coffey', 'Cockspur Island Landing', 0x2a3a6a], state: 'Georgia', lon: -80.89, lat: 32.03,
    blurb: 'The brick casemates of Fort Pulaski on Cockspur Island, at the mouth of the Savannah River. Three bosses: Colonel Bramwell, the Cockspur Diamondback and the Moat Thing.',
    mobs: {
      fp_garrison: { n: 'Garrison Dead', kind: 'undead', model: 'human', col: 0x3a4a6a, hat: 0x1a1a1a, elite: true, speed: 1.0, atk: 2.3 },
      fp_gunner: { n: 'Casemate Gunner', kind: 'undead', model: 'human', col: 0x4a4a5a, hat: 0x2a2a2a, kerchief: 0xc8a040, elite: true, ranged: 22, speed: 1.0, atk: 2.4 },
      fp_crab: { n: 'Moat Crab', kind: 'beast', model: 'spider', beast: 'crab', beastLen: 1.5, col: 0x6a5a3a, elite: true, speed: 1.0, atk: 2.1 },
      fp_powder: { n: 'Powder Monkey', kind: 'undead', model: 'human', col: 0x5a4a3a, hunch: true, speed: 1.15, atk: 2.0, add: 1 },
      fp_snakeling: { n: 'Diamondback Young', kind: 'beast', model: 'gator', beast: 'serpent', beastLen: 1.6, col: 0x7a6a48, speed: 1.1, atk: 1.8, add: 1, school: 'shadow' },
      fp_bramwell: { n: 'Colonel Ignatius Bramwell', boss: 1, kind: 'undead', model: 'human', col: 0x2a3a6a, hat: 0x0a0a0a, kerchief: 0xc8a040, scale: 1.9, hpMul: 14, ranged: 22,
        mech: { blast: [8, 7, 0.32, 'Gun crews, fire on my mark!'], adds: [['fp_powder', 3, 0.5, 'Powder! More powder to the guns!']], enrage: 0.25 } },
      fp_diamondback: { n: 'The Cockspur Diamondback', boss: 1, kind: 'beast', model: 'gator', beast: 'serpent', beastLen: 14, col: 0x8a7a50, scale: 3.0, hpMul: 16, school: 'shadow',
        mech: { burn: [11, 8, 'Rattler Venom', '*The rattle fills the casemate like hail on a tin roof.*'], swarm: [14, 'fp_snakeling', 2, '*Young diamondbacks pour out of the gun ports.*'], enrage: 0.25 } },
      fp_moatthing: { n: 'The Moat Thing', boss: 1, kind: 'beast', model: 'gator', beast: 'snapper', beastLen: 7.5, col: 0x34301e, scale: 3.2, hpMul: 18,
        mech: { blast: [7, 7, 0.34, '*The Moat Thing\'s jaws come down like a drawbridge.*'], stun: [12, 'Pulled Under', '*Something drags at your legs from the moat.*'], enrage: 0.2 } },
    },
    trash: [['fp_garrison', -1.5, -22], ['fp_gunner', 1.5, -34], ['fp_garrison', -16, -56], ['fp_garrison', -10, -60], ['fp_gunner', 16, -58], ['fp_crab', 48, -62],
      ['fp_gunner', 80, -60], ['fp_garrison', 84, -66], ['fp_gunner', 108, -60], ['fp_crab', 104, -70], ['fp_crab', 95, -130],
      ['fp_crab', 76, -168], ['fp_crab', 82, -172], ['fp_garrison', 112, -168], ['fp_garrison', 118, -172], ['fp_gunner', 70, -190], ['fp_gunner', 120, -190]],
    bosses: [['fp_bramwell', 0, -76], ['fp_diamondback', 94, -104], ['fp_moatthing', 95, -200]],
    loot: {
      fp_bramwell: [['Colonel\'s Dress Saber', 'weapon', 'drifter', 'sidewinder'], ['Parrott Gunner\'s Gloves', 'hands', 'gunslinger', 'rattler'], ['Fort Commander\'s Epaulets', 'shoulders', 'warden', 'bulwark'], ['Garrison Chaplain\'s Cross', 'neck', 'lamplighter', 'preacher'], ['Brick-Dust Fetish', 'weapon', 'hexer', 'whirlwind']],
      fp_diamondback: [['Diamondback Hatband', 'head', 'gunslinger', 'sidewinder'], ['Rattle Charm', 'trinket1', 'hexer', 'prophet'], ['Snakeskin Boots', 'feet', 'drifter', 'hawk'], ['Venom Sac Phial', 'trinket1', 'lamplighter', 'preacher'], ['Scaled Gorget', 'neck', 'warden', 'buffalo']],
      fp_moatthing: [['Moat-Shell Buckler', 'offhand', 'warden', 'bulwark'], ['Mossy Carapace Vest', 'chest', 'drifter', 'sidewinder'], ['Drawbridge Chain', 'waist', 'hexer', 'prophet'], ['Cockspur Light Lamp', 'weapon', 'lamplighter', 'prophet'], ['Moat-Water Rifle', 'weapon', 'gunslinger', 'rattler']],
    },
    quest: ['The Casemates', 'Fort Pulaski is meant to be empty: a sergeant, a lighthouse and the gulls. But the gun ports light up at night, the moat has started taking dogs, and the boatmen will not land on Cockspur after dark. The Colonel who held it in sixty-two was never found. Take a posse through the casemates and give the old fort back to the gulls.',
      'Lighthouse keeper says the fort was dark all night for the first time this year. The gulls are back on the parapet. Thank you.'] },
];

const MOBS = {};
for (const d of DUN) {
  for (const id in d.mobs) {
    const m = d.mobs[id], boss = !!m.boss;
    MOBS[id] = Object.assign({ lvl: [boss ? 13 : 12, 13], social: boss ? 0 : 14, aggro: boss ? 18 : 12, dng: true }, m);
    if (boss) { MOBS[id].elite = true; MOBS[id].boss = true; MOBS[id].named = true; }
    if (m.add) { MOBS[id].noloot = true; MOBS[id].social = 0; MOBS[id].aggro = 25; delete MOBS[id].add; }
    delete MOBS[id].mech; MOBS[id].mech = m.mech;
  }
}
Object.assign(D.MOBS, MOBS);
D.CAPITAL_DUNGEONS = DUN.map(d => d.id);
D.CAPITAL_BOSSES = {};
for (const d of DUN) {
  const rooms = plan(d.mx); W.ROOMS[d.id] = rooms;
  const spawns = d.trash.map(([ty, x, z]) => [ty, x * d.mx, z]).concat(d.bosses.map(([ty, x, z]) => [ty, x * d.mx, z]));
  W.DUN_SPAWNS = W.DUN_SPAWNS || {}; W.DUN_SPAWNS[d.id] = spawns;
  D.CAPITAL_BOSSES[d.id] = d.bosses.map(b => b[0]);
  D.DUNGEONS[d.id] = { n: d.n, map: d.id, zone: d.zone, door: d.door, start: { x: 0, z: 4 }, exit: { x: 0, z: 9 }, exitName: 'Stair Up', exitTitle: 'Back to ' + D.mapName(d.zone),
    spawns, min: 11, lo: 12, hi: 13, last: d.bosses[2][0], blurb: d.blurb, theme: d.theme };
  D.GEO[d.id] = { lon: d.lon, lat: d.lat, n: d.n, state: d.state };
  // named loot
  for (const b in d.loot) D.NAMED[b] = { q: 2, ilb: 3, drops: 1, items: d.loot[b].map(([n, s, cls, sfx]) => ({ n, s, cls, q: 2, sfx })) };
  // the keeper at the door, and the quest
  const [kid, kn, kt, kcol, ksex] = d.keeper;
  W.NPCS.push({ id: kid, n: kn, t: kt, map: d.zone, x: d.door.x + 6, z: d.door.z + 4, ry: -Math.PI / 2, col: kcol, hat: null, sex: ksex, quest: true, lvl: 25,
    hello: d.hello });
  const qid = 'dn_' + d.id;
  D.QUESTS[qid] = { n: d.quest[0], giver: kid, lvl: 12, req: [], at: { x: d.door.x, z: d.door.z, map: d.zone }, text: d.quest[1],
    obj: d.bosses.map(([b]) => ({ k: 'kill', mobs: [b], n: 1, d: MOBS[b].n })), xp: 4200, money: 1400, gear: 'chest', gq: 3, done: d.quest[2] };
  D.QUEST_ORDER.push(qid);
}
D.CAPITAL_DUNGEON_QUESTS = DUN.map(d => 'dn_' + d.id);

// ---------------- the boss fights ----------------
function say(w, e, txt) { w.ev({ e: 'say', s: e.id, n: e.name, txt, map: e.map, inst: e.inst, x: e.x, z: e.z }); }
function note(w, e, txt) { w.ev({ e: 'msg', txt, k: 'err', map: e.map, inst: e.inst }); }
function pick(w, e, r, notTank) {
  let pl = C.partyIn(w, e, r);
  if (notTank && pl.length > 1) { const tk = e.threat && [...e.threat.entries()].sort((a, b) => b[1] - a[1])[0]; if (tk) pl = pl.filter(p => p.id !== tk[0]); }
  return pl[Math.floor(w.rand() * pl.length)];
}
function adds(w, e, ty, n, rad) {
  const pl = C.partyIn(w, e);
  for (let i = 0; i < n; i++) {
    const a = i * (6.28 / n) + w.rand(); let x = e.x + Math.cos(a) * rad, z = e.z + Math.sin(a) * rad;
    if (!W.inRooms(e.map, x, z, 0.8)) { x = e.x; z = e.z; }
    const m = w.spawnMob(ty, e.map, e.inst, x, z);
    const t = pl[i % Math.max(1, pl.length)]; if (t) { m.threat.set(t.id, 5); m.inCombat = true; m.tag = e.tag; }
    m.summoner = e.id;
  }
}
function blast(w, e, x, z, r, delay, frac) {
  const map = e.map, inst = e.inst;
  w.ev({ e: 'tg', x, z, r, dur: delay, map, inst });
  C.later(w, delay, () => {
    if (!w.ents.has(e.id) || e.dead) return;
    w.ev({ e: 'boom', x, y: 0, z, r, map, inst });
    for (const o of w.ents.values()) if (o.kind === 'player' && !o.dead && o.map === map && o.inst === inst && Math.hypot(o.x - x, o.z - z) < r) w.damage(e, o, o.mhp * frac * (e.enrage ? 1.25 : 1), e.def.school || 'phys', 'blast');
  });
}
World.bossHooks.push(function (w, e, tgt, dt) {
  const M = e.def && e.def.mech; if (!M || !e.def.boss) return false;
  const hpF = e.hp / e.mhp, T = (k, first) => (e[k] = (e[k] === undefined ? first : e[k]) - dt) <= 0;
  if (M.enrage && !e.enrage && hpF < M.enrage) { e.enrage = true; note(w, e, e.name + ' becomes enraged!'); }
  if (M.blast && T('dnBlastT', 5)) {
    const [every, r, frac, line] = M.blast; e.dnBlastT = e.enrage ? every * 0.7 : every;
    const v = pick(w, e, 45); if (v) { say(w, e, line); blast(w, e, v.x, v.z, r, 2.2, frac); }
  }
  if (M.burn && T('dnBurnT', 6)) {
    const [every, v0, name, line] = M.burn; e.dnBurnT = every; say(w, e, line);
    for (const v of C.partyIn(w, e, 50)) { v.auras = v.auras.filter(a => a.id !== 'dnburn'); v.auras.push({ id: 'dnburn', name, kind: 'dot', t: 8, dur: 8, v: v0 + e.lvl, every: 2, next: 2, ab: 'dnburn', src: e.id, school: e.def.school || 'shadow' }); }
  }
  if (M.stun && T('dnStunT', 8)) {
    const [every, name, line] = M.stun; e.dnStunT = every; const v = pick(w, e, 40, true);
    if (v) { say(w, e, line); v.auras = v.auras.filter(a => a.id !== 'dnstun'); v.auras.push({ id: 'dnstun', name, kind: 'stun', t: 3, dur: 3, src: e.id }); if (v.cast) w.interruptCast(v); w.msg(v.id, name + '!', 'err'); }
  }
  if (M.cleave && T('dnCleaveT', 7)) {
    const [every, name] = M.cleave; e.dnCleaveT = every;
    if (tgt && !tgt.dead && tgt.kind === 'player') { w.damage(e, tgt, tgt.mhp * 0.3, 'phys', 'cleave'); tgt.auras = tgt.auras.filter(a => a.id !== 'dnstun'); tgt.auras.push({ id: 'dnstun', name, kind: 'stun', t: 2, dur: 2, src: e.id }); }
  }
  if (M.charge && T('dnChargeT', 6)) {
    const [every, frac, line] = M.charge; e.dnChargeT = e.enrage ? every * 0.7 : every;
    const v = pick(w, e, 45, true);
    if (v) { say(w, e, line); w.ev({ e: 'tg', x: v.x, z: v.z, r: 4, dur: 1.4, map: e.map, inst: e.inst }); const x = v.x, z = v.z;
      C.later(w, 1.4, () => { if (e.dead || !w.ents.has(e.id)) return; if (W.inRooms(e.map, x, z, 1)) { e.x = x; e.z = z; } for (const o of C.partyIn(w, e, 4.5)) w.damage(e, o, o.mhp * frac, 'phys', 'charge'); }); }
  }
  if (M.adds) for (let i = 0; i < M.adds.length; i++) { const [ty, n, atF, line] = M.adds[i], k = 'dnAdd' + i; if (!e[k] && hpF < atF) { e[k] = true; say(w, e, line); adds(w, e, ty, n, 9); } }
  if (M.swarm && T('dnSwarmT', 10)) { const [every, ty, n, line] = M.swarm; e.dnSwarmT = every; say(w, e, line); adds(w, e, ty, n, 9); }
  return false;
});
World.killHooks.push(function (w, m) {
  if (!m.def || !m.def.boss || !m.def.mech) return;
  for (const e of w.ents.values()) if (e.kind === 'mob' && e.summoner === m.id && e.inst === m.inst && !e.dead) e.hp = 0;   // its adds fall with it
  w.ev({ e: 'msg', txt: m.name + ' is dead.', k: 'quest', map: m.map, inst: m.inst });
});

// ---------------- deeds ----------------
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  for (const d of DUN) add(['dn_' + d.id, 3, d.n.replace(/^The /, ''), 'Defeat the three bosses of ' + d.n + '.', 15, 3, ch => d.bosses.filter(b => ch.ach && ch.ach.c && ch.ach.c['kill:' + b[0]]).length]);
  add(['dn_all', 3, 'Five Capitals Cleared', 'Clear the dungeon under every capital: the Octagon, the Calaboose, the Killing Floor, the A Mill and Fort Pulaski.', 30, DUN.length,
    ch => DUN.filter(d => d.bosses.every(b => ch.ach && ch.ach.c && ch.ach.c['kill:' + b[0]])).length]);
}

if (isNode) module.exports = { DUN };
})(typeof self !== 'undefined' ? self : this);
