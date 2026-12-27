// Renders gear at every quality side by side with the game's own renderer (tools/studio-render.js). One row per item or
// outfit, five cells: Common (tier 1), Uncommon, Rare, Epic, Legendary.
//   node assets/human-src/gear_shots.js OUT.png [what...] [--family name|all] [--cell 420x300] [--yaw 0] [--root dir]
// what:   weapon:revolver,rifle   offhand:shield,bible   head:stetson   shoulders:pauldron   neck:bolo     (the piece alone)
//         worn:head:stetson  (the piece on a rider, close)    outfit:gunslinger|warden|hexer   (a dressed rider)
//         plain "weapon" or "head" etc. means every model of that slot
//   --family cloud        the motif family (default mesa); --family all gives one row per family for each item
//   --bust | --face       frame outfits closer;   --sex f
// Needs NODE_PATH pointing at playwright-core, as studio-render does.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const args = process.argv.slice(2);
const flags = {}, rest = [];
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); flags[k] = k === 'bust' || k === 'face' ? true : args[++i]; } else rest.push(args[i]);
const OUT = rest.shift();
if (!OUT || !rest.length) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter(l => l.startsWith('//')).join('\n')); process.exit(1); }
const root = path.resolve(flags.root || path.join(__dirname, '../..'));

