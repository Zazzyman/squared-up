// What a new helper needs to know: when to stop, how each job goes, and New Jersey's rules.
// Text only. Each page lists what it was read from. Raise CHECKED after reading the sources again.

export const CHECKED = 'December 23, 2026';

const CRI104 = 'https://carpet-rug.org/wp-content/uploads/2019/03/CRI-104-STANDARD-For-INSTALLATION-of-COMMERCIAL-CARPET.pdf';
const RFCI = 'https://rfci.com/wp-content/uploads/2026/04/RWP_MASTER_English_2018.pdf';
const SHAW = 'https://www.greatmats.com/specs/carpet-tiles/install-commercial-carpet-tile-shaw.pdf';
const ARDEX = 'https://www.buildsite.com/pdf/ardex/ARDEX-K-15-Product-Data-2991916.pdf';
const NJ_VAT = 'https://www.nj.gov/health/ceohs/documents/asbestos/asb_vat_guide.pdf';
const NJ_ASB = 'https://www.nj.gov/health/ceohs/asbestos/asbestos-faq/';
const NJ_DOL_ASB = 'https://www.nj.gov/labor/safetyandhealth/programs-services/asbestos/';
const NJ_DRY = 'https://nj.gov/health/workplacehealthandsafety/documents/occupational-health-surveillance/dry_cutting.pdf';
const OSHA_ASB = 'https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1101';
const OSHA_DUST = 'https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1153';

/* ---------- stop and ask ---------- */

export const STOPS = [
  {
    id: 'old-floor', title: 'Old floors and black glue', about: 'They can hold asbestos. Do not touch them yet.',
    stop: 'If you find old tile, old sheet vinyl or black glue, stop and tell your lead. That goes for anything hiding under carpet too.',
    parts: [
      ['Why', ['Old vinyl tile, sheet vinyl, its backing and the black glue called cutback can hold asbestos. You cannot tell by looking. Only a lab can.',
        'Most 9 inch tiles have it. So do some 12 inch tiles and some glues.', 'By law, vinyl flooring from 1980 or earlier counts as asbestos until it is shown not to be. Some made after that has it too, so stop for any old floor.']],
      ['Never', ['Do not sand, grind, dry scrape, drill, saw or break it up.', 'Do not dry sweep the dust or chips. Do not use a house vacuum, even one with a HEPA filter.', 'Do not spread new glue over old black glue.']],
      ['New Jersey', ['Taking out asbestos flooring needs a contractor with a state asbestos license, and a state permit for each worker.',
        'The state can exempt a flooring contractor for vinyl asbestos tile. Even then everyone doing the removal needs the asbestos training, and the state gets 10 days of notice first.',
        'If you have not had that training, this is not your job. Say so.']],
    ],
    from: [['New Jersey Department of Health, vinyl asbestos tile guide, December 2025', NJ_VAT], ['New Jersey Department of Health, asbestos questions', NJ_ASB], ['New Jersey Department of Labor, asbestos licenses', NJ_DOL_ASB],
      ['Resilient Floor Covering Institute, removal work practices', RFCI], ['OSHA asbestos rule, 1926.1101', OSHA_ASB]],
  },
  {
    id: 'dust', title: 'Concrete and tile dust', about: 'New Jersey is stricter than the federal rule',
    stop: 'Before anyone grinds concrete or cuts tile dry, ask your lead: is this being done wet?',
    parts: [
      ['Why', ['Dust from concrete, grout, mortar, tile and terrazzo holds silica. It scars the lungs, and the damage does not heal.']],
      ['New Jersey', ['State law bans dry cutting and dry grinding of masonry, unless it is worked out first that water cannot be used on that job.',
        'When water cannot be used, the law calls for a vacuum with a HEPA filter, a marked-off work area and full-face respirators.']],
      ['The federal rule', ['OSHA lets a hand grinder run dry indoors with a shroud and dust collector, and no respirator for up to 4 hours a shift. New Jersey asks for more than that.']],
      ['Every time', ['Keep the shroud, the hose and the collector on. If one comes off or clogs, stop.', 'Clean up with a HEPA vacuum or by wet sweeping. No dry brooms and no compressed air.', 'Change out of dusty clothes before you go home.']],
    ],
    from: [['New Jersey Department of Health, dry cutting and grinding', NJ_DRY], ['New Jersey law, N.J.S.A. 34:5-182', 'https://codes.findlaw.com/nj/title-34-labor-and-workmens-compensation/nj-st-sect-34-5-182/'], ['OSHA silica rule, 1926.1153', OSHA_DUST]],
  },
  {
    id: 'gym', title: 'Rubbery school gym floors', about: 'Some of them give off mercury',
    stop: 'In a school gym or all-purpose room, do not cut or pull up a solid rubbery floor until your lead says a test found no mercury.',
    parts: [['Why', ['Some of these floors, put in from about 1960 to as late as 2006, were made with mercury. Not all of them were, and you cannot tell by looking.', 'If the test does find mercury, taking the floor out needs its own plan. Wait for your lead.']]],
    from: [['New Jersey Department of Health, mercury in school floors', 'https://www.nj.gov/health/ceohs/documents/njdoh_mercury%20faq_2020.pdf']],
  },
  {
    id: 'lifting', title: 'Lifting and knees', about: 'Over 50 pounds takes two people',
    stop: 'Over 50 pounds, get a second person or a cart. A bag of leveler is often 55.',
    parts: [
      ['Lifting', ['Look at the path first and clear it.', 'Keep your back straight, lift with your legs, and turn your feet instead of twisting.', 'Use a dolly whenever there is one, and set the stack down close to where it gets used.']],
      ['Knees', ['Wear knee pads every time you kneel, from the first day.', 'A knee kicker is for setting carpet on the strip, not for stretching it. The power stretcher does the stretching.']],
    ],
    from: [['CDC and NIOSH, lifting and carrying, September 2026', 'https://www.cdc.gov/niosh/media/pdfs/2026/09/2026-119.pdf'], ['OSHA, heavy lifting', 'https://www.osha.gov/etools/electrical-contractors/materials-handling/heavy'], ['CRI 104, the commercial carpet standard', CRI104]],
  },
];

