var __defProp = Object.defineProperty;
var __name = (target2, value) => __defProp(target2, "name", { value, configurable: true });

// src/worker.ts
import { DurableObject } from "cloudflare:workers";

// src/shared.ts
var titles = [
  "Predict Your Partner",
  "Straight Face Duel",
  "Bullshit Detector",
  "Trivia Blitz",
  "Dirty Minds",
  "Quick Draw",
  "Higher or Lower",
  "Two Brains, One Problem",
  "Truth or Trouble"
];
var wheel = [
  "Dare",
  "Flirt",
  "Truth",
  "Fine",
  "Curse",
  "Mystery",
  "Sip",
  "Dealer\u2019s choice",
  "Sudden death"
];
var powers = [
  "Double Trouble",
  "Time Thief",
  "Sabotage",
  "Plot Armor",
  "Petty Revenge",
  "Insider Information",
  "The Switcheroo",
  "Pandora\u2019s Box",
  "Questionable Insurance",
  "Personal Inconvenience"
];
var templates = [
  "Truth",
  "Dare",
  "Funny rule",
  "Transfer 2 to opponent"
];
var weights = [
  "433212232",
  "111524531",
  "254121113",
  "441141113",
  "153123222",
  "515111211",
  "333333333"
];
function config(p = 6) {
  return {
    preset: p,
    host: 0,
    humor: [1, 1, 2, 2, 2, 1, 2][p],
    flirt: [0, 0, 1, 2, 1, 1, 2][p],
    chaos: [0, 0, 1, 1, 2, 2, 1][p],
    timer: 100,
    minutes: 15,
    rounds: 0,
    games: [...weights[p]].map(Number),
    topics: [3, 3, 3, 3],
    wheel: [3, 2, 3, 2, 2, 3, 0, 2, 1]
  };
}
__name(config, "config");
function valid(c) {
  const d = config();
  return c && Object.keys(c).length === Object.keys(d).length && Object.entries({
    preset: 6,
    host: 4,
    humor: 2,
    flirt: 2,
    chaos: 2,
    timer: 200,
    minutes: 60,
    rounds: 999
  }).every(([k, n]) => Number.isInteger(c[k]) && c[k] >= 0 && c[k] <= n) && c.timer >= 50 && [0, 15, 30, 60].includes(c.minutes) && !(c.minutes && c.rounds) && ["games", "topics", "wheel"].every(
    (k) => Array.isArray(c[k]) && c[k].length === d[k].length && c[k].some(Boolean) && c[k].every((x) => Number.isInteger(x) && x >= 0 && x <= 5)
  );
}
__name(valid, "valid");
var pick = /* @__PURE__ */ __name((a) => a[Math.floor(Math.random() * a.length)], "pick");
function weighted(a) {
  let x = Math.random() * a.reduce((x2, y) => x2 + y, 0);
  return a.findIndex((y) => (x -= y) < 0);
}
__name(weighted, "weighted");
function targetsPlayer(text, names) {
  const normalize = /* @__PURE__ */ __name((x) => x.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(), "normalize");
  const phrase = " " + normalize(text) + " ";
  return /\b(?:seat|player) *(?:one|two|1|2|a|b)\b/.test(phrase) || ["becky", "konrad", ...names].some((n) => {
    const word = normalize(n);
    return word ? phrase.includes(" " + word + " ") : text.includes(n);
  });
}
__name(targetsPlayer, "targetsPlayer");

