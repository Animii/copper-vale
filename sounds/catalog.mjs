// Every sound in the game. The generator, the build and the review page all read this list.
//   where  what the player is doing when it plays (shown on the review page)
//   text   the prompt for ElevenLabs. An array gives takes A to E a prompt each
//   sec    seconds to ask for        cut   longest a finished take may be, seconds
//   vol    loudness in the mix, on top of what the game asks for       gap   shortest time between two plays, seconds
//   far    how far it carries, px    vary  random pitch spread, for sounds you hear all the time
//   loop   background bed that fades over itself
const NEAR = 260,
  FAR = 900;
const c = (id, name, where, text, o = {}) => ({ id, name, where, text, sec: 1, cut: 0.6, vol: 0.6, gap: 0.045, far: NEAR, vary: 0, ...o });

export const GROUPS = [
  [
    'Digging',
    [
      c(
        'dig',
        'Dig earth',
        'Tunnelling through soft ground',
        'One single scoop of a pickaxe into soft damp soil, short crumbly earthy crunch, close-up, dry, no reverb',
        { cut: 0.34, vol: 0.375, vary: 0.08 },
      ),
      c(
        'clink',
        'Pick on rock',
        'The pick bounces off granite, or the lift hits it',
        'One single pickaxe strike on hard granite, sharp metallic clink with a short stony ring, close-up, dry',
        { cut: 0.5, vol: 0.25, vary: 0.05 },
      ),
      c(
        'drill',
        'Drill into ore',
        'Boring a hole for a charge',
        'One single hammer blow on an iron hand drill in a rock face, gritty metallic chink with falling stone dust, dry, close-up',
        { cut: 0.4, vol: 0.325, vary: 0.05 },
      ),
      c(
        'fuse',
        'Fuse burning',
        'A lit charge, three seconds to run',
        'Dynamite fuse being lit then hissing and sputtering steadily, crackling sparks, close-up, dry',
        { sec: 3.5, cut: 3.2, vol: 0.2 },
      ),
      c(
        'boom',
        'Explosion',
        'A flint or dynamite goes off',
        'Mining explosion in rock, hard punchy blast with deep low boom, then a short shower of falling stones, powerful',
        { sec: 2.5, cut: 2.3, vol: 1, far: FAR, gap: 0.05, vary: 0.06 },
      ),
      c(
        'crumble',
        'Ground breaks loose',
        'A cave-in starts, or a building collapses',
        'Cave ceiling cracking and giving way, rocks grinding and tumbling, deep earthy rumble',
        { sec: 2.5, cut: 2.2, vol: 0.7, far: FAR, gap: 0.3 },
      ),
      c(
        'slam',
        'Cave-in lands',
        'The fallen block hits the floor',
        'One huge slab of earth and rock slamming onto the ground, heavy dull thud with rubble settling, no explosion',
        { sec: 1.6, cut: 1.4, vol: 1.6, far: FAR, gap: 0.1 },
      ),
    ],
  ],
  [
    'Miner',
    [
      c(
        'step',
        'Footstep',
        'Walking on grass and dirt',
        'One single soft footstep of a leather boot on dry dirt, very short, close-up, dry',
        { cut: 0.24, vol: 0.45, vary: 0.1 },
      ),
      c(
        'jump',
        'Jump',
        'Taking off',
        'Short quick effort of a small person jumping, light cloth rustle and boots leaving dirt, tiny breath, dry',
        { cut: 0.34, vol: 0.325, vary: 0.06 },
      ),
      c('thud', 'Hard landing', 'Dropping from a height', 'One body landing hard on both boots on packed earth, short dull thud, dry', {
        cut: 0.42,
        vol: 0.275,
        vary: 0.05,
      }),
      c(
        'throw',
        'Throw',
        'Throwing a stone, or swinging a fist',
        'One quick short arm swing whoosh throwing a small stone, light airy swish, dry',
        { cut: 0.34, vol: 0.2, vary: 0.08 },
      ),
      c('hit', 'Punch lands', 'Punching a bat, or a stone hits someone', 'One solid cartoon-free punch impact, short meaty smack, dry', {
        cut: 0.34,
        vol: 0.3,
        vary: 0.07,
      }),
      c(
        'ouch',
        'Hurt',
        'Losing health',
        [
          'Short grunt of pain from a gruff male miner, "ugh", dry close voice',
          'Short surprised "ow!" from a young miner, dry close voice',
          'Short sharp "oof" from a stocky miner, dry close voice',
          'Short clenched "agh!" from a female miner, dry close voice',
          'Short breathless "hngh" of pain, game character, dry close voice',
        ],
        { cut: 0.55, vol: 0.25, gap: 0.2, vary: 0.05 },
      ),
      c(
        'death',
        'Miner down',
        'Health runs out',
        [
          'Gruff male miner groans in pain and collapses, fading exhale, dry',
          'Young miner cries out briefly and falls silent, dry',
          'Stocky miner gives a long falling "aaugh" and a body drops on dirt',
          'Female miner gasps, groans and slumps to the ground, dry',
          'Game character defeated, weary falling groan ending in a sigh, dry',
        ],
        { sec: 1.8, cut: 1.5, vol: 0.3 },
      ),
      c('eat', 'Eat bread', 'Healing', 'Two quick crunchy bites of crusty bread and a small chew, close-up, dry', {
        sec: 1.2,
        cut: 0.9,
        vol: 0.25,
      }),
      c(
        'rank',
        'Promotion',
        'A miner gains a rank',
        [
          'Two quick rising notes on a tin whistle, cheerful, short game jingle',
          'Short bright rising brass band flourish, two notes, mining town',
          'Quick rising hammered dulcimer run, three notes, warm',
          'Short rising banjo lick, three plucked notes, cheerful',
          'Two small brass bells struck one after the other, rising, warm',
        ],
        { sec: 1.4, cut: 1.2, vol: 0.25 },
      ),
    ],
  ],
  [
    'Carrying',
    [
      c(
        'take',
        'Pick up',
        'Coal, stone or wood goes in the pack',
        'Small lump of coal grabbed and dropped in a leather bag, one short soft rustle and knock, dry',
        { cut: 0.34, vol: 0.225, vary: 0.05 },
      ),
      c(
        'gem',
        'Pick up treasure',
        'A gold nugget or crystal, or a mopkin brought home',
        [
          'One gold nugget clinking brightly into a pouch with a small warm shimmer',
          'Small crystal picked up, clear glassy ping with a soft sparkle',
          'Two tiny high bell notes, rising, warm, short game pickup',
          'Single plucked music box note with a metallic gold clink',
          'Bright short glockenspiel double note, treasure pickup',
        ],
        { sec: 1, cut: 0.8, vol: 0.225 },
      ),
      c(
        'knock',
        'Stone lands',
        'A thrown stone or lump of ore hits the ground',
        'One fist-sized stone landing on hard ground, single short knock, dry, close-up',
        { cut: 0.3, vol: 0.25, vary: 0.1 },
      ),
      c('wood', 'Wood lands', 'A log drops', 'One short wooden log dropping on hard ground, single hollow knock, dry, close-up', {
        cut: 0.36,
        vol: 0.25,
        vary: 0.08,
      }),
      c(
        'stow',
        'Load and store',
        'Freight falls into the lorry, goods go in the hut or onto a site',
        'One lump of ore dropped into a wooden cart, single dull wooden knock with a slight rattle, dry',
        { cut: 0.36, vol: 0.25, vary: 0.06 },
      ),
      c(
        'lever',
        'Lever and grip',
        'Grabbing the lorry, switching the pump, hooking up a cable',
        'One small iron lever clacking into place, short mechanical click-clack, dry, close-up',
        { cut: 0.34, vol: 0.35, vary: 0.04 },
      ),
      c(
        'coin',
        'Sell',
        'Gold turns into coins',
        [
          'Small handful of coins dropped on a wooden counter, short',
          'Two gold coins clinking together brightly, short',
          'Old mechanical cash register, short ding with coins',
          'A few coins poured into a leather purse, short jingle',
          'Single coin flipped and caught, bright ringing ping',
        ],
        { sec: 1.2, cut: 0.9, vol: 0.225 },
      ),
      c(
        'mop',
        'Mopkin chirp',
        'A lost furry creature hops about',
        [
          'Tiny cute furry creature chirps twice, curious, high soft voice',
          'Small round fluffy creature makes a happy squeaky "mip!"',
          'Baby animal coo with a rising question at the end, cute, short',
          'Small fantasy critter babbles two short syllables, soft and warm',
          'Tiny creature gives a little purring trill, adorable, short',
        ],
        { sec: 1.1, cut: 0.8, vol: 0.375, vary: 0.05 },
      ),
    ],
  ],
  [
    'Wood and building',
    [
      c('chop', 'Chop', 'The axe bites into a tree', 'One single axe chop into a living tree trunk, crisp woody thwack, dry, close-up', {
        cut: 0.4,
        vol: 0.3,
        vary: 0.07,
      }),
      c(
        'creak',
        'Tree starts to fall',
        'The last blow, the trunk leans over',
        'Tall tree trunk creaking, cracking and starting to lean over, wood fibres splitting',
        { sec: 1.8, cut: 1.5, vol: 0.3 },
      ),
      c(
        'timber',
        'Tree lands',
        'The trunk hits the ground',
        'Tall tree crashing onto the forest floor, branches snapping, leaves rustling, heavy thud',
        { sec: 1.8, cut: 1.5, vol: 0.375, far: 420 },
      ),
      c('hammer', 'Hammer', 'Working on a building site', 'One single hammer blow driving a nail into a timber beam, dry, close-up', {
        cut: 0.32,
        vol: 0.25,
        vary: 0.06,
      }),
      c(
        'done',
        'Finished',
        'A building is complete, or a machine has made something',
        [
          'Short warm two-chord flourish on hammered dulcimer, job finished',
          'Short satisfied brass band chord, two notes, job finished',
          'Wooden mallet tap followed by a bright bell, job finished',
          'Short rising accordion chord, cheerful, job finished',
          'Three quick rising plucked guitar notes, warm, job finished',
        ],
        { sec: 1.5, cut: 1.2, vol: 0.225, gap: 0.2 },
      ),
      c('door', 'Door', 'Going in and out of the hut', 'Small wooden cabin door opening with a latch click and a short creak, dry', {
        sec: 1,
        cut: 0.75,
        vol: 0.25,
        vary: 0.04,
      }),
    ],
  ],
  [
    'Machines',
    [
      c(
        'clank',
        'Lorry drops',
        'A vehicle falls off a ledge',
        'Heavy iron mine cart dropping and landing on its wheels, one loud metal clank with rattle',
        { sec: 1.2, cut: 0.8, vol: 0.3, far: 420 },
      ),
      c(
        'saw',
        'Sawmill',
        'A trunk goes through the blade',
        'Circular sawmill blade cutting through a log, steady wood sawing whine, short pass',
        { sec: 1.6, cut: 1.4, vol: 0.225 },
      ),
      c('furnace', 'Foundry', 'Copper is smelting', 'Roaring foundry furnace with bubbling molten metal and bellows, steady', {
        sec: 2.4,
        cut: 2.2,
        vol: 0.2,
        gap: 0.8,
      }),
      c(
        'forge',
        'Workshop',
        'Building a vehicle or a kit',
        'One blacksmith hammer blow on an anvil in a workshop, ringing metal, medium short',
        { cut: 0.7, vol: 0.425, vary: 0.05 },
      ),
      c('bubble', 'Powder lab', 'Mixing explosives', 'Thick chemical liquid bubbling in a glass flask, a few round blops, close-up', {
        sec: 1.4,
        cut: 1.2,
        vol: 0.375,
        vary: 0.05,
      }),
      c(
        'steam',
        'Steam engine',
        'Coal burns, the piston turns',
        'Small vintage steam engine, two slow chuffs of a piston with hissing steam',
        { sec: 1.4, cut: 1.2, vol: 0.2 },
      ),
      c('pump', 'Pump', 'Water goes through the hose', 'Old mechanical water pump, one stroke, wet suction and a gurgle, rhythmic', {
        sec: 1.2,
        cut: 1,
        vol: 0.325,
      }),
      c(
        'grind',
        'Drill head',
        'The mole or the lift cuts through the ground',
        'Large mechanical drill grinding through earth and rock, gritty rumbling, steady',
        { sec: 1.6, cut: 1.3, vol: 0.225, gap: 0.55, vary: 0.05 },
      ),
      c('hum', 'Lift moving', 'The cage goes up or down', 'Old electric mine lift moving, low motor hum with rattling cable, steady', {
        sec: 1.6,
        cut: 1.4,
        vol: 0.4,
        gap: 0.6,
      }),
      c('bell', 'Lift bell', 'Calling the cage', 'One single strike of a brass mine shaft signal bell, clear ring', {
        sec: 1.4,
        cut: 1.2,
        vol: 0.225,
      }),
      c('launch', 'Catapult', 'The arm swings', 'Wooden catapult firing, rope snap, arm swinging with a heavy whoosh and a wooden clunk', {
        sec: 1.2,
        cut: 0.9,
        vol: 0.3,
      }),
      c('rope', 'Grapple out', 'The hook flies', 'Grappling hook thrown, rope uncoiling with a fast light whoosh, dry', {
        cut: 0.6,
        vol: 0.25,
      }),
      c(
        'hook',
        'Grapple bites',
        'The hook catches the ceiling',
        'Iron grappling hook catching on stone, one sharp metal scrape and clink, rope pulled tight',
        { cut: 0.5, vol: 0.25 },
      ),
    ],
  ],
  [
    'Fire, water, weather',
    [
      c('ignite', 'Catches fire', 'A tree or a miner starts to burn', 'Something dry catching fire with a sudden soft whoomp of flame', {
        sec: 1.1,
        cut: 0.9,
        vol: 0.275,
      }),
      c('fire', 'Burning', 'A tree in flames', 'Campfire burning, crackling and popping wood, steady flames, close-up', {
        sec: 2,
        cut: 1.8,
        vol: 0.2,
        gap: 0.5,
      }),
      c('hiss', 'Put out', 'Fire meets water, or lava meets water', 'Hot ember dropped in water, one sharp steam hiss fading out', {
        sec: 1.3,
        cut: 1.1,
        vol: 0.225,
        gap: 0.12,
      }),
      c('splash', 'Splash', 'Falling into water', 'One person dropping into deep water, single full splash with droplets', {
        sec: 1.4,
        cut: 1.1,
        vol: 0.275,
        vary: 0.05,
      }),
      c('thunder', 'Lightning', 'It strikes nearby', 'Close lightning strike, sharp crack followed by rolling thunder', {
        sec: 4,
        cut: 3.6,
        vol: 0.9,
        far: FAR,
        gap: 0.3,
      }),
      c(
        'quake',
        'Earthquake',
        'The whole valley shakes, or the mountain erupts',
        'Deep earthquake rumble, ground shaking, low frequency, stones rattling',
        { sec: 4, cut: 3.8, vol: 0.7, far: FAR, gap: 1 },
      ),
      c('squeak', 'Bat', 'A bat attacks', 'One small cave bat squeaking, two quick high chirps with a wing flutter', {
        sec: 0.8,
        cut: 0.5,
        vol: 0.3,
        vary: 0.08,
      }),
      c(
        'wind',
        'Wind',
        'Runs all the time, louder in a gale, muffled underground',
        'Gentle open valley wind blowing across a hillside, soft steady gusts, no birds, no voices',
        { sec: 12, cut: 12, vol: 0.25, loop: true },
      ),
      c('rain', 'Rain', 'Runs while it rains', 'Steady rain falling on grass and leaves, even and soft, no thunder', {
        sec: 12,
        cut: 12,
        vol: 0.25,
        loop: true,
      }),
    ],
  ],
  [
    'Menus and goals',
    [
      c(
        'ui',
        'Button',
        'Menus and changing items',
        [
          'One tiny soft wooden click, user interface button',
          'One small copper tap, short and muted, user interface button',
          'One soft leather tick, very short, user interface button',
          'One small pebble tap, very short, user interface button',
          'One short muted marimba note, user interface button',
        ],
        { cut: 0.16, vol: 0.16 },
      ),
      c(
        'nope',
        'Not possible',
        'No coins, no room, or bad ground to build on',
        [
          'Two low muted wooden knocks, refusal, user interface',
          'One dull low copper thunk, refusal, user interface',
          'Two low muted marimba notes falling, refusal, user interface',
          'Short low rattle of a locked latch, refusal, user interface',
          'One low muffled drum tap with a small buzz, refusal, user interface',
        ],
        { sec: 0.8, cut: 0.45, vol: 0.21 },
      ),
      c(
        'goal',
        'Goal reached',
        'One goal or lesson is done',
        [
          'Short cheerful four note rising melody on tin whistle and dulcimer',
          'Short rising brass band fanfare, four notes, small mining town band',
          'Short rising banjo and fiddle phrase, cheerful, four notes',
          'Four rising church hand bells, warm and bright, short',
          'Short rising accordion phrase, folk, proud, four notes',
        ],
        { sec: 2, cut: 1.9, vol: 0.25 },
      ),
      c(
        'win',
        'Shift complete',
        'All goals done',
        [
          'Triumphant folk victory jingle, tin whistle, fiddle and drum, three seconds, clear ending',
          'Triumphant colliery brass band victory fanfare, three seconds, clear ending',
          'Joyful bluegrass victory lick, banjo and fiddle, three seconds, clear ending',
          'Warm hammered dulcimer and bells victory melody, three seconds, clear ending',
          'Cheering crew of miners with a short brass and accordion fanfare, clear ending',
        ],
        { sec: 4, cut: 3.8, vol: 0.3 },
      ),
      c(
        'lose',
        'Shift over',
        'The crew is lost',
        [
          'Sad slow falling folk melody on a lone tin whistle, three seconds, ending',
          'Sad falling muted brass band phrase, four notes, ending',
          'Slow falling fiddle phrase, melancholy, three seconds, ending',
          'Slow tolling mine bell with a low falling accordion chord, ending',
          'Falling hammered dulcimer notes in a minor key, melancholy, ending',
        ],
        { sec: 4, cut: 3.6, vol: 0.275 },
      ),
    ],
  ],
];
export const LETTERS = ['A', 'B', 'C', 'D', 'E'];
let n = 0;
export const CUES = GROUPS.flatMap(([group, list]) => list.map((q) => ({ ...q, group, code: String(++n).padStart(2, '0') })));
export const takeName = (cue, letter) => `${cue.code}${letter}-${cue.id}.mp3`;
