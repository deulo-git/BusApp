/**
 * Source of assets/images/bus-street.webp and bus-drive.webp, the empty screens. Not part
 * of the app. Two layers, so that the bus can drive into the street.
 *
 * To draw it again: bundle this file with `three` into a page with a <canvas>, call
 * `drawFrame(i / FRAMES, layer)` for each frame of each layer, save the canvas as a transparent PNG and join
 * them into an animated WebP. After one turn everything is back where it started.
 *
 * bus-turn.webp is the bus alone, turning to show its front: `drawTurn(i / 15)` for 16 frames,
 * each cut to the part said in src/components/travelling-bus.tsx, in rows of four.
 */
import * as THREE from 'three';

const WHEEL = 0.36;
/** What the street moves in a loop: two turns of the wheels. */
const PERIOD = 2 * 2 * Math.PI * WHEEL;
/** Half the length of the piece of street. */
const HALF = 4.4;

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(canvas.width, canvas.height, false);
renderer.setClearColor(0, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const VIEW = 3.5;
const ratio = canvas.width / canvas.height;
const camera = new THREE.OrthographicCamera(-VIEW * ratio, VIEW * ratio, VIEW, -VIEW, 0.1, 60);
camera.position.set(9, 7.5, 13);
camera.lookAt(0, 0.62, -0.15);

scene.add(new THREE.HemisphereLight(0xffffff, 0xb9cfc2, 1.7));
const sun = new THREE.DirectionalLight(0xfff3dc, 2.5);
sun.position.set(4, 9, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
sun.shadow.normalBias = 0.03;
scene.add(sun);

const paint = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 });
const mesh = (geometry, color, [x, y, z] = [0, 0, 0], parent = scene) => {
  const m = new THREE.Mesh(geometry, typeof color === 'number' ? paint(color) : color);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** A side view pushed sideways, with one flat cut on every edge. */
const solid = (points, depth, cut) => {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - cut * 2, bevelThickness: cut, bevelSize: cut, bevelOffset: -cut, bevelSegments: 1 });
  return g.translate(0, 0, -(depth - cut * 2) / 2);
};
const slab = (length, depth, height, corner, cut = 0.05) => {
  const [x, z] = [length / 2, depth / 2];
  const g = solid([[-x + corner, -z], [x - corner, -z], [x, -z + corner], [x, z - corner], [x - corner, z], [-x + corner, z], [-x, z - corner], [-x, -z + corner]], height, cut);
  return g.rotateX(Math.PI / 2);
};

// The street.
mesh(slab(HALF * 2 + 0.5, 5.6, 0.34, 0.5), 0x9cc9a5, [0, -0.27, -0.2]);
mesh(box(HALF * 2 + 0.5, 0.06, 2.8), 0x55625d, [0, -0.09, 0.45]);
for (const z of [-1.02, 1.92]) mesh(box(HALF * 2 + 0.5, 0.12, 0.16), 0xe9ebe2, [0, -0.06, z]);
mesh(box(HALF * 2 + 0.5, 0.05, 0.5), 0xd5d9cd, [0, -0.09, -1.35]);
const dashes = Array.from({ length: 12 }, () => mesh(box(1, 0.02, 0.09), 0xf4f3ea, [0, -0.05, -0.2]));
/** Darker kerbstones: they show the movement on the near side. */
const stones = Array.from({ length: 12 }, () => mesh(box(1, 0.124, 0.164), 0xc3c9bd, [0, -0.06, 1.92]));