// src/content.ts
var lines = /* @__PURE__ */ __name((x) => x.trim().split(/\r?\n/), "lines");
var quiz = [
  lines(`Suns over Tatooine?|2|1|3|Depends on rent
Which Rebel hideout needs industrial thermals?|Hoth|Endor|Tatooine|Slough
Han Solo\u2019s famously unreliable ride?|Millennium Falcon|Death Star|Serenity|Ford Fiesta
What business do Basil and Sybil Fawlty run?|Hotel|Funeral parlour|Pub|Anger clinic
The TARDIS usually looks like a British\u2026|Police box|Postbox|Phone booth|Tax return
Which film features a repeated February 2?|Groundhog Day|Jaws|Alien|Payroll
Which band recorded Bohemian Rhapsody?|Queen|ABBA|Oasis|The House of Lords
Which series features the town of Hawkins, Indiana?|Stranger Things|Friends|Frasier|The Weather Channel
An anagram of CINEMA?|Iceman|Mince|Manic|Tax relief`),
  lines(`Bilbo\u2019s party at the start of Fellowship celebrates birthday number\u2026|111|100|99|Classified
How many set out in the Fellowship from Rivendell?|9|7|12|A busload
Siege operator with a breaching hammer?|Sledge|Mute|Doc|Landlord
Who deploys signal jammers in Siege?|Mute|Ash|Thermite|IT support
Mario\u2019s green-clad brother?|Luigi|Wario|Yoshi|Geoff
Which hero wields the Master Sword in Zelda?|Link|Ganon|Kirby|HR
An unmodified standard chess side starts with how many pawns?|8|6|10|One union
What is the maximum roll on one standard d20?|20|19|21|Divorce
Which dragon occupies the Lonely Mountain in The Hobbit?|Smaug|Falkor|Toothless|Graham`),
  lines(`Smallest planet in our solar system?|Mercury|Mars|Venus|A grape
Which planet takes about 243 Earth days to rotate once?|Venus|Mars|Jupiter|Monday
Which planet has moons Phobos and Deimos?|Mars|Earth|Venus|IKEA
Largest planet in our solar system?|Jupiter|Saturn|Neptune|Your ego
Hearts in a typical octopus?|3|8|2|Emotionally unavailable
Which mammal lays eggs?|Platypus|Manatee|Bat|Easter intern
Whose droppings come in cubes?|Wombat|Koala|Panda|Minecraft accountant
Chemical symbol for gold?|Au|Ag|Gd|\xA3\xA3
Which particle carries negative electric charge?|Electron|Proton|Neutron|A bad review`),
  lines(`Year of the Great Fire of London?|1666|1566|1766|Last Tuesday
In which year did Titanic sink?|1912|1902|1921|Spoilers
Apollo 11 lunar landing year?|1969|1965|1972|The year of cheese
Which century includes 1801?|19th|18th|17th|A long one
Roman numeral for 500?|D|M|C|LOL
How many minutes in a week?|10080|8640|14400|Four on holiday
Binary 1011 in decimal?|11|13|9|Computer says no
Sides of a dodecagon?|12|10|20|Depends on politics
How many squares of all sizes on a standard chessboard?|204|64|128|A suspicious amount`)
];
var predictions = lines(`The snowplough arrives. What am I hiding?|Dishes|My search history|A second snowplough
My fantasy tavern job?|Bard\u2019s accountant|Potion taster|Hot villain
Which hill will I die on?|Thermostat|Dishwasher loading|Canon accuracy
Which minor power would corrupt me?|Skip queues|Mute strangers|Summon chips
My ideal spaceship cabin?|Panoramic|Soundproof|Next to snacks
Which Siege callout describes me?|One upstairs|No intel|Friendly fire
My apocalypse luxury?|Wi-Fi|Clean socks|Fancy cheese
What would my ghost haunt?|Group chat|Fridge|An ex\u2019s printer
My wizarding speciality?|Laundry|Revenge|Excel
My preferred date disaster?|Rain|Wrong town|Surprise parents
My most romantic gesture?|Make tea|Share fries|Fix the router
Which compliment works fastest?|Clever|Gorgeous|Excellent parking
Where do I want a weekend away?|Remote cabin|Bright city|Our bed
My weakness?|Eye contact|Rolled sleeves|An actual plan
What gets me into trouble?|A wink|A double dare|A hotel robe
My seductive soundtrack?|Jazz|Heavy metal|Dishwasher finished
What would I wear to flirt?|Suit|Oversized shirt|Just confidence
My ideal midnight text?|Come over|I brought dessert|Door\u2019s unlocked`);
var pickup = lines(`I\u2019ve listed you as the reason for my late return.
I\u2019d let you choose which side of the USB goes in first.
You make me want to update my emergency contact.
I bought a two-person kayak. This is now a financial discussion.
I\u2019ve made room for you in my will. Please stop checking the stairs.
You had me at \u201CI\u2019ve already cancelled it.\u201D
I\u2019d fight a goose for you. One of the smaller civil ones.
My heart says yes. The parish council has requested diagrams.
I saved the good potato for you. Don\u2019t make this weird.
I\u2019d share my last health potion. Please initial here.
You\u2019re the only person I\u2019d unmute during a boss fight.
I want to grow old and complain about your preferred supermarket.
You\u2019ve got the sort of face that makes me forget my PIN.
I\u2019d cross Middle-earth for you, subject to rail replacement.
I brought protection. It\u2019s a warranty on the electric blanket.
I\u2019ve got heated seats and a shocking disregard for bedtime.
I\u2019d like to escalate this cuddle to senior management.
My robe has two pockets and a dangerously short notice period.
I\u2019m very good with knots. Mainly in necklace chains.
Is this tension mutual or should I loosen the fitted sheet?
I\u2019ve drawn a bath. The proportions are filthy.
My safe word is Worcestershire. We should practise.
I can get this off in seconds. It\u2019s a clip-on bow tie.
Let\u2019s fog up the windows and write an appeal.`);
var dirty = lines(`I go in stiff and come out floppy after a hot soak.|Spaghetti|A key|A whisk
Rub my little head against the strip and I get hot.|Match|Pencil|Spoon
Pull me down slowly to reveal what\u2019s inside your trousers\u2019 pocket.|Zip|Belt|Sock
I have a rubber tip and undo your mistakes.|Pencil|Boot|Bicycle
You blow me up and tie off my end at parties.|Balloon|Candle|Streamers
I\u2019m screwed hard into the wall and hold your dressing gown.|Hook|Tap|Curtain
I vibrate in your mouth twice a day for dental reasons.|Electric toothbrush|Fork|Floss
Slip a finger in my ring and pull until I fizz.|Soda can|Tea bag|Doorbell
I\u2019m long, green and sliced thin for a spa day.|Cucumber|Lime|Pea
Two fingers in my holes and I cut through your paperwork.|Scissors|Stapler|Envelope
I get wetter the more I dry your body.|Towel|Soap|Hair dryer
I have a shaft, open wide and protect you in wet weather.|Umbrella|Boot|Drain
Pump me until I\u2019m firm enough to ride on the road.|Bike tyre|Saddle|Handlebar
Put me in your mouth and suck until only a stick remains.|Lollipop|Ice cube|Biscuit
Turn me on and I\u2019ll make the bedroom ceiling spin.|Ceiling fan|Lamp|Radio
I\u2019m a little prick that pulls thread behind it.|Needle|Cactus|Hedgehog
I drip when hot and shrink over a birthday cake.|Candle|Cherry|Napkin
You straddle me and stroke the water with a paddle.|Kayak|Surfboard|Pier`);
var facts = lines(`A wombat makes roughly cube-shaped droppings.
An octopus normally has three hearts.
The platypus is an egg-laying mammal.
A full rotation of Venus takes longer than its year.
Mars has exactly two known moons.
The Titanic sank before the First World War.
A chessboard contains 204 squares if you count every size.
The year 1900 was not a Gregorian leap year.
A week contains more than ten thousand minutes.
A dozen dozen is called a gross.
There are more ways to order five books than minutes in an hour.
The first human Moon landing happened in the sixties.`);
var fake = lines(`A town hired a goose as its official parking inspector.
A knight challenged a sundial to a duel for being late.
A hotel began charging couples by the argument.
A submarine crew elected a potato captain for tax reasons.
A museum insured a silence for four million pounds.
An astronaut smuggled a full-size harp aboard a lunar lander.
A wizard-themed wedding was annulled for insufficient fog.
A village made eye contact with the mayor taxable.
A king had his shadow tried for treason.
A police department trained snails to locate stolen lettuce.
A university awarded a doctorate in competitive shrugging.
A railway company offered discounts for convincing ghost sightings.`);
var challenges = lines(`Confess a petty grudge against a kitchen utensil.
Pitch a luxury funeral for a dead battery.
What would your autobiography conveniently omit?
Give the sofa a brutally honest performance review.
What childish lie did you defend for too long?
Deliver a five-second resignation from adulthood.
What tiny purchase makes you feel powerful?
Explain your worst habit as a premium feature.
Which fictional villain would you hire as a therapist?
Read the room an apology from the weather.
Admit a ridiculous thing you once Googled.
Name a crime you\u2019d commit if the penalty were a biscuit.
What detail did you first notice about your partner?
Describe your perfect lazy date in seven words.
Sell your partner\u2019s best quality like a used car.
Give a sincere compliment with an absurdly formal ending.
What tiny thing they do still distracts you?
Describe your first impression as a film rating.
Whisper a scandalous review of their outfit.
Name your most effective flirting tactic.
Give a household chore a wildly seductive title.
What would you put on a private hotel door sign?
Pitch a kiss like a very risky investment.
Describe an irresistible date using only menu items.`);
var quantities = lines(`Earth days per Venus rotation, nearest day|243
Hearts in six octopuses|18
Minutes in a fortnight|20160
Year Titanic sank|1912
Bilbo\u2019s age at his big farewell party|111
Possible orders of six different books|720
Squares of all sizes on an 8\xD78 grid|204
Seconds in a day of 24 hours|86400
Year of the Great Fire of London|1666
Dots on two standard six-sided dice, all faces|42
Years between Titanic sinking and Apollo 11 landing (calendar years)|57
Moons of Mars|2
Edges of a cube|12
Bits in 17 octets|136
Minutes in a non-leap year|525600
Fellowship members squared|81
Different outcomes for two distinct d20s|400
Number represented by Roman XLIX|49`);

