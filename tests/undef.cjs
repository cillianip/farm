// Build 794: every name a source file uses is declared somewhere in it, or is the browser's. A name used but never imported
// only fails when that line runs: 792 used tileAt in coop.js, and every click a co-op guest made threw.
// node --expose-internals tests/undef.cjs src   (acorn comes inside Node)
const acorn = require('internal/deps/acorn/acorn/dist/acorn'), walk = require('internal/deps/acorn/acorn-walk/dist/walk'), fs = require('fs'), path = require('path');
const BROWSER = new Set('window Worker document navigator location history localStorage sessionStorage performance requestAnimationFrame cancelAnimationFrame Image Audio AudioContext webkitAudioContext OffscreenCanvas Path2D ImageData DOMMatrix Event MouseEvent KeyboardEvent PointerEvent CustomEvent Element HTMLElement HTMLCanvasElement Node MutationObserver ResizeObserver IntersectionObserver RTCPeerConnection RTCSessionDescription RTCIceCandidate CompressionStream DecompressionStream ReadableStream Response Request Headers Blob File FileReader FontFace getComputedStyle matchMedia alert confirm prompt innerWidth innerHeight devicePixelRatio visualViewport screen self caches indexedDB arguments undefined'.split(' '));
const files = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
let bad = 0;
for (const f of files(process.argv[2])) {
  const ast = acorn.parse(fs.readFileSync(f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module', locations: true }), have = new Set(), used = new Map();
  const names = p => { if (!p) return; if (p.type === 'Identifier') have.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(q => names(q.value || q.argument)); else if (p.type === 'ArrayPattern') p.elements.forEach(names); else if (p.type === 'AssignmentPattern') names(p.left); else if (p.type === 'RestElement') names(p.argument); };
  const fn = n => { names(n.id); n.params.forEach(names); };
  walk.full(ast, n => { if (n.type === 'VariableDeclarator') names(n.id); else if (/Function/.test(n.type)) fn(n); else if (/^Class/.test(n.type) && n.id) names(n.id); else if (n.type === 'CatchClause') names(n.param); else if (n.type === 'ImportDeclaration') n.specifiers.forEach(s => names(s.local)); });
  walk.simple(ast, { Identifier: n => { if (!used.has(n.name)) used.set(n.name, n.loc.start.line); } });
  for (const [name, line] of used) if (!have.has(name) && !BROWSER.has(name) && !(name in globalThis)) { bad++; console.log(`${f}:${line} ${name}`); }
}
console.log(bad ? `${bad} undeclared` : 'all declared'); process.exit(bad ? 1 : 0);
