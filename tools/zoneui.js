// shared page check for a third zone (0.45+): node <zone>ui.js <game folder>; builds the zone with the real interface scripts in jsdom.
module.exports = function (cfg) {
  const fs = require('fs'), src = fs.readFileSync(__dirname + '/boweryui.js', 'utf8');
  let s = src.replace("the Bowery Below (0.44)", cfg.n).replace("['bowery']", "['" + cfg.map + "']").replace("G.TEXSETS[map][0] === 'slime'", "G.TEXSETS[map][0] === '" + cfg.tex + "'")
    .replace("G.regionGroups.bowery.traverse(o => { if (o.isLight) fl++; }); ok(fl >= 4, 'the Grating Town forge glows in the cavern group')", "G.regionGroups." + cfg.map + ".traverse(o => { if (o.isLight) fl++; }); ok(fl >= 4, 'the forge glows in the zone group')")
    .replace("['ballotbox', 'wirespool']", JSON.stringify(cfg.picks))
    .replace("w.C.me.map = 'nyc'; w.C.me.l = 15; const nst = Wd.NPCS.find(n => n.id === 'nyc_station')", "w.C.me.map = '" + cfg.capital + "'; w.C.me.l = " + (cfg.lvl || 15) + "; const nst = Wd.NPCS.find(n => n.id === '" + cfg.capStation + "')")
    .replace("/Bowery Below/.test(b.textContent)", "/" + cfg.ticket + "/.test(b.textContent)").replace("'New York sells a ticket to the Bowery Below at level 15'", "'the capital sells a ticket to the zone at level 15'")
    .replace("w.C.me.map = 'bowery'; body", "w.C.me.map = '" + cfg.map + "'; body").replace("'bw_station'", "'" + cfg.station + "'")
    .replace("/New York/.test(b.textContent) && !b.disabled), 'Grating Town sells a ticket back to New York'", "/" + cfg.back + "/.test(b.textContent) && !b.disabled), 'the zone sells a ticket back to the capital'")
    .replace("w.WWD.REGIONS.bowery, 'the page knows the Bowery Below'", "w.WWD.REGIONS." + cfg.map + ", 'the page knows the zone'")
    .replace("w.C.me.map = 'bowery'; w.C.me.l = 18;", "w.C.me.map = '" + cfg.map + "'; w.C.me.l = 18;")
    .replace(/\{ let roof = false;[^\n]*\n/, cfg.roof ? "$&" : "");
  if (!cfg.roof) s = s.replace(/\{ let roof = false;.*\n/, '');
  if (cfg.interiors) s = s.replace("console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);", "for (const im of " + JSON.stringify(cfg.interiors) + ") { let c0 = null, err = null; try { G.ensureRegion(im); c0 = counts(G.mapGroup(im)); } catch (x) { err = x; } ok(!err && c0 && c0.meshes >= 4 && c0.meshes <= 12 && c0.lights <= 4 && c0.tris < 200000, im + ' builds its interior (' + (c0 ? c0.meshes + ' meshes, ' + Math.round(c0.tris) + ' triangles, ' + c0.lights + ' lights' : err && err.message) + ')'); }\nconsole.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);");
  const f = __dirname + '/.zoneui-' + cfg.map + '.js'; fs.writeFileSync(f, s); require(f);
};