// src/games.ts
function draw(s, key, list) {
  let used = s.used[key] ??= [];
  let fresh2 = list.filter((x2) => !used.includes(x2));
  if (!fresh2.length) {
    used = s.used[key] = [];
    fresh2 = list;
  }
  const x = pick(fresh2);
  used.push(x);
  return x;
}
__name(draw, "draw");
function choices(line) {
  const [q, right, ...rest] = line.split("|");
  rest.splice(Math.floor(Math.random() * (rest.length + 1)), 0, right);
  return { q, options: rest, right: rest.indexOf(right) };
}
__name(choices, "choices");
var both = [0, 1];
var publicPart = /* @__PURE__ */ __name((s, i) => ({ q: s.p.q, options: s.p.options }), "publicPart");
var check = /* @__PURE__ */ __name((s, i, v) => Number.isInteger(v) && !!s.p.options[v], "check");
var grade = /* @__PURE__ */ __name((s) => both.map((i) => s.a[i] === s.p.right), "grade");
var reveal = /* @__PURE__ */ __name((s) => "Answer \u2022 " + s.p.options[s.p.right], "reveal");
function game(id, tags, seconds, rules, reminders, init, project = publicPart, accept = check, resolve2 = grade, answer = reveal) {
  return {
    id,
    title: titles[id],
    tags,
    seconds,
    rules,
    reminders: reminders.split("|"),
    single: true,
    init,
    project,
    accept,
    resolve: resolve2,
    answer
  };
}
__name(game, "game");
var games = [
  game(
    0,
    "prediction romance",
    25,
    "Pick your own answer, then predict theirs. Each correct prediction wins independently.",
    "Read their mind.|Choose yours first, then theirs.",
    (s) => {
      const [q, ...options] = draw(
        s,
        "predict",
        predictions.slice(0, 9 + s.c.flirt * 5)
      ).split("|");
      return { q, options };
    },
    publicPart,
    (s, i, v) => Array.isArray(v) && v.length === 2 && v.every((x) => check(s, i, x)),
    (s) => both.map(
      (i) => s.a[i]?.[1] !== void 0 && s.a[i][1] === s.a[1 - i]?.[0]
    ),
    (s) => both.map(
      (i) => s.names[i] + ": " + ((Array.isArray(s.a[i]) ? s.a[i] : [])?.map((x) => s.p.options[x]).join(" \u2192 guessed ") || "timeout")
    ).join(" \u2022 ")
  ),
  game(
    1,
    "comedy",
    40,
    "Reader, deliver the supplied terrible pickup line. The other player may fire back with one of their own. First to laugh loses; the other wins. Report honestly; matching reports or a self-admission decide the result.",
    "First laugh loses. Confessions count.|Deliver the line, then let your partner fire back.",
    (s) => ({
      q: draw(s, "pickup", pickup.slice(0, 14 + 5 * s.c.flirt)),
      style: pick([
        "Librarian",
        "Medieval knight",
        "Doctor",
        "Headmaster",
        "Politician apologising",
        "Estate agent",
        "Alien customs officer"
      ]) + " \u2022 " + pick(
        [
          "disappointed",
          "seething",
          "breathless",
          "dramatic whisper",
          "overjoyed",
          "suspicious"
        ].slice(0, 2 + 2 * s.c.humor)
      ) + " \u2022 " + pick(
        [
          "free delivery",
          "optional invented accent",
          "pause after every third word",
          "no blinking if possible",
          "address a tiny jury"
        ].slice(0, 1 + 2 * s.c.chaos)
      ),
      options: ["Nobody laughed", "I laughed first", "They laughed first", "Both laughed at once"]
    }),
    (s, i) => ({
      ...publicPart(s, i),
      q: i === s.role ? s.p.style + " \u2014 \u201C" + s.p.q + "\u201D" : "Listen to " + s.names[s.role] + ". Try not to laugh, and fire back with your own terrible line. Report who laughed first."
    }),
    check,
    (s) => { const a = s.a; const lost = [a[0] === 1 || (a[0] === 3 && a[1] === 3), a[1] === 1 || (a[0] === 3 && a[1] === 3)]; return both.map(i => !lost[i] && lost[1-i]); },
    (s) => "First-laugh reports \u2022 " + s.a.map((x) => s.p.options[x] ?? "timeout").join(" / ")
  ),
  game(
    2,
    "bluff",
    55,
    "Speaker, defend your supplied claim as real. Listener, interrogate them and judge the supplied claim before time runs out. On one phone the speaker locks first.",
    "Defend the claim. Detect the lie.|Interrogate freely. Trust sparingly.",
    (s) => {
      const right = pick([0, 1]);
      return {
        q: draw(s, right ? "fake" : "fact", right ? fake : facts),
        right,
        options: ["Real", "Invented"]
      };
    },
    (s, i) => i === s.role ? {
      q: (s.p.right ? "Invented" : "Real") + " \u2022 " + s.p.q,
      options: ["Claim delivered"]
    } : {
      q: "Interrogate " + s.names[s.role] + ". Is their claim genuine?",
      options: s.p.options
    },
    (s, i, v) => i === s.role ? v === 0 : check(s, i, v),
    (s) => both.map(
      (i) => s.a[i] !== -1 && (i === s.role ? s.a[1 - i] !== s.p.right : s.a[i] === s.p.right)
    ),
    (s) => s.p.q + " \u2022 " + s.p.options[s.p.right]
  ),
  game(
    3,
    "quiz",
    15,
    "Pick the correct answer before the clock expires. Both may score.",
    "One answer. No consulting the cat.|Beat the clock.",
    (s) => {
      const t = weighted(s.c.topics);
      return choices(draw(s, "topic" + t, quiz[t]));
    }
  ),
  game(
    4,
    "wordplay",
    18,
    "Find the innocent solution to a suspicious riddle.",
    "Keep it clean.|Think household objects.",
    (s) => choices(draw(s, "dirty", dirty))
  ),
  game(
    5,
    "reflex",
    10,
    "Tap only on GO. Early taps lose. Fastest server arrival wins, within 100 ms ties. Network delay counts. Shared phone takes turns.",
    "GO means go. Everything else lies.|Wait for GO.",
    (s) => ({ q: "Wait for GO", options: ["Tap"] }),
    (s, i) => ({ ...publicPart(s, i), signal: s.start[i] + s.delay[i] }),
    check,
    (s) => both.map((i) => {
      let t = s.rt[i], u = s.rt[1 - i];
      return t != null && t >= 0 && (u == null || u < 0 || t <= u + 100);
    }),
    (s) => s.rt.map((t) => t == null ? "timeout" : t < 0 ? "jumped" : t + " ms").join(" / ")
  ),
  game(
    6,
    "estimate",
    16,
    "Is the actual quantity higher or lower than my estimate?",
    "Higher or lower?|Audit my estimate.",
    (s) => {
      let [q, n] = draw(s, "quantity", quantities).split("|"), right = pick([0, 1]);
      return {
        q: q + " \u2022 " + (+n + (right ? 1 : -1) * Math.ceil(+n * pick([0.02, 0.07, 0.14, 0.23]))),
        right,
        n,
        options: ["Higher", "Lower"]
      };
    },
    publicPart,
    check,
    grade,
    (s) => "Exact value \u2022 " + s.p.n
  ),
  game(
    7,
    "cooperation",
    30,
    "Share clues aloud. Both must enter the right total. On one phone, first memorise your clue and hand over, then solve together.",
    "Two clues, one total.|Share your numbers aloud.",
    (s) => {
      const pair = draw(
        s,
        "pair",
        Array.from(
          { length: 400 },
          (_, i) => [i % 20 + 2, Math.floor(i / 20) + 3].join(",")
        )
      ).split(",").map(Number);
      const [theme, a, b] = pick([
        [
          "Total the unpaid minibar bill",
          "cocktails",
          "emotional support olive"
        ],
        ["Count the dragon hoard", "bags of coins", "loose change pile"],
        ["Price the royal funeral", "professional mourners", "coffin upgrade"],
        ["Calculate spaceship fuel", "engines", "heated cupholder"],
        ["Total damage in the dungeon", "sword strikes", "vicious review"]
      ]);
      const count = pick([2, 3, 4]);
      const n = pair[0] * count + pair[1];
      return {
        ...choices(theme + "|" + [n, n - 1, n + 2, n + 4].join("|")),
        clues: [
          count + " " + a + " at " + pair[0] + " each",
          "One " + b + " at " + pair[1]
        ]
      };
    },
    (s, i) => ({ ...publicPart(s, i), q: s.p.q + " \u2022 " + s.p.clues[i] }),
    check,
    (s) => Array(2).fill(grade(s).every(Boolean))
  ),
  game(
    8,
    "personal",
    45,
    "Answer or complete your prompt aloud. Pass freely to sit this one out, with no lost points.",
    "Consent first. Pass freely.|Speak or pass.",
    (s) => ({
      tasks: both.map(
        () => draw(s, "task", challenges.slice(0, 12 + 6 * s.c.flirt))
      ),
      options: ["Done"]
    }),
    (s, i) => ({ q: s.p.tasks[i], options: s.p.options }),
    check,
    (s) => s.a.map((x) => x === 0),
    (s) => "The transcript has been shredded."
  )
];