/* ---------- how each job goes ---------- */

// lay: true shows the drawing of the order tiles go down in.
export const GUIDES = [
  {
    id: 'prep', title: 'Getting the floor ready', about: 'Cleaning, patching and leveler', kinds: [],
    facts: [['1/8 in', 'in 6 feet is how flat one carpet tile maker wants it'], ['7 qt', 'of water for a 55 pound bag of one common leveler'], ['10 min', 'is about how long it flows, so have the next batch ready'], ['30 min', 'to 3 hours, at least, for its primer to dry. It depends on the primer']],
    mine: ['Move and stack material out of the way.', 'Scrape, then vacuum. Vacuum again right before glue goes down.', 'Measure the water and mix the leveler while your lead pours.'],
    parts: [
      ['Clean', ['Check for an old floor or black glue first. If there is one, stop and ask.', 'Vacuum with a HEPA filter. Skip sweeping compound, because what it leaves behind keeps glue from sticking.', 'Old glue has to be dealt with before new glue goes down.']],
      ['Flat', ['Flat is not the same as level. One carpet tile maker allows 1/8 inch in 6 feet, or 3/16 inch in 10 feet. Lay a straightedge down and look for light under it.', 'Joints made to move, like expansion joints, never get filled. Ask before you patch a joint.']],
      ['Leveler', ['The primer has to dry first. For one common leveler that is at least 30 minutes with some primers and 3 hours with another. Do not leave it more than 24 hours. Ask which primer it is.', 'Water goes in the bucket first, measured exactly, then the powder while the mixer runs. That product takes 7 quarts for a 55 pound bag and 2 to 3 minutes of mixing.', 'Do not add water to help it flow. Yellowish foam or sand settling out means there is too much already.',
        'Be ready before you mix. It flows for about 10 minutes, so the next batch should be waiting.', 'Walk in it only with spiked shoes that are not metal.']],
    ],
    ask: ['Is it OK to scrape here?', 'Which joints stay open?', 'How much water per bag?'],
    from: [['CRI 104, sections 8 and 10', CRI104], ['Shaw carpet tile bulletin, how flat', 'https://pdmsview.shawinc.com/Shaw-Contract-Group-PDMS/SCG-Installation/Technical-Bulletins/Carpet-Tile-Installation-(1)'], ['ARDEX K 15 data sheet, used as the leveler example', ARDEX]],
  },
  {
    id: 'carpet-tile', title: 'Carpet tile', about: 'Arrows, chalk lines and glue that has to dry', kinds: ['carpetTile'], lay: true,
    facts: [['24 h', 'in the room first, at least, tile and glue both'], ['1/2 tile', 'is the smallest cut at a wall'], ['20 ft', 'is what ten 24 inch tiles should measure, give or take 1/4 inch'], ['75 lb', 'roller or heavier, both ways']],
    mine: ['Bring cartons in a day or two before and keep them flat.', 'Hold the end of the chalk line.', 'Hand over tiles with the arrows all the same way.', 'Roll the floor and pick up scraps.'],
    parts: [
      ['Before', ['The tile and glue sit in the room for at least 24 hours, with the heat or AC running. One maker wants 48 hours, with the tiles out of the cartons. Ask which.', 'Check that the style, color and lot numbers match on every carton. Finish one carton, then one pallet, before you open the next.']],
      ['Glue', ['It goes on thin, with a 3/8 inch nap roller or the trowel the pail calls for.', 'Let it dry all the way. Laid in wet glue, the tile can be stuck for good.']],
      ['Laying', ['Start at the crossed chalk lines, not at a wall. Then work outward in stair steps.', 'Every tile has an arrow on the back. Ask which way they go: all one way, or each one turned a quarter.', 'Set tiles snug but not squeezed, and keep the yarn out of the joint.',
        'Check yourself: ten 24 inch tiles in a row should measure 20 feet, give or take 1/4 inch.', 'Cut from the back. Tiles at the walls should be at least half a tile.']],
      ['After', ['Roll it both ways with the roller your lead brings. One maker calls for 75 pounds or more.', 'Put plywood down before anything heavy rolls across.']],
    ],
    ask: ['Which way do the arrows go?', 'Is the glue dry enough?', 'Where do the first two lines cross?'],
    from: [['Shaw carpet tile instructions, May 2025', SHAW], ['Interface carpet tile instructions, 48 hours', 'https://www.interface.com/content/dam/interfaceinc/interface/technical/ams/installation-instructions/InstallationInstructions_GlasBac_2021.pdf'], ['CRI 104, sections 9 and 10', CRI104]],
  },
  {
    id: 'vct', title: 'VCT', about: 'Glue you can touch, tight joints and a heavy roller', kinds: ['vct'], lay: true,
    facts: [['65 °F', 'or warmer for 48 hours before, during and after'], ['6 in', 'is the smallest border piece'], ['100 lb', 'roller, both ways'], ['72 h', 'at least before carts roll across it']],
    mine: ['Match the pattern and lot numbers on every carton.', 'Open several cartons and mix them, so small color differences spread out.', 'Keep glue off the chalk lines.', 'Roll the floor.'],
    parts: [
      ['Before', ['The room, the tile and the glue stay at 65 °F or warmer for 48 hours before, during and after.']],
      ['Glue', ['Spread up to the chalk lines without covering them. One quarter of the room at a time is fine.', 'Wait until it is dry to the touch. Press your thumb down in a few places. It should feel a little tacky and leave nothing on your thumb.']],
      ['Laying', ['Follow the chalk lines. Lay the middle first, then cut the border.', 'Border pieces should not be under 6 inches.', 'Heat a tile from the back, never the front.', 'Wipe glue off the face of the tile as you go.']],
      ['After', ['Roll both ways with a 100 pound roller.', 'No washing for at least 5 days.', 'No carts or rolling loads for at least 72 hours.']],
    ],
    ask: ['Do these lot numbers go together?', 'All one way, or quarter turned?', 'Is it ready to lay?'],
    from: [['Armstrong VCT instructions', 'https://www.armstrongflooring.com/cdn/installation/afi/ArmstrongFlooringVCTInstall.pdf']],
  },
  {
    id: 'lvt', title: 'Glue-down LVT and LVP', about: 'Mix cartons, press down, roll right away', kinds: ['lvt', 'lvp'], lay: true,
    facts: [['24 h', 'in the room first, cartons closed and flat'], ['3', 'cartons to pull from at once, at least'], ['100 lb', 'roller, right away, both ways'], ['48 h', 'before any washing']],
    mine: ['Bring cartons in the day before, closed and lying flat.', 'Pull from at least three cartons at once.', 'Follow behind with the roller.'],
    parts: [
      ['Before', ['One maker wants 24 hours in the room at 65 to 85 °F, cartons closed and flat.', 'Never over old black glue.']],
      ['Laying', ['Measure so both walls get a fair-sized cut. No thin strips.', 'Work from the lines in stair steps and press each piece down firmly.']],
      ['After', ['Roll right away with a 100 pound three-section roller, both ways.', 'No washing for 48 hours and nothing heavy for 24.', 'Move furniture and carts over hardboard, not on the bare floor.']],
    ],
    ask: ['Which glue, and does it go down wet or dry?', 'How far apart do the end joints go?', 'Is this one glued, or does it click together?'],
    from: [['Next Floor commercial glue-down instructions', 'https://cdn2.shopify.com/s/files/1/0197/8564/6144/files/Commercial_Glue_Down_Installation_Recommendations_062018.pdf']],
  },
  {
    id: 'rolls', title: 'Carpet and sheet rolls', about: 'Carrying, cutting order and pile direction', kinds: ['carpet', 'sheet'],
    facts: [['24 h', 'in the room first, at least'], ['3 in', 'extra on every cut, at least'], ['75 lb', 'roller or lighter on glued carpet'], ['30 days', 'with no water on glued carpet']],
    mine: ['Help carry. Rolls and cuts do not get folded or bent sharply.', 'Store rolls flat, with nothing heavy on top.', 'Mark each cut on the back: the room, the number and an arrow for the direction.', 'Roll the floor both ways.'],
    parts: [
      ['Before', ['It sits in the room at least 24 hours, at 65 to 95 °F.', 'Measure twice. A cut starts at least 3 inches longer than the measurement.']],
      ['Laying', ['The pile runs the same way in every piece that meets. Do not turn a piece to save material.', 'A seam does not run through a doorway the way people walk, and it stays away from where people turn. If one has to land at a door, your lead decides where.', 'Glue has its own waiting time. Your lead decides when it goes in.']],
      ['After', ['For glued carpet, roll with 75 pounds or less unless the maker says so. Go the long way and across.', 'Only the crew walks on it for 24 to 48 hours.', 'Keep water off glued carpet for 30 days.']],
    ],
    ask: ['Which way does the pile run?', 'Which cut goes first?', 'Where do the seams land?'],
    from: [['CRI 104, sections 4, 5, 9 and 13', CRI104]],
  },
  {
    id: 'cove', title: 'Cove base', about: 'Corners first, do not stretch it', kinds: [],
    facts: [['24 h', 'for coils to lie flat'], ['1/4 in', 'below the top edge is as close as glue gets'], ['15 min', 'to set it once the glue is on'], ['48 h', 'left alone after']],
    mine: ['Unroll coils and let them lie flat for 24 hours.', 'Wipe the walls clean and dry.', 'Follow with the hand roller.'],
    parts: [
      ['Before', ['Keep the room and the base warm: 70 °F for one maker, 65 to 85 °F for another.', 'It will not stick to wallpaper, vinyl wall covering or grease.']],
      ['Glue', ['Stay at least 1/4 inch below the top edge, or it squeezes out where people can see.', 'With a cartridge, one maker says to stay 1 inch below. It uses 3 beads on 4 inch base and 5 beads on 6 inch.', 'Set it within about 15 minutes.']],
      ['Setting', ['Corners go in first. Then cut the straight pieces to fit tight between them.', 'Do not stretch it. It shrinks back later and leaves gaps.', 'Roll toward the last piece you put up, not away from it. That keeps the joint tight.',
        'Outside corner: shave a shallow notch in the back where it folds. One maker says no more than 20% of the thickness.']],
      ['After', ['Leave it alone for 48 hours.']],
    ],
    ask: ['Made corners, or do we wrap them?', 'Which base goes in which room?', 'Does the toe go over the floor or against it?'],
    from: [['Roppe vinyl wall base instructions', 'https://dp-assets-new.s3.amazonaws.com/assets/12292721/Installation_Vinyl_Wall_Base.pdf'], ['Shaw wall base instructions', 'https://pdmsview.shawinc.com/Shaw-Contract-Group-PDMS/SCG-Hard-Surface/Wall-Base/Wall-Base-Installation']],
  },
];
export const guideFor = (kind) => GUIDES.find((g) => g.kinds.includes(kind));

