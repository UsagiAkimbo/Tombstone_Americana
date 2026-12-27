// Set the default online server here after you deploy it (see DEPLOY.md), e.g. 'wss://tombstone.azurewebsites.net'.
// Leave server empty when the game server sends this page itself (one Azure app): it connects to its own address.
// realm: 'online' starts new players on the Online realm instead of solo (the game server adds this for you).
// realmName: what the menu calls the Online realm, e.g. 'Westus3-01' or 'Tombstone'. Leave empty to show the server's
// short name (for an Azure address, its region part, like westus3-01). The full address is still used to connect.
window.SR_CONFIG = { server: 'wss://tombstone-americana-bmeae9hcdpaza7bb.westus3-01.azurewebsites.net', realm: 'online', realmName: 'westus3-01' };
// Storage that works inside sandboxed frames: localStorage when allowed, memory otherwise,
// and a page-reload snapshot (claude.hot) so riders survive a new version of the page.
window.LS = (() => {
  const mem = {}; let ok = false;
  try { localStorage.setItem('sundown.t', '1'); localStorage.removeItem('sundown.t'); ok = true; } catch (e) { }
  const L = {
    get(k) { if (ok) { try { const v = localStorage.getItem(k); if (v != null) return v; } catch (e) { } } return k in mem ? mem[k] : null; },
    set(k, v) { v = String(v); mem[k] = v; if (ok) { try { localStorage.setItem(k, v); } catch (e) { } } },
  };
  try {
    const h = window.claude && window.claude.hot;
    if (h) {
      h.snapshot(() => ({ mem: Object.assign({}, mem, { 'sundown.chars.v1': L.get('sundown.chars.v1') || '[]' }) }));
      const start = (d) => { if (d && d.mem) { let changed = false; for (const k in d.mem) if (L.get(k) == null || (k === 'sundown.chars.v1' && !ok)) { mem[k] = d.mem[k]; changed = true; } if (changed && window.SR_refreshTitle) window.SR_refreshTitle(); } };
      if (h.ready) h.ready(start); else start(h.data || {});
    }
  } catch (e) { }
  return L;
})();