// src/hosts.ts
var scripts = [
  [
    "Proceed under subsection \u201Cbecause\u201D.",
    "Your objection has been laminated.",
    "A statistically significant nuisance.",
    "The committee has misplaced its dignity."
  ],
  [
    "Well. This is happening.",
    "I had nearly enjoyed that.",
    "Some fireworks were considered.",
    "I shall raise one eyebrow."
  ],
  [
    "The moon has sent instructions by trout.",
    "The trout retracts its testimony.",
    "A tiny duke has hatched!",
    "My accountant has become a staircase."
  ],
  [
    "I am watching both of you alphabetically.",
    "Complaint upheld out of spite.",
    "I demand a recount of my feelings.",
    "This will affect your parking privileges."
  ],
  [
    "I\u2019ve unplugged the grown-ups.",
    "Into the bin with that little monster.",
    "Someone wake the leaderboard!",
    "Absolute carnage in the soft furnishings."
  ]
];
function comment(s, type = 0) {
  return scripts[s.c.host][type];
}
__name(comment, "comment");
function explain(s, g) {
  return comment(s) + " " + (s.seen.includes(g.id) ? pick(g.reminders) : g.rules);
}
__name(explain, "explain");
function summary(s, w, old) {
  const winner = w[0] === w[1] ? -1 : w[0] ? 0 : 1;
  let line = winner < 0 ? w[0] ? "Joint triumph." : "A double vacancy at the top." : s.names[winner] + " takes it! " + (s.streak[winner] > 1 ? s.streak[winner] + " straight." : "");
  if (s.g === 2 && w[1 - s.role]) {
    s.stats[s.role].fails++;
    line += " " + s.names[s.role] + " was rumbled.";
  }
  if (old !== s.leader && s.leader >= 0)
    line += " " + s.names[s.leader] + " takes the lead.";
  return line + " " + comment(s, w.some(Boolean) ? 2 : 3);
}
__name(summary, "summary");
function award(s, i) {
  const t = s.stats[i];
  return t.back ? "Biggest Victim of Their Own Actions" : t.broke ? "Minister of Fiscal Regret" : t.fails ? "Minister of Misinformation" : t.boo ? "Chief Heckler" : s.leader === i ? "Petty Rival of the Evening" : "Excellence in Questionable Romance";
}
__name(award, "award");

