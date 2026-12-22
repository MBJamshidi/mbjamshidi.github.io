// The bridge and the three "Run live" scenes.
import { boot } from '../../scenes/wire.js';
import { bridgeScene } from '../../scenes/bridge.js';
import { tissueScene, reactorScene, motorScene } from '../../scenes/assets3d.js';

const o = { parallax: 1, fov: 26 };
boot(
  [
    ['hero', () => bridgeScene(window.__bridge, { external: true }), o],
    ['tissue', () => tissueScene, o],
    ['reactor', () => reactorScene, o],
    ['motor', () => motorScene, o],
  ],
  ['hero'],
);
(window.__want || []).forEach((id) => dispatchEvent(new CustomEvent('live', { detail: { id, on: true } })));
