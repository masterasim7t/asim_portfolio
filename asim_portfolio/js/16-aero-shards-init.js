import { mountAeroShards } from './aero-shards.js';

const el = document.getElementById('aeroShards');
if (el) {
  mountAeroShards(el, {
    shardColor: '#896ABD',
    accentColor: '#A855F7',
    placement: 'full',
    material: 'glass',
    markers: 'plus',
    count: 1300,
    depthOfField: 0.75,
    vignette: 0.3,
    mouseInteraction: true,
    pulseOnClick: true,
    holdToGather: true,
    onError: () => el.classList.add('aero-fallback')
  });
}