// src/engine.ts
var ids = [0, 1];
var uuid = /* @__PURE__ */ __name(() => crypto.randomUUID(), "uuid");
var fresh = /* @__PURE__ */ __name(() => ({ boo: 0, fails: 0, broke: 0, back: 0 }), "fresh");
function create(b, now = Date.now()) {
  if (!valid(b.c) || typeof b.single !== "boolean" || b.single && (typeof b.partner !== "string" || !b.partner.trim() || b.partner.length > 40))
    return;
  return {
    names: b.single ? [b.name.trim(), b.partner.trim()] : [b.name.trim()],
    single: b.single,
    c: b.c,
    keys: [uuid()],
    live: [false, false],
    phase: "waiting",
    expires: now + 864e5,
    score: [0, 0],
    hasScoredPoints: [false, false],
    stats: [fresh(), fresh()],
    leader: -1,
    streak: [0, 0],
    cards: [],
    used: {},
    ratings: {},
    seen: [],
    history: [],
    n: 0,
    events: [],
    inv: ids.map(
      () => Object.fromEntries(
        powers.map((_, j) => [j, b.c.preset === 5 || j < 3 ? 1 : 0])
      )
    ),
    cursed: [false, false],
    blocked: [false, false],
    roundId: uuid(),
    processed: []
  };
}
__name(create, "create");
function choose(s) {
  const fav = [3, 1, 6, 5, 8][s.c.host];
  let weights2 = s.c.games.map(
    (v, i) => v * (i === fav ? 1.5 : 1) * (s.ratings[i] ?? 1)
  );
  if (weights2.filter(Boolean).length > 1) weights2[s.g] = 0;
  return weighted(weights2);
}
__name(choose, "choose");
function turn(s, i) {
  s.turn = i;
  s.open = !s.single;
}
__name(turn, "turn");
function round(s, now, replace = false) {
  s.hostEvent=replace?"boo":null;
  if (!replace) {
    s.sudden = s.nextSudden;
    s.nextSudden = false;
    if (s.sudden || s.n % 3 === 0 || !s.c.games[s.g] || s.afterSudden)
      s.g = s.sudden ? 5 : choose(s);
    s.afterSudden = s.sudden;
    s.role = s.n % 2;
    s.bets = [null, null];
    s.power = [null, null];
    s.duels = [false, false];
    s.line = explain(s, games[s.g]);
    if (!s.seen.includes(s.g)) s.seen.push(s.g);
  }
  s.roundId = uuid();
  s.processed = [];
  s.phase = "ready";
  s.court = null;
  s.ready = [false, false];
  s.a = [null, null];
  s.rt = [null, null];
  s.end = [0, 0];
  s.start = [0, 0];
  s.proposal = null;
  s.clued = false;
  s.passed = [false, false];
  s.p = games[s.g].init(s);
  turn(s, s.role);
  if (replace) {
    if (s.single) s.phase = "handoff";
    else begin(s, now);
  }
}
__name(round, "round");
function begin(s, now) {
  s.phase = "count";
  s.until = now + 3e3;
  s.delay = ids.map(() => 1600 + Math.floor(Math.random() * 2300));
}
__name(begin, "begin");
function target(s, i, p) {
  return s.power[1 - i] === p && s.power[i] !== 3;
}
__name(target, "target");
function play(s, now) {
  s.phase = "play";
  for (const i of ids)
    if (!s.single || i === s.turn) {
      s.start[i] = now;
      s.end[i] = now + Math.max(
        s.g === 5 ? 6500 : 3500,
        games[s.g].seconds * 10 * s.c.timer - (target(s, i, 1) ? 3e3 : 0) - (s.cursed[i] ? 1500 : 0)
      );
    }
}
__name(play, "play");
function finishInput(s, i, now) {
  s.end[i] = 0;
  if (s.single && s.a[1 - i] === null) {
    s.phase = "handoff";
    turn(s, 1 - i);
  } else if (s.a.every((x) => x !== null)) resolve(s, now);
}
__name(finishInput, "finishInput");
function money(s, i, n) {
  const old = s.score[i];
  s.score[i] = Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, old + n));
  if (s.score[i]) s.hasScoredPoints[i] = true;
  if (old && s.hasScoredPoints[i] && !s.score[i]) {
    s.stats[i].broke++;
    s.line += " Bankruptcy for " + s.names[i] + "!";
    spin(s, i, true);
  }
  const lead = Math.sign(s.score[1] - s.score[0]);
  s.leader = lead === 0 ? -1 : lead > 0 ? 1 : 0;
}
__name(money, "money");
function gift(s, i) {
  s.inv[i][Math.floor(Math.random() * 10)]++;
}
__name(gift, "gift");
function resolve(s, now) {
  if (s.phase !== "play" || s.a.includes(null)) return;
  const g = games[s.g], w = g.resolve(s).map((v, i) => v && s.a[i] !== -1), old = s.leader, pre = [...s.score];
  s.proposal = null;
  s.phase = "result";
  s.line = "";
  s.answer = g.answer(s);
  s.ready = [false, false];
  s.votes = [0, 0];
  s.cursed = [false, false];
  const voided = s.passed.some(Boolean);
  const base = w.map((x) => x ? 3 : 0);
  if (!voided && s.power.includes(6) && !s.power.includes(3) && !s.a.includes(-1))
    base.reverse();
  const delta = ids.map((i) => {
    const p = s.power[i], win = w[i];
    if (s.passed[i]) {
      if (p !== null) s.inv[i][p]++;
      return 0;
    }
    s.streak[i] = win ? s.streak[i] + 1 : 0;
    s.blocked[i] = p === 2;
    let n = (target(s, i, 2) ? 0 : base[i]) * (p === 0 ? 2 : 1) + (s.streak[i] >= 3 ? 1 : 0);
    if (s.g === 1 && [1, 3].includes(s.a[i])) n--;
    if (p === 7) n += pick([3, -2]);
    if (!voided && s.duels.every(Boolean))
      n += win === w[1 - i] ? 0 : win ? 2 : -2;
    n += win ? s.bets[i] : p === 8 ? 0 : -s.bets[i];
    if (Math.random() < 0.18 + 0.12 * s.c.chaos) gift(s, i);
    return p === 3 ? Math.max(0, n) : n;
  });
  for (const i of ids)
    if (!voided && target(s, i, 4) && !w[1 - i] && pre[i] + delta[i] > 0) {
      delta[i]--;
      delta[1 - i]++;
    }
  ids.forEach((i) => money(s, i, delta[i]));
  s.line = (voided ? "Pass accepted. No questions asked." : summary(s, w, old)) + s.line;
  if (s.g === 0) s.history = s.a.map((a) => s.p.options[a[0]] ?? "timeout");
  s.delta = s.score.map((x, i) => x - pre[i]);
  s.w = w;
  s.n++;
  if (s.n % 9 === 0) spin(s, pick(ids));
  if (s.cards.length && (s.n % 3 === 0 || Math.random() < 0.1 * s.c.chaos))
    s.events.push({ card: pick(s.cards), i: pick(ids) });
  turn(s, s.role);
}
__name(resolve, "resolve");
function spin(s, i, safe = false) {
  let k = weighted(s.c.wheel);
  if (safe && k === 3 && s.c.wheel.some((v, j) => v && j !== 3))
    k = weighted(s.c.wheel.map((v, j) => j === 3 ? 0 : v));
  s.events.push({ i, k });
}
__name(spin, "spin");
function advance(s, now) {
  if (s.finish) { s.phase = "done"; s.line = s.leader < 0 ? "Shared custody of the trophy." : s.names[s.leader] + " wins the evening!"; return; }
  if (s.events.length) {
    const { i, k, card } = s.events.shift(), j = 1 - i;
    s.roundId = uuid();
    s.processed = [];
    s.phase = "event";
    s.ready = [false, false];
    s.proposal = null;
    turn(s, i);
    s.event = k ?? -1;
    s.line = comment(s, 3) + " " + s.names[i] + " \u2022 ";
    if (card) {
      const back = i === card.author;
      if (back) s.stats[i].back++;
      s.line += (back ? "You wrote your own downfall! " : "") + templates[card.kind] + " by " + s.names[card.author] + " \u2014 " + card.text;
      if (card.kind === 3) {
        const n = Math.min(2, s.score[i]);
        money(s, i, -n);
        money(s, j, n);
      }
    } else {
      const task = [
        pick([
          "Give your glass a formal warning.",
          "Speak like a nervous lift for ten seconds.",
          "Apologise to the carpet."
        ]),
        pick(challenges.slice(12, 18)),
        pick(challenges.slice(0, 12).filter((_, a) => a % 2 === 0)),
        "Lose 2 points.",
        "Next round is 1.5 seconds shorter for you.",
        "A secret power has arrived.",
        "Optional sip of water, mocktail or cocktail.",
        "Let " + s.names[j] + " assign you a playful challenge.",
        s.c.games[5] ? "Next up, one Quick Draw showdown." : "Sudden death \u2022 first to laugh in the next ten seconds loses bragging rights."
      ][k];
      s.line += wheel[k] + " \u2014 " + task;
      if (k === 3) money(s, i, -2);
      if (k === 4) s.cursed[i] = true;
      if (k === 5) gift(s, i);
      if (k === 8 && s.c.games[5]) s.nextSudden = true;
    }
    return;
  }
  if (s.c.rounds && s.n >= s.c.rounds || s.stop && now >= s.stop || s.finish) {
    s.phase = "done";
    s.line = s.leader < 0 ? "Shared custody of the trophy." : s.names[s.leader] + " wins the evening!";
    return;
  }
  round(s, now);
}
__name(advance, "advance");
function frozen(s) {
  return s.manual || s.offline;
}
__name(frozen, "frozen");
function freeze(s, now) {
  if (frozen(s)) {
    s.pausedAt ??= now;
    return;
  }
  if (s.pausedAt == null) return;
  const d = now - s.pausedAt;
  for (const k of ["until", "stop"]) if (s[k]) s[k] += d;
  for (const a of [s.start, s.end])
    if (a) {
      for (const i of ids) if (a[i]) a[i] += d;
    }
  s.pausedAt = null;
}
__name(freeze, "freeze");
function connection(s, i, on, now = Date.now()) {
  tick(s, now);
  s.live[i] = on;
  if (s.phase === "waiting") {
    if (s.live[0] && (s.single || s.live[1])) {
      s.stop = s.c.minutes ? now + s.c.minutes * 6e4 : 0;
      round(s, now);
    }
  } else {
    s.offline = !s.live[0] || !s.single && !s.live[1];
    freeze(s, now);
  }
}
__name(connection, "connection");
function deadline(s) {
  return Math.min(
    s.expires,
    ...frozen(s) ? [] : s.phase === "count" ? [s.until] : s.phase === "play" ? s.end.filter(Boolean) : []
  );
}
__name(deadline, "deadline");
function tick(s, now = Date.now()) {
  if (frozen(s)) return;
  if (s.phase === "count" && now >= s.until) play(s, s.until);
  if (s.phase === "play") {
    for (const i of ids)
      if (s.end[i] && now >= s.end[i]) {
        s.a[i] = -1;
        if (s.single && s.g === 7) s.a[1 - i] = -1;
        finishInput(s, i, now);
      }
  }
}
__name(tick, "tick");
function allowed(s, i) {
  return !s.single || s.turn === i && s.open;
}
__name(allowed, "allowed");
// Petty Court: optional, once per round, with real and unpredictable score changes.
var courtTypes = ["The answer was ambiguous", "Timing / technical issue", "The rules were unclear", "The recording is correct", "A matter of basic etiquette", "Other petty grievance", "Fishing for answers", "Deliberate distraction", "Snack crimes"];
function localVerdict(s,c,rng=Math.random) {
  const [a,b]=c.claims,n=s.names, before=[...s.score];
  const choose=items=>items[Math.floor(rng()*items.length)];
  const roll=rng();
  let finding, favored=null, reason, requested=[0,0];
  if(roll<0.8){
    // A slight preference for the official record, otherwise gloriously arbitrary.
    const record=a.type===3&&b.type!==3?0:b.type===3&&a.type!==3?1:null;
    favored=record!==null&&rng()<0.65?record:Math.floor(rng()*2);
    const other=1-favored;
    finding="favor";
    reason=choose([
      "The Court prefers your attitude. Not your argument. Your attitude.",
      "I have decided that your nonsense is marginally more organised.",
      "You have somehow made the other person's complaint seem more irritating.",
      "I am awarding points for an argument I would ordinarily refuse to hear.",
      "Your case has the advantage of being the one I feel like agreeing with.",
      "You have been awarded a judicial victory on the grounds that I have lost patience.",
      "Your argument made me think for less time. That is a public service."
    ]);
    const remedy=rng();
    // A favored player always receives at least a point; sometimes the opponent also gets fined.
    requested[favored]=remedy<0.20?3:remedy<0.55?2:1;
    if(remedy>=0.35 && remedy<0.75) requested[other]=-1;
    if(remedy>=0.75) requested[other]=-2;
    if(remedy>=0.75) reason+=" The other party is fined for wasting my time.";
  }else if(roll<0.90){
    finding="fine";
    requested=[-1,-1];
    reason="Both of you have wasted my evening. Each owes the Court one point.";
  }else if(roll<0.95){
    finding="bonus";
    requested=[1,1];
    reason="I award you both one point for having the audacity to involve me in this.";
  }else{
    finding="dismissed";
    reason="I refuse to dignify this with arithmetic. Case dismissed.";
  }
  // Use the actual score ledger, retaining the zero floor and updating the leader.
  ids.forEach(i=>{if(requested[i])money(s,i,requested[i]);});
  c.delta=s.score.map((x,i)=>x-before[i]);
  c.finding=finding;c.favored=favored;
  const lead=favored===null?"":n[favored]+", the Court finds in your favor. ";
  const amounts=n.map((name,i)=>name+": "+(c.delta[i]>0?"+":"")+c.delta[i]+" points").join(" • ");
  return lead+reason+" "+amounts+".";
}
// Milton's recordings are chosen here, once, in the shared game state. Every phone
// plays the same choice after a reload, a missed update or a late join. This never
// reads or changes scores, and "last" survives between hearings to avoid repeats.
function miltonPick(s,kind,pool) {
  const last=(s.milton||={})[kind];
  const options=pool.length>1?pool.filter(x=>x!==last):pool;
  (s.court.clips||={})[kind]=s.milton[kind]=options[Math.floor(Math.random()*options.length)];
}
function miltonOpening(s) {
  // milton-angry jokes about counting: only after a number round nobody got right.
  const counting=s.g===7 && s.a.every(a=>a!==null&&a!==-1) && !s.w.some(Boolean) && !s.passed.some(Boolean);
  miltonPick(s,"open",["court_open_02","milton_001","milton_003",...(counting?["milton-angry"]:[])]);
  miltonPick(s,"plea",["court_plea_01","milton_006"]);
}
function miltonRuling(s) {
  const c=s.court,fined=c.delta.some(x=>x<0);
  // One reaction to what a player filed. It is never a finding about what happened.
  const reactions={0:["milton_013","milton_015"],1:s.g===5?["milton_019"]:[],2:["milton_023"],6:["milton_012"],7:["milton_024"],8:["milton_027"]};
  const pool=[...new Set(c.claims.flatMap(x=>reactions[x.type]||[]))];
  if(pool.length)miltonPick(s,"dispute",pool);
  miltonPick(s,"verdict",{
    favor:["milton_029",fined?"milton_033":"court_close_01"],
    fine:fined?["milton_030","milton_033"]:["milton_030"], // both players are always ruled against
    bonus:["milton_035"],dismissed:["milton_032"]
  }[c.finding]);
  miltonPick(s,"close",c.clips.open==="milton_001"?["milton_040"]:["milton_038","milton_039"]);
}
function courtAction(s,i,j,t,v,now) {
  if(s.phase!=="result" || s.proposal || s.manual) return false;
  if(t==="court_open" && !s.court) {
    s.court={id:uuid(),stage:"pleas",opener:i,claims:[null,null],ack:[false,false],verdict:null,source:"Rules-based",started:now};
    miltonOpening(s);
    s.ready=[false,false];
    return true;
  }
  const c=s.court;
  if(!c || c.stage==="closed") return false;
  if(t==="court_cancel" && c.stage==="pleas") {
    c.stage="closed"; c.verdict=null; c.claims=[null,null];
    miltonPick(s,"close",["court_close_01","milton_039"]);
    s.ready=[false,false]; if(s.single) turn(s,s.role); return true;
  }
  if(t==="court_submit" && c.stage==="pleas" && !c.claims[i] && v &&
      Number.isInteger(v.type) && v.type>=0 && v.type<courtTypes.length &&
      typeof v.text==="string" && v.text.trim().length>0 && v.text.length<=480 &&
      (v.ai===undefined || typeof v.ai==="boolean")) {
    c.claims[i]={type:v.type,text:v.text.trim()};
    if(c.claims.every(Boolean)) {
      c.verdict=localVerdict(s,c); c.stage="verdict"; miltonRuling(s);
      if(s.single) turn(s,s.role);
    }else{
      // "Player One. Your side." only while Player One is the one still to file.
      miltonPick(s,"wait",["court_wait_01","milton_011",...(c.claims[0]?[]:["milton_007"])]);
      if(s.single) turn(s,j);
    }
    return true;
  }
  if(t==="court_done" && c.stage==="verdict"){
    c.ack[i]=true;
    if(c.ack.every(Boolean)){c.stage="closed";s.ready=[false,false];if(s.single) turn(s,s.role);}
    else if(s.single) turn(s,j);
    return true;
  }
  // Block ordinary advance / scoring edits while an argument is being heard.
  return true;
}
function act(s, seat, b, now = Date.now()) {
  if (!b || !ids.includes(seat) || !s.live[seat] || s.offline || s.expires <= now || ["waiting", "done"].includes(s.phase) || b.roundId !== s.roundId || b.phase !== s.phase || typeof b.eventId !== "string" || !/^[a-f0-9-]{36}$/.test(b.eventId) || s.processed.includes(b.eventId))
    return;
  const i = s.single ? s.turn : seat, j = 1 - i, { type: t, value: v } = b;
  if (b.i !== i) return;
  if (s.processed.length >= 2e3) s.processed.splice(0, 1e3);
  s.processed.push(b.eventId);
  if (t === "open" && s.single && !s.open) {
    s.open = true;
    if (s.phase === "handoff") begin(s, now);
    return;
  }
  if (!allowed(s, i)) return;
  if (courtAction(s,i,j,t,v,now)) return;
  if (t === "request" && ["ready", "result", "event"].includes(s.phase) && !s.proposal && (["pause", "end"].includes(v) || ["ready", "result"].includes(s.phase) && valid(v))) {
    s.proposal = { by: i, value: v, prior: s.turn };
    if (s.single) turn(s, j);
    return;
  }
  if (s.proposal && t === "vote" && s.proposal.by !== i && typeof v === "boolean") {
    const p = s.proposal;
    s.proposal = null;
    if (s.single) turn(s, p.prior);
    if (v) {
      if (p.value === "pause") {
        s.manual = !s.manual;
        freeze(s, now);
      } else if (p.value === "end") {
        s.finish = true;
        s.events = [];
        advance(s, now);
      } else {
        if (s.c.minutes !== p.value.minutes)
          s.stop = p.value.minutes ? (s.pausedAt ?? now) + p.value.minutes * 6e4 : 0;
        s.c = p.value;
        if (s.phase === "ready" && !s.ready.some(Boolean) && !s.c.games[s.g]) round(s, now);
      }
    }
    return;
  }
  if (s.manual || s.proposal) return;
  if (t === "boo" && s.phase === "play" && s.a[i] === null) {
    s.stats[i].boo++;
    s.line = s.names[i] + " booed! " + comment(s, 1);
    round(s, now, true);
    return;
  }
  if (s.phase === "ready" && !s.ready[i] && t === "ready" && v && Number.isInteger(v.bet) && v.bet >= 0 && typeof v.duel === "boolean" && v.bet + (v.duel ? 2 : 0) <= s.score[i] && (v.power === null || Number.isInteger(v.power) && s.inv[i][v.power] > 0 && !(v.power === 2 && s.blocked[i]))) {
    s.power[i] = v.power;
    if (v.power !== null) s.inv[i][v.power]--;
    s.duels[i] = v.duel;
    s.bets[i] = v.bet;
    s.ready[i] = true;
    if (s.ready[j]) {
      turn(s, s.role);
      if (s.single) s.phase = "handoff";
      else begin(s, now);
    } else if (s.single) turn(s, j);
    return;
  }
  if (s.phase === "play" && s.a[i] === null && s.g === 8 && t === "pass") {
    s.passed[i] = true;
    s.a[i] = -1;
    finishInput(s, i, now);
    return;
  }
  if (s.phase === "play" && s.a[i] === null && s.end[i] > now && now >= s.start[i] + (target(s, i, 9) ? 2e3 : 0)) {
    if (s.single && s.g === 7 && !s.clued && t === "clue") {
      s.clued = true;
      s.phase = "handoff";
      s.end[i] = 0;
      turn(s, j);
      return;
    }
    if (t === "answer" && games[s.g].accept(s, i, v) && !(s.g === 7 && s.single && !s.clued)) {
      s.a[i] = v;
      if (s.g === 7 && s.single && s.a[j] === null) s.a[j] = v;
      if (s.g === 5) s.rt[i] = now - s.start[i] - s.delay[i];
      finishInput(s, i, now);
    }
    return;
  }
  if (s.phase === "result" && !s.ready[i] && t === "card" && s.score[i] >= 3 && s.cards.length < 100 && v && Number.isInteger(v.kind) && templates[v.kind] && typeof v.text === "string" && v.text.trim() && v.text.length <= 120 && !targetsPlayer(v.text, s.names)) {
    s.cards.push({ kind: v.kind, text: v.text.trim(), author: i });
    money(s, i, -3);
    return;
  }
  if (["event", "result"].includes(s.phase) && t === "next" && !s.ready[i] && [-1, 0, 1].includes(v) && !s.proposal) {
    s.ready[i] = true;
    if (s.phase === "result") s.votes[i] = v;
    if (s.ready[j]) {
      if (s.phase === "result" && s.votes[0] === s.votes[1])
        s.ratings[s.g] = [0.35, 1, 1.7][v + 1];
      advance(s, now);
    } else if (s.single) turn(s, j);
  }
}
__name(act, "act");
function view(s, seat) {
  const i = s.single ? s.turn : seat, {
    names,
    phase,
    roundId,
    c,
    score,
    streak,
    n,
    g,
    line,
    offline,
    manual,
    proposal,
    stop
  } = s;
  const r = {
    names,
    phase,
    roundId,
    c,
    score,
    streak,
    n,
    g,
    line,
    offline,
    manual,
    proposal,
    stop,
    i,
    single: s.single,
    hostEvent:s.hostEvent||null,
    now: s.pausedAt ?? Date.now()
  };
  if (phase === "waiting") return r;
  Object.assign(r, {
    rules: games[g].rules,
    title: games[g].title,
    awards: ids.map((k) => award(s, k)),
    role: s.role
  });
  if (phase === "done") return r;
  if (s.single && !s.open) return { ...r, locked: true };
  if (s.single && proposal) return r;
  r.ready = s.ready[i];
  if (phase === "ready")
    Object.assign(r, {
      inv: s.inv[i],
      blocked: s.blocked[i],
      curse: s.cursed[i]
    });
  if (phase === "count") r.until = s.until;
  if (["play", "count", "result"].includes(phase)) {
    r.bets = s.bets;
    r.duel = s.duels.every(Boolean);
  }
  if (phase === "play") {
    r.sent = s.a[i] !== null;
    if (!r.sent) {
      r.prompt = games[g].project(s, i);
      r.end = s.end[i];
      r.freeze = target(s, i, 9) ? s.start[i] + 2e3 : 0;
      r.clue = s.single && g === 7 && !s.clued;
      if (s.power[i] === 5)
        r.hint = [3, 4, 6, 7].includes(g) ? s.p.options[s.p.right] : g === 2 ? s.p.options[s.p.right] : g === 5 ? "GO after " + s.delay[i] + " ms" : g === 0 ? "Previous partner pick: " + (s.history[1 - i] ?? "none yet") : "No secret answer today.";
    }
  }
  if (phase === "result")
    Object.assign(r, {
      passed: s.passed,
      answered:s.a.map(a=>a!==null && a!==-1),
      answer: s.answer,
      delta: s.delta,
      w: s.w,
      power: s.power,
      cards: s.cards.length,
      court: s.court ? {
        id:s.court.id,stage:s.court.stage,opener:s.court.opener,
        submitted:s.court.claims.map(Boolean),ack:s.court.ack[i],
        verdict:s.court.stage==="verdict"||s.court.stage==="closed"?s.court.verdict:null,
        source:s.court.source,clips:{...s.court.clips},
        finding:["verdict","closed"].includes(s.court.stage) ? s.court.finding||null : null,
        favored:["verdict","closed"].includes(s.court.stage) ? s.court.favored??null : null,
        delta:["verdict","closed"].includes(s.court.stage) ? s.court.delta||[0,0] : null,
        claims:s.court.stage==="verdict"?s.court.claims.map(x=>({type:x.type,text:x.text})):null
      } : null,
      courtAI: false
    });
  if (phase === "event") r.event = s.event;
  return r;
}
__name(view, "view");

