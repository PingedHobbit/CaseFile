import { PrismaClient } from "@prisma/client";
import { validateCase, type CaseData } from "../lib/case-schema";

const prisma = new PrismaClient();

const cases: CaseData[] = [
  {
    title: "The Vanishing Victoria Sponge",
    theme: "Village fête",
    setting: "Little Hadley, August 1952",
    briefing:
      "The prize-winning Victoria sponge was due to be judged at three o'clock. At twenty to three the tent steward found its stand bare: a few crumbs, a smear of jam, and no cake. Three people had reason to be near the baking tent that afternoon. The vicar wants it settled before the brass band starts.",
    suspects: [
      {
        id: "pike",
        name: "Mrs Edna Pike",
        role: "Rival baker",
        description: "Brisk and proud, in a buttercup-yellow knitted cardigan. Her lemon drizzle has come second three years running.",
        statement: "I was at the tombola from two o'clock until the fuss started. Ask anyone.",
      },
      {
        id: "moss",
        name: "Reverend Alan Moss",
        role: "Cake judge",
        description: "Kindly and short-sighted, forever polishing his spectacles. Known to be partial to a slice of sponge.",
        statement: "I was in the vicarage writing my prize-giving speech. I came straight to the tent at quarter to three.",
      },
      {
        id: "arden",
        name: "Colonel Frank Arden",
        role: "Fête organiser",
        description: "Red-faced and booming, with crumbs caught in his magnificent moustache.",
        statement: "I was guarding the baking tent all afternoon. Well, nearly all afternoon.",
      },
    ],
    leads: [
      { id: "q-pike", kind: "question", label: "Question Mrs Pike", result: "She insists she never left the tombola and waves a winning ticket for a jar of pickled onions. You notice the cuff of her yellow cardigan has a fresh snag, a loop of wool pulled loose." },
      { id: "q-moss", kind: "question", label: "Question Reverend Moss", result: "Walking up from the vicarage at about half past two, he glimpsed someone slip out of the back of the tent towards the duck pond. He had left his spectacles on his desk and saw only a blur." },
      { id: "q-arden", kind: "question", label: "Question Colonel Arden", result: "Sheepishly, he admits he left the tent unguarded from about twenty past two to chase a goat out of the vegetable marrows. He swears he didn't touch the cake." },
      { id: "e-stand", kind: "examine", label: "Examine the cake stand", result: "Crumbs and a smear of strawberry jam. Caught on the stand's twisted wire edge is a short strand of fluffy yellow wool." },
      { id: "e-teas", kind: "examine", label: "Examine the refreshments tent's till roll", result: "The tea lady rang up two fruit scones for the Colonel at quarter to two. She says he ate them on the spot and sprayed crumbs everywhere." },
      { id: "e-entry", kind: "examine", label: "Examine Mrs Pike's entry", result: "Her lemon drizzle sits proudly on the judging table, now the only cake in its class. Its entry card was filled in at half past one." },
      { id: "v-tombola", kind: "visit", label: "Visit the tombola stall", result: "The stallholder says she shut the stall from quarter past two until quarter to three to fetch more prizes from the church hall. Nobody could have been at the tombola then." },
      { id: "v-vicarage", kind: "visit", label: "Visit the vicarage", result: "The housekeeper confirms the Reverend was at his desk until about twenty-five past two, scribbling and muttering. His spectacles are still on the blotter." },
      { id: "v-pond", kind: "visit", label: "Visit the duck pond", result: "Ducks are squabbling over chunks of sponge. A paper doily from the cake stand floats among the reeds. Whoever took the cake didn't eat it." },
    ],
    culpritId: "pike",
    motive: "With the favourite gone, her lemon drizzle would finally take first prize.",
    solution:
      "Mrs Pike's alibi collapses: the tombola was shut from quarter past two to quarter to three, exactly when the cake vanished. The yellow wool caught on the cake stand matches the fresh snag on her cardigan's cuff. The Colonel's crumbs came from his scones, and the Reverend wasn't wearing yellow. The cake dumped in the pond shows this was sabotage, not hunger.",
    keyLeadIds: ["v-tombola", "e-stand", "q-pike"],
  },
  {
    title: "The Jade Hare",
    theme: "Art heist",
    setting: "Harbourside Gallery, Bristol, opening night",
    briefing:
      "At nine o'clock the lights went out across the gallery for ninety seconds. When they came back on, the small jade hare that the whole exhibition was named after had gone from its locked glass case. Eighty guests were in the building, but only three people had been near the case all evening.",
    suspects: [
      {
        id: "nair",
        name: "Priya Nair",
        role: "Curator",
        description: "Composed and precise, holding the only key to the display cases on a ribbon around her wrist.",
        statement: "I was on stage giving the opening speech when the lights went out. I didn't move.",
      },
      {
        id: "shaw",
        name: "Declan Shaw",
        role: "Head caterer",
        description: "Quick and cheerful, in a white jacket. His firm caters half the gallery openings in the city.",
        statement: "I was in the main hall with a tray of canapés the whole time.",
      },
      {
        id: "ferro",
        name: "Lucia Ferro",
        role: "Rival collector",
        description: "Elegant and unapologetic. She tried to buy the hare last month and was turned down.",
        statement: "I stood perfectly still in the dark holding my champagne. I'm not a fool.",
      },
    ],
    leads: [
      { id: "q-nair", kind: "question", label: "Question Priya Nair", result: "Her speech notes are timed: she was on stage from five to nine until ten past. Eighty guests watched her the entire time, lights or no lights, by the glow of the exit signs." },
      { id: "q-shaw", kind: "question", label: "Question Declan Shaw", result: "He repeats that he never left the hall. A waiter mentions, unprompted, that Declan slipped off to the kitchen 'for more ice' a minute before the blackout." },
      { id: "q-ferro", kind: "question", label: "Question Lucia Ferro", result: "She freely admits she wanted the hare and would have paid double. 'If I stole it,' she says, 'I'd hardly be standing here.'" },
      { id: "e-case", kind: "examine", label: "Examine the display case", result: "The lock is untouched. A perfect circle of clean glass on the lid shows it was lifted with a suction cup, not opened with a key." },
      { id: "e-van", kind: "examine", label: "Examine the catering van", result: "Behind the trays of glasses sits a rubber suction lifter, the kind glaziers use to carry panes. Nothing else in the van needs one." },
      { id: "e-bag", kind: "examine", label: "Examine Lucia Ferro's handbag", result: "She hands it over with a sigh: a catalogue, a lipstick and a chequebook. No hare, and nowhere to hide one." },
      { id: "v-fuse", kind: "visit", label: "Visit the fuse room", result: "The main switch was turned off by hand, not tripped. The fuse room can only be reached through the kitchen." },
      { id: "v-stage", kind: "visit", label: "Visit the stage", result: "A lectern, a glass of water and a bouquet. From up here the display case is thirty metres away across a crowded room." },
      { id: "v-cloak", kind: "visit", label: "Visit the cloakroom", result: "The attendant says Lucia Ferro collected her coat at five past nine, in the confusion after the blackout, then changed her mind and handed it back." },
    ],
    culpritId: "shaw",
    motive: "A private buyer paid him to take it; he works openings to learn each venue's layout.",
    solution:
      "The lights were switched off by hand in a fuse room you can only reach through the kitchen, and a waiter puts Declan in the kitchen just before the blackout, breaking his alibi. The case was opened with a suction cup, not a key, which clears the curator and her key, and the matching suction lifter is in his catering van. Priya Nair was in full view on stage, and Lucia Ferro's coat-collecting is a red herring.",
    keyLeadIds: ["v-fuse", "q-shaw", "e-van"],
  },
  {
    title: "Wax on the Piste",
    theme: "Ski lodge",
    setting: "Hotel Edelweiss, Swiss Alps, January 1934",
    briefing:
      "Minutes into the championship downhill, the favourite, Ilse Brandt, ground to a halt halfway down the course. Her skis had been coated in the wrong wax and gripped the snow like glue. They had spent the night locked in the hotel's ski room. Three guests had the chance and a reason.",
    suspects: [
      {
        id: "keller",
        name: "Hans Keller",
        role: "Ilse's coach",
        description: "Gruff and weather-beaten. He has argued loudly with Ilse all week about her training.",
        statement: "I waxed her skis myself at seven last night and locked them in the ski room. I didn't go back.",
      },
      {
        id: "delacroix",
        name: "Margot Delacroix",
        role: "Rival skier",
        description: "Fast, fierce and now the new champion. She did not look surprised by the result.",
        statement: "I was on the practice slope all morning with half the hotel watching me.",
      },
      {
        id: "fenwick",
        name: "Bertie Fenwick",
        role: "Sports journalist",
        description: "Charming and ink-stained, always scribbling. He's staying in the hotel's honeymoon suite because every other room was full.",
        statement: "Slept like a log and only woke for the race. Ghastly business.",
      },
    ],
    leads: [
      { id: "q-keller", kind: "question", label: "Question Hans Keller", result: "He's furious. He says the ski room key hangs on a hook behind the bar, where anyone could take it, and that he waxed with proper racing wax, not 'candle rubbish'." },
      { id: "q-delacroix", kind: "question", label: "Question Margot Delacroix", result: "She shrugs. Twenty spectators saw her on the practice slope from dawn until the race. 'I beat her fairly,' she says. 'Or I would have.'" },
      { id: "q-fenwick", kind: "question", label: "Question Bertie Fenwick", result: "He's cheerful, and already has a headline drafted: 'CHAMPION FALLS!'. He says it'll sell a lot of papers." },
      { id: "e-skis", kind: "examine", label: "Examine Ilse's skis", result: "The bases are smeared with soft paraffin candle wax, which grabs the snow instead of gliding. They smell faintly of lavender." },
      { id: "e-notebook", kind: "examine", label: "Examine Bertie Fenwick's notebook", result: "Among his notes is a betting slip: he has staked a month's wages with the village bookmaker on Margot Delacroix to win." },
      { id: "e-kit", kind: "examine", label: "Examine Margot Delacroix's wax kit", result: "Neat, labelled blocks of professional racing wax. No candles, and nothing scented." },
      { id: "v-skiroom", kind: "visit", label: "Visit the ski room", result: "No sign of forced entry. On the bench is a burnt-down candle stub, its wax pale purple and scented with lavender." },
      { id: "v-reception", kind: "visit", label: "Visit reception", result: "The manager says the lavender candles were a special touch placed only in the honeymoon suite. No other room has them." },
      { id: "v-bar", kind: "visit", label: "Visit the bar", result: "The barman says plenty of people knew where the ski room key hung. Herr Keller and Mademoiselle Delacroix were drinking together until late." },
    ],
    culpritId: "fenwick",
    motive: "He had bet heavily on Margot Delacroix to win, and a fall would make his story.",
    solution:
      "The skis were coated in lavender-scented candle wax, and the burnt stub in the ski room matches it. Reception confirms lavender candles were only in the honeymoon suite, which is Bertie Fenwick's room. Margot's kit holds only racing wax and she was watched all morning, while Keller's late drink with her is a red herring. Fenwick's bet on Margot gives the motive.",
    keyLeadIds: ["v-skiroom", "v-reception"],
  },
];

function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function main() {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    const problems = validateCase(c);
    if (problems.length) throw new Error(`Seed case "${c.title}" is invalid: ${problems.join(" ")}`);
    const scheduledDate = addDays(today, i);
    const fields = { title: c.title, theme: c.theme, data: JSON.stringify(c), isPublished: true };
    await prisma.case.upsert({ where: { scheduledDate }, create: { scheduledDate, ...fields }, update: fields });
    console.log(`Seeded ${scheduledDate}: ${c.title}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
