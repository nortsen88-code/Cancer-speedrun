/* Asset registry: every weapon and passive item has one 8x8 grid (CS.PAL letters), outlined here. */
(function (CS) {
  const GRIDS = {
    weapon: {
      rivet: ['yyyyyy..', 'yYYYYycc', 'yyyyyy..', '.dd.g...', '.dd.....', 'ddd.....'],
      shredder: ['..wwww..', '..wbbw..', 'gggggggg', 'gkkkkkkg', 'GGGGGGGG', 'Gw.ww.wG', 'Gw.w.wwG', 'GGGGGGGG'],
      launcher: ['.....t..', '....hhh.', '....www.', 'ooooooo.', 'oooooo..', '.GG.....', '.GG.....'],
      fax: ['...wwww.', '...wbbw.', 'bb.wwww.', 'bbcccccc', 'bbcnncyc', 'bbcccccc', 'BBCCCCCC'],
      sawring: ['...cc...', '.c.cc.c.', '..cccc..', 'cccggccc', 'cccggccc', '..cccc..', '.c.cc.c.', '...cc...'],
      hammer: ['GGGGGG..', 'GggggG..', 'GGGGGG..', '..yy....', '..yy....', '.yyyy...', '..dd....', '..cc....'],
      printer: ['..wwww..', '..wggw..', 'cccccccc', 'ccccccnc', 'CCCCCCCC', 'C.wwww.C', '..wwww..'],
      drill: ['.ooo....', 'ooooogc.', 'oooooggc', 'ooooogc.', '.dd.....', '.dd.....', 'dddd....'],
      pointer: ['......rr', '.....rr.', '....r...', '...cC...', '..cC....', '.gC.....', 'gg......'],
      overdue: ['wwwwww..', 'wggggww.', 'wwwwwww.', 'wgggwww.', 'wwwrrrrw', 'wwwrwwrw', 'wwwrrrrw'],
      terminator: ['..pppp..', '.pmmmmp.', '.pmrrmp.', '.pmmmmp.', '..pppp..', '...GG...', '..GGGG..'],
      stapler: ['.rrrrr..', 'rrrrrrrr', 'rRRRRRRr', '.....rr.', 'gggg.rr.', 'ccccccc.', 'GGGGGGGG'],
      mop: ['......tt', '.....tt.', '....tt..', '...tt...', '.bbbb...', 'bwbwbw..', 'w.w.w.w.', 'w..w..w.'],
      invoice: ['wwwwwww.', 'wggwwwww', 'wwwwggww', '.....www', '.....wgw', '....rwww', '...rrrr.', '....r...'],
      binders: ['rr.bb.nn', 'rr.bb.nn', 'ww.ww.ww', 'rr.bb.nn', 'rr.bb.nn', 'rk.bk.nk', 'rr.bb.nn'],
      citation: ['..yyy...', '..ykk...', 'bbbbbbbb', 'bBBBBBBg', 'bbbb....', '.BBg....', '.BB.....', 'BBB.....'],
      nailgun: ['.oooooo.', 'ooooooog', 'oGoGooog', 'oooooo.c', '.dd.GG..', '.dd.GG..', 'ddd.....'],
      buffer: ['..GG....', '...g....', '...g....', '....g...', '..nnnn..', '.nnnnnn.', 'NNNNNNNN', 'k.k..k.k'],
      cyclone: ['wwwwwww.', '.cccccww', '..wwwww.', '..ccc...', '...www..', '...cc...', '....w...'],
      classaction: ['..hh....', '.htth...', 'httttth.', '.htttth.', '..htth..', '....htt.', 'hhhh..tt', 'tttt...t'],
    },
    item: {
      idcard: ['...gg...', 'bbbbbbbb', 'bwwwwwwb', 'bsswGGwb', 'bsswwwwb', 'bppwGGwb', 'bbbbbbbb', '........'],
      coffee: ['.b..b...', '..b.....', 'wwwwww..', 'whhhhwww', 'wwbbww.w', 'wwwwwwww', '.wwww...', '........'],
      gstapler: ['........', '.....yy.', '..yyyyyy', 'yyyYYYy.', 'kkkkk.y.', 'yyyyyyyy', 'YYYYYYYY', '........'],
      case: ['..GGGG..', '..G..G..', 'hhhhhhhh', 'hthhhhth', 'hhhyyhhh', 'hhhhhhhh', 'hhhhhhhh', '........'],
      handbook: ['.RRRRRR.', 'RrrrrrrR', 'RrwwwwrR', 'RrrrrrrR', 'RrwwwrrR', 'RrrrrrrR', 'wwwwwwwR', '.RRRRRR.'],
      overtime: ['..rrrr..', '.rwwwwr.', 'rwwkwwwr', 'rwwkwwwr', 'rwwkkkwr', 'rwwwwwwr', '.rwwwwr.', '..rrrr..'],
      mask: ['........', 'w......w', '.wccccw.', '.cwwwwc.', '.cccccc.', '.cwwwwc.', '..cccc..', '........'],
      keycard: ['........', 'oooooooo', 'ootttooo', 'oothtooh', 'ootttooo', 'ohooohoo', 'oooooooo', '........'],
      lunchbox: ['..gggg..', '..g..g..', '.NNNNNN.', 'NNNNNNNN', 'yyyyyyyy', 'NNpNNNNN', 'NNNNNpNN', '........'],
      watch: ['..hhhh..', '..hhhh..', '.yyyyyy.', '.ywkwwy.', '.ywkkry.', '.yyyyyy.', '..hhhh..', '..hhhh..'],
      espresso: ['..r.r...', '...r....', 'rrrrrr..', 'rwwwwrrr', 'rwrrwr.r', 'rwwwwrrr', 'rrrrrr..', '.RRRR...'],
      brokenprinter: ['.ww.....', '.wrw....', 'gggggggg', 'gkkkkkng', 'gggggggg', 'GG.ww.GG', '....www.', '.....ww.'],
      formula: ['..hh....', '..cc....', '..cc....', '.c..c...', '.cnnc...', 'cnnwnc..', 'cnnnnc..', 'cccccc..'],
      insurance: ['........', 'bbbbbbbb', 'bwwbbbbb', 'wwwwbyyb', 'bwwbbyyb', 'bbbbbbbb', 'BwwwwwwB', '........'],
      badge: ['...GG...', '..y..y..', '.yyyyyy.', 'yyYooYyy', 'yyoyyoyy', 'yyYooYyy', '.yyyyyy.', '..yyyy..'],
      desk: ['...bb...', '...bb...', 'tttttttt', 'hhhhhhhh', '.G....G.', '.G....G.', '.G....G.', 'GGG..GGG'],
      redpen: ['......RR', '.....rrR', '....rrr.', '...rrr..', '..crr...', '.ccc....', '.kc.....', 'r.......'],
      fish: ['.n...n..', '..n...n.', '.n...n..', '........', '.ooo...o', 'okooooo.', 'oooooooo', '.ooo...o'],
    }
  };
  CS.assets = {}; CS.art = {};
  const canvases = {};
  function pixels(grid, put) {
    const at = (x, y) => (grid[y] || '')[x] || '.';
    for (let y = -1; y <= 8; y++) for (let x = -1; x <= 8; x++) {
      const c = at(x, y) !== '.' ? at(x, y) : [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some(v => v !== '.') ? 'k' : '';
      if (c) put(x, y, CS.PAL[c]);
    }
  }
  for (const kind in GRIDS) for (const id in GRIDS[kind]) {
    const grid = GRIDS[kind][id];
    CS.assets[id] = { kind, grid };
    let r = '';
    pixels(grid, (x, y, c) => { r += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + c + '"/>'; });
    CS.art[id] = '<svg viewBox="-1 -1 10 10" shape-rendering="crispEdges" aria-hidden="true">' + r + '</svg>';
  }
  CS.drawIcon = (ctx, id, x, y) => {
    if (!CS.assets[id]) return;
    let c = canvases[id];
    if (!c) {
      c = canvases[id] = document.createElement('canvas'); c.width = c.height = 10;
      const k = c.getContext('2d');
      pixels(CS.assets[id].grid, (px, py, col) => { k.fillStyle = col; k.fillRect(px + 1, py + 1, 1, 1); });
    }
    ctx.drawImage(c, Math.round(x - 5), Math.round(y - 5));
  };
  /* carried weapons hover around the player */
  const P = CS.Player.prototype, draw = P.draw, AT = [[-14, 0], [14, 0], [-10, -15], [10, -15]];
  P.draw = function (ctx) {
    draw.call(this, ctx);
    (this.weapons || []).forEach((w, i) => CS.drawIcon(ctx, w.id, this.x + AT[i % 4][0], this.y + AT[i % 4][1]));
  };
})(window.CS);
