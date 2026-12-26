// TOMBSTONE: AMERICANA - 0.72 seasons: colour data per climate and season (role 14, technical artist).
// Data only, no code that runs per frame. Read by js/seasons-gfx.js (ground and wind-grass shaders, tree shader) and by
// the season scatter and plants. Shape (docs/SEASONS.md):
//   window.SEASON_PALETTE = { climate: { season: { grass, dryGrass, snow, autumn: [c1, c2, c3], bare, bloom } } }
// climates: desert, gulf, east, north, mountain ('indoor' has no look: every value of D.seasonLook is 0 there).
// Colours are sRGB 0xRRGGBB as three.js takes them (new THREE.Color(hex) converts to linear for lighting).
//   grass    - the season's living grass and ground-cover tint, kept in the same value band as the region ground textures
//              (meadow, northgrass, bayougrass ...: sRGB mid tones around 0x4e6a32) so a mix toward it never jumps
//   dryGrass - cured, browned or frost-killed grass: the colour the ground eases to as look.dry rises
//   snow     - lying snow: a little blue in the cold north and high mountain, a little greyer in the damp East; warm
//              frost-white where snow is only a rare dusting (desert, gulf)
//   autumn   - three turning-leaf colours for trees, picked per tree or per crown by noise; only used as far as
//              look.autumn asks. Outside autumn they hold what that season's look would want if it ever asks:
//              spring = red maple buds and new oak leaves, summer = early drought turn, winter = leaves that stay on the
//              branch (oak and beech) or, in the gulf, the bald cypress turning late (Nov-Dec)
//   bare     - the colour of a crown with its leaves gone (twig mass seen from a distance), used as look.bare rises
//   bloom    - the season's wildflower accent (scatter flowers, a few flecks in the grass) as far as look.bloom asks
// Tuned for ACES Filmic at exposure 1.05 under the midday sun (2.6) and sky light (0.95) in js/gfx.js: ACES lifts
// contrast and pushes strong reds and oranges toward orange, so the leaf and flower colours sit a step below full
// saturation, and nothing is pure white (snow tops out near 0xe6 so it reads white without clipping).
// Preview sheets: /home/user/wip/season/previews/palette_<climate>.png (raw swatch above, ACES midday below).
'use strict';
(function (root) {
const P = {
  // DESERT: the Reach, Phoenix, Tombstone, Death Valley, the Basin. Sonoran and Mojave desert scrub and Chihuahuan
  // grassland. Spring after winter rain: annuals green the flats, Mexican gold poppy, brittlebush and lupine bloom
  // (Organ Pipe, Picacho Peak). Summer: grama and galleta grasses cure to straw; the monsoon brings orange Arizona poppy.
  // Autumn: Tombstone's grassland is still faintly green from the monsoon and cures gold; cottonwoods and Arizona
  // sycamores along the washes turn yellow late (Nov). Winter: dormant grey-tan grass, bare cottonwoods, chuparosa red,
  // snow only as a rare dusting on the heights.
  desert: {
    spring: { grass: 0x7a8644, dryGrass: 0xa89a64, snow: 0xe6e2dc, autumn: [0x9a5a3a, 0x8a8a44, 0xa07a4a], bare: 0x7a6c5a, bloom: 0xdca23a },
    summer: { grass: 0x868652, dryGrass: 0xbca266, snow: 0xe6e2dc, autumn: [0xb89a3a, 0xa0803a, 0x8a7a44], bare: 0x7a6c5a, bloom: 0xd8783a },
    autumn: { grass: 0x7e8248, dryGrass: 0xb89a5e, snow: 0xe6e2dc, autumn: [0xccaa38, 0xc08a30, 0x9a7a34], bare: 0x80725e, bloom: 0xd2ae3e },
    winter: { grass: 0x868056, dryGrass: 0xa49068, snow: 0xe6e2dc, autumn: [0xb08a3a, 0x9a7a44, 0x8a6a40], bare: 0x857866, bloom: 0xc04a36 },
  },
  // GULF: New Orleans, the bayou, Atchafalaya, the Delta, Sea Islands, Okefenokee, the Altamaha, Savannah, Georgia.
  // Spring: azaleas in Savannah's squares, Louisiana iris; lush St. Augustine and marsh grass. Summer: deep humid green,
  // coreopsis and Indian blanket gold along the sandy roadsides (r03: was magnolia cream, a tree bloom that read as pale
  // litter when flecked into the grass). Autumn: goldenrod and groundsel; little colour until late. Winter: no snow, the
  // Spartina and sawgrass marsh goes tawny, bald cypress turns rust and cinnamon (Nov-Dec, then bare and reddish grey),
  // live oaks and longleaf pines stay green, camellias bloom red.
  gulf: {
    spring: { grass: 0x50763a, dryGrass: 0x8e8650, snow: 0xdfe4e6, autumn: [0x8a4a34, 0x7a8a3a, 0x9a6a3a], bare: 0x77685c, bloom: 0xd27496 },
    summer: { grass: 0x4a6e32, dryGrass: 0x8c8248, snow: 0xdfe4e6, autumn: [0x9a6a30, 0x8a5a34, 0x7a7a3a], bare: 0x77685c, bloom: 0xd09a3c },
    autumn: { grass: 0x587034, dryGrass: 0x9a8652, snow: 0xdfe4e6, autumn: [0xa8582c, 0x84383a, 0xb8782e], bare: 0x7a6a5c, bloom: 0xd2b03c },
    winter: { grass: 0x66703c, dryGrass: 0xa28856, snow: 0xdfe4e6, autumn: [0x9e4e2a, 0x7a3e26, 0xa86c3a], bare: 0x7a6658, bloom: 0xb44650 },
  },
  // EAST: the Hudson Valley and New York, the Pine Barrens, Gettysburg, Washington, the Virginia Wilderness, Richmond,
  // Little Egypt. Spring: fresh yellow-green, redbud and dogwood. Summer: full green, black-eyed Susan along the roads.
  // Autumn (peak mid-October in the Hudson Valley, later in Virginia): sugar maple orange, red maple and scarlet oak red,
  // hickory and tulip-tree gold, purple asters. Winter: light snow; cool-season grass half green, oaks and beeches keep
  // brown and tan leaves; woods read purple-grey; witch hazel blooms yellow.
  east: {
    spring: { grass: 0x5c843a, dryGrass: 0x8e8a58, snow: 0xdde4ec, autumn: [0x9a3a34, 0x8a6a48, 0x7e8a3a], bare: 0x6e6058, bloom: 0xb0609a },
    summer: { grass: 0x4e7430, dryGrass: 0x9a9254, snow: 0xdde4ec, autumn: [0xa8742e, 0x9a4a30, 0x8a8a3a], bare: 0x6e6058, bloom: 0xd6a634 },
    autumn: { grass: 0x66763c, dryGrass: 0xa08e58, snow: 0xdde4ec, autumn: [0xc8602c, 0xa04034, 0xcc9e34], bare: 0x72625a, bloom: 0x8a6cb4 },
    winter: { grass: 0x76784c, dryGrass: 0x94845a, snow: 0xdde4ec, autumn: [0x7a5a38, 0xa88a5a, 0x6a4a30], bare: 0x6c5e58, bloom: 0xc8a840 },
  },
  // NORTH: St. Cloud and Minnesota, Minneapolis, the Red River, the Boundary Waters, the Lakeshore, Chicago, the
  // prairie. Spring greens late (May): pasqueflower lavender on the hill prairies. Summer: dark northern green, purple
  // coneflower and blazing star. Autumn (peak late Sept in the north woods): aspen and paper birch gold, sugar maple
  // orange-red, tamarack amber, big bluestem copper-bronze, goldenrod. Winter: deep crisp snow (Nov-Mar), straw poking
  // through, bare birch and maple crowns purple-brown, oaks keep brown leaves, winterberry red.
  north: {
    spring: { grass: 0x5a7e3a, dryGrass: 0x8c8456, snow: 0xe0eaf6, autumn: [0x9a3a32, 0x7e8a3a, 0x8a6a44], bare: 0x6c5e58, bloom: 0x9a86c4 },
    summer: { grass: 0x4a7030, dryGrass: 0x9a9050, snow: 0xe0eaf6, autumn: [0xb89a34, 0x9a5a30, 0x8a8a3a], bare: 0x6c5e58, bloom: 0xb06a98 },
    autumn: { grass: 0x6e6a3a, dryGrass: 0x9a6e44, snow: 0xe0eaf6, autumn: [0xd8b03a, 0xc8502c, 0xc8902e], bare: 0x705f58, bloom: 0xd4b23a },
    winter: { grass: 0x7a744e, dryGrass: 0xa08c60, snow: 0xe0eaf6, autumn: [0x7a5a3a, 0x8a7048, 0x5e4a34], bare: 0x6a5c56, bloom: 0xa8443a },
  },
  // MOUNTAIN: the Comstock (Virginia City, Gold Hill, Dayton) at 5,000-6,500 ft: Great Basin sagebrush steppe with
  // pinyon and juniper, aspen and willow in the canyons. Spring: bunchgrass greens among the silver-grey sage, Indian
  // paintbrush. Summer: cheatgrass cures purple-tan to straw, lupine on the slopes. Autumn: aspen gold and orange,
  // rubber rabbitbrush in yellow bloom. Winter: snow on sage and pinyon, clear cold days, red willow stems, sage silver.
  mountain: {
    spring: { grass: 0x6e7e4e, dryGrass: 0x9a8e64, snow: 0xe2ebf5, autumn: [0x8a5a3e, 0x7e8a4a, 0x9a8048], bare: 0x7e7468, bloom: 0xc45c3c },
    summer: { grass: 0x7c8056, dryGrass: 0xb09a6a, snow: 0xe2ebf5, autumn: [0xb8963a, 0x9a7a3a, 0x8a8448], bare: 0x7e7468, bloom: 0x6e6ab4 },
    autumn: { grass: 0x807c58, dryGrass: 0xa8946a, snow: 0xe2ebf5, autumn: [0xd8b040, 0xc8802e, 0xa88a3a], bare: 0x857c70, bloom: 0xd8b438 },
    winter: { grass: 0x7a7a62, dryGrass: 0x968a70, snow: 0xe2ebf5, autumn: [0x8a4a32, 0x7a6a4a, 0x9a7a4a], bare: 0x82786e, bloom: 0xb8bcae },
  },
};
root.SEASON_PALETTE = P;
root.SEASON_PALETTE_DOC = [
  'Values sit in the band of the existing art: grass near the region ground textures (meadow 0x3e5a28-0x6e8e3e, northgrass 0x2a4022-0x4a6634, bayougrass 0x2a4a1e-0x4e7a2e) and the Blender tree crowns (0x4e6a32, 0x466430, 0x34522c), so blends never pop.',
  'ACES Filmic at exposure 1.05 adds contrast and turns strong reds orange, so leaf and flower colours stay a step below full saturation; red maple is 0xa04034, not 0xff2000. Under this exposure even pure white lands near sRGB 0xe0 at midday, so snow near 0xe0eaf6 already reads as white; ACES greys the blue, so the cool tint is pushed a little further than looks right raw.',
  'Snow is never pure white: north and mountain a cool blue-white (0xe0eaf6, 0xe2ebf5) for the dry, cold snow of St. Cloud and the Comstock; east a little greyer (0xdde4ec) for wet coastal snow; desert and gulf a warm frost-white, used only as a rare dusting.',
  'Each climate changes by the right amount: the desert barely shifts (green-up and gold poppies in spring, straw in summer); the gulf stays green with a tawny marsh and rust cypress in winter; the East and North carry the big autumn show and the winter whitening; the mountain stays sage grey-olive with aspen gold.',
  'Autumn triads: desert cottonwood and sycamore golds; gulf bald cypress rust, sweetgum burgundy, hickory cinnamon; east sugar maple orange, red maple and scarlet oak red, hickory gold; north aspen and birch gold, maple orange-red, tamarack amber; mountain aspen gold and orange, willow amber.',
  'Winter "autumn" entries are leaves that stay on: oak and beech browns in the East and North, bald cypress turning late in the gulf (the contract gives the gulf its turned cypress in winter).',
  'bare is a twig mass seen from a distance, warmer and more purple than bark (bark is 0x5a4836): eastern and northern woods read purple-grey in winter, desert and mountain crowns lighter and greyer.',
  'bloom is one accent per season: spring poppy gold, azalea pink, redbud, pasqueflower lavender, paintbrush red; summer monsoon poppy orange, Gulf coreopsis gold, black-eyed Susan, coneflower, lupine; autumn snakeweed and goldenrod yellows, asters, rabbitbrush; winter chuparosa, camellia, witch hazel, winterberry, sage silver.',
  'Each climate keeps the same snow in every season so a late or early snow (if the look ever asks) matches the winter one.',
];
})(typeof window !== 'undefined' ? window : globalThis);
