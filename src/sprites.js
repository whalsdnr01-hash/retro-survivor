// 16x16 & Boss 24x24 Pixel Art Sprite Generator & Cache
window.RetroSurvivor = window.RetroSurvivor || {};

(function (RS) {
  const PALETTE = {
    '.': null,
    'K': '#14121d', // dark outline
    'W': '#ffffff', // white
    'S': '#ffd2a1', // skin
    's': '#e5a36e', // skin shadow
    'B': '#3b78ff', // hero blue
    'b': '#1f49b5', // hero dark blue
    'R': '#e83b3b', // red
    'r': '#9e1c2b', // dark red
    'G': '#47c947', // bright green
    'g': '#257d36', // dark green
    'L': '#8df556', // lime slime
    'Y': '#ffd93b', // gold / yellow
    'y': '#c98816', // dark gold
    'P': '#9c4dff', // purple mage
    'p': '#5b249e', // dark purple
    'C': '#4ee8ff', // cyan / magic
    'c': '#1c8db8', // dark cyan
    'O': '#ff8826', // orange
    'o': '#b84b14', // dark orange
    'M': '#9ca6b8', // silver / metal
    'm': '#5a6375', // dark metal
    'D': '#6b4226', // wood brown
    'd': '#422514', // dark wood
    'T': '#d9c8a9', // bone / tan
    't': '#9e8d71', // bone shadow
    'H': '#ff69b4', // pink / heart
    // 16-bit SNES Extended Shading Palette
    '1': '#fff3c4', // warm bright highlight
    '2': '#62e873', // bright emerald highlight
    '3': '#185426', // deep forest shadow
    '4': '#a86b3e', // warm leather light
    '5': '#6eb0ff', // light steel/sky blue
    '6': '#243c7a', // deep navy armor shadow
    '7': '#d29bff', // bright lavender highlight
    '8': '#3a1669', // deep violet shadow
    '9': '#ff6e6e', // crimson cape highlight
    '0': '#69121e', // deep crimson shadow
  };

  function renderMatrix(matrix, flipX = false, whiteFlash = false) {
    const h = matrix.length;
    const w = matrix[0].length;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    for (let y = 0; y < h; y++) {
      const row = matrix[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        const color = PALETTE[ch];
        if (!color) continue;
        ctx.fillStyle = whiteFlash ? '#ffffff' : color;
        const drawX = flipX ? w - 1 - x : x;
        ctx.fillRect(drawX, y, 1, 1);
      }
    }
    return canvas;
  }

  // --- 24x24 16-BIT SNES-STYLE CHARACTER SPRITES (2 walk frames each) ---
  const RAW_SPRITES = {
    // 1. HERO (16-bit Knight with shaded plate armor, flowing crimson cape, greatsword)
    hero_0: [
      '........KKKKKKKK........',
      '......KK11YYYYYYKK......',
      '.....K1YYYYYYYYYYyK.....',
      '....KYYYYYYYYYYYYyyK....',
      '....KYK1SSSSSSSSKyyK....',
      '....KKKSSKSSSSKSSKK.....',
      '.....KKSSKSSSSKSSK......',
      '.....KKSSSSSSSSSSK......',
      '....K9K55BBBBBB55KK.....',
      '...K9RK5B5MYYM5B5KMK....',
      '..K9RRK5BBBBBBBB5KWMK...',
      '..K9RRKBBBBBBBBBBKWMK...',
      '..KRR0K66BBYYBB66KWMK...',
      '..KR0.K66bbbbbb66KWMK...',
      '..K0..KDDYYYYYYDDKYYK...',
      '......K66bbbbbb66KDK....',
      '......K66bKKKKb66KKK....',
      '......KbbbK..KbbbK......',
      '......K666K..K666K......',
      '.....K44DDK..KDD44K.....',
      '.....KddddK..KddddK.....',
      '.....KKKKKK..KKKKKK.....',
      '........................',
      '........................',
    ],
    hero_1: [
      '........................',
      '........KKKKKKKK........',
      '......KK11YYYYYYKK......',
      '.....K1YYYYYYYYYYyK.....',
      '....KYYYYYYYYYYYYyyK....',
      '....KYK1SSSSSSSSKyyK....',
      '....KKKSSKSSSSKSSKK.....',
      '.....KKSSKSSSSKSSK......',
      '.....KKSSSSSSSSSSK......',
      '....K9K55BBBBBB55KK.....',
      '...K9RK5B5MYYM5B5KMK....',
      '..K9RRK5BBBBBBBB5KWMK...',
      '...KRRKBBBBBBBBBBKWMK...',
      '...KR0K66BBYYBB66KWMK...',
      '....K0K66bbbbbb66KWMK...',
      '......KDDYYYYYYDDKYYK...',
      '.....K66bbKKKKbb66KK....',
      '....KbbbK......KbbbK....',
      '...K44DDK......KDD44K...',
      '...KddddK......KddddK...',
      '...KKKKKK......KKKKKK...',
      '........................',
      '........................',
      '........................',
    ],

    // 2. MAGE (16-bit Archmage with starlight hat, layered violet robe, crystal staff)
    mage_0: [
      '..........KKKK..........',
      '.........K77PPK.........',
      '........K77PPPPK........',
      '.......K7PPPPPPpK.......',
      '......K7PP1YY1PPpK......',
      '.....KPPPPYYYYPPPpK.....',
      '...KKPPPPPPPPPPPPppKK...',
      '..K7PPPPPPPPPPPPPPpppK..',
      '....KKKSSSSSSSSSSKKK....',
      '.....KKSSKSSSSKSSK..KK..',
      '.....KKSSKSSSSKSSK.KCCK.',
      '......KSSSSSSSSSSKKCWWCK',
      '.....K7PPPPPPPPPPK.KCCK.',
      '....K7PP1YPPPPY1PPK.KDK.',
      '...K7PPPPPPPPPPPPpK.KDK.',
      '...KPPppppYYYYppppK.KDK.',
      '....Kpp88pppppp88pK.KDK.',
      '....Kpp88pppppp88pK.KDK.',
      '....K8888pppppp888K..K..',
      '.....K888KKKKKK888K.....',
      '.....K44dK....Kd44K.....',
      '.....KKKKK....KKKKK.....',
      '........................',
      '........................',
    ],
    mage_1: [
      '........................',
      '..........KKKK..........',
      '.........K77PPK.........',
      '........K77PPPPK........',
      '.......K7PPPPPPpK.......',
      '......K7PP1YY1PPpK......',
      '.....KPPPPYYYYPPPpK.....',
      '...KKPPPPPPPPPPPPppKK...',
      '..K7PPPPPPPPPPPPPPpppK..',
      '....KKKSSSSSSSSSSKKK....',
      '.....KKSSKSSSSKSSK..KK..',
      '.....KKSSKSSSSKSSK.KCCK.',
      '......KSSSSSSSSSSKKCWWCK',
      '.....K7PPPPPPPPPPK.KCCK.',
      '....K7PP1YPPPPY1PPK.KDK.',
      '...K7PPPPPPPPPPPPpK.KDK.',
      '....KPPpppYYYYpppPK.KDK.',
      '....Kpp88pppppp88pK.KDK.',
      '...K888ppKKKKKKpp88K.K..',
      '...K44dK........Kd44K...',
      '...KKKKK........KKKKK...',
      '........................',
      '........................',
      '........................',
    ],

    // 3. ARCHER (16-bit Forest Ranger with feathered emerald hood, quiver, shaded leather & longbow)
    archer_0: [
      '.......KKKKKKKKKK.......',
      '.....KK22GGGGGGGGKK.....',
      '....K22G9RRGGGGGGGGK....',
      '...K2GG9RYYGGGGGGggGK...',
      '...K2GGGGGGGGGGGGggGK...',
      '...KGGK1SSSSSSSSKggGK...',
      '...KGGKSSKSSSSKSSKggK...',
      '...KggKSSKSSSSKSSKggK...',
      '....KKKSSSSSSSSSSKKK....',
      '..KKK22GG44DD44GG22K.KK.',
      '.KWWK2GG4DDDDDD4GGgKK4DK',
      '.KYYKGGg4DDYYDD4GggK.KDK',
      '..KDKg334DDDDDD433gKMKDK',
      '..KDKg33gggggggg33KWWKDK',
      '...KK.K44DDYYDD44K.KMKDK',
      '......K33gggggg33K..K4DK',
      '......K33gKKKKg33K...KK.',
      '......KgggK..KgggK......',
      '......K44DK..KD44K......',
      '.....K44DDK..KDD44K.....',
      '.....KddddK..KddddK.....',
      '.....KKKKKK..KKKKKK.....',
      '........................',
      '........................',
    ],
    archer_1: [
      '........................',
      '.......KKKKKKKKKK.......',
      '.....KK22GGGGGGGGKK.....',
      '....K22G9RRGGGGGGGGK....',
      '...K2GG9RYYGGGGGGggGK...',
      '...K2GGGGGGGGGGGGggGK...',
      '...KGGK1SSSSSSSSKggGK...',
      '...KGGKSSKSSSSKSSKggK...',
      '...KggKSSKSSSSKSSKggK...',
      '....KKKSSSSSSSSSSKKK....',
      '..KKK22GG44DD44GG22K.KK.',
      '.KWWK2GG4DDDDDD4GGgKK4DK',
      '.KYYKGGg4DDYYDD4GggK.KDK',
      '..KDKg334DDDDDD433gKMKDK',
      '..KDK.K44DDYYDD44KKWWKDK',
      '...KK.K33gggggg33K.KMKDK',
      '.....K33ggKKKKgg33K.K4DK',
      '....KgggK......KgggK.KK.',
      '...K44DDK......KDD44K...',
      '...KddddK......KddddK...',
      '...KKKKKK......KKKKKK...',
      '........................',
      '........................',
      '........................',
    ],

    // --- MONSTERS ---
    // Green Slime
    slime_0: [
      '................',
      '................',
      '.....KKKKKK.....',
      '...KKLLLLLLKK...',
      '..KLLWLLLLLLGK..',
      '.KLLWWLLLLLLGGK.',
      '.KLLLLLLLLLLGGK.',
      '.KLLKLLLLKLLGGK.',
      '.KLLKLLLLKLLGGK.',
      '.KLLLLLLLLLLGGK.',
      '.KGGLLLLLLLLGGK.',
      '..KGGGGGGGGGGK..',
      '...KKKKKKKKKK...',
      '................',
      '................',
      '................',
    ],
    slime_1: [
      '................',
      '................',
      '................',
      '....KKKKKKKK....',
      '..KKLLLLLLLLKK..',
      '.KLLWLLLLLLLLGK.',
      'KLLWWLLLLLLLLGGK',
      'KLLKLLLLLLKLLGGK',
      'KLLKLLLLLLKLLGGK',
      'KGGGGLLLLLLGGGGK',
      '.KGGGGGGGGGGGGK.',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
      '................',
      '................',
    ],

    // Blue Slime (faster)
    blueslime_0: [
      '................',
      '................',
      '.....KKKKKK.....',
      '...KKCCCCCCKK...',
      '..KCCWCCCCCCcK..',
      '.KCCWWCCCCCCccK.',
      '.KCCCCCCCCCCccK.',
      '.KCCKCCCCKCCccK.',
      '.KCCKCCCCKCCccK.',
      '.KCCCCCCCCCCccK.',
      '.KccCCCCCCCCccK.',
      '..KccccccccccK..',
      '...KKKKKKKKKK...',
      '................',
      '................',
      '................',
    ],
    blueslime_1: [
      '................',
      '................',
      '................',
      '....KKKKKKKK....',
      '..KKCCCCCCCCKK..',
      '.KCCWCCCCCCCCcK.',
      'KCCWWCCCCCCCCccK',
      'KCCKCCCCCCKCCccK',
      'KCCKCCCCCCKCCccK',
      'KccccCCCCCCccccK',
      '.KccccccccccccK.',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
      '................',
      '................',
    ],

    // Goblin
    goblin_0: [
      '................',
      '..KK..KKKK..KK..',
      '.KGGKKGGGGKKGGK.',
      '..KKGGGGGGGGKK..',
      '...KGRKGGKRGK...',
      '...KGGGGGGGGK...',
      '....KGGWWGGK....',
      '...KDDDDDDDDK...',
      '..KGKDDYYDDKGK..',
      '..KKKDDDDDDKKK..',
      '....KddddddK....',
      '....KggKKggK....',
      '....KddKKddK....',
      '....KKKKKKKK....',
      '................',
      '................',
    ],
    goblin_1: [
      '................',
      '..KK..KKKK..KK..',
      '.KGGKKGGGGKKGGK.',
      '..KKGGGGGGGGKK..',
      '...KGRKGGKRGK...',
      '...KGGGGGGGGK...',
      '....KGGWWGGK....',
      '...KDDDDDDDDK...',
      '..KGKDDYYDDKGK..',
      '..KKKDDDDDDKKK..',
      '....KddddddK....',
      '...KggK..KggK...',
      '..KddK....KddK..',
      '..KKKK....KKKK..',
      '................',
      '................',
    ],

    // Bat
    bat_0: [
      '................',
      '................',
      '.KK..........KK.',
      'KppK..KKKK..KppK',
      'KpppKKppppKKpppK',
      'KppppppppppppppK',
      '.KpppPRppRPpppK.',
      '..KKpppppWppKK..',
      '....KKppppKK....',
      '......KKKK......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    bat_1: [
      '................',
      '................',
      '................',
      '......KKKK......',
      '....KKppppKK....',
      '...KppPRRPppK...',
      '..KppppWWppppK..',
      '.KppppppppppppK.',
      'KpppKKppppKKpppK',
      'KppK..KKKK..KppK',
      '.KK..........KK.',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],

    // Skeleton
    skeleton_0: [
      '.....KKKKKK.....',
      '....KTTTTTTK....',
      '...KTTTTTTTTK...',
      '...KTKKTTKKTK...',
      '...KTTTTTTTTK...',
      '....KTTKKTTK....',
      '....KTTTTTTK....',
      '...KKtKKKKtKK...',
      '..KTTKTTTTKTTK..',
      '..KT.KTTTTK.TK..',
      '.....KtKKtK.....',
      '....KTTKKTTK....',
      '....KtK..KtK....',
      '...KTTK..KTTK...',
      '...KKKK..KKKK...',
      '................',
    ],
    skeleton_1: [
      '.....KKKKKK.....',
      '....KTTTTTTK....',
      '...KTTTTTTTTK...',
      '...KTKKTTKKTK...',
      '...KTTTTTTTTK...',
      '....KTTKKTTK....',
      '....KTTTTTTK....',
      '...KKtKKKKtKK...',
      '..KTTKTTTTKTTK..',
      '...K.KTTTTK.K...',
      '.....KtKKtK.....',
      '...KTTK..KTTK...',
      '..KTTK....KTTK..',
      '..KKKK....KKKK..',
      '................',
      '................',
    ],

    // Orc Warrior
    orc_0: [
      '....KKKKKKKK....',
      '...KggggggggK...',
      '..KgKRKggKRKgK..',
      '..KggggggggggK..',
      '..KgWggggggWgK..',
      '..KWWggggggWWK..',
      '.KmmKKKKKKKKmmK.',
      'KmmmKDDYYDDKmmmK',
      'KmmKDDDDDDDDKmmK',
      '.KK.KddddddK.KK.',
      '....KggKKggK....',
      '...KggK..KggK...',
      '...KmmK..KmmK...',
      '...KKKK..KKKK...',
      '................',
      '................',
    ],
    orc_1: [
      '....KKKKKKKK....',
      '...KggggggggK...',
      '..KgKRKggKRKgK..',
      '..KggggggggggK..',
      '..KgWggggggWgK..',
      '..KWWggggggWWK..',
      '.KmmKKKKKKKKmmK.',
      'KmmmKDDYYDDKmmmK',
      'KmmKDDDDDDDDKmmK',
      '.KK.KddddddK.KK.',
      '...KggK..KggK...',
      '..KmmK....KmmK..',
      '..KKKK....KKKK..',
      '................',
      '................',
      '................',
    ],

    // Dark Knight
    darkknight_0: [
      '...KK.KKKK.KK...',
      '...KMKmmmmKMK...',
      '....KmmmmmmK....',
      '...KmKRmmRKmK...',
      '...KmmmmmmmmK...',
      '..KrKMMmmMMKrK..',
      '.KrrKmMYYMmKrrK.',
      '.KrrKmmmmmmKrrK.',
      '.Kr.KmmmmmmK.rK.',
      '....KmmKKmmK....',
      '....KMMKKMMK....',
      '....KmmKKmmK....',
      '...KmmK..KmmK...',
      '...KKKK..KKKK...',
      '................',
      '................',
    ],
    darkknight_1: [
      '...KK.KKKK.KK...',
      '...KMKmmmmKMK...',
      '....KmmmmmmK....',
      '...KmKRmmRKmK...',
      '...KmmmmmmmmK...',
      '..KrKMMmmMMKrK..',
      '.KrrKmMYYMmKrrK.',
      '.KrrKmmmmmmKrrK.',
      '..KrKmmmmmmKrK..',
      '....KmmKKmmK....',
      '...KMMK..KMMK...',
      '..KmmK....KmmK..',
      '..KKKK....KKKK..',
      '................',
      '................',
      '................',
    ],

    // --- BOSSES (20x20 / 24x24) ---
    // King Slime (Elite Boss)
    kingslime_0: [
      '......K..KK..K......',
      '......KYKYYKYK......',
      '......KYYYYYYK......',
      '.....KYYRYYRYYK.....',
      '.....KKKKKKKKKK.....',
      '...KKLLLLLLLLLLKK...',
      '..KLLWWLLLLLLLLLGK..',
      '.KLLWWWLLLLLLLLLGGK.',
      '.KLLLLLLLLLLLLLLGGK.',
      'KLLLLKLLLLLLKLLLLGGK',
      'KLLLLKLLLLLLKLLLLGGK',
      'KLLLLLLLLLLLLLLLLGGK',
      'KLLLLLLKKKKLLLLLLGGK',
      'KGGLLLLLLLLLLLLLLGGK',
      '.KGGGGLLLLLLLLGGGGK.',
      '..KGGGGGGGGGGGGGGK..',
      '...KKKKKKKKKKKKKK...',
      '....................',
      '....................',
      '....................',
    ],
    kingslime_1: [
      '....................',
      '......K..KK..K......',
      '......KYKYYKYK......',
      '......KYYYYYYK......',
      '.....KYYRYYRYYK.....',
      '....KKKKKKKKKKKK....',
      '..KKLLLLLLLLLLLLKK..',
      '.KLLWWLLLLLLLLLLGGK.',
      'KLLWWWLLLLLLLLLLLGGK',
      'KLLLLKLLLLLLKLLLLGGK',
      'KLLLLKLLLLLLKLLLLGGK',
      'KLLLLLLLLLLLLLLLLGGK',
      'KGGLLLLKKKKLLLLLLGGK',
      'KGGGGLLLLLLLLLLGGGGK',
      '.KGGGGGGGGGGGGGGGGK.',
      '..KKKKKKKKKKKKKKKK..',
      '....................',
      '....................',
      '....................',
      '....................',
    ],

    // Red Dragon (Final 10-min Boss, 24x24)
    dragon_0: [
      '..KK................KK..',
      '.KrrK....KK..KK....KrrK.',
      'KrrrK...KYYKKYYK...KrrrK',
      'KrrrrK..KRRRRRRK..KrrrrK',
      'KrrRrrKKRRRRRRRRKKrrRrrK',
      'KrrRrrrrRYKRRKYRrrrrRrrK',
      '.KrrRrrrRRRRRRRRrrrRrrK.',
      '.KrrrRrrRROOORRRrrRrrrK.',
      '..KrrrRrKRRRRRRKrRrrrK..',
      '...KrrrrKRRWWWRKrrrrK...',
      '....KKKKKYYYYYYKKKKK....',
      '.......KRRYYYYRRK.......',
      '......KRRRYYYYRRRK......',
      '.....KRRRRYYYYRRRRK.....',
      '.....KRRRRYYYYRRRRK.....',
      '......KRRRYYYYRRRK......',
      '......KRRRRRRRRRRK......',
      '.....KRRRKK..KKRRRK.....',
      '....KRRRK......KRRRK....',
      '....KWWWK......KWWWK....',
      '....KKKKK......KKKKK....',
      '........................',
      '........................',
      '........................',
    ],
    dragon_1: [
      '........................',
      '.........KK..KK.........',
      '........KYYKKYYK........',
      '........KRRRRRRK........',
      '..KKKKKKRRRRRRRRKKKKKK..',
      '.KrrrrrrRYKRRKYRrrrrrrK.',
      'KrrrRrrrRRRRRRRRrrrRrrrK',
      'KrrRrrrrRROOORRRrrrrRrrK',
      'KrrRrrKKKRRRRRRKKKrrRrrK',
      '.KrrrK..KRRWWWRK..KrrrK.',
      '..KKK...KYYYYYYK...KKK..',
      '.......KRRYYYYRRK.......',
      '......KRRRYYYYRRRK......',
      '.....KRRRRYYYYRRRRK.....',
      '.....KRRRRYYYYRRRRK.....',
      '......KRRRYYYYRRRK......',
      '.....KRRRRRRRRRRRRK.....',
      '....KRRRK......KRRRK....',
      '...KWWWK........KWWWK...',
      '...KKKKK........KKKKK...',
      '........................',
      '........................',
      '........................',
      '........................',
    ],

    // --- FIELD OBJECTS & PICKUPS ---
    pot: [
      '................',
      '.....KKKKKK.....',
      '....KDDDDDDK....',
      '.....KddddK.....',
      '....KDDDDDDK....',
      '...KDDODDDDDK...',
      '..KDDODDDDDddK..',
      '..KDDODDDDDddK..',
      '..KDDDDDDDDddK..',
      '..KDDDDDDDDddK..',
      '...KDDDDDDddK...',
      '....KddddddK....',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
    ],
    chest: [
      '................',
      '................',
      '..KKKKKKKKKKKK..',
      '.KYYYYYYYYYYYYK.',
      '.KYDDDDDDDDDDYK.',
      '.KYDDDDYYDDDDYK.',
      '.KYYYYYYYYYYYYK.',
      '.KYddDDYYDDddYK.',
      '.KYddddYYddddYK.',
      '.KYddddddddddYK.',
      '.KYYYYYYYYYYYYK.',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
      '................',
      '................',
    ],
    meat: [
      '................',
      '................',
      '......KKKKK.....',
      '....KKRRRRRKK...',
      '...KRRWWWRRRRK..',
      '..KRRRWWWRRRRRK.',
      '..KRRRRRRRRRRrK.',
      '..KRRRRRRRRrrK..',
      '...KrrrrrrrKK...',
      '....KKKKKKTTK...',
      '.........KTTTK..',
      '..........KTK...',
      '...........K....',
      '................',
      '................',
      '................',
    ],
    magnet: [
      '................',
      '................',
      '...KKKK..KKKK...',
      '..KMMMK..KMMMK..',
      '..KMMMK..KMMMK..',
      '..KRRRK..KBBBK..',
      '..KRRRK..KBBBK..',
      '..KRRRK..KBBBK..',
      '..KRRRRKKBBBBK..',
      '...KRRRRBBBBK...',
      '....KRRRBBBK....',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
    ],
    bomb: [
      '.........KK.....',
      '........KYYK....',
      '.......KOOK.....',
      '......KKKK......',
      '....KKmmmmKK....',
      '...KmWWmmmmmK...',
      '..KmWWmmmmmmmK..',
      '..KmmmmmmmmmmK..',
      '..KmmmmmmmmmmK..',
      '..KmmmmmmKKmmK..',
      '...KmmmmmmmmK...',
      '....KKmmmmKK....',
      '......KKKK......',
      '................',
      '................',
      '................',
    ],
    coin: [
      '................',
      '................',
      '.....KKKKKK.....',
      '....KYYYYYYK....',
      '...KYYWYYYYyK...',
      '...KYWYyYYYyK...',
      '...KYYYyYYYyK...',
      '...KYYYyYYYyK...',
      '...KYYYyYYYyK...',
      '...KYYYYYYyyK...',
      '....KyyyyyyK....',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
    ],
    gem_blue: [
      '................',
      '................',
      '.......KK.......',
      '......KCCK......',
      '.....KCWWCK.....',
      '....KCWCCCcK....',
      '....KCCCCCcK....',
      '.....KCCCcK.....',
      '......KccK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    gem_green: [
      '................',
      '................',
      '.......KK.......',
      '......KLLK......',
      '.....KLWWLK.....',
      '....KLWLLLGK....',
      '....KLLLLLGK....',
      '.....KLLLGK.....',
      '......KGGK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    gem_red: [
      '................',
      '................',
      '.......KK.......',
      '......KRRK......',
      '.....KRWWRK.....',
      '....KRWRRRrK....',
      '....KRRRRRrK....',
      '.....KRRRrK.....',
      '......KrrK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],

    // --- ITEM / WEAPON / PASSIVE ICONS (16x16) ---
    icon_sword: [
      '............KKK.',
      '...........KWWK.',
      '..........KWMMK.',
      '.........KWMMK..',
      '........KWMMK...',
      '.......KWMMK....',
      '......KWMMK.....',
      '....KKWMMK......',
      '...KYYMMK.......',
      '....KYYK........',
      '...KDDYK........',
      '..KDDK.K........',
      '.KYYK...........',
      '.KKK............',
      '................',
      '................',
    ],
    icon_excalibur: [
      '...........KKKK.',
      '..........KCCCK.',
      '.........KCWWCK.',
      '........KCWWCK..',
      '.......KCWWCK...',
      '......KCWWCK....',
      '.....KCWWCK.....',
      '...KKCWWCK......',
      '..KYYYYCK.......',
      '...KYYYK........',
      '..KBBYYK........',
      '.KBBK.KK........',
      'KYYK............',
      'KKK.............',
      '................',
      '................',
    ],
    icon_fireball: [
      '.......KK.......',
      '......KOOK......',
      '.....KOOOK......',
      '....KROYOOK.....',
      '...KRROYYOOK....',
      '..KRRROYYYOOK...',
      '..KRRROWWYOOK...',
      '..KRRROWWYOOK...',
      '..KRRRROYYOOK...',
      '...KRRRROOOK....',
      '....KRRRRRK.....',
      '.....KKKKK......',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_meteor: [
      '..........KKKK..',
      '.........KROOK..',
      '........KROYYK..',
      '......KKROYYOK..',
      '.....KRROWWYOK..',
      '...KKRRROWWYOK..',
      '..KmmRRRRROOK...',
      '.KmmmRRRRRKK....',
      '.KmmRmmRRK......',
      '.KmmmmmmK.......',
      '..KmmmmK........',
      '...KKKK.........',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_bow: [
      '......KKKK......',
      '.....KDDDK......',
      '....KDDK.K......',
      '...KDDK..K..KK..',
      '...KDK...K.KWWK.',
      '..KDDK...KKWMK..',
      '..KDK...KMMMK...',
      '..KDK..KMMK.....',
      '..KDDK.KKK......',
      '...KDK...K......',
      '...KDDK..K......',
      '....KDDK.K......',
      '.....KDDDK......',
      '......KKKK......',
      '................',
      '................',
    ],
    icon_stormbow: [
      '......KKKK......',
      '.....KCCCK......',
      '....KCCK.K..KK..',
      '...KCCK..K.KWWK.',
      '..KCCK...KKWCK..',
      '..KCK..KKWCCK...',
      '..KCK.KWWCCK....',
      '..KCK..KKWCK....',
      '..KCCK...KKWK...',
      '...KCCK..K..KK..',
      '....KCCK.K......',
      '.....KCCCK......',
      '......KKKK......',
      '................',
      '................',
      '................',
    ],
    icon_orbit: [
      '....KKKKKKKK....',
      '...KYYYYYYYYK...',
      '..KYBBBBBBBBYK..',
      '..KYBBWYYWBBYK..',
      '..KYBBYYYYBBYK..',
      '..KYBBWYYWBBYK..',
      '..KYBBBBBBBBYK..',
      '...KYBBBBBBYK...',
      '...KYBBBBBBYK...',
      '....KYBBBBYK....',
      '.....KYBBYK.....',
      '......KYYK......',
      '.......KK.......',
      '................',
      '................',
      '................',
    ],
    icon_sanctuary: [
      '....KKKKKKKK....',
      '...KCCCCCCCCK...',
      '..KCYYYYYYYYCK..',
      '..KCYWWWWWWYCK..',
      '..KCYWWCCWWYCK..',
      '..KCYWWWWWWYCK..',
      '..KCYYYYYYYYCK..',
      '...KCYYYYYYCK...',
      '....KCYYYYCK....',
      '.....KCYYCK.....',
      '......KCCK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_thunder: [
      '........KKKK....',
      '.......KYYYK....',
      '......KYYWK.....',
      '.....KYYWK......',
      '....KYYWKKKK....',
      '...KYYYYYYYK....',
      '....KKKKYYWK....',
      '.......KYYWK....',
      '......KYYWK.....',
      '.....KYYWK......',
      '....KYYWK.......',
      '....KYYK........',
      '....KKK.........',
      '................',
      '................',
      '................',
    ],
    icon_zeus: [
      '.......KKKKK....',
      '......KCCWWK....',
      '.....KCCWWK.....',
      '....KCCWWKKKK...',
      '...KCCWWWWCCK...',
      '....KKKKCCWWK...',
      '.......KCCWWK...',
      '......KCCWWK....',
      '.....KCCWWK.....',
      '....KCCWWK......',
      '....KCCCK.......',
      '....KKKK........',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_axe: [
      '......KKKK......',
      '....KKMMMMKK....',
      '...KMMWWMMMMK...',
      '..KMMWWMMKDDK...',
      '..KMMMMMKDDK....',
      '...KKKKKKDDK....',
      '........KDDK....',
      '.......KDDK.....',
      '......KDDK......',
      '.....KDDK.......',
      '....KDDK........',
      '...KDDK.........',
      '...KKK..........',
      '................',
      '................',
      '................',
    ],
    icon_cyclone: [
      '....KKKKKKKK....',
      '..KKPPWWWWPPKK..',
      '.KPPWWPPPPWWPPK.',
      '.KPPPKKKKKKPPPK.',
      'KPPPK.KYYK.KPPPK',
      'KPPK..KYYK..KPPK',
      'KPPPK.KYYK.KPPPK',
      '.KPPPKKKKKKPPPK.',
      '.KPPWWPPPPWWPPK.',
      '..KKPPWWWWPPKK..',
      '....KKKKKKKK....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    // Passive Icons
    icon_ring: [
      '................',
      '......KKKK......',
      '.....KRRRRK.....',
      '....KRWWRRRK....',
      '.....KRRRRK.....',
      '....KKYYYYKK....',
      '...KYYKKKKYYK...',
      '..KYYK....KYYK..',
      '..KYYK....KYYK..',
      '..KYYK....KYYK..',
      '...KYYKKKKYYK...',
      '....KKYYYYKK....',
      '......KKKK......',
      '................',
      '................',
      '................',
    ],
    icon_tome: [
      '................',
      '...KKKKKKKKKK...',
      '..KPPPPPPPPPPK..',
      '..KPPYYYYYYPPK..',
      '..KPPYPPPPYPPK..',
      '..KPPYPPPPYPPK..',
      '..KPPYYYYYYPPK..',
      '..KPPPPPPPPPPK..',
      '..KppppppppppK..',
      '..KWWWWWWWWWWK..',
      '..KppppppppppK..',
      '...KKKKKKKKKK...',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_boots: [
      '................',
      '......KKKKK.....',
      '.....KGGGGGK....',
      '.....KGWWGGK....',
      '.....KGGGGGK....',
      '.....KGGggGK....',
      '.....KGGggGK....',
      '....KGGGgggK....',
      '...KGGGGgggK....',
      '..KGGGGggggK....',
      '..KddddddddK....',
      '..KKKKKKKKKK....',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_pendant: [
      '.....KKKKKK.....',
      '....KYYKKYYK....',
      '...KYYK..KYYK...',
      '....KYYKKYYK....',
      '.....KYYYYK.....',
      '....KYYHHYYK....',
      '...KYYHWWYYYK...',
      '...KYYHHHYYYK...',
      '....KYYHHYYK....',
      '.....KYYYYK.....',
      '......KYYK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_clover: [
      '................',
      '....KKK..KKK....',
      '...KLLLK.KLLK...',
      '..KLLWLLKLLLGK..',
      '..KLLLLLLLLGGK..',
      '...KLLGGGGGGK...',
      '..KLLLGKKGGGGK..',
      '..KLLLLKKGGGGK..',
      '...KKK.KgK.KK...',
      '.......KgK......',
      '......KgK.......',
      '......KK........',
      '................',
      '................',
      '................',
      '................',
    ],
    // --- DIABLO-STYLE EQUIPABLE LOOT ICONS (16x16) ---
    loot_weapon: [
      '.............KK.',
      '............KWWK',
      '...........KWWCK',
      '..........KWWCK.',
      '.........KWWCK..',
      '........KWWCK...',
      '.......KWWCK....',
      '....KKKWWCK.....',
      '...KYYYYCK......',
      '....KYYYK.......',
      '...KDDYYK.......',
      '..KDDK.KK.......',
      '.KRRK...........',
      '.KKK............',
      '................',
      '................',
    ],
    loot_armor: [
      '................',
      '...KKKK..KKKK...',
      '..KMMMMKKMMMMK..',
      '.KMMWWMMMMWWMMK.',
      '.KMMMMMMMMMMMMK.',
      '..KKMMYYYYMMKK..',
      '...KMMYYYYMMK...',
      '...KMMMMMMMMK...',
      '...KmmMMMMmmK...',
      '...KmmYYYYmmK...',
      '...KmmmmmmmmK...',
      '...KmmK..KmmK...',
      '...KKK....KKK...',
      '................',
      '................',
      '................',
    ],
    loot_ring: [
      '................',
      '.....KKKKKK.....',
      '....KCCWWCCK....',
      '....KCCCCCCK....',
      '...KKYYYYYYKK...',
      '..KYYKKKKKKYYK..',
      '..KYK......KYK..',
      '..KYK......KYK..',
      '..KYK......KYK..',
      '..KYYKKKKKKYYK..',
      '...KKYYYYYYKK...',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
    ],
    loot_amulet: [
      '....KKKKKKKK....',
      '...KYYKKKKYYK...',
      '..KYK......KYK..',
      '..KYK......KYK..',
      '...KYK....KYK...',
      '....KYYKKYYK....',
      '.....KYYYYK.....',
      '....KYPRRPYK....',
      '...KYPRWWPPYK...',
      '...KYPRRRPPYK...',
      '....KYPPPPYK....',
      '.....KYYYYK.....',
      '......KKKK......',
      '................',
      '................',
      '................',
    ],
    loot_gloves: [
      '................',
      '....KK.KK.KK....',
      '...KDDKDDKDDK...',
      '..KDDKDDDDKDDK..',
      '..KDDDDDDDDDDK..',
      '.KDDKDDDDDDDDK..',
      '.KDDKDDWWDDDDK..',
      '..KKKDDDDDDDDK..',
      '...KDDDDDDDDK...',
      '...KYYDDDDYYK...',
      '...KYYYYYYYYK...',
      '...KddDDDDddK...',
      '...KddddddddK...',
      '....KKKKKKKK....',
      '................',
      '................',
    ],
    icon_quiver: [
      '.....KK..KK.....',
      '....KWWKKWWK....',
      '...KYYYKYYYK....',
      '....KDDKKDDK....',
      '...KKKKKKKKKK...',
      '...KYYYYYYYYK...',
      '....KDDDDDDK....',
      '....KDDYYDDK....',
      '....KDDDDddK....',
      '.....KDDDddK....',
      '.....KDDdddK....',
      '.....KdddddK....',
      '......KdddK.....',
      '.......KKK......',
      '................',
      '................',
    ],
    // --- ARCHER SKILL & EVOLUTION ICONS (16x16) ---
    icon_multi: [
      '..........KK....',
      '....KK...KWWK...',
      '...KWWK.KYYYK...',
      '..KYYYK.KDDK....',
      '..KDDK.KDDK.KK..',
      '.KDDK.KDDK.KWWK.',
      '.KDK.KDDK.KYYYK.',
      '....KDDK..KDDK..',
      '...KDDK..KDDK...',
      '..KDDK..KDDK....',
      '.KWWK..KDDK.....',
      '.KKK..KWWK......',
      '......KKK.......',
      '................',
      '................',
      '................',
    ],
    icon_thousand: [
      '........KKKK....',
      '..KK...KCWWCK...',
      '.KCCK.KCWWCK.KK.',
      'KCWWCK.KCCK.KCCK',
      '.KCCK.KCCK.KCWWK',
      'KCCK.KCCK..KCCK.',
      'KCK.KCCK..KCCK..',
      '...KCCK..KCCK...',
      '..KYYK..KCCK....',
      '.KYYK..KYYK.....',
      '.KKK..KYYK......',
      '......KKK.......',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_ice: [
      '..........KKKK..',
      '.........KCWWCK.',
      '........KCWWCCK.',
      '.......KCWWCCK..',
      '......KCWWCCK...',
      '.....KCCWCCK....',
      '....KCCCCCK.....',
      '...KCCCKCK......',
      '..KCCCK.........',
      '.KCWWK..........',
      '.KWWK...........',
      '..KK............',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_blizzard: [
      '.......KK.......',
      '..K...KCCK...K..',
      '.KCK..KWWK..KCK.',
      '..KCK.KCCK.KCK..',
      '...KCKKWWKKCK...',
      '.KKKCCWWWWCCKKK.',
      'KCCWWWWWWWWWWCCK',
      '.KKKCCWWWWCCKKK.',
      '...KCKKWWKKCK...',
      '..KCK.KCCK.KCK..',
      '.KCK..KWWK..KCK.',
      '..K...KCCK...K..',
      '.......KK.......',
      '................',
      '................',
      '................',
    ],
    icon_fire: [
      '.........KKKK...',
      '........KROOK...',
      '.......KROYYK...',
      '......KROWWYK...',
      '.....KRRROYYK...',
      '....KRRROOOK....',
      '...KDDKRRRK.....',
      '..KDDK.KKK......',
      '.KDDK...........',
      'KYYK............',
      'KKK.............',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_phoenix: [
      '....KK....KK....',
      '...KRRK..KRRK...',
      '..KROORKKROORK..',
      '.KROYYORROYYORK.',
      '.KRROWWYYWWORRK.',
      '..KRROWWWWORRK..',
      '...KRROYYORRK...',
      '....KRRYYRRK....',
      '...KROOYYOORK...',
      '..KRRK.KK.KRRK..',
      '..KKK......KKK..',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_elec: [
      '.........KKKK...',
      '........KYYWK...',
      '.......KYYWK....',
      '......KYYWKKK...',
      '.....KYYYYYYK...',
      '....KKKKKYYWK...',
      '........KYYWK...',
      '.......KYYWK....',
      '......KYYWK.....',
      '.....KDDWK......',
      '....KDDK........',
      '...KCCK.........',
      '...KKK..........',
      '................',
      '................',
      '................',
    ],
    icon_tempest: [
      '.......KKKKK....',
      '......KCCWWCK...',
      '.....KCCWWCK....',
      '....KCCWWCKKK...',
      '...KCCWWWWCCCK..',
      '..KKKCCWWWWCCK..',
      '....KKKKCCWWK...',
      '.......KCCWWK...',
      '......KCCWWK....',
      '.....KCCWWK.....',
      '....KYYWWK......',
      '...KYYYK........',
      '...KKKK.........',
      '................',
      '................',
      '................',
    ],
    icon_pierce: [
      '...........KKKK.',
      '..........KWWWK.',
      '.........KWWMMK.',
      '........KWWMMK..',
      '.......KWWMMK...',
      '......KWWMMK....',
      '.....KWWMMK.....',
      '....KWWMMK......',
      '...KGGMMK.......',
      '..KGGKKK........',
      '.KGGK...........',
      '.KKK............',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_railgun: [
      '..........KKKKK.',
      '.........KCWWWCK',
      '........KCWWWWCK',
      '.......KCWWWWCK.',
      '......KCWWWWCK..',
      '.....KCWWWWCK...',
      '....KCWWWWCK....',
      '...KCWWWWCK.....',
      '..KYYWWWCK......',
      '.KYYYKCCK.......',
      'KYYYK.KK........',
      'KKKK............',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_rain: [
      '..KK...KK...KK..',
      '.KDDK.KDDK.KDDK.',
      '.KDDK.KDDK.KDDK.',
      '..KDK..KDK..KDK.',
      '..KMK..KMK..KMK.',
      '..KKK..KKK..KKK.',
      '....KK...KK.....',
      '...KDDK.KDDK....',
      '...KDDK.KDDK....',
      '....KDK..KDK....',
      '....KMK..KMK....',
      '....KKK..KKK....',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_starfall: [
      '..KK....KK......',
      '.KYYK..KYYK..KK.',
      'KYWWYK.KWWK.KYYK',
      '.KYYK..KCCK.KWWK',
      '..KK....KK..KCCK',
      '.....KK......KK.',
      '....KYYK..KK....',
      '...KYWWYKKYYK...',
      '....KYYKKYWWYK..',
      '.....KK..KYYK...',
      '..KK......KK....',
      '.KCCK...........',
      '..KK............',
      '................',
      '................',
      '................',
    ],
    icon_powershot: [
      '..........KKKKK.',
      '.........KROWWK.',
      '........KROWWWK.',
      '.......KROWWYOK.',
      '......KROWWYOK..',
      '.....KROWWYOK...',
      '....KROWWYOK....',
      '...KROWWYOK.....',
      '..KYYWWYOK......',
      '.KYYYYYKK.......',
      'KYYKKYYK........',
      'KKK..KKK........',
      '................',
      '................',
      '................',
      '................',
    ],
    icon_godslayer: [
      '.........KKKKKK.',
      '........KPPWWWK.',
      '.......KPPWWWWK.',
      '......KPPWWYYPK.',
      '.....KPPWWYYPK..',
      '....KPPWWYYPK...',
      '...KPPWWYYPK....',
      '..KPPWWYYPK.....',
      '.KCCWWYYPK......',
      'KCCWWWWKK.......',
      'KCCKKCCK........',
      'KKK..KKK........',
      '................',
      '................',
      '................',
      '................',
    ],
  };

  class SpriteBank {
    constructor() {
      this.cache = {};
      this.dataUrls = {};
      this.groundTile = null;
      this.dungeonTile = null;
      this.iceTile = null;
      this.init();
    }

    init() {
      for (const key in RAW_SPRITES) {
        const matrix = RAW_SPRITES[key];
        this.cache[key] = {
          normal: renderMatrix(matrix, false, false),
          flip: renderMatrix(matrix, true, false),
          flash: renderMatrix(matrix, false, true),
          flashFlip: renderMatrix(matrix, true, true),
        };
      }
      this.groundTile = this.createGroundTile();
      this.dungeonTile = this.createDungeonTile();
      this.iceTile = this.createIceTile();
    }

    createGroundTile() {
      // 128x128 repeating 8-bit RPG meadow tile (pixelated 4x4 texels)
      const size = 128;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');

      // Base vibrant retro grass
      ctx.fillStyle = '#3c8c40';
      ctx.fillRect(0, 0, size, size);

      // Subtle grass patches
      const patches = [
        [8, 12, '#347d38'], [40, 28, '#469e4a'], [76, 16, '#347d38'], [104, 44, '#469e4a'],
        [20, 68, '#469e4a'], [64, 72, '#347d38'], [96, 88, '#347d38'], [16, 108, '#469e4a'],
        [52, 112, '#347d38'], [112, 112, '#469e4a'],
      ];
      patches.forEach(([x, y, col]) => {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 12, 4);
        ctx.fillRect(x + 4, y - 4, 4, 12);
      });

      // Pixel grass tufts
      ctx.fillStyle = '#2a662e';
      const tufts = [[12, 24], [84, 52], [32, 92], [108, 16], [68, 104]];
      tufts.forEach(([x, y]) => {
        ctx.fillRect(x, y, 4, 4);
        ctx.fillRect(x + 4, y + 4, 4, 4);
        ctx.fillRect(x + 8, y, 4, 4);
      });

      // Tiny RPG flowers (yellow & white)
      ctx.fillStyle = '#ffd93b';
      ctx.fillRect(28, 44, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(92, 28, 4, 4);
      ctx.fillStyle = '#ff69b4';
      ctx.fillRect(52, 84, 4, 4);

      return c;
    }

    createDungeonTile() {
      // 128x128 dark volcanic stone & lava cracks tile for STAGE 2
      const size = 128;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');

      // Dark obsidian base
      ctx.fillStyle = '#241c2c';
      ctx.fillRect(0, 0, size, size);

      // Stone brick grid lines
      ctx.fillStyle = '#191320';
      for (let y = 0; y < size; y += 32) {
        ctx.fillRect(0, y, size, 4);
      }
      for (let row = 0; row < 4; row++) {
        const offset = (row % 2) * 32;
        for (let x = offset; x < size; x += 64) {
          ctx.fillRect(x, row * 32, 4, 32);
        }
      }

      // Subtle lighter stone highlights
      ctx.fillStyle = '#2f253a';
      [[10, 10], [74, 10], [42, 42], [106, 42], [14, 74], [82, 106]].forEach(([x, y]) => {
        ctx.fillRect(x, y, 16, 4);
      });

      // Glowing lava cracks / embers
      ctx.fillStyle = '#b82a1e';
      ctx.fillRect(20, 48, 12, 4);
      ctx.fillRect(28, 52, 8, 4);
      ctx.fillRect(88, 84, 16, 4);
      ctx.fillStyle = '#ff7b26';
      ctx.fillRect(24, 48, 4, 4);
      ctx.fillRect(94, 84, 6, 4);

      return c;
    }

    createIceTile() {
      // 128x128 frozen glacier & snow-covered citadel tile for STAGE 3
      const size = 128;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');

      // Deep frost slate base
      ctx.fillStyle = '#1b3554';
      ctx.fillRect(0, 0, size, size);

      // Frozen stone slabs
      ctx.fillStyle = '#132740';
      for (let y = 0; y < size; y += 32) {
        ctx.fillRect(0, y, size, 4);
      }
      for (let row = 0; row < 4; row++) {
        const offset = (row % 2) * 32;
        for (let x = offset; x < size; x += 64) {
          ctx.fillRect(x, row * 32, 4, 32);
        }
      }

      // Icy sheen patches
      ctx.fillStyle = '#29517a';
      [[8, 8], [72, 12], [38, 40], [100, 44], [14, 72], [80, 104]].forEach(([x, y]) => {
        ctx.fillRect(x, y, 20, 8);
      });

      // Snowdrifts & frost crystals
      ctx.fillStyle = '#7bd3ff';
      ctx.fillRect(24, 24, 8, 4);
      ctx.fillRect(92, 68, 12, 4);
      ctx.fillStyle = '#e8f7ff';
      ctx.fillRect(26, 20, 4, 4);
      ctx.fillRect(56, 88, 8, 4);
      ctx.fillRect(108, 28, 4, 4);

      return c;
    }

    get(key, flipX = false, flash = false) {
      const entry = this.cache[key];
      if (!entry) return null;
      if (flash) return flipX ? entry.flashFlip : entry.flash;
      return flipX ? entry.flip : entry.normal;
    }

    getIconDataUrl(key, scale = 3) {
      const cacheKey = `${key}_${scale}`;
      if (this.dataUrls[cacheKey]) return this.dataUrls[cacheKey];
      const sprite = this.get(key);
      if (!sprite) return '';
      const c = document.createElement('canvas');
      c.width = sprite.width * scale;
      c.height = sprite.height * scale;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, 0, 0, c.width, c.height);
      const url = c.toDataURL();
      this.dataUrls[cacheKey] = url;
      return url;
    }
  }

  RS.sprites = new SpriteBank();
})(window.RetroSurvivor);
