// Truss Guitar Works: medidas de fábrica por marca/modelo + leitura do número de série.
// k: 'f' = publicado pelo fabricante; 'o' = oficina, guia de regulagem ou fórum (com fonte em out.os);
//    'p' = padrão do instrumento (afinação); 'g' = referência geral: números da Fender para instrumento parecido, ou o mais comum nesse tipo.
// Medidas em mm. fr = casa em que o fabricante mede a ação (99 = última casa). Faixas viram o ponto médio.
// O número de série NÃO traz medidas: ele diz ano, país e linha. Quem define a regulagem é o modelo.
(function (root) {
  const has = (re, s) => re.test(s);
  const SRC = {
    fender: ['Fender', 'https://support.fender.com/en-us/knowledgebase/article/KA-02007'],
    fbass: ['Fender', 'https://support.fender.com/en-us/knowledgebase/article/KA-01903'],
    jackson: ['Jackson', 'https://support.jacksonguitars.com/hc/en-us/articles/43744518699291-Jackson-Factory-Setup-Specifications'],
    prsUS: ['PRS (Maryland)', 'https://support.prsguitars.com/hc/en-us/articles/4408310362523-Maryland-made-Electric-Setup-Specifications'],
    prsSE: ['PRS SE', 'https://support.prsguitars.com/hc/en-us/articles/4414758390811-SE-Electric-Guitar-Setup-Specifications'],
    prsAc: ['PRS SE Acoustic', 'https://support.prsguitars.com/hc/en-us/articles/4414761417627-SE-Acoustic-Setup-Specifications'],
    prsBass: ['PRS SE Bass', 'https://support.prsguitars.com/hc/en-us/articles/4414783683099-SE-Bass-Setup-Specifications'],
    ibGtr: ['Ibanez', 'https://www.manualslib.com/manual/522311/Ibanez-Rgd.html?page=40'],
    ibBass: ['Ibanez', 'https://cdn.korn.eu/documents/product/250312_m.pdf'],
    mm: ['Ernie Ball Music Man', 'https://music-man.com/faq'],
    gibson: ['Gibson (via Sweetwater)', 'https://www.sweetwater.com/insync/lp-factory-specs/'],
    epi: ['Epiphone', 'https://c7.zzounds.com/media/EpiOwnrsManual-9b638397b868ee94e08aed4a8827f165.pdf'],
    taylor: ['Taylor', 'https://c3.zzounds.com/media/action-7ff530daa50f07b282eb101094a987d4.pdf'],
    martin: ['Martin (via One Man’s Guitar)', 'https://onemanz.com/guitar/martin-guitar-string-height'],
    martinSC: ['Martin SC-13E', 'https://www.martinguitar.com/on/demandware.static/-/Library-Sites-MartinSharedLibrary/default/pdf/sc13e-setup-adjustment.pdf'],
    yamAc: ['Yamaha', 'https://shop.usa.yamaha.com/en/guitars-basses-amps-faq'],
    gretsch: ['Gretsch', 'https://www.fmicassets.com/Damroot/Original/10003/Gretsch%20Setup%20Specs%20pdf.pdf'],
    // oficinas, guias e fóruns
    oGuide: ['guia MusicNomad', 'https://musicnomadcare.com/guides/the-complete-guide-to-string-action-height/'],
    oGibPk: ['inspetor da Gibson Memphis, no fórum Gibson', 'https://forum.gibson.com/topic/58182-pickup-height-adjustment/'],
    oGibRel: ['guia de Dan Erlewine, citado no fórum Gibson', 'https://forum.gibson.com/topic/139253-012-neck-relief-origination/'],
    oLakAct: ['recomendação da Lakland citada no TalkBass', 'https://www.talkbass.com/threads/reality-check-on-string-height.805158/'],
    oLakRel: ['membro do fórum TalkBass', 'https://www.talkbass.com/threads/new-lakland-55-02-setup.747130/'],
    oMM: ['fórum Ernie Ball', 'https://forums.ernieball.com/threads/standard-setup-specs.75588/'],
    oNylon: ['Guitar World', 'https://www.guitarworld.com/features/classical-guitar-setup'],
    yamBass: ['Yamaha', 'https://www.fullcompass.com/common/files/37258-ElectricBassOwnersManual.pdf']
  };
  const LOOK = {
    fender: 'https://serialnumberlookup.fender.com/', gibson: 'https://www.gibson.com/pages/serial-number-search',
    epiphone: 'https://www.epiphone.com/Page/serial-number-search', prs: 'https://support.prsguitars.com/hc/en-us/articles/4408314427547-Year-Identification',
    taylor: 'https://TaylorGuitars.com/support/general/decoding-taylor-guitars-serial'
  };
  LOOK.squier = LOOK.fender;
  const NAMES = { fender: 'Fender', squier: 'Squier', gibson: 'Gibson', epiphone: 'Epiphone', ibanez: 'Ibanez', prs: 'PRS', musicman: 'Music Man', sterling: 'Sterling by Music Man', jackson: 'Jackson', taylor: 'Taylor', martin: 'Martin', yamaha: 'Yamaha', lakland: 'Lakland', gretsch: 'Gretsch', other: '' };

  // marcas escritas pelo nome; depois, modelos que só uma marca usa
  const BR = [
    ['squier', /squier|squire/], ['sterling', /sterling by/], ['musicman', /music ?man|ernie ball|\bebmm\b/], ['epiphone', /epiphone|\bepi\b/], ['gibson', /gibson/],
    ['ibanez', /ibanez/], ['prs', /\bprs\b|paul reed/], ['jackson', /jackson/], ['taylor', /taylor/], ['martin', /\bmartin\b/], ['yamaha', /yamaha/], ['lakland', /lakland/], ['gretsch', /gretsch|gretch|gretsh/], ['fender', /fender/],
    ['other', /\b(charvel|esp|ltd|schecter|cort|tagima|giannini|takamine|g ?& ?l|warwick|dean|bc rich|b\.c\.|kramer|suhr|rickenbacker|sire|harley benton|strinberg|memphis|condor|washburn|guild|ovation|spector|hofner|höfner|evh|strandberg|kiesel|carvin|reverend|danelectro|d'?angelico|seagull|alvarez|breedlove|donner|michael|eagle)\b/]
  ];
  const BR2 = [
    ['musicman', /sting ?ray|\bbongo\b|\bjp ?1[0-9]\b|majesty|axis super/], ['prs', /mccarty|silver sky|custom 2[24]|santana se/], ['gibson', /\bj-?45\b|hummingbird|\bes-?335\b/],
    ['fender', /strat|telecaster|\btele\b|jazzmaster|jaguar|precision|\bp[- ]?bass|jazz bass|\bj[- ]?bass|mustang/], ['ibanez', /\b(rga?|rgd|gio|grg|btb|gsr|ehb|jem|aeg|azes|az)\d/], ['gretsch', /\bg(2[1246]|5[2456]|61)\d\d[a-z]*\b|jim dandy|streamliner|electromatic/], ['taylor', /gs mini/]
  ];
  function brandOf(s) { for (const l of [BR, BR2]) for (const [b, re] of l) if (re.test(s)) return b; return ''; }

  function typeOf(s, brand) {
    if (/\b(bass|baixo|contrabaixo)\b|precision|stingray bass|\bbongo\b|\b(btb|gsr|ehb|tmb|trbx|srmd|srms|srf|srh)\d|thunderbird|skyline/.test(s)) return 'bass';
    if (brand === 'ibanez' && /\bsr\d{3,4}/.test(s)) return 'bass';
    if (brand === 'yamaha' && /\b(bb|trb|rbx)-?\d/.test(s)) return 'bass';
    if (brand === 'musicman' && /sting ?ray/.test(s) && !/stingray rs|guitar/.test(s)) return 'bass';
    if (/viol[aã]o|acoustic|ac[uú]stic|dreadnought|nylon|classical/.test(s) && !/acoustasonic/.test(s)) return 'ac';
    if (brand === 'gretsch') {
      if (/\bg(2220|2224|5440|5442|5123b|6119b|6128b)/.test(s)) return 'bass';
      if (/\bg(95\d\d|50[0-3]\d)|jim dandy|rancher/.test(s)) return 'ac';
      if (/\bg[256]\d{3}|streamliner|electromatic|duo jet|\bjet\b|falcon|nashville|chet atkins|tennessee|broadkaster|penguin/.test(s)) return 'gtr';
    }
    if (brand === 'martin') return 'ac';
    if (brand === 'taylor') return /\bt[35]\b|t5z|solidbody/.test(s) ? 'gtr' : 'ac';
    if (brand === 'gibson' && /\bj-?\d{2}\b|hummingbird|\bdove\b|\bl-?00\b|sj-?200/.test(s)) return 'ac';
    if (brand === 'yamaha' && /\b(fgx?|fsx?|f|apx|cpx|ll|ls|lj|c)-?\d{2,4}/.test(s)) return 'ac';
    if (brand === 'ibanez' && /\b(aeg|aw|ae|pc|pf)\d/.test(s)) return 'ac';
    if (brand === 'ibanez' && /\b(azes|az|as|af|ag|am|js|jem|grga?|grx|rga|rgd|s)\d|artcore/.test(s)) return 'gtr';
    if (/strat|telecaster|\btele\b|jazzmaster|jaguar|les paul|\bsg\b|\bes-?3\d\d|\brg\w*\d|custom 2[24]|silver sky|guitarra|electric guitar|pacifica|revstar/.test(s)) return 'gtr';
    return '';
  }

  function stringsOf(s, brand, type) {
    if (type === 'bass') {
      if (/\b6 ?-?(str|cord)|\bsix[- ]string/.test(s)) return 6;
      if (/\b5 ?-?(str|cord)|\bfive[- ]string|\b55-\d|bass v\b|\b(stingray|sting ray|bongo|sterling) ?5\b|ray ?35/.test(s)) return 5;
      let m;
      if (brand === 'ibanez' && (m = s.match(/\b(?:sr|btb|gsr|ehb|tmb)[a-z]*(\d{3,4})/))) return { 5: 5, 6: 6 }[m[1].slice(-1)] || 4;
      if (brand === 'yamaha' && (m = s.match(/\b(?:trbx|bb|rbx)-?p?(\d{3,4})/))) return { 5: 5, 6: 6 }[m[1].slice(-1)] || 4;
      return 4;
    }
    if (/\b12 ?-?(str|cord)|twelve[- ]string/.test(s)) return 12;
    if (brand === 'gretsch' && /\bg\d{4}[a-z]*-12\b/.test(s)) return 12;
    if (/\b8 ?-?(str|cord)/.test(s) || (brand === 'ibanez' && /\brga?d?8\b|\brga?8\d|\bs8\d/.test(s))) return 8;
    if (/\b7 ?-?(str|cord)/.test(s) || (brand === 'ibanez' && /\brg\w{0,2}7\d{2,3}|\bs7\d{2,3}|\baz\d{4}7|\bunv/.test(s)) || (brand === 'prs' && /svn/.test(s))) return 7;
    return 6;
  }

  const yy = n => (+n > 50 ? 1900 : 2000) + +n;
  const NOWY = new Date().getFullYear();
  // devolve {b: marca, c: país, y: ano, ap: aproximado, line: linha} ou null
  function serial(raw, brand) {
    const s = String(raw || '').toUpperCase().replace(/[\s.\-]/g, ''); if (s.length < 5) return null; let m;
    const ok = r => r && (!r.y || (r.y >= 1940 && r.y <= NOWY + 1)) ? r : null;
    const F = !brand || brand === 'fender' || brand === 'squier';
    if (F) {
      if ((m = s.match(/^US(\d\d)\d{5,}$/))) return ok({ b: 'fender', c: 'us', y: 2000 + +m[1] });
      if ((m = s.match(/^MX(\d\d)\d{5,}$/))) return ok({ b: 'fender', c: 'mx', y: 2000 + +m[1], ap: 1 });
      if ((m = s.match(/^MN(\d)\d{5,6}$/))) return ok({ b: 'fender', c: 'mx', y: 1990 + +m[1], ap: 1 });
      if ((m = s.match(/^MZ(\d)\d{5,6}$/))) return ok({ b: 'fender', c: 'mx', y: 2000 + +m[1], ap: 1 });
      if ((m = s.match(/^JD(\d\d)\d{5,}$/))) return ok({ b: 'fender', c: 'jp', y: 2000 + +m[1], ap: 1 });
      if ((m = s.match(/^(IC[A-Z]{0,2}|IS[A-Z]{0,2})(\d\d)\d{5,}$/))) return ok({ b: m[1] === 'ICF' ? 'fender' : 'squier', c: 'id', y: 2000 + +m[2], ap: 1 });
      if ((m = s.match(/^(CGF|CGS|CGR|CGT|COB|COS|CSS|CXS|CAE|CYK[A-Z]?)(\d\d)\d{4,}$/))) return ok({ b: 'squier', c: 'cn', y: 2000 + +m[2], ap: 1 });
      if ((m = s.match(/^D?Z(\d)\d{5,6}$/))) return ok({ b: 'fender', c: 'us', y: 2000 + +m[1], ap: 1 });
    }
    if (!brand || brand === 'prs') {
      if ((m = s.match(/^CTI([A-Z])\d{4,}$/))) return ok({ b: 'prs', c: 'id', y: 2018 + m[1].charCodeAt(0) - 65, line: 'SE' });
      if ((m = s.match(/^CTC([A-Z])\d{4,}$/))) return ok({ b: 'prs', c: 'cn', y: 2017 + m[1].charCodeAt(0) - 65, line: 'SE' });
    }
    if (brand === 'fender') {
      if ((m = s.match(/^N(\d)\d{5,6}$/))) return { b: brand, c: 'us', y: 1990 + +m[1], ap: 1 };
      if (/^V\d{5,}$/.test(s)) return { b: brand, c: 'us', line: 'U.S. Vintage', old: 1 };
      if ((m = s.match(/^S([6-9])\d{5}$/))) return { b: brand, c: 'us', y: 1970 + +m[1], ap: 1, old: 1 };
      if ((m = s.match(/^E([01])\d{5}$/))) return { b: brand, c: 'us', y: 1979 + +m[1], ap: 1, old: 1 };
      if ((m = s.match(/^E([2-9])\d{5,6}$/))) return { b: brand, c: 'us', y: 1980 + +m[1], ap: 1 };
      if (/^L?\d{5,6}$/.test(s)) return { b: brand, c: 'us', dec: '1954–1976', old: 1 };
    }
    if (brand === 'gibson') {
      if ((m = s.match(/^(\d)(\d{3})(\d)\d{3,4}$/)) && +m[2] >= 1 && +m[2] <= 366) {
        const d = +m[1], y = (d >= 7 ? 1900 : 2000) + d * 10 + +m[3];
        if (y >= 1977 && y <= NOWY) return { b: brand, c: 'us', y };
      }
      if ((m = s.match(/^(1[4-9])\d{7}$/))) return { b: brand, c: 'us', y: 2000 + +m[1] };
    }
    // blog.gretschguitars.com: duas letras (país e fábrica), ano, mês e sequência
    if (brand === 'gretsch' || !brand) {
      if ((m = s.match(brand ? /^(JT|JD|JF|KP|KS|CY|CS)[A-Z]?(\d\d)(0[1-9]|1[0-2])\d{4}$/ : /^(JT|JF|KP)(\d\d)(0[1-9]|1[0-2])\d{4}$/))) return ok({ b: 'gretsch', c: { J: 'jp', K: 'kr' }[m[1][0]] || (m[1] === 'CY' ? 'cn' : 'us'), y: 2000 + +m[2], line: m[1] === 'CS' ? 'Custom Shop' : undefined });
    }
    if (brand === 'epiphone' && (m = s.match(/^[A-Z]{0,2}(\d\d)(0[1-9]|1[0-2])\d{4,}$/))) return ok({ b: brand, y: yy(m[1]) });
    if (brand === 'ibanez') {
      if ((m = s.match(/^I(\d\d)(0[1-9]|1[0-2])\d{4,5}$/))) return ok({ b: brand, c: 'id', y: 2000 + +m[1] });
      if ((m = s.match(/^F(\d\d)\d{5}$/))) return ok({ b: brand, c: 'jp', y: yy(m[1]) });
      if ((m = s.match(/^F(\d)\d{5}$/))) return { b: brand, c: 'jp', y: (+m[1] >= 7 ? 1980 : 1990) + +m[1] };
    }
    if (brand === 'prs') {
      if ((m = s.match(/^I([A-E])\d{4,}$/))) return { b: brand, c: 'id', y: 2014 + m[1].charCodeAt(0) - 65, line: 'SE' };
      if ((m = s.match(/^([A-U])\d{4,6}$/))) return { b: brand, c: 'kr', y: 2000 + m[1].charCodeAt(0) - 65, line: 'SE' };
      if (/^S2\d{5,}$/.test(s)) return { b: brand, c: 'us', line: 'S2' };
      if ((m = s.match(/^(0[89]|[12]\d)\d{5,7}$/))) return ok({ b: brand, c: 'us', y: 2000 + +m[1] });
    }
    if (brand === 'taylor') {
      if ((m = s.match(/^([12])(\d)(0[1-9]|1[0-2])([0-3]\d)(\d)\d{3}$/))) return ok({ b: brand, c: m[1] === '1' ? 'us' : 'mx', y: 2000 + +(m[2] + m[5]) });
      if ((m = s.match(/^(200\d)(0[1-9]|1[0-2])[0-3]\d\d{3}$/))) return { b: brand, y: +m[1] };
      if ((m = s.match(/^(9[3-9])(0[1-9]|1[0-2])[0-3]\d\d{3}$/))) return { b: brand, y: 1900 + +m[1] };
    }
    return null;
  }

  const tun = (type, ns) => type === 'bass' ? { 4: 'E A D G', 5: 'B E A D G', 6: 'B E A D G C' }[ns] : { 6: 'E A D G B E', 7: 'B E A D G B E', 8: 'F# B E A D G B E', 12: 'E A D G B E (12)' }[ns];
  const V = (a6, a1, rel, pkb, pkt) => { const o = { a6, a1, rel, pkb, pkt }; Object.keys(o).forEach(k => o[k] === undefined && delete o[k]); return o; };

  // tabela da Fender por raio da escala: r = '7' (7.25"), '9' (9.5" a 12"), '15' (15" a 17")
  function fenderT(type, r, s) {
    if (type === 'bass') { const p = r === '7' || /vintage|vintera|american original/.test(s) ? [3.2, 2.4] : [2.8, 2.0]; return r === '7' ? V(2.8, 2.4, .35, ...p) : V(2.4, 2.0, r === '15' ? .25 : .30, ...p); }
    if (type === 'ac') return V(2.4, 2.0, r === '15' ? .20 : .25);
    const p = /texas special/.test(s) ? [3.2, 2.4] : isHB(s, 'b') ? [1.6, 1.6] : r === '7' ? [2.4, 2.0] : [2.0, 1.6];
    return r === '7' ? V(2.0, 1.6, .30, ...p) : r === '15' ? V(1.6, 1.2, .20, ...p) : V(1.6, 1.6, .25, ...p);
  }

  // captador humbucker por posição, para a tabela da Fender (que publica por tipo de captador)
  const isHB = (s, pos) => /\bhss\b/.test(s) ? pos === 'b' : /\bhsh\b/.test(s) ? pos !== 'm' : /\bhh\b|humbuck|blacktop|jim root/.test(s);

  // quantos captadores o modelo costuma ter (dá para trocar na ficha)
  function pickupsOf(s, brand, type) {
    if (type === 'ac') return 0;
    if (brand === 'gretsch') return 2;
    if (type === 'bass') {
      if (brand === 'musicman') return /\bhh\b|\bhs\b/.test(s) ? 2 : 1;
      if (/\bpj\b|p\/j/.test(s)) return 2;
      return /precision|\bp[- ]?bass|mustang/.test(s) ? 1 : 2;
    }
    if (/\bhh\b/.test(s)) return 2;
    if (/\b(hss|hsh|sss)\b|\bstrat\b|stratocaster|nashville|pacifica|silver sky|\b513\b|\b509\b|fiore|cutlass|silhouette|\bluke\b|\bjem\d|tg-?530/.test(s)) return 3;
    if (brand === 'ibanez' && /\baz(es)?(22|3|4)\d/.test(s)) return 3;
    if (/junior|esquire/.test(s)) return 1;
    if (brand === 'ibanez' && /\brg(3[57]|4[57]|5[57])\d|\bgrg1[47]0|\bgrx/.test(s)) return 3;
    return 2;
  }

  // Raio da escala. Fontes: fender.com (what-is-fingerboard-radius, player-ii-series, vintera-ii-series, american-ultra-ii,
  // Squier Sonic e Classic Vibe), ibanez.com (RG550 430mm, RG450DXB e S521 400mm, SR300E, SR305E, SR505, GSR200 e GSR205 305mm, BTB605/745/865 400mm), prsguitars.com
  // (Custom 24, S2, SE, Silver Sky), music-man.com (guia de baixos), Yamaha (catálogo EG 2016 e specs TRBX/BB),
  // support.jacksonguitars.com, taylorguitars.com (GS Mini), páginas de loja para Gibson, Epiphone, Martin, Lakland 55-01/55-02 e Yamaha FG800.
  // Ibanez (páginas de produto): RG421, RG7421, GRG121DX, RGA42FM, RGD61 e JEM7VP 400mm; RG565 e RG652 430mm; JS240PS e AZES40 250mm;
  // AZ2204, AZ2402, AS73, AF75, SR370 e SR600 305mm; GSR206 400mm; EHB1005MS 500mm; AEG50 400mm.
  // Gretsch (ficha do modelo reproduzida por lojas): G2210, G2220, G2420, G2622, G5220, G5420, G6120 e G6128 com 12".
  // Sem fonte boa fica em branco: melhor medir com o gabarito.
  function radiusOf(s, brand, type, sn, r) {
    const bass = type === 'bass', ac = type === 'ac', gtr = type === 'gtr';
    if (brand === 'fender' || brand === 'squier') {
      if (ac) return null;
      if (r === '7') return ['7.25"', 'f'];
      if (/ultra/.test(s)) return ['10"–14"', 'f'];
      if (/contemporary/.test(s) && brand === 'squier') return ['12"', 'f'];
      if (/fmt/.test(s)) return ['15.75"', 'f'];
      if (/american (elite|deluxe)/.test(s)) return ['9.5"–14"', 'g'];
      if (/eric johnson/.test(s)) return ['12"', 'g'];
      return ['9.5"', 'f'];
    }
    if (brand === 'gibson') return bass ? null : ['12"', 'f'];
    if (brand === 'epiphone') return gtr && !/sheraton|emperor|prophecy|supernova/.test(s) ? ['12"', /les paul/.test(s) ? 'f' : 'g'] : null;
    if (brand === 'prs') {
      if (!gtr) return null;
      if (/silver sky/.test(s)) return [/\bse\b/.test(s) || (sn && sn.line === 'SE') ? '8.5"' : '7.25"', 'f'];
      return ['10"', /custom 24/.test(s) ? 'f' : 'g'];
    }
    if (brand === 'gretsch') return ac ? null : ['12"', /\bg(2210|2220|2420|2622|5220|5420|6120|6128)/.test(s) ? 'f' : 'g'];
    if (brand === 'ibanez') {
      if (/\baeg50/.test(s)) return ['15.75"', 'f'];
      if (/\bgsr206/.test(s)) return ['15.75"', 'f'];
      if (/\behb\d/.test(s)) return ['19.7"', /ehb1005/.test(s) ? 'f' : 'g'];
      if (bass) return /\bsr(30|50)[05]|\bsr(370|600)|\bgsr20[05]/.test(s) ? ['12"', 'f'] : /\bg?sr\d/.test(s) ? ['12"', 'g'] : /\bbtb\d/.test(s) ? ['15.75"', /btb(605|745|865)/.test(s) ? 'f' : 'g'] : null;
      if (!gtr) return null;
      if (/\bjem7vp/.test(s)) return ['15.75"', 'f'];
      if (/\baz/.test(s)) return /\bazes/.test(s) ? ['9.8"', /azes40/.test(s) ? 'f' : 'g'] : ['12"', /\baz2(204|402)/.test(s) ? 'f' : 'g'];
      if (/\brg(55\d|565|652)/.test(s)) return ['16.9"', 'f'];
      if (/prestige|genesis|j\.? ?custom|\bjem/.test(s)) return ['16.9"', 'g'];
      if (/\bjs\d/.test(s)) return ['9.8"', /js240/.test(s) ? 'f' : 'g'];
      if (/\b(as|af|ag|am)\d|artcore|\blgb|\bgb\d/.test(s)) return ['12"', /\b(as73|af75)/.test(s) ? 'f' : 'g'];
      return /\b(grga?|gio|rga?|rgd|s)\d/.test(s) ? ['15.75"', /\b(rg450|s521|rg421|rg7421|grg121|rga42|rgd61)/.test(s) ? 'f' : 'g'] : null;
    }
    if (brand === 'musicman') {
      if (bass) return /classic|caprice|cutlass|40th|smoothie/.test(s) ? ['7.5"', 'f'] : ['11"', 'f'];
      return gtr && /\bjp|petrucci|majesty/.test(s) ? ['17"', 'g'] : null;
    }
    if (brand === 'lakland') return /55-?0[12]/.test(s) ? ['10"–13"', 'f'] : /skyline/.test(s) ? ['10"–13"', 'g'] : null;
    if (brand === 'jackson') return gtr ? ['12"–16"', 'f'] : bass ? ['12"–14"', 'f'] : null;
    if (brand === 'taylor') return ac ? ['15"', 'f'] : null;
    if (brand === 'martin') return ac ? ['16"', /\bd-?28\b/.test(s) ? 'f' : 'g'] : null;
    if (brand === 'yamaha') {
      if (gtr) return /pacifica|\bpac\d/.test(s) ? ['13.75"', 'f'] : /revstar/.test(s) ? ['13.75"', 'g'] : null;
      if (ac) return /\bfg-?8\d\d/.test(s) ? ['15.75"', 'f'] : null;
      if (/trbx204/.test(s)) return ['9.5"', 'f'];
      if (/trbx\d\d4|\bbb(4|10|20)24/.test(s)) return ['10"', 'f'];
      if (/trbx\d\d5|\bbb(4|10|20)25/.test(s)) return ['23.6"', 'f'];
    }
    return null;
  }

  function lookup(q) {
    let s = String(q.name || '').toLowerCase().replace(/\s+/g, ' ').trim();
    let brand = brandOf(s); if (brand === 'gretsch') s = s.replace(/(^|\s)(\d{4}[a-z]*)/g, '$1g$2'); // "Gretsch 5420T"
    let sn = serial(q.serial, brand === 'other' ? 'none' : brand);
    if (!brand && sn) brand = sn.b;
    if (!s && !sn) return null;
    const typed = typeOf(s, brand), type = q.type && q.type !== 'oth' ? q.type : (typed || q.type || 'gtr');
    const nsA = stringsOf(s, brand, type), ns = +q.ns || nsA;
    const out = { brand, brandName: NAMES[brand] || '', sn, typed, type, ns, nsAuto: nsA, fr: 12, v: {}, k: {}, src: null, os: [], look: LOOK[brand] || '', note: '', none: '' };
    if (type === 'oth') { out.none = 'type'; return out; }
    const nylon = type === 'ac' && /nylon|classic|cl[aá]ssic|flamenc|\bc-?40\b|\bcg-?\d/.test(s);
    if (!brand && !typed && !s) { out.none = 'model'; return out; }
    const f = (o, src, fr) => { Object.keys(o).forEach(k => { out.v[k] = o[k]; out.k[k] = 'f'; }); if (src) out.src = SRC[src]; if (fr) out.fr = fr; };
    const g = o => Object.keys(o).forEach(k => { if (out.v[k] === undefined && o[k] !== undefined) { out.v[k] = o[k]; out.k[k] = 'g'; } });
    const o = (vals, src) => { let u = 0; Object.keys(vals).forEach(k => { if (out.v[k] === undefined && vals[k] !== undefined) { out.v[k] = vals[k]; out.k[k] = 'o'; u = 1; } }); if (u) out.os.push(SRC[src]); };
    const bass = type === 'bass', ac = type === 'ac', gtr = type === 'gtr';

    if (nylon) { o(V(4.0, 3.0), 'oNylon'); out.v.tun = tun(type, 6); out.k.tun = 'p'; ['a6', 'a1'].forEach(k => { out.v[k] = out.v[k].toFixed(1); }); out.pk = out.pkAuto = 0; out.nylon = 1; return out; }
    if (brand === 'fender' || brand === 'squier') {
      const rad = /7[.,]25|vintera|american vintage|classic (player )?(50s|60s|70s|series)|'?(5\d|6\d)s? (reissue|ri)\b|\bjv\b/.test(s) && brand === 'fender';
      out.radAuto = rad || (sn && sn.old) ? '7' : '9'; out.rad = q.ra || out.radAuto;
      f(fenderT(type, out.rad, s), bass ? 'fbass' : 'fender', ac ? 14 : 17);
      if (gtr && ns === 6 && (/player|affinity|sonic/.test(s) || /\bam(erican)? pro(fessional)? ii\b/.test(s) && /strat|tele/.test(s) || /(ultra|vintera) ii\b/.test(s) && /strat/.test(s))) f({ str: '.009-.042' });
      if (bass && ns === 4 && /(player|\bam(erican)? pro(fessional)?) ii\b/.test(s)) f({ str: '.045-.105' });
      if (!ac) g({ str: bass ? (ns === 5 ? '.045-.130' : ns === 4 ? '.045-.105' : undefined) : ns === 6 ? '.009-.042' : undefined });
      if (bass && ns > 4) out.note = 'low';
    } else if (brand === 'jackson') {
      if (gtr) f(V(1.6, 1.2, .10, 1.6, 1.6), 'jackson', 17);
      else if (bass) { f(V(2.4, 2.0, .30), 'jackson', 17); g(V(undefined, undefined, undefined, 2.4, 2.4)); }
    } else if (brand === 'prs') {
      const se = /\bse\b/.test(s) || (sn && sn.line === 'SE');
      if (gtr) {
        const p = /509|513/.test(s) ? [1.6, 2.0] : /chleo/.test(s) ? [2.4, 2.0] : /silver sky|fiore|dgt sss|\bsss\b/.test(s) ? [3.2, 1.6] : [2.8, 2.0];
        if (se) f(V(1.8, 1.6, .20, ...p), 'prsSE'); else f(/floyd/.test(s) ? V(1.8, 1.7, .20, ...p) : V(1.7, 1.6, .20, ...p), 'prsUS');
        if (ns === 6) f({ str: /holcomb/.test(s) ? '.010-.052' : /277/.test(s) ? '.014-.068' : /\bdgt\b/.test(s) && !se ? '.011-.049' : /fiore/.test(s) ? '.0095-.044' : /chleo/.test(s) ? '.009-.046' : '.010-.046' });
        if (ns === 7) f({ str: '.010-.064' });
      } else if (ac) { f(V(2.4, 1.8), 'prsAc'); f({ str: '.012-.053' }); }
      else if (bass && se) { f(V(2.3, 1.8), 'prsBass'); if (ns < 6) f({ str: ns === 5 ? '.043-.127' : '.043-.105' }); }
    } else if (brand === 'ibanez') {
      const hollow = /\b(as|af|ag|am)\d|artcore|\blgb|\bgb\d/.test(s);
      if (gtr) { f(V({ 7: 2.3, 8: 2.5 }[ns] || 2.1, 1.6, .40, hollow ? 2.3 : 2.0, hollow ? 1.7 : 1.5), 'ibGtr', 14); if (ns === 7 && /\brg7421/.test(s)) f({ str: '.010-.059' }); if (ns === 6) /\b(as73|af75)/.test(s) ? f({ str: '.010-.052' }) : /\b(rg421|grg121|rga42|rgd61|az2204|az2402|azes40)/.test(s) ? f({ str: '.010-.046' }) : /\b(rg550|rg450|rg565|rg652|jem7vp|js240)/.test(s) ? f({ str: '.009-.042' }) : /\bs521/.test(s) ? f({ str: '.010-.046' }) : g({ str: hollow ? '.010-.046' : '.009-.042' }); }
      if (bass) { f(V(2.5, 2.0, .40, ns > 4 ? 2.8 : 2.5, 2.0), 'ibBass'); 
        // encordoamento de fábrica nas páginas de produto da Ibanez
        if (/\bgsr200/.test(s) && ns === 4) f({ str: '.045-.100' }); else if (/\bgsr205/.test(s) && ns === 5) f({ str: '.045-.125' });
        else if (/\bgsr206/.test(s) && ns === 6) f({ str: '.032-.125' });
        else if (/\bsr30[05]|\bsr(370|600)|\bsr505|\behb1005|\bbtb(605|745|865)/.test(s) && ns === nsA) f({ str: ns === 5 ? '.045-.130' : '.045-.105' });
        else g({ str: { 4: '.045-.105', 5: '.045-.130' }[ns] }); }
      if (ac && /\baeg50/.test(s)) f({ str: '.012-.053' });
    } else if (brand === 'musicman') {
      if (bass) { f(V(ns > 4 ? 2.8 : 2.6, 2.4), 'mm'); f({ pkt: 4.8 }); if (ns < 6) f({ str: ns === 5 ? '.045-.130' : '.045-.100' }); o({ rel: .30 }, 'oMM'); }
      else if (gtr) {
        const lock = /axis|morse|y2d|albert lee/.test(s), flo = /\bjp|petrucci|majesty|luke|lukather/.test(s);
        if (lock) f(V(1.6, 1.6), 'mm'); else if (!flo) f(V(1.8, 1.4), 'mm'); else { g(V(1.8, 1.4)); out.src = SRC.mm; }
        if (ns === 6) (/petrucci|\bjp|majesty/.test(s) ? f({ str: '.010-.046' }) : /axis|luke|silhouette/.test(s) ? f({ str: '.009-.042' }) : 0);
      }
    } else if (brand === 'gibson') {
      if (gtr) { f(V(2.0, 1.2), 'gibson'); o(V(undefined, undefined, .30), 'oGibRel'); o(V(undefined, undefined, undefined, 2.4, 2.4), 'oGibPk'); if (ns === 6) f({ str: '.010-.046' }); }
    } else if (brand === 'epiphone') {
      if (gtr) { f(V(2.4, 1.6), 'epi'); g(V(undefined, undefined, .25, 2.4, 2.4)); if (ns === 6) g({ str: '.010-.046' }); }
      else f(V(2.8, 2.0), 'epi');
    } else if (brand === 'gretsch') {
      f(ac ? V(2.4, 2.0, .20) : bass ? V(1.6, 1.6, .20, 3.2, 2.4) : V(1.6, 1.6, .20, 2.4, 1.6), 'gretsch');
      if (gtr && ns === 6) /\bg(2210|2622|5220)/.test(s) ? f({ str: '.010-.046' }) : /\bg(5420|6120)/.test(s) ? f({ str: '.011-.049' }) : g({ str: /\bg(54|61)|falcon|nashville|chet/.test(s) ? '.011-.049' : '.010-.046' });
      if (bass && ns === 4) /\bg2220/.test(s) ? f({ str: '.045-.105' }) : g({ str: '.045-.105' });
      // a própria tabela avisa: Filter'Tron e Dynasonic não têm ajuste de altura
      if (!ac && !/\bg(2\d{3}|52\d\d)|broad.?tron|streamliner/.test(s)) out.note = 'fix';
    }
    else if (brand === 'lakland') { o(V(ns > 4 ? undefined : 2.2, ns > 4 ? undefined : 2.0), 'oLakAct'); o({ rel: .33 }, 'oLakRel'); if (/55-?0\d/.test(s) && ns === 5) f({ str: '.045-.130' }); }
    else if (brand === 'taylor' && ac) f(ns === 12 ? V(2.0, 1.2) : V(2.4, 1.6), 'taylor');
    else if (brand === 'martin' && ac) { if (/sc-?13/.test(s)) f(V(2.2, 1.5), 'martinSC'); else f(V(2.6, 1.8), 'martin'); }
    else if (brand === 'yamaha') {
      if (ac) f(/\b(f-?\d|apx-?5|cpx-?5)/.test(s) ? V(2.8, 2.0, .25) : V(2.6, 1.8, .25), 'yamAc');
      if (bass) f(V(ns > 4 ? 3.1 : 3.0, 2.7, undefined, 2.5, 2.5), 'yamBass', 99);
    }

    // marca sem tabela: referência geral. A ação só entra se nada foi preenchido, para não misturar casas de medição.
    if (out.v.a6 === undefined) {
      o(ac ? V(2.3, 1.9) : bass ? V(ns > 4 ? 2.3 : 2.2, 1.9) : V({ 7: 1.7, 8: 1.8 }[ns] || 1.5, 1.3), 'oGuide'); out.fr = 12; out.gen = 1;
      if (ac) g(ns === 6 ? { str: '.012-.053' } : {});
    }
    g(V(undefined, undefined, bass ? .30 : .25, ...(ac ? [] : bass ? [2.8, 2.0] : [2.0, 1.6])));
    if (brand === 'musicman' && bass) delete out.v.pkb, delete out.k.pkb;

    // meio e braço: igual à ponte, a não ser que o fabricante publique outra altura para a posição
    out.pkAuto = pickupsOf(s, brand, type); out.pk = ac ? 0 : +q.pk || out.pkAuto;
    const pos = [];
    if (out.pk >= 2) pos.push('n'); if (out.pk >= 3) pos.push('m');
    const fend = (brand === 'fender' || brand === 'squier') && gtr, KEY = { b: 'pk', m: 'pm', n: 'pn' };
    pos.forEach(p => {
      let b = out.v.pkb, t = out.v.pkt; const k = out.k.pkt;
      if (fend && isHB(s, 'b') !== isHB(s, p)) [b, t] = isHB(s, p) ? [1.6, 1.6] : out.rad === '7' ? [2.4, 2.0] : [2.0, 1.6];
      if (brand === 'prs' && gtr) {
        if (b === 3.2) [b, t] = p === 'm' ? [3.2, 2.8] : [3.2, 2.0];
        else if (/chleo/.test(s) && p === 'm') [b, t] = [3.2, 3.2];
      }
      if (brand === 'musicman' && bass) [b, t] = [undefined, p === 'm' ? 5.6 : 6.4];
      if ((brand === 'gibson' || brand === 'epiphone') && gtr) [b, t] = p === 'n' ? [3.2, 2.4] : [undefined, undefined];
      if (b !== undefined) { out.v[KEY[p] + 'b'] = b; out.k[KEY[p] + 'b'] = k; }
      if (t !== undefined) { out.v[KEY[p] + 't'] = t; out.k[KEY[p] + 't'] = k; }
    });
    const rd = radiusOf(s, brand, type, sn, out.rad);
    if (rd) { out.v.rad = rd[0]; out.k.rad = rd[1]; }
    if (tun(type, ns)) { out.v.tun = tun(type, ns); out.k.tun = 'p'; }
    Object.keys(out.v).forEach(k => { if (typeof out.v[k] === 'number') out.v[k] = out.v[k].toFixed(k === 'rel' ? 2 : 1); });
    return out;
  }

  const MODELS = ['Fender Player Stratocaster', 'Fender Player Telecaster', 'Fender American Professional II Stratocaster', 'Fender American Professional II Telecaster', 'Fender American Ultra Stratocaster', 'Fender Vintera Stratocaster', 'Fender Jazzmaster', 'Fender American Ultra II Stratocaster', 'Fender Vintera II 60s Stratocaster', 'Fender Player II Stratocaster', 'Fender Player II Precision Bass', 'Fender Player II Jazz Bass', 'Fender American Professional II Precision Bass', 'Fender Player Precision Bass', 'Fender Player Jazz Bass', 'Fender Jazz Bass V', 'Squier Sonic Stratocaster', 'Squier Sonic Telecaster', 'Squier Affinity Stratocaster', 'Squier Classic Vibe Stratocaster', 'Squier Classic Vibe Telecaster', 'Squier Affinity Precision Bass', 'Squier Classic Vibe Jazz Bass', 'Gibson Les Paul Standard', 'Gibson Les Paul Studio', 'Gibson SG Standard', 'Gibson ES-335', 'Gibson J-45', 'Epiphone Les Paul Standard', 'Epiphone SG Standard', 'Epiphone Dot ES-335', 'Epiphone Casino', 'Ibanez RG450DX', 'Ibanez RG550', 'Ibanez RG7421', 'Ibanez S521', 'Ibanez GRG121DX', 'Ibanez SR300E Bass', 'Ibanez SR305E Bass', 'Ibanez SR500E Bass', 'Ibanez SR505E Bass', 'Ibanez GSR200 Bass', 'Ibanez GSR205 Bass', 'Ibanez BTB605 Bass', 'Ibanez BTB745 Bass', 'Ibanez BTB865MS Bass', 'Ibanez RG421', 'Ibanez RG565', 'Ibanez RG652AHM', 'Ibanez RGA42FM', 'Ibanez RGD61', 'Ibanez AZ2204', 'Ibanez AZ2402', 'Ibanez AZES40', 'Ibanez JEM7VP', 'Ibanez JS240PS', 'Ibanez AS73', 'Ibanez AF75', 'Ibanez AEG50', 'Ibanez SR370E Bass', 'Ibanez SR600E Bass', 'Ibanez GSR206 Bass', 'Ibanez EHB1005MS Bass', 'Gretsch G2210 Streamliner Junior Jet', 'Gretsch G2420T Streamliner', 'Gretsch G2622 Streamliner', 'Gretsch G5220 Electromatic Jet BT', 'Gretsch G5420T Electromatic', 'Gretsch G5422T Electromatic', 'Gretsch G6120T Nashville', 'Gretsch G6128T Duo Jet', 'Gretsch G2220 Junior Jet Bass', 'Gretsch G5440LSB Bass', 'Gretsch G9500 Jim Dandy', 'PRS SE Custom 24', 'PRS SE Silver Sky', 'PRS Custom 24', 'PRS S2 Custom 24', 'PRS McCarty 594', 'Music Man StingRay Bass', 'Music Man StingRay 5 Bass', 'Music Man JP15', 'Music Man Cutlass', 'Jackson Dinky', 'Jackson Soloist', 'Lakland Skyline 55-02 Bass', 'Lakland Skyline 44-01 Bass', 'Taylor 214ce', 'Taylor 314ce', 'Taylor GS Mini', 'Taylor 814ce', 'Martin D-18', 'Martin D-28', 'Martin 000-15M', 'Martin SC-13E', 'Yamaha FG800', 'Yamaha F310', 'Yamaha APX600', 'Yamaha Pacifica 112V', 'Yamaha TRBX304 Bass', 'Yamaha TRBX305 Bass'];
  root.TGWSpecs = { lookup, serial, MODELS };
})(typeof window !== 'undefined' ? window : globalThis);
