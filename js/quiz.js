// Questions for each lesson. Every answer comes from that lesson's page, which lists where it was read.
// A question is [what is asked, [the right answer, wrong, wrong], why]. The screen shuffles the answers.

import { TOOLS, WORDS } from './learn.js';
import { SPANISH } from './spanish.js';

export const QUIZ = {
  'old-floor': [
    ['You lift a corner of carpet and see black glue. What now?', ['Stop and tell your lead', 'Scrape a little to see what is under it', 'Sand it smooth for the new glue'], 'Old black glue can hold asbestos. Leave it alone until a test shows it is clear.'],
    ['How can anyone tell if an old tile has asbestos?', ['A lab test', 'The color', 'How hard it is to snap'], 'You cannot tell by looking or by feel. Only a lab can.'],
    ['Which old tiles have it most often?', ['9 inch tiles', '24 inch tiles', 'Only cracked ones'], 'Most 9 inch tiles have it. Some 12 inch tiles do too.'],
    ['There are chips and dust from old tile on the floor. What do you do?', ['Leave it and tell your lead', 'Sweep it up dry', 'Use a house vacuum with a HEPA filter'], 'Dry sweeping spreads it, and a house vacuum is not made for it, even with a HEPA filter.'],
    ['Who can take out asbestos flooring in New Jersey?', ['A licensed or exempted company, with trained workers', 'Anyone wearing a respirator', 'Any helper, if the lead says so'], 'It takes a state license or exemption, and training for everyone doing the removal.'],
  ],
  dust: [
    ['What is in the dust from concrete, grout and tile?', ['Silica, which scars the lungs', 'Chalk, which is harmless', 'Just dirt'], 'The damage from silica does not heal.'],
    ['What does New Jersey say about dry cutting and dry grinding masonry?', ['Banned, unless water cannot be used on that job', 'Fine with a paper mask', 'Fine if you are quick'], 'State law bans it unless it is worked out first that water cannot be used.'],
    ['How do you clean up the dust?', ['HEPA vacuum or wet sweeping', 'A dry broom', 'Compressed air'], 'Dry brooms and compressed air put it back in the air you breathe.'],
    ['The hose comes off the dust collector while someone is grinding. What now?', ['Stop', 'Finish the pass, then fix it', 'Hold your breath'], 'The shroud, the hose and the collector all stay on, or the grinding stops.'],
    ['Water cannot be used. What does the state call for?', ['A HEPA vacuum, a marked-off area and full-face respirators', 'An open window', 'Doing it after hours'], 'All three are in the state law.'],
  ],
  gym: [
    ['Which floors can give off mercury?', ['Some solid rubbery gym floors', 'New VCT', 'Carpet tile'], 'Some of them were made with it. Not all.'],
    ['When were those floors put in?', ['About 1960 to 2006', 'Only before 1920', 'Since 2015'], 'So a school that looks modern can still have one.'],
    ['When can you cut into one?', ['When your lead says a test found no mercury', 'When it looks clean', 'When the windows are open'], 'If it does have mercury, taking it out needs its own plan.'],
    ['Can you tell by looking?', ['No', 'Yes, it is shiny', 'Yes, it is always green'], 'Only a test can tell.'],
  ],
  lifting: [
    ['When do you get a second person or a cart?', ['Over 50 pounds', 'Over 90 pounds', 'Over 120 pounds'], 'A bag of leveler is often 55, so that counts.'],
    ['You are holding a heavy box and need to face the other way. How?', ['Turn your feet', 'Twist at the waist', 'Lean back and swing it'], 'Twisting under a load is how backs get hurt.'],
    ['What is a knee kicker for?', ['Setting carpet on the strip', 'Stretching a whole room', 'Popping up old tile'], 'The power stretcher does the stretching.'],
    ['When do you wear knee pads?', ['Every time you kneel', 'Only on concrete', 'Once your knees hurt'], 'From the first day.'],
  ],
  prep: [
    ['Mixing leveler. What goes in the bucket first?', ['The water, measured exactly', 'The powder', 'Whichever is closer'], 'Water first, then the powder while the mixer runs.'],
    ['The leveler looks thick. Do you add a splash of water?', ['No, never more than the bag says', 'Yes, it helps it flow', 'Yes, on a hot day'], 'Yellowish foam or sand settling out means there is too much water already.'],
    ['What do you do with an expansion joint?', ['Leave it open and ask', 'Fill it with patch', 'Pour leveler over it'], 'It is there so the building can move.'],
    ['Why skip sweeping compound?', ['What it leaves behind keeps glue from sticking', 'It scratches the concrete', 'It smells'], 'Use a HEPA vacuum.'],
    ['Is flat the same as level?', ['No. A ramp can be flat', 'Yes', 'Only on concrete'], 'Level means the same height everywhere.'],
  ],
  'carpet-tile': [
    ['Where does the first tile go?', ['Where the chalk lines cross', 'Along the longest wall', 'At the door'], 'Then work outward in stair steps.'],
    ['When does tile go down on the glue?', ['After the glue dries all the way', 'While it is still wet', 'About a minute after spreading'], 'Laid in wet glue, the tile can be stuck for good.'],
    ['What is the smallest a tile at the wall should be?', ['Half a tile', 'A quarter tile', 'Any size'], 'Shift the starting line if the cuts come out smaller.'],
    ['You are cutting a loose tile with a straightedge. Which side do you cut from?', ['The back', 'The front', 'Either one'], 'That is how the maker wants it cut.'],
    ['Ten 24 inch tiles in a row should measure what?', ['20 feet, give or take 1/4 inch', '19 feet 6 inches', '21 feet'], 'More than that and they are too loose. Less and they are squeezed.'],
  ],
  vct: [
    ['How do you know the glue is ready?', ['A little tacky, and nothing on your thumb', 'It is still wet and white', 'Five minutes went by'], 'Press your thumb down in a few places.'],
    ['What do you roll it with?', ['A 100 pound roller, both ways', 'A hand roller along the walls', 'Nothing'], 'Every tile, both ways.'],
    ['Where do you heat a tile so it bends?', ['The back', 'The front', 'It does not matter'], 'Never the front.'],
    ['How small can a border piece be?', ['No less than 6 inches', 'No less than 1 inch', 'Any size that fits'], 'Work it out before the first line is snapped.'],
    ['How soon can carts roll across it?', ['After at least 72 hours', 'The same day', 'After 12 hours'], 'And no washing for at least 5 days.'],
  ],
  lvt: [
    ['How do you pull from the cartons?', ['From at least three at once', 'One carton at a time', 'Darkest pieces first'], 'It spreads out small color differences.'],
    ['When do you roll it?', ['Right away, both ways', 'The next morning', 'Only if a corner lifts'], 'With a 100 pound three-section roller.'],
    ['How do the cartons wait the day before?', ['Closed and flat, in the room', 'Open and standing on end', 'Out in the truck'], 'One maker wants 24 hours at 65 to 85 °F.'],
    ['Can it go over old black glue?', ['Never', 'Yes, with extra glue', 'Yes, if the glue is dry'], 'And old black glue can hold asbestos, so stop and ask.'],
  ],
  rolls: [
    ['How much longer than the measurement does a cut start?', ['At least 3 inches', 'Exactly the measurement', 'At least 2 feet'], 'It gets trimmed to fit at the wall.'],
    ['Can you turn a piece around to save carpet?', ['No, the pile runs the same way in pieces that meet', 'Yes, nobody will see', 'Yes, if the piece is small'], 'Mark an arrow on the back of every cut, so none gets turned by mistake.'],
    ['What do you write on the back of a cut?', ['The room, the number and an arrow', 'Nothing', 'The time'], 'The arrow shows which way the pile runs.'],
    ['Where should seams not land?', ['Running through a doorway, or where people turn', 'In an office', 'Near a long wall'], 'Ask your lead where the seams land before anything is cut.'],
  ],
  cove: [
    ['What goes up first?', ['The corners', 'The longest wall', 'The last piece'], 'Then the straight pieces are cut to fit tight between them.'],
    ['A piece is a little short. Do you stretch it?', ['No, it shrinks back and leaves a gap', 'Yes, it is made to stretch', 'Yes, with some heat'], 'Cut a new piece.'],
    ['You are spreading base glue with a trowel. How close to the top edge does it go?', ['Stay at least 1/4 inch below it', 'Right up to it', 'At least 2 inches below it'], 'Any closer and it squeezes out where people can see.'],
    ['Which way do you roll it?', ['Toward the last piece you put up', 'Away from it', 'Up and down only'], 'It keeps the joint tight.'],
    ['How long is it left alone after?', ['48 hours', 'One hour', 'A week'], ''],
  ],
  patterns: [
    ['What does quarter turn mean?', ['Every other tile is turned 90 degrees', 'A quarter of the tiles are another color', 'Each row shifts by a quarter tile'], 'Look at the arrows on the back.'],
    ['All the arrows go one way and all the joints line up. What is it called?', ['Monolithic', 'Ashlar', 'Herringbone'], ''],
    ['The arrows go one way and each column is staggered from the next. What is it?', ['Ashlar', 'Brick', 'Quarter turn'], 'In brick it is the rows that are staggered.'],
    ['Where is the arrow?', ['On the back of each tile', 'On the front', 'Only on the pallet'], 'So check it before you flip the tile over.'],
    ['Where does it say which patterns are allowed?', ['On the carton label', 'Any pattern is fine', 'On the glue pail'], 'It changes from product to product.'],
  ],
  'new-jersey': [
    ['You worked 44 hours this week on a private job. How much is overtime?', ['4 hours, at time and a half', 'None until 48', 'All 44'], 'New Jersey overtime starts after 40 hours worked in the week.'],
    ['Your job is in a public school. Where do you look for the pay and overtime rules?', ['The wage sheet posted at the job', 'The carton label', 'There are none'], 'Public work often pays more, and may pay overtime by the day.'],
    ['You get a small cut on the job. Who do you tell?', ['Your lead or your boss, right away', 'Nobody, unless it gets worse', 'The building manager'], 'A text gives you a record.'],
    ['You are paid on a 1099. Who has to prove you are not an employee?', ['The company', 'You', 'Nobody'], 'In New Jersey the company has to prove all three parts of the test.'],
    ['How do you earn paid sick time?', ['1 hour for every 30 hours worked', '1 day every month', 'Helpers do not get any'], 'Up to 40 hours a year. Union construction contracts can be different.'],
    ['How long do you have to file a wage complaint?', ['Six years', '30 days', 'One year'], 'So keep your hours and your pay stubs.'],
  ],
};

