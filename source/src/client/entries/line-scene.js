import { boot } from '../../scenes/wire.js';
import { coaxScene } from '../../scenes/coax.js';

boot([['hero', () => coaxScene(window.__line, { external: true }), { parallax: 1, fov: 26 }]], ['hero']);