/* ---------- the tools ---------- */

// [id, what it is called, what it does]
export const GEAR = [
  ['Laying it out', [
    ['chalk', 'Chalk line', 'Pull the string tight and snap it. It leaves a long straight line.'],
    ['edge', 'Straightedge', 'A stiff metal bar. Cut along it, or lay it down to see if a floor is flat.'],
    ['square', 'Carpenter square', 'An L of steel. It checks corners and marks square cuts.'],
  ]],
  ['Getting the floor ready', [
    ['scraper', 'Floor scraper', 'Pushes old glue and drips off the slab. If the glue is black, stop and ask first.'],
    ['paddle', 'Drill and paddle', 'Mixes leveler in a bucket. Water goes in first, then powder.'],
    ['rake', 'Gauge rake', 'Pulls poured leveler out to one depth.'],
    ['flat', 'Flat trowel', 'Smooth edges. Spreads patch over cracks and low spots.'],
  ]],
  ['Glue', [
    ['notch', 'Notched trowel', 'The teeth set how much glue goes down. They wear, so check them often.'],
    ['gun', 'Base gun', 'Squeezes cove base glue out of a big tube, a few beads at a time.'],
  ]],
  ['Cutting', [
    ['knife', 'Utility knife', 'Cuts base, tile, carpet and cartons. Keep fresh blades on you.'],
    ['cutter', 'Tile cutter', 'Pull the long handle down and it cuts a vinyl tile straight.'],
    ['gouge', 'Top-set gouge', 'Shaves a groove in the back of cove base so it folds around a corner.'],
  ]],
  ['Carpet', [
    ['kicker', 'Knee kicker', 'Bump the pad to hook carpet on the tack strip. It is not for stretching.'],
    ['stretcher', 'Power stretcher', 'Long tubes with a pad at the end. This one does the stretching.'],
    ['iron', 'Seam iron', 'Melts the tape under a seam. It gets very hot, so it always sits on its heat shield.'],
    ['stair', 'Stair tool', 'Tucks carpet into the back of a step. Hit it with a rubber mallet.'],
  ]],
  ['Rolling', [
    ['roller', 'Floor roller', 'Presses the floor into the glue. They come in 75 and 100 pounds, so ask which.'],
    ['hand', 'Hand roller', 'Presses down cove base, and edges the big roller cannot reach.'],
  ]],
];
export const TOOLS = GEAR.flatMap(([, list]) => list);
export const toolName = (id) => TOOLS.find((t) => t[0] === id)[1];