const shuffle = (list, random) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };

// Turns the raw questions into { ask, options, right, why }, in a new order each time.
export const ready = ([ask, answers, why], random = Math.random) => ({ ask, why, right: answers[0], options: shuffle(answers, random) });
export const quizFor = (id, random = Math.random) => (id === 'words' ? wordQuiz(8, random) : id === 'gear' ? toolQuiz(8, random) : id === 'spanish' ? spanishQuiz(8, random) : shuffle(QUIZ[id] || [], random).map((q) => ready(q, random)));

// What does this word mean? The wrong answers are other words' meanings, but never one that would also be right.
const ALIKE = [['T-mold', 'Reducer', 'Transition'], ['Slab', 'Substrate'], ['Dye lot', 'Lot number'], ['Open time', 'Working time'], ['Cutback', 'VAT'], ['Patch', 'Feather', 'Leveler'], ['Control joint', 'Expansion joint']];
const alike = (a, b) => a === b || ALIKE.some((g) => g.includes(a) && g.includes(b));
export function wordQuiz(count, random = Math.random) {
  return shuffle(WORDS, random).slice(0, count).map(([word, means]) => ready([`What is "${word}"?`, [means, ...shuffle(WORDS.filter(([w]) => !alike(w, word)), random).slice(0, 2).map(([, t]) => t)], ''], random));
}

