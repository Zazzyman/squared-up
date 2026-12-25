// Shown in Settings. Each entry is what the math uses, then where it came from. The Learn pages list their own.

const CRI104 = 'https://carpet-rug.org/wp-content/uploads/2019/03/CRI-104-STANDARD-For-INSTALLATION-of-COMMERCIAL-CARPET.pdf';
const CRI105 = 'https://carpet-rug.org/wp-content/uploads/2019/03/CRI-105-STANDARD-For-INSTALLATION-of-RESIDENTIAL-CARPET.pdf';
const RULES = 'https://usapickleball.org/wp-content/uploads/usa-pickleball-official-rulebook-2027.pdf';

export const SOURCES = [
  ['Carpet and seams', [
    ['Cuts start with 3 in. over the measured length.', 'CRI 104, section 5.1', CRI104],
    ['Seams run the length of the area, kept to a minimum. They do not run through a doorway, and they stay away from traffic turns and window light.', 'CRI 104, section 5.2', CRI104],
    ['Pile runs the same way in pieces that meet.', 'CRI 104, section 5.5', CRI104],
    ['Stairs: carpet runs down the stairs, with about 1½ in. turned under at an open side.', 'CRI 105, sections 15.2 and 15.4', CRI105],
    ['Extra per step (1½ in. waterfall, 3 in. cap and band) is a trade rule of thumb, not part of a standard.', 'Rule of thumb. Check it against the real nosing.'],
  ]],
  ['Sheet vinyl', [
    ['½ in. lost at each seam for the overlap and trimmed edge.', 'Armstrong commercial sheet instructions', 'https://www.armstrongflooring.com/cdn/installation/AF-1085-924_8.5x11_COM-Sheet-HET-HOM_Install_ENG.pdf'],
    ["Common widths: 6', 6' 7\", 9' and 12'. Seen in search results only.", 'Mannington Commercial', 'https://www.manningtoncommercial.com/performance/resilient-sheet/multiple-width-sheet/'],
  ]],
  ['Waste', [
    ['Order = floor area x (1 + waste). 10% straight, 15% diagonal, 20% herringbone.', 'Common trade figures. No standards body publishes one number.'],
    ['Tile: 10% as a baseline and 15% for harder layouts.', 'Clé Tile', 'https://www.cletile.com/blogs/cle-education/how-much-extra-tile-to-buy'],
    ['Carpet tile: 3 to 5%. The app starts at 5%. Seen in search results only.', 'Jacobsen', 'https://connect.jacobsen.co.nz/knowledge/how-much-wastage-should-i-allow-for-carpet-installation'],
    ['VCT, trim and underlayment start at 10%. No published figure was found for these.', 'A starting guess. Ask your lead what they use.'],
  ]],
  ['Coverage', [
    ['VCT comes 45 sq ft to the carton. Seen in search results only, so check the carton.', 'Store listing for Armstrong VCT', 'https://floorcity.com/products/armstrong-standard-excelon-imperial-texture-51904-sterling'],
    ['VCT adhesive S-515 with the fine notch: 285 to 335 sq ft per gallon.', 'Armstrong data sheet for S-515', 'https://www.armstrongflooring.com/cdn/datasheets/afi/S-515218490.pdf'],
    ['Carpet tile adhesive: 350 to 400 sq ft per gallon rolled, 220 to 260 with a U-notch.', 'Interface installation page', 'https://www.interface.com/US/en-US/carpet-tile/installation.html'],
    ['Thinset, 50 lb bag: 85 to 95 sq ft (1/4 x 1/4), 60 to 67 (1/4 x 3/8).', 'Custom Building Products, MultiSet', 'https://www.custombuildingproducts.com/products/multiset-economical-thin-set-mortar-2'],
    ['Thinset, 1/2 x 1/2 notch: 42 to 47 sq ft. Seen in search results only.', 'Custom Building Products, VersaBond', 'https://www.custombuildingproducts.com/products/setting-materials/polymer-modified-thin-set-mortars/versabond/versabond.aspx'],
    ['Cove base: thirty 4 ft pieces or one 120 ft coil per carton. Seen in search results only.', 'Store listing for Roppe base', 'https://hdsupplysolutions.com/p/roppe-700-series-1-8-cove-base-4-x-48-brown-carton-of-30-p471312'],
    ['Cove base adhesive: 50 to 60 ft of 4 in. base per 30 oz tube. Seen in search results only.', 'Store listing for Roberts adhesive', 'https://hdsupplysolutions.com/p/roberts-30-fl-oz-wall-and-cove-base-adhesive-in-cartridge-tube-p279687'],
  ]],
  ['Layout tools', [
    ['Tile: center and balance the area where possible, and usually no cut smaller than half a tile.', 'Ceramic Tile Foundation, quoting ANSI A108.02 section 4.3. The standard itself was not read.', 'https://www.ceramictilefoundation.org/blog/tile-layout-centered-balanced-no-small-cuts'],
    ['Plank: no single rule for the smallest row at a wall. Makers differ.', 'Check the instructions in the box.'],
    ['Carpet tile patterns, the 6-8-10 check for the first two lines, and half a tile as the smallest cut at a wall.', 'Interface installation instructions', 'https://www.interface.com/content/dam/interfaceinc/interface/technical/ams/installation-instructions/InstallationInstructions_GlasBac_2021.pdf'],
    ['Is it square: the 3-4-5 check, which is plain geometry. The other tools add, divide and round up, using the coverage you type from the label.', 'Math. No product number is built in.'],
  ]],
  ['Concrete moisture', [
    ['Three tests for the first 1,000 sq ft, then one for each additional 1,000.', 'National Ready Mixed Concrete Association, CIP 28', 'https://www.nrmca.org/wp-content/uploads/2021/01/28pr.pdf'],
    ['Probe tests follow ASTM F2170, calcium chloride tests ASTM F1869, and pH ASTM F710. The limit is the maker\'s.', 'CRI 104, section 6', CRI104],
  ]],
  ['Hours', [
    ['A week is any seven days your employer picks. Hours past 40 in it are overtime.', 'New Jersey Department of Labor, wage and hour questions', 'https://www.nj.gov/labor/wageandhour/support/faqs/wageandhourworkerfaqs.shtml'],
    ['Public jobs: the 8 hour day comes from the state wage sheet for flooring. Yours may differ.', 'Atlantic County wage sheet, July 15, 2026', 'https://lwdwebpt.dol.state.nj.us/archivewages/196090655-atlantic-7-15-2026.pdf'],
    ['A night shift counts on the day it started. That is a choice, not a rule.', 'Plain counting. Your employer may split it at midnight.'],
  ]],
  ['Pickleball', [
    ['Side-out scoring, 0-0-2 start, server numbers, and who stands where.', '2027 USA Pickleball Rulebook, rules 4.A, 5.A, 5.B and 6.B', RULES],
    ['Rally scoring: every rally scores, one server per side, and either side can win the last point.', 'Same rulebook, rule 14.A', RULES],
    ['Games to 11, 15 or 21, win by 2. Change ends at 6, 8 or 11 in a single or deciding game.', 'Same rulebook, rules 15.C and 21.B', RULES],
    ['Change ends and first serve for each new game.', 'Same rulebook, rule 21.F.2', RULES],
  ]],
];
