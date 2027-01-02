// The game synthesizes its effects. Each preview calls the same Sound.fx as gameplay.
const groups = {
  Movement: ['jump', 'super', 'kick', 'dash', 'dive', 'shock', 'land', 'slide', 'spring', 'zip', 'turn', 'back'],
  Collisions: ['smash', 'coo', 'stomp', 'hurt', 'crack', 'fall'],
  Pickups: ['lime', 'chili', 'star'],
  Game: ['boil', 'cold', 'done', 'tick'],
};
const names = {
  super: 'Super jump', kick: 'Wall kick', shock: 'Dive impact', zip: 'Zipline',
  coo: 'Pigeon', cold: 'Gone cold', done: 'Finish', tick: 'Button tap',
};

export default {
  id: 'piping-hot',
  label: 'Piping Hot',
  game: '/piping-hot/',
  info: {
    genre: '2D platformer',
    updated: '2026-12-22',
    description: 'You’re a dumpling with soup to deliver. Race across rooftops before it gets cold.',
    cover: '/piping-hot/studio.webp',
    devices: 'Phone or computer',
    desktopOnly: false,
  },
  initial: 'clip:game',
  assets: [
    { id: 'clip:game', kind: 'clip', label: 'Gameplay', group: 'Interactive', frame: '/piping-hot/' },
    ...Object.entries(groups).flatMap(([group, effects]) =>
      effects.map((id) => ({
        id: 'sound:' + id,
        kind: 'sound',
        label: names[id] ?? id[0].toUpperCase() + id.slice(1),
        group,
        frame: '/piping-hot/effect.html?fx=' + id,
      })),
    ),
  ],
};