// Hand me the right one. The answers are pictures, so right and options hold the tools' ids.
export function toolQuiz(count, random = Math.random) {
  return shuffle(TOOLS, random).slice(0, count).map(([id, name, use]) => ({
    ask: `Hand me the ${name.toLowerCase()}.`, why: use, right: id, pics: true,
    options: shuffle([id, ...shuffle(TOOLS.filter(([t]) => t !== id), random).slice(0, 3).map(([t]) => t)], random),
  }));
}

// How do you say it? The wrong answers come from the same part of the list.
export function spanishQuiz(count, random = Math.random) {
  return shuffle(SPANISH.flatMap(([, list]) => list.map((x) => [x, list])), random).slice(0, count).map(([[en, es, say], list]) => ready([`How do you say "${en.replace(/[.]+$/, '')}"?`, [es, ...shuffle(list.filter((x) => x[1] !== es), random).slice(0, 2).map((x) => x[1])], `Say it like this: ${say}.`], random));
}

// One question a day, the same one all day.
export function dayQuestion(iso) {
  const all = Object.entries(QUIZ).flatMap(([id, list]) => list.map((q) => [id, q]));
  const n = Math.floor(Date.parse(`${iso}T00:00:00Z`) / 864e5);
  let seed = n;
  const random = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const [id, q] = all[(n * 23) % all.length]; // 23 shares no factor with the count, so every question comes up before any repeats
  return { id, ...ready(q, random) };
}
export const dayWord = (iso) => WORDS[(Math.floor(Date.parse(`${iso}T00:00:00Z`) / 864e5) * 11) % WORDS.length];
export const QUESTION_COUNT = Object.values(QUIZ).reduce((t, l) => t + l.length, 0);
