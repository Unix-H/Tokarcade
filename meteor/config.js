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
    /* overheating: every shot adds heat (out of 100). Heat cools once you stop shooting for `coolDelay` seconds.
       Hit 100 and the gun locks until it has cooled all the way down to `unlockAt`.
       With these numbers, holding the trigger overheats in ~2.5 s; the lockout lasts ~2 s. */
    /* perShot is for MK I; a laser level can override it with its own heatPerShot (see levels below). */
    heat: { perShot: 4.5, cool: 40, coolDelay: 0.2, lockedCool: 50, unlockAt: 0 },
    levels: [
      { name: "MK I",   body: 100, core: 150 },
      { name: "MK II",  body: 225, core: 275, heatPerShot: 0 },   // 0 = never overheats
      { name: "MK III", body: 450, core: 500, heatPerShot: 0 },   // 0 = never overheats
    ],
  },

  /* meteor types. weight = how often it shows up relative to the others.
     speedMul = how much faster than a normal meteor it flies (silver and gold are meant to be hard to catch)
     from     = first stage it can appear in (0 = from the start, 1 = after the Red Saucer, ...)
     hpMul / damageMul = for the newer types: health and damage relative to a normal meteor in the same stage */
  meteors: {
    normal:    { points: 25,  weight: 93, hp: 100, size: 3.4, speedMul: 1 },
    silver:    { points: 150, weight: 6,  hp: 200, size: 2.8, speedMul: 2 },
    gold:      { points: 250, weight: 1,  hp: 300, size: 2.6, speedMul: 2.6 },
    /* EXPLOSIVE: blows up when destroyed, taking out everything within `blast` (chain reactions!) */
    explosive: { points: 40,  weight: 5,  size: 3.2, speedMul: 0.9, from: 0, hpMul: 1,   damageMul: 1.5, blast: 26 },
    /* ICE: if it hits you, your fire rate drops to `freezeRate` for `freeze` seconds */
    ice:       { points: 60,  weight: 4,  size: 3.0, speedMul: 1.1, from: 1, hpMul: 1.5, damageMul: 1,   freeze: 4, freezeRate: 0.5 },
    /* ARMORED: body hits only do `armor` of your damage; hits on the glowing weak spot do `weakMul` */
    armored:   { points: 100, weight: 4,  size: 3.8, speedMul: 0.8, from: 1, hpMul: 2,   damageMul: 1.2, armor: 0.15, weakMul: 1.5 },
  },

  /* combo: every `every` hits in a row bumps the score multiplier (up to `max`).
     `forgive` misses in a row are allowed; one more (or getting hit) resets it */
  combo: { every: 8, max: 4, forgive: 1 },

  /* the meteor shower gets harder after each boss.
     stage 0 = before boss 1, stage 1 = after boss 1, stage 2 = after boss 2, stage 3 = endless after winning.
     damage  = HP you lose when that meteor hits your ship
     hp      = each meteor type's health in that stage. With the laser you have at that point:
               stage 0 (MK I, 100):   normal 1 shot, silver 2, gold 3
               stage 1 (MK II, 225):  normal 2 shots, silver/gold 3
               stage 2 (MK III, 450): normal 2 shots, silver/gold 4
               stage 3 (endless):     normal 4 shots, silver/gold 5
     speed   = how fast meteors fly at you
     spawnEvery / spawnMin = seconds between meteors at the start of the stage / at the fastest
     ramp    = how many seconds the spawn gap shrinks per minute spent in the stage */
  stages: [
    { damage: { normal: 200, silver: 300, gold: 500 }, hp: { normal: 100,  silver: 200,  gold: 300 },  speed: 54, spawnEvery: 0.8,  spawnMin: 0.35, ramp: 0.25 },
    { damage: { normal: 300, silver: 400, gold: 600 }, hp: { normal: 400,  silver: 600,  gold: 600 },  speed: 60, spawnEvery: 0.68, spawnMin: 0.3,  ramp: 0.25 },
    { damage: { normal: 400, silver: 500, gold: 700 }, hp: { normal: 800,  silver: 1600, gold: 1600 }, speed: 66, spawnEvery: 0.58, spawnMin: 0.25, ramp: 0.25 },
    { damage: { normal: 500, silver: 600, gold: 800 }, hp: { normal: 1600, silver: 2100, gold: 2100 }, speed: 72, spawnEvery: 0.5,  spawnMin: 0.2,  ramp: 0.2 },
  ],

  /* bosses, in order. `at` = score that summons the boss.
     dodge   = speed: how fast it moves · every: seconds between direction changes · range: how far left/right and up/down it roams
               snap: how quickly it swings into a new direction (low = smooth gliding arcs, high = sharp turns)
               evade: true = it reads where your crosshair is, glides toward the far side, and swerves when your aim gets close
               weave: size of the constant smooth figure-8 sway on top of its movement (0 = none)
     barrage = the boss throws meteors at you; grace = it stops so you can hit it freely.
     minions = small saucers that shoot at you; the boss is shielded until they're all gone.
     minionWaves = extra minion waves when the boss drops below these shares of its HP.
     swarm   = (Green) every `every` s it sends `count` divers that circle for `circle` s, then dive at you
     beam    = (Blue) every `every` s it stops and charges a laser for `charge` s; deal `interrupt` core damage to stop it,
               otherwise it hits you for `damage` */
  bosses: [
    {
      at: 2000, name: "RED SAUCER", color: 0xff3b4e, hp: 5000,
      dodge: { speed: 46, every: [0.7, 1.2], range: [50, 24], snap: 2.4, evade: true, weave: 9 },
      barrage: { duration: 7, every: 0.55 },
      grace: { duration: 4.5 },
      meteor: { hp: 100, damage: 100, speed: 58, color: 0xff5a5a },
      minions: null,
    },
    {
      at: 4000, name: "GREEN MOTHERSHIP", color: 0x3dff7a, hp: 10000,
      dodge: { speed: 30, every: [0.6, 1.3] },
      barrage: { duration: 7, every: 0.5 },
      grace: { duration: 4 },
      meteor: { hp: 450, damage: 150, speed: 50, color: 0x3dff7a },
      minions: { count: 6, hp: 450, fireEvery: 2.6, damage: 150, boltSpeed: 18 },
      minionWaves: [],
      swarm: { every: 10, count: 4, hp: 225, damage: 250, speed: 30, circle: 1.6 },
    },
    {
      at: 6000, name: "BLUE OVERLORD", color: 0x2ad8ff, hp: 20000,
      dodge: { speed: 34, every: [0.5, 1.1] },
      barrage: { duration: 8, every: 0.4 },
      grace: { duration: 3.5 },
      meteor: { hp: 900, damage: 200, speed: 30, color: 0x6fd6ff, mix: [0xff5a5a, 0x3dff7a] },
      minions: { count: 8, hp: 900, fireEvery: 2.2, damage: 200, boltSpeed: 18 },
      minionWaves: [0.5],
      beam: { every: 13, charge: 3.5, interrupt: 3000, damage: 900 },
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

  /* chiptune music volume (0–1). It can also be turned off in-game with the MUS button. */
  music: { volume: 0.55 },

  /* testing helpers
     startScore = score you start with (e.g. 1950 to meet the first boss within seconds)
     startBoss  = skip ahead: 1 starts as if boss 1 is already beaten (laser upgraded, stage 1 meteors), 2 = after boss 2
     The page also accepts ?score=1950 and ?boss=2 in the URL, so you don't have to edit this file. */
  dev: { startScore: 0, startBoss: 0 },
};