const ALL = {
  weapon: ['revolver', 'navy', 'longiron', 'rifle', 'enfield', 'whitworth', 'carbine', 'sharps', 'repeater', 'shotgun', 'coachgun', 'trenchgun', 'breachgun', 'bowie', 'twinblades', 'tomahawk', 'saber', 'caneknife', 'lantern', 'signallamp', 'shiplamp', 'censer', 'ravenstaff', 'hexdoll', 'bonefetish', 'grisgris', 'galvrod', 'voltaicrod', 'leydenstaff', 'teslagauntlet'],
  offhand: ['shield', 'riot', 'bible', 'flask', 'spyglass', 'cards', 'pistol'],
  head: ['stetson', 'highcrown', 'flatbrim', 'bowler', 'tophat', 'slouch', 'kepi', 'hardee', 'sombrero', 'flatcap', 'straw', 'bonnet', 'fur', 'ironhelm', 'rebozo'],
  shoulders: ['pads', 'fringe', 'studded', 'pauldron', 'epaulet', 'mantle'],
  neck: ['bolo', 'medallion', 'claws'],
};
// [colour, second colour, pattern] an item of that kind usually has
const DRESS = {
  weapon: ['#5c3c24', '#6a6c74', 'wood'], offhand: ['#7c4a26', '#c8a050', 'leather'], head: ['#6a4a30', '#2a1e14', 'felt'], shoulders: ['#6a4228', '#3a2414', 'leather'], neck: ['#ba9242', '#6a4a1a', 'metal'],
};
const OUTFITS = {
  gunslinger: { head: ['stetson', '#4a3426', '#2a1e14', 'felt'], shoulders: ['fringe', '#8a5a30', '#4a3018', 'suede'], chest: ['vaquero', '#6a2c20', '#c8a050', 'leather'], legs: ['chaps', '#6a4428', '#3a2414', 'hide'], feet: ['spurred', '#3a2618', '#1e140c', 'leather'],
    hands: ['gloves', '#4a3020', '#1e140c', 'leather'], waist: ['gunbelt', '#4a3020', '#1e140c', 'leather'], back: ['duster', '#7a5a38', '#3a2a1a', 'canvas'], neck: ['bolo', '#ba9242', '#6a4a1a', 'metal'], weapon: ['revolver', '#5c3c24', '#6a6c74', 'wood'], offhand: ['pistol', '#5c3c24', '#6a6c74', 'wood'] },
  warden: { head: ['ironhelm', '#6a6c74', '#3a3c42', 'plate'], shoulders: ['pauldron', '#6a6c74', '#3a3c42', 'plate'], chest: ['plate', '#6a6c74', '#3a3c42', 'plate'], legs: ['greaves', '#6a6c74', '#3a3c42', 'plate'], feet: ['sabatons', '#6a6c74', '#3a3c42', 'plate'],
    hands: ['igauntlet', '#6a6c74', '#3a3c42', 'plate'], waist: ['girdle', '#4a3020', '#1e140c', 'leather'], weapon: ['shotgun', '#5c3c24', '#6a6c74', 'wood'], offhand: ['shield', '#6a6c74', '#3a3c42', 'plate'] },
  hexer: { head: ['tophat', '#26221f', '#5c2018', 'felt'], chest: ['frock', '#2e2430', '#8a6a9a', 'wool'], legs: ['trousers', '#2a2628', '#1a1618', 'wool'], feet: ['boots', '#26221f', '#100c0a', 'leather'], hands: ['gloves', '#26221f', '#100c0a', 'leather'],
    neck: ['medallion', '#ba9242', '#6a4a1a', 'metal'], weapon: ['hexdoll', '#5c3c24', '#6a6c74', 'wood'], offhand: ['bible', '#5c2018', '#d8b244', 'leather'] },
};
const FAMILIES = ['mesa', 'windgrass', 'marigold', 'sweetgrass', 'ironlace', 'cloud', 'knotwork', 'hexflower', 'frost', 'pomegranate', 'stripweave', 'quilt'];
const fams = flags.family === 'all' ? FAMILIES : [flags.family || 'mesa'];
const Q = ['T1 Common', 'T2 Uncommon', 'T3 Rare', 'T4 Epic', 'T4+ Legendary'];
const vis = (slot, look, q, fam, d) => { const c = d || DRESS[slot] || DRESS.head; return [look, c[0], c[1], c[2], q, 0, fam]; };
const sex = flags.sex || 'm', yaw = +(flags.yaw || 0);
const shots = [];
for (const what of rest) {
  const p = what.split(':'), worn = p[0] === 'worn'; if (worn) p.shift();
  const [slot, list] = p;
  if (slot === 'outfit') {
    for (const name of (list || Object.keys(OUTFITS).join(',')).split(',')) for (const fam of fams) Q.forEach((label, q) => {
      const gv = {}; for (const s in OUTFITS[name]) { const o = OUTFITS[name][s]; gv[s] = vis(s, o[0], q, fam, o.slice(1)); }
      shots.push({ label: name + ' ' + label, kind: 'human', yaw: yaw || 20, focus: flags.face ? 'face' : flags.bust ? 'bust' : 'body', before: "G.humanLoad('m'); G.humanLoad('f');", spec: { sex, look: sex === 'f' ? [1, 0, 2, 0, 1, 3, 0, 4, 0, 0] : [0, 0, 2, 1, 1, 2, 3, 4, 0, 0], gv } });
    });
    continue;
  }
  if (!ALL[slot]) { console.log('unknown: ' + what); process.exit(1); }
  for (const look of (list || ALL[slot].join(',')).split(',')) for (const fam of fams) Q.forEach((label, q) => {
    const v = vis(slot, look, q, fam), tag = look + (fams.length > 1 ? ' ' + fam : '') + ' ' + label;
    if (worn) shots.push({ label: tag, kind: 'human', yaw: yaw || 25, focus: slot === 'head' || slot === 'neck' || slot === 'shoulders' ? 'bust' : 'body', spec: { sex, look: [0, 0, 2, 1, 1, 2, 3, 4, 0, 0], gv: { [slot]: v } } });
    else shots.push({ label: tag, kind: 'js', yaw: yaw || (slot === 'weapon' || slot === 'offhand' ? 12 : 30), pitch: slot === 'head' ? 18 : 8, noGround: true, fov: 22,
      code: 'return G.gearModel(' + JSON.stringify(slot) + ',' + JSON.stringify(v) + ');' });
  });
}
const json = path.join(os.tmpdir(), 'gear_shots_' + process.pid + '.json');
fs.writeFileSync(json, JSON.stringify(shots));
try { execFileSync(process.execPath, [path.join(__dirname, '../../tools/studio-render.js'), json, OUT, '--root', root, '--cols', '5', '--cell', flags.cell || (rest.some(w => /outfit|worn/.test(w)) ? '360x480' : '420x280')], { stdio: 'inherit' }); }
finally { fs.rmSync(json, { force: true }); }