// What goes by. Each thing comes back one period later.
const passing = [];
const goesBy = (x, z, build) => {
  for (let i = -2; i <= 2; i++) {
    const group = new THREE.Group();
    group.position.z = z;
    build(group);
    scene.add(group);
    passing.push({ group, x: x + i * PERIOD });
  }
};
const house = (width, height, wall, roof) => (g) => {
  mesh(box(width, height, 0.9), wall, [0, height / 2 - 0.1, 0], g);
  mesh(solid([[-0.6, 0], [0.6, 0], [0, 0.36]], width + 0.16, 0.03).rotateY(Math.PI / 2), roof, [0, height - 0.1, 0], g);
  for (let y = 0.95; y < height - 0.25; y += 0.62) {
    for (const x of [-width / 4, width / 4]) {
      mesh(box(0.22, 0.36, 0.04), 0x3f5a57, [x, y, 0.46], g);
      mesh(box(0.3, 0.05, 0.1), 0xf4f3ea, [x, y - 0.21, 0.48], g);
    }
  }
  mesh(box(0.28, 0.52, 0.04), 0x6b4a35, [0, 0.16, 0.46], g);
};
const tree = (size, green) => (g) => {
  mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.6, 5), 0x7a5a42, [0, 0.2, 0], g);
  mesh(new THREE.IcosahedronGeometry(0.42 * size, 0), green, [0, 0.8, 0], g).rotation.set(0.3, 0.5, 0);
  mesh(new THREE.IcosahedronGeometry(0.29 * size, 0), green, [0.1, 1.22, 0.02], g).rotation.set(0.9, 0.2, 0.4);
};
const bush = (size) => (g) => mesh(new THREE.IcosahedronGeometry(size, 0), 0x4c9a6b, [0, size * 0.4 - 0.1, 0], g).rotation.set(0.4, 0.7, 0);
goesBy(-1.75, -2.2, house(1.15, 2.1, 0xe7b8a2, 0xb5523b));
goesBy(-0.55, -2.25, house(1.05, 1.6, 0xb7cdc6, 0x9d4534));
goesBy(0.45, -1.95, tree(1, 0x3f9166));
goesBy(1.45, -2.2, house(1.1, 1.85, 0xf3e6c8, 0xb5523b));
goesBy(0.2, 2.26, bush(0.2));
goesBy(2.3, 2.25, bush(0.15));

// The bus: yellow with a red band, black windows all along and a white roof with a hump.
const LONG = 2.6;
const W = 1.36;
const YELLOW = 0xffc01f;
const RED = 0xe03a2a;
const WHITE = 0xf7f7f3;
const BLACK = 0x26302f;
const bus = new THREE.Group();
bus.position.z = 0.78;
scene.add(bus);
const body = new THREE.Group();
bus.add(body);
const glass = new THREE.MeshStandardMaterial({ color: 0x1d2b2e, flatShading: true, roughness: 0.3 });
const pane = new THREE.MeshStandardMaterial({ color: 0x34494d, flatShading: true, roughness: 0.3 });
mesh(solid([[-LONG, 0.26], [LONG - 0.06, 0.26], [LONG, 0.7], [LONG - 0.14, 1.88], [-LONG + 0.04, 1.88]], W, 0.09), YELLOW, [0, 0, 0], body);
// Roof, and the hump that covers the batteries.
mesh(solid([[-LONG + 0.1, 1.84], [LONG - 0.3, 1.84], [LONG - 0.42, 1.98], [-LONG + 0.18, 1.98]], W - 0.12, 0.04), WHITE, [0, 0, 0], body);
mesh(solid([[-2.1, 1.94], [1.5, 1.94], [0.95, 2.2], [-1.75, 2.2]], W - 0.4, 0.07), WHITE, [0, 0, 0], body);
// The bumpers and the band along the sides are one piece.
mesh(slab(LONG * 2 + 0.03, W + 0.03, 0.22, 0.1, 0.01), RED, [0, 0.52, 0], body);
mesh(slab(LONG * 2 + 0.01, W + 0.03, 0.18, 0.1, 0.01), BLACK, [0, 0.33, 0], body);
for (const side of [1, -1]) {
  const z = side * (W / 2);
  mesh(box(LONG * 2 - 0.32, 0.72, 0.03), glass, [-0.08, 1.32, z], body);
  mesh(box(LONG * 2 - 0.32, 0.09, 0.04), 0x3d5a7a, [-0.08, 1.74, z], body);
  // Three doors on the right side.
  const doors = side > 0 ? [-1.02, 0.5, 2.12] : [];
  for (const x of doors) {
    mesh(box(0.6, 1.4, 0.05), BLACK, [x, 0.98, z], body);
    for (const half of [-0.145, 0.145]) mesh(box(0.23, 1.22, 0.07), pane, [x + half, 1.0, z], body);
  }
  const windows = side > 0 ? [[-2.0, 0.92], [-0.27, 0.78], [1.31, 0.86]] : [[-1.9, 1], [-0.8, 1], [0.3, 1], [1.4, 1]];
  for (const [x, width] of windows) mesh(box(width, 0.56, 0.05), pane, [x, 1.31, z], body);
}
// The front: a windscreen from side to side, with the sign behind it.
const front = new THREE.Group();
front.position.set(LONG - 0.068, 1.29, 0);
front.rotation.z = Math.atan2(0.14, 1.18);
body.add(front);
mesh(box(0.04, 1.0, 1.16), glass, [0, 0, 0], front);
mesh(box(0.06, 0.62, 1.04), pane, [0, -0.1, 0], front);
mesh(box(0.07, 0.17, 0.96), new THREE.MeshStandardMaterial({ color: 0x11181a, flatShading: true }), [0, 0.36, 0], front);
const led = new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffdc80, emissiveIntensity: 0.8 });
mesh(box(0.08, 0.1, 0.16), led, [0, 0.36, 0.34], front);
mesh(box(0.08, 0.05, 0.54), led, [0, 0.36, -0.1], front);
mesh(box(0.05, 0.07, 0.5), BLACK, [LONG - 0.01, 0.72, 0], body);
for (const z of [-0.47, 0.47]) {
  const lamp = mesh(box(0.07, 0.16, 0.22), BLACK, [LONG, 0.66, z], body);
  lamp.rotation.x = z > 0 ? -0.35 : 0.35;
  mesh(box(0.09, 0.09, 0.13), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3cf, emissiveIntensity: 0.7 }), [0, 0, 0], lamp);
  mesh(box(0.05, 0.3, 0.12), 0xb3261e, [-LONG, 0.8, z], body);
}
// Mirrors hang in front, from an arm on each side.
for (const z of [-0.74, 0.74]) {
  mesh(box(0.26, 0.05, 0.05), BLACK, [LONG + 0.0, 1.72, z], body);
  mesh(box(0.09, 0.32, 0.15), BLACK, [LONG + 0.13, 1.55, z], body);
}