export const GEAR_FROM = [
  ['CRI 104, sections 13 and 16 and the tool list', CRI104],
  ['Crain, stair tools and mallets', 'https://craintools.com/other/cove-base-tools/other-carpet/stair-tools/'], ['Crain, seam irons', 'https://craintools.com/carpet/seaming/'],
  ['Crain, tile cutters', 'https://craintools.com/vinyl/tile-cutters/'], ['Crain, floor rollers and hand rollers', 'https://craintools.com/vinyl/rollers/'], ['Crain, scrapers', 'https://craintools.com/tear-out/scrapers/'],
  ['Armstrong VCT instructions', 'https://www.armstrongflooring.com/cdn/installation/afi/ArmstrongFlooringVCTInstall.pdf'],
  ['Roppe vinyl wall base instructions', 'https://dp-assets-new.s3.amazonaws.com/assets/12292721/Installation_Vinyl_Wall_Base.pdf'],
  ['ARDEX K 15 data sheet', ARDEX],
  ['Laticrete leveler tools', 'https://ma.laticrete.com/our-products/concrete-and-substrate-preparation/resources/tools-and-sundries?sc_lang=en'],
];

/* ---------- words ---------- */

export const WORDS = [
  ['Acclimate', 'Let material sit in the room until it is the same temperature as the room.'],
  ['Ashlar', 'Arrows all one way, with each column of tiles staggered from the next.'],
  ['Attic stock', 'Extra flooring left at the building for repairs.'],
  ['Border', 'The cut pieces along the walls.'],
  ['Brick', 'Arrows all one way, with each row staggered from the next, like a brick wall.'],
  ['Broadloom', 'Carpet that comes on a wide roll, not in tiles.'],
  ['Chalk line', 'A string full of chalk. Pull it tight, snap it, and it leaves a straight line.'],
  ['Control joint', 'A groove cut in concrete so it cracks there and not somewhere else.'],
  ['Cove base', 'Rubber or vinyl trim along the bottom of the wall, with a curved toe.'],
  ['Cutback', 'Old black glue. It can hold asbestos. Stop and ask.'],
  ['Dry fit', 'Set pieces down without glue to see how they land.'],
  ['Dye lot', 'One batch of color. Two lots can look different side by side.'],
  ['Expansion joint', 'A gap that lets a building move. It does not get filled or covered without a plan.'],
  ['Feather', 'Spread patch thinner and thinner until the edge disappears.'],
  ['Field', 'The main middle part of the floor, away from the walls.'],
  ['Floating floor', 'Planks that lock to each other and are not glued down.'],
  ['Full spread', 'Glue over the whole floor, not just the edges.'],
  ['GC', 'General contractor. The company running the whole building job.'],
  ['HEPA', 'A filter fine enough for the dust that hurts your lungs.'],
  ['Lead', 'The person running your crew. Some crews say foreman.'],
  ['Level', 'The same height everywhere. A ramp can be flat without being level.'],
  ['Leveler', 'A thin mix that flows out and sets flat. Also called self-leveler or SLU.'],
  ['Lot number', 'The batch number printed on the carton.'],
  ['LVP and LVT', 'Luxury vinyl plank and luxury vinyl tile.'],
  ['Moisture test', 'Checks how much water is coming up through the concrete.'],
  ['Monolithic', 'Carpet tile laid with every arrow the same way and the joints lined up.'],
  ['Nap', 'How long the fuzz on a paint roller is.'],
  ['Notched trowel', 'A trowel with teeth. The size of the teeth sets how much glue goes down.'],
  ['Open time', 'How long glue waits before the floor goes into it.'],
  ['Patch', 'A paste for filling holes, cracks and low spots.'],
  ['Pile', 'The yarn you walk on. It leans one way, and that is the pile direction.'],
  ['Primer', 'Goes on before patch, leveler or glue so it sticks.'],
  ['Punch list', 'The small fixes left at the end of a job.'],
  ['Quarter turn', 'Each tile is turned 90 degrees from the one next to it.'],
  ['Reducer', 'A strip that ramps from a higher floor down to a lower one.'],
  ['Scribe', 'Mark a piece to match a wall or pipe, then cut along the mark.'],
  ['SDS', 'Safety data sheet. It says what is in a product and how to handle it.'],
  ['Slab', 'The concrete floor.'],
  ['Square', 'A true 90 degree corner.'],
  ['Stair-step', 'Lay tiles out from the corner of two lines like a staircase, so each one touches two others.'],
  ['Substrate', 'Whatever the new floor goes on top of. Also called the subfloor.'],
  ['Telegraphing', 'A bump or crack underneath that shows through the finished floor.'],
  ['T-mold', 'A T-shaped strip between two floors of the same height.'],
  ['Transition', 'Any strip where one floor meets another.'],
  ['VAT', 'Vinyl asbestos tile. Stop and ask.'],
  ['VCT', 'Vinyl composition tile. The 12 inch tile in schools and stores.'],
  ['Working time', 'How long glue stays good once it is ready.'],
];

