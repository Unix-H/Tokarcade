/* ─────────────────────────────────────────────────────────────
   Meteor Shower · tuning
   Every number you'd want to tweak while play-testing lives here.
   Save the file and reload the page to try a change.
   ───────────────────────────────────────────────────────────── */
window.METEOR_CONFIG = {
  /* look */
  pixelSize: 3,              // how chunky the pixels are (1 = sharp, 4 = very blocky)

  /* the player's ship */
  player: {
    hp: 3000,
    healOnBossKill: 1,       // share of max HP restored after each boss (1 = full heal, 0 = none)
  },

  /* the laser. You start on level 0; every boss you beat moves you up one level. */
  laser: {
    fireRate: 9,             // shots per second while the mouse is held down
    levels: [
      { name: "MK I",   body: 100, core: 150 },
      { name: "MK II",  body: 225, core: 275 },
      { name: "MK III", body: 450, core: 500 },
    ],
  },

  /* meteor types. weight = how often it shows up relative to the others. */
  meteors: {
    normal: { points: 25,  weight: 93, hp: 100, size: 3.4 },
    silver: { points: 150, weight: 6,  hp: 200, size: 2.8 },
    gold:   { points: 250, weight: 1,  hp: 300, size: 2.6 },
  },

  /* the meteor shower gets harder after each boss.
     stage 0 = before boss 1, stage 1 = after boss 1, stage 2 = after boss 2, stage 3 = endless after winning.
     damage  = HP you lose when that meteor hits your ship
     hpMul   = multiplies every meteor's hp
     speed   = how fast meteors fly at you
     spawnEvery / spawnMin = seconds between meteors at the start of the stage / at the fastest
     ramp    = how many seconds the spawn gap shrinks per minute spent in the stage */
  stages: [
    { damage: { normal: 200, silver: 300, gold: 500 }, hpMul: 1,   speed: 54, spawnEvery: 0.8,  spawnMin: 0.35, ramp: 0.25 },
    { damage: { normal: 300, silver: 400, gold: 600 }, hpMul: 2,   speed: 60, spawnEvery: 0.68, spawnMin: 0.3,  ramp: 0.25 },
    { damage: { normal: 400, silver: 500, gold: 700 }, hpMul: 3.5, speed: 66, spawnEvery: 0.58, spawnMin: 0.25, ramp: 0.25 },
    { damage: { normal: 500, silver: 600, gold: 800 }, hpMul: 5,   speed: 72, spawnEvery: 0.5,  spawnMin: 0.2,  ramp: 0.2 },
  ],

  /* bosses, in order. `at` = score that summons the boss.
     barrage = the boss throws meteors at you; grace = it stops so you can hit it freely.
     minions = small saucers that shoot at you; the boss is shielded until they're all gone.
     minionWaves = extra minion waves when the boss drops below these shares of its HP. */
  bosses: [
    {
      at: 2000, name: "RED SAUCER", color: 0xff3b4e, hp: 5000,
      dodge: { speed: 26, every: [0.7, 1.5] },
      barrage: { duration: 7, every: 0.55 },
      grace: { duration: 4.5 },
      meteor: { hp: 100, damage: 100, speed: 34, color: 0xff5a5a },
      minions: null,
    },
    {
      at: 4000, name: "GREEN MOTHERSHIP", color: 0x3dff7a, hp: 10000,
      dodge: { speed: 30, every: [0.6, 1.3] },
      barrage: { duration: 7, every: 0.5 },
      grace: { duration: 4 },
      meteor: { hp: 450, damage: 150, speed: 50, color: 0x3dff7a },
      minions: { count: 6, hp: 450, fireEvery: 2.6, damage: 150, boltSpeed: 26 },
      minionWaves: [],
    },
    {
      at: 6000, name: "BLUE OVERLORD", color: 0x2ad8ff, hp: 20000,
      dodge: { speed: 34, every: [0.5, 1.1] },
      barrage: { duration: 8, every: 0.4 },
      grace: { duration: 3.5 },
      meteor: { hp: 900, damage: 200, speed: 30, color: 0x6fd6ff, mix: [0xff5a5a, 0x3dff7a] },
      minions: { count: 8, hp: 900, fireEvery: 2.2, damage: 200, boltSpeed: 18 },
      minionWaves: [0.5],
      final: true,           // beating this boss wins the game (you can keep playing in endless mode)
    },
  ],

  /* points for things that happen during boss fights (0 keeps the score tied to the meteor shower) */
  bossPoints: { meteor: 0, minion: 0, kill: 0 },

  /* loot crates: rare drops that fly at you like meteors. Shoot one to grab its ability.
     chancePerRound = odds that a crate shows up in the stretch between two bosses (0.5 = 50%)
     window         = when it shows up, as a share of the way to the next boss (0.2–0.8 = somewhere in the middle)
     endlessEvery   = after you've won: points per "round" for the loot roll
     weights        = how likely each ability is relative to the others */
  loot: {
    chancePerRound: 0.5,
    window: [0.2, 0.8],
    endlessEvery: 2000,
    speed: 24,
    weights: { charge: 1, screw: 1, drone: 1 },
    /* MEGA CHARGE: press E or right-click. A huge beam that hits everything along its line.
       damage by round: [before boss 1, after boss 1, after boss 2 and beyond] */
    charge: { damage: [500, 2000, 3500], max: 3 },
    /* REPAIR SCREW: press Q to repair your hull */
    screw: { heal: 1000, max: 3 },
    /* AI DRONE: a little helper that flies next to you and shoots the closest threat.
       duration in seconds; damage per shot by round like the charge; max = drones at once */
    drone: { duration: 90, fireEvery: 1.1, damage: [40, 90, 180], max: 2 },
  },

  /* testing helpers
     startScore = score you start with (e.g. 1950 to meet the first boss within seconds)
     startBoss  = skip ahead: 1 starts as if boss 1 is already beaten (laser upgraded, stage 1 meteors), 2 = after boss 2
     The page also accepts ?score=1950 and ?boss=2 in the URL, so you don't have to edit this file. */
  dev: { startScore: 0, startBoss: 0 },
};