const wheels = [];
for (const x of [-1.62, 1.42]) {
  for (const side of [1, -1]) {
    mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.09, 12).rotateX(Math.PI / 2), 0x20302b, [x, 0.36, side * (W / 2 - 0.018)], body);
    const wheel = new THREE.Group();
    wheel.position.set(x, WHEEL - 0.06, side * 0.61);
    mesh(new THREE.CylinderGeometry(WHEEL, WHEEL, 0.24, 12).rotateX(Math.PI / 2), 0x2a3431, [0, 0, 0], wheel);
    mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.27, 6).rotateX(Math.PI / 2), 0xcfd6cf, [0, 0, 0], wheel);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      mesh(box(0.07, 0.07, 0.29), 0x55625d, [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0], wheel);
    }
    bus.add(wheel);
    wheels.push(wheel);
  }
}

// On its own layer the bus only keeps its shadow on the road.
const shade = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 0.5, 2.8).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.3 }));
shade.position.set(0, -0.055, 0.45);
shade.receiveShadow = true;
const street = scene.children.filter((c) => c !== bus && !c.isLight);
scene.add(shade);

const smooth = (v) => {
  const c = Math.min(1, Math.max(0, v));
  return c * c * (3 - 2 * c);
};

/** `t` from 0 to 1. */
window.drawFrame = (t, layer) => {
  bus.visible = shade.visible = layer === 'bus';
  for (const thing of street) thing.visible = layer === 'street';
  const moved = t * PERIOD;
  for (const { group, x } of passing) {
    const at = x - moved;
    // Things grow at one end of the street and shrink at the other.
    const size = smooth((HALF - 0.35 - Math.abs(at)) / 0.75);
    group.visible = layer === 'street' && size > 0.01;
    group.position.x = at;
    group.scale.setScalar(Math.max(size, 0.01));
  }
  const gap = PERIOD / 4;
  for (const row of [dashes, stones]) row.forEach((dash, i) => {
    const middle = (i - 5.5) * gap - (moved % gap);
    const from = Math.max(middle - 0.32, -HALF - 0.2);
    const to = Math.min(middle + 0.32, HALF + 0.2);
    dash.visible = layer === 'street' && to - from > 0.01;
    dash.scale.x = Math.max(to - from, 0.01);
    dash.position.x = (from + to) / 2;
  });
  for (const wheel of wheels) wheel.rotation.z = -t * Math.PI * 4;
  const turn = t * Math.PI * 2;
  body.position.y = 0.022 * Math.sin(turn * 4);
  body.rotation.z = 0.006 * Math.sin(turn * 2 + 0.6);
  body.rotation.x = 0.007 * Math.sin(turn * 2);
  renderer.render(scene, camera);
};
/** From how the loop has the bus, at 0, to its front as seen from the street, at 1. */
window.drawTurn = (t) => {
  const eased = smooth(t);
  bus.rotation.y = -eased * Math.atan2(13.15, 9);
  camera.position.y = 7.5 - 6 * eased;
  camera.lookAt(0, 0.62 + 0.4 * eased, -0.15);
  shade.material.opacity = 0.3 * Math.max(0, 1 - eased * 2);
  window.drawFrame(0, 'bus');
};
window.drawFrame(0, 'street');