// src/worker.ts
var error = /* @__PURE__ */ __name((status = 400) => new Response("Room unavailable or invalid request", { status }), "error");
var worker_default = {
  fetch(r, e) {
    const u = new URL(r.url);
    if (!u.pathname.startsWith("/api/")) return e.ASSETS ? e.ASSETS.fetch(r) : error(404);
    if (r.headers.get("Origin") !== u.origin || !/^\/api\/[A-F0-9]{8}$/.test(u.pathname)) return error(403);
    if (!e.ROOMS) return error(503);
    return e.ROOMS.getByName(u.pathname).fetch(r);
  }
};
var Room = class extends DurableObject {
  static {
    __name(this, "Room");
  }
  s;
  env;
  constructor(ctx, env) {
    super(ctx, env);
    this.env=env;
    ctx.blockConcurrencyWhile(async () => {
      this.s = await ctx.storage.get("state");
      if(this.s){
        this.s.aiEnabled=false;
        // A hibernated/restarted object must never leave the Court stuck.
        if(this.s.court?.stage==="deliberating") this.s.court.stage="verdict";
      }
    });
  }
  async save() {
    const s = this.s;
    if (!s || Date.now() >= s.expires) {
      this.s = null;
      for (const w of this.ctx.getWebSockets()) w.close(4001, "Expired");
      await this.ctx.storage.deleteAll();
      return;
    }
    await this.ctx.storage.put("state", s);
    await this.ctx.storage.setAlarm(deadline(s));
    for (const w of this.ctx.getWebSockets()) {
      const i = w.deserializeAttachment();
      if (s.live[i])
        try {
          w.send(JSON.stringify(view(s, i)));
        } catch {
        }
    }
  }
  async fetch(r) {
    if (r.method === "POST") {
      if (Number(r.headers.get("content-length") || 0) > 12e3) return error(413);
      const body = await r.text();
      if (body.length > 12e3) return error(413);
      let b; try { b = JSON.parse(body); } catch { return error(); }
      if (this.s && Date.now() >= this.s.expires) await this.save();
      if (!b || typeof b.name !== "string" || !b.name.trim() || b.name.length > 40)
        return error();
      if (b.create === true) {
        if (this.s) return error(409);
        this.s = create(b);
        if (!this.s) return error();
        this.s.aiEnabled=false;
      } else if (b.create === false && this.s?.phase === "waiting" && !this.s.names[1]) {
        this.s.names.push(b.name.trim());
        this.s.keys.push(crypto.randomUUID());
      } else return error(409);
      const key2 = this.s.keys.at(-1);
      await this.save();
      return Response.json({ key: key2 });
    }
    const key = r.headers.get("Sec-WebSocket-Protocol") || "";
    const i = this.s?.keys.indexOf(key) ?? -1;
    if (i < 0 || r.headers.get("Upgrade") !== "websocket") return error(403);
    const [client, w] = Object.values(new WebSocketPair());
    for (const old of this.ctx.getWebSockets(String(i)))
      old.close(4e3, "Replaced");
    this.ctx.acceptWebSocket(w, [String(i)]);
    w.serializeAttachment(i);
    connection(this.s, i, true);
    await this.save();
    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: { "Sec-WebSocket-Protocol": key }
    });
  }
  async webSocketMessage(w, data) {
    if (!this.s || typeof data !== "string" || data.length > 12e3 || w.readyState !== 1)
      return;
    let b;
    try {
      b = JSON.parse(data);
    } catch {
      return;
    }
    tick(this.s);
    act(this.s, w.deserializeAttachment(), b);
    // Legacy in-flight hearings use their already recorded fallback; never call inference.
    if(this.s.court?.stage==="deliberating") this.s.court.stage="verdict";
    await this.save();
  }
  async webSocketClose(w) {
    const i = w.deserializeAttachment();
    if (this.s && !this.ctx.getWebSockets(String(i)).some((x) => x !== w && x.readyState === 1)) {
      connection(this.s, i, false);
      await this.save();
    }
  }
  webSocketError(w) {
    w.close(1011);
    return this.webSocketClose(w);
  }
  async alarm() {
    if (this.s) {
      tick(this.s);
      await this.save();
    }
  }
};
export {
  Room,
  worker_default as default
};