/* ---------- New Jersey ---------- */

const WAGE = 'https://www.nj.gov/labor/wageandhour/support/faqs/wageandhourworkerfaqs.shtml';
const PREV = 'https://www.nj.gov/labor/wageandhour/support/faqs/pwprevailingwagefaqs.shtml';
const COMP = 'https://www.nj.gov/labor/workerscompensation/injured-worker-protections/';
const SHEET = 'https://lwdwebpt.dol.state.nj.us/archivewages/196090655-atlantic-7-15-2026.pdf';

export const NEW_JERSEY = [
  ['Hours and pay', [
    'Overtime is time and a half after 40 hours worked in a work week. Nobody can have you sign it away.',
    'A weekend or a holiday does not bring overtime by itself. Public jobs and union contracts can be different.',
    'If they have you come in and send you home, you are owed at least one hour of pay, unless they already gave you the least hours you both agreed on.',
    'All the time you have to be at the job or on duty counts as time worked.',
    'New Jersey does not make employers give adults a meal break. Anyone under 18 gets 30 minutes after six hours in a row.',
    'You get paid at least twice a month, with a pay stub each time.',
    'They cannot take money out of your pay for broken material, uniforms, or company tools that did not come back.',
    'From January 1, 2027 the minimum wage is $16.48 an hour for most workers. For seasonal work and employers with fewer than six workers it is $16.25. For 2026 those are $15.92 and $15.23.',
    'You have six years to file a wage complaint, so keep your hours and pay stubs.',
  ], [['New Jersey Department of Labor, wage and hour questions', WAGE], ['Minimum wage for 2027', 'https://www.nj.gov/labor/lwdhome/press/2026/20260929_min_wage.shtml'], ['Minimum wage for 2026', 'https://www.nj.gov/labor/lwdhome/press/2025/20251001_Minimum_Wage.shtml'], ['Workers under 18', 'https://www.nj.gov/labor/myworkrights/worker-protections/workers_under_18/'], ['Reporting pay rule, N.J.A.C. 12:56-5.5', 'https://www.law.cornell.edu/regulations/new-jersey/N-J-A-C-12-56-5-5']]],
  ['Schools, towns and state buildings', [
    'These are often public work, which pays a set prevailing wage by trade and county. The wage sheet has to be posted at the job.',
    'Helpers count. Only an apprentice who is registered can be paid the apprentice rate. Everyone else gets at least the full rate.',
    'Overtime goes by that sheet. The flooring sheet for Atlantic County from July 2026 pays time and a half after 8 hours in a day and on most Saturdays, and double on Sundays and holidays. It also lets a crew work four 10 hour days, Monday to Thursday, at regular pay. Read the one posted at your job, and ask which schedule you are on.',
    'The sheet lists a wage and a benefit amount. If your employer does not give you those benefits, that money is owed to you in your pay.',
    'The state says to write down your own hours and save your pay stubs.',
  ], [['New Jersey Department of Labor, prevailing wage questions', PREV], ['Atlantic County wage sheet, July 15, 2026, used as the example', SHEET]]],
  ['Sick time', [
    'You earn 1 hour of paid sick time for every 30 hours worked, up to 40 hours a year.',
    'You can start using it 120 days after you were hired, or sooner if your employer allows it.',
    'Construction work under a union contract is not covered by this law. Check the contract.',
  ], [['New Jersey Department of Labor, earned sick leave', 'https://www.nj.gov/labor/myworkrights/leave-benefits/sick-leave/'], ['The sick leave law itself', 'https://www.nj.gov/labor/myworkrights/leave-benefits/sick-leave/law.shtml']]],
  ['If you get hurt', [
    'Tell your lead or your boss right away, even if it seems small. It does not have to be in writing, but a text gives you a record.',
    'Workers\' compensation pays for the treatment. The employer or its insurance picks the doctor, except in an emergency or if they refuse to treat you.',
    'If you are out more than 7 days, it pays 70% of your average weekly wage up to a limit, back to the first day.',
    'You have two years to file a formal claim. They cannot punish you for filing.',
  ], [['New Jersey Department of Labor, injured worker protections', COMP], ['New Jersey Department of Labor, workers\' compensation questions', 'https://www.nj.gov/labor/workerscompensation/get-support/faqs/workerfaqs.shtml']]],
  ['If something is not safe', [
    'You can ask questions, ask for training you understand, and see the safety sheets. Your employer pays for the safety gear the job requires. The main exceptions are everyday work clothes and boots, and plain steel-toe boots you can wear home.',
    'You can refuse a task when all of this is true: you asked for it to be fixed, you honestly believe someone could be killed or badly hurt right now, a reasonable person would agree, and there is no time to get an inspector.',
    'Say so out loud, ask for other work, and stay at the job until you are told to leave.',
    'If you are punished for it, call OSHA within 30 days.',
    'Private companies in New Jersey are covered by federal OSHA. PEOSH is the state office for people who work for a school, town or the state itself.',
  ], [['OSHA, your rights', 'https://www.osha.gov/workers'], ['OSHA, who pays for safety gear', 'https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.95'], ['OSHA, refusing dangerous work', 'https://www.osha.gov/workers/right-to-refuse'], ['OSHA, who covers New Jersey', 'https://www.osha.gov/stateplans/nj']]],
  ['Paid on a 1099?', [
    'A 1099 does not make you your own business. New Jersey treats you as an employee unless the company can prove otherwise.',
    'A state rule that took effect October 1, 2026 spells out the test. The company has to prove all three parts: it does not control how you do the work, the work is outside its usual business or away from all its places of business, and you already run your own separate trade or business.',
    'That matters for overtime, sick time, and being covered if you get hurt.',
  ], [['New Jersey Department of Labor, the new rule, May 2026', 'https://nj.gov/labor/lwdhome/press/2026/20260505_ABC.shtml'], ['New Jersey Department of Labor, independent contractors', 'https://www.nj.gov/labor/myworkrights/worker-protections/independent_contractors/']]],
];

export const CALLS = [
  ['Pay, hours and sick time', 'NJ Wage and Hour', '609-292-2305'],
  ['Unsafe work', 'OSHA', '800-321-6742'],
  ['Asbestos licenses and work', 'NJ Department of Labor', '609-633-3760'],
  ['Asbestos health questions', 'NJ Department of Health', '609-826-4950'],
  ['Paid on a 1099', 'NJ Department of Labor', '609-292-2321'],
];

/* ---------- his bag ---------- */

export const KIT = ['Tape measure', 'Pencil and marker', 'Utility knife and new blades', 'Hook blades', 'Chalk line', 'Straightedge', 'Putty knife and scraper', 'Hand roller', 'Knee pads', 'Safety glasses', 'Gloves', 'Ear plugs', 'Hard hat and vest', 'Phone charger', 'Water and lunch'];
