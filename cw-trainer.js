function setDarkMode(dark) {
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]').content = dark ? '#0d1823' : '#f3f6f9';
}

let initialDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
try {
  const saved = localStorage.getItem('cw-theme');
  if (saved) initialDark = saved === 'dark';
} catch {}
setDarkMode(initialDark);

const SVG_INACTIF = 'svg_inactif';
const HASHSEP = '_';
const FREETEXT_URL = './freetext/CharlesDickens-OliverTwist.txt';
const MINIFIER_URLS = ['https://cdn.jsdelivr.net/npm/source-map@0.7.3/dist/source-map.js', 'https://cdn.jsdelivr.net/npm/terser/dist/bundle.min.js'];
const COMPRESS_URL = 'https://unpkg.com/fflate@0.8.2';
const BASE64_URL = 'https://cdn.jsdelivr.net/npm/js-base64@3.7.7/base64.min.js';
const DEFAULT_CUSTOM_SET = 'KMURESNAPTLWI.JZ=FOY,VG5/Q92H38B?47C1D60X';
const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const NUMBERS = "0123456789";
const SYMBOLS = "/+=.,\"$'()[]-:;@_!?¶&";
//https://www.qsl.net/ae0q/prosign.htm  https://m0juw.co.uk/prosigns-in-morse-code/  https://www.radioqth.net/morsecode https://www.kent-engineers.com/prosigns.htm
// https://www.kb6nu.com/cw-geeks-no-nonsense-guide-to-having-fun-with-morse-code-prosigns/
const PROSIGNS = ['{AR}', '{AS}', '{BK}', '{BT}', '{CL}', '{CT}', '{KN}', '{SK}', '{SN}', '{VA}', '{VE}', '{EEEEEEEE}'];
const SIMPLEPHRASES = [
    ['MY', 'THE', 'THIS', 'UR', 'A', 'SOME', 'HIS', 'HER', 'ITS', 'OUR', 'THEIR'],
    ['OLD', 'RED', 'NEW', 'BLUE', 'YELLOW', 'USED', 'BIG', 'BROKEN', 'NOISY', 'BROWN', 'SMALL', 'WIDE'],
    ['CAR', 'TREE', 'BOOK', 'TRX', 'BICYCLE', 'ANTENNA', 'CABLE', 'AMP', 'DESK', 'BOX', 'HEADPHONE', 'KEYER', 'MICROPHONE']
  ];
// Keep the original IDs for bookmarked links and saved settings.
const LSN_LETTERS = 41;
const LSN_NUMBERS = 42;
const LSN_SYMBOLS = 43;
const LSN_CUSTOM = 44;
const LSN_PROSIGNS = 45;
const LSN_CALLSIGNS = 46;
const LSN_SIMPLE_PHRASES = 47;
const LSN_FREE_TEXT = 49;
const MAX_GROUP_LEN = 11;
const prosignsmap = new Map();
const prosignsmaprev = new Map();
var cwchecking = false;
let exerciseText = '';
var cw_options = {
  lesson : LSN_PROSIGNS,
  typeAnswers: true,
  grouplen : 5,
  groupsnb : 10,
  simple_mode : false,
  wrand: true,
  wpm : 25,
  eff : 17,
  ews : 0,
  tone : 345,
  volume : 1,
  keyqual: 1,
  qrn: 0,
  qsb: 0,
  qrm: 0,
  customset: DEFAULT_CUSTOM_SET,
  displaystatistics: false,
  headphone_fix: false
};
var keystates = {
  'playpause': {'pressed': false},
  'backtostart': {'pressed': false},
  'fwdtoend': {'pressed': false},
  'indexdec': {'pressed': false},
  'indexinc': {'pressed': false}
};
var els = [];
var pmf = [];
var cdf = [];
var simplemode_starttime = 0;
var sessions = {};
var lastplaystart = 0;
var getElements = (e) => [...document.querySelectorAll(e)];
var current_customset = '';
Array.prototype.distinct = function(key) {
  if (typeof key !== 'function') {
    key = (k) => k;
  }
  const seen = new Set();
  return this.filter(item => {
    const k = key(item);
    return seen.has(k) ? false : seen.add(k);
  });
};
var getOrAddProsign = (p) => {
  let mr = CWPlayer.translate(p);
  let enc = prosignsmap.get(mr);
  if (!enc) {
    let i = PROSIGNS.indexOf(p);
    if (i<0) i = prosignsmap.size;
    enc = String.fromCharCode(183+i);
    prosignsmap.set(mr, enc);
    prosignsmaprev.set(enc, p);
  }
  return enc;
};
PROSIGNS.forEach(getOrAddProsign);
function encodeProsigns(s) {
  let pros = [...s.match(/({[A-Za-z]+})/g) ?? ''];
  return pros.reduce((acc,p,i) => acc.replaceAll(p, getOrAddProsign(p)), s);
}
function decodeProsigns(s) {
  return s.split('').map(c => prosignsmaprev.get(c) ?? c).join('');
}
function updateCDF() {
  let lpmf = pmf;
  let t = pmf.reduce((a,c) => a+c, 0);
  if (t<=0) return;
  else if (t != 1) {
    lpmf = pmf.map(v => v / t);
  }
  cdf = lpmf.map((sum => value => sum += value)(0)); // cumulative distribution function
}
function reinitPMF() {
  window.wrandstat = els.reduce((acc, cur) => {acc[cur]=0;return acc;}, {});
  window.wrandtimes = [];
  pmf = Array(els.length).fill(1);
  updateCDF();
}
function round(n, nbd=-1) {
  nbd=Math.pow(10, Math.max(0, nbd));
  return Math.round(n*nbd)/nbd;
}
var round2 = (val) => round(val, 2);
var round3 = (val) => round(val, 3);
function irand(start, end) {
  if (arguments.length < 2) {
    end = start;
    start = 0;
  }
  return Math.floor(Math.random()*(++end-start))+start;
}
function generateRandomCallsign() {
  const letter = () => ALPHA.charAt(irand(ALPHA.length - 1));
  const prefix = letter() + (Math.random() > 0.98 ? letter() : '');
  const suffix = letter() + letter() + (Math.random() > 0.1 ? letter() : '');
  const portable = Math.random() > 0.95 ? (Math.random() >= 0.5 ? '/P' : '/M') : '';
  return prefix + irand(1, 9) + suffix + portable;
}
function generateWRandomChar() {
  let rand = Math.random();
  return els[cdf.findIndex(el => rand <= el)];
}
function generateRandomString(chars, len) {
  return Array.apply(null, Array(len)).map(() => {
    return chars[irand(chars.length-1)];
  }).join('');
}
function generateRandomText(chars, grouplen, groupsnb) {
  if (grouplen != -1) grouplen = Math.max(1, Math.min(MAX_GROUP_LEN, grouplen));
  return Array.apply(null, Array(groupsnb)).map(() => generateRandomString(chars, grouplen<0?irand(1, MAX_GROUP_LEN):grouplen)).join(' ');
}
async function getUrl(url, bypass_cache=false, binary=false) {
  let rep = null;
  try {
    rep = await fetch(url, {'cache': window.navigator.onLine&&bypass_cache?'reload':'force-cache'});
    if (rep.status < 200 || rep.status >= 300) throw new Error();
    if (!binary) {
      rep = await rep.text();
    } else {
      rep = await rep.arrayBuffer();
    }
  } catch(e) {
    console.error(e);
    rep=null;
  }
  return rep;
}
function generateSimplePhrase() {
  let phrase = '';
  let rsp = (idx) => SIMPLEPHRASES[idx][irand(SIMPLEPHRASES[idx].length-1)];
  for (let i=0; i<cw_options.groupsnb; i++) {
    if (i>0) phrase += '  ';
    let art = rsp(0);
    let adj = rsp(1);
    if (art == 'A' && ['A','E','I','O','U'/*,'Y'*/].indexOf(adj[0])>-1)
      art = 'AN';
    phrase += art + ' ' + adj + ' ' + rsp(2);
  }
  return phrase;
}
async function generateFreeText(minlength = 60, maxlength = 150) {
  // on peut appeler plusieurs fois les URL, normalement elles sont cachées
  loading();
  if (!window.freephrases) {
    let text = window.freetext ?? (await getUrl(FREETEXT_URL));
    let startoftext = 'CHAPTER I';
    let endoftext = '*** END OF THE '
    let idx = text?.indexOf(startoftext);
    if (idx>=0) {
      idx += startoftext.length;
      text = text.substring(idx).trim();
    }
    idx = text?.lastIndexOf(endoftext);
    if (idx>=0) {
      text = text.substring(0, idx).trim();
    }
    if (typeof text !== 'string' || text.length <= minlength) {
      alert('Unable to load free text (no internet connection ?)');
      loading(false);
      window.freetext = null;
      return null;
    }
    window.freephrases = CWPlayer.cleanText(text.replaceAll(/Mr(s)?\./g, 'Mr$1'))
        .replaceAll(/\s+/g, ' ')
        .replaceAll(/\."/g, '".')
        .replaceAll(/^["']+\s*(["'])*/g, '$1')
        .split('.').map(t => t.trim())
        .filter(t => t.length >= minlength && t.length <= maxlength)
        .map(t => {
          const regclean = /^\s*'\s*[^\w]/g;
          while (regclean.test(t)) {
            t = t.replaceAll(regclean, '\'');
          }
          if (t.split('"').length%2 == 0) t += '"';
          return t.replaceAll(/"\s*"/g, '')
            .replaceAll(/([?!.])([^\s"])/g, '$1 $2')
            .replaceAll(/("[^"]*),"/g, '$1",');
        });
  }
  loading(false);
  return freephrases[irand(freephrases.length-1)];
}
async function generateText() {
  if (!cwplayer) return;
  let cwgentext = '';
  cwplayer.Text = '';
  if (cw_options.simple_mode) {
    let oels = Array.isArray(els) ? els : [];
    els = lessonCharacters();
    if (cw_options.wrand) {
      if (oels.length != els.length || els.length != pmf.length || els.some(e => !oels.includes(e))) {
        reinitPMF();
      }
    }
    cwgentext = cw_options.wrand ? generateWRandomChar() : generateRandomString(els, 1);
    if (cw_options.wrand) {
      wrandstat[cwgentext]++;
      let tmps = els.reduce((acc, cur) => acc += wrandstat[cur], 0);
      console.log(`distribution (${tmps} tirages) :`, els.reduce((acc, cur) => {acc[cur]=round(100*wrandstat[cur]/tmps, 1);if(acc[cur] == 0) delete acc[cur];return acc;}, {}));
      let penal = els.filter((e,i) => pmf[i]>1).sort((a,b) => pmf[els.indexOf(b)]-pmf[els.indexOf(a)]).map((e, i) => `\n${e} (${round2(pmf[els.indexOf(e)])})`);
      if (penal.length) console.log('penalites : '+penal.join(''));
    }
  } else if (cw_options.lesson==LSN_PROSIGNS) {
    cwgentext = generateRandomText(PROSIGNS, 1, cw_options.groupsnb);
  } else if (cw_options.lesson==LSN_CALLSIGNS) {
    cwgentext = Array.apply(null, Array(cw_options.groupsnb)).map(generateRandomCallsign).join(' ');
  } else if (cw_options.lesson==LSN_SIMPLE_PHRASES) {
    cwgentext = generateSimplePhrase();
  } else if (cw_options.lesson==LSN_FREE_TEXT) {
    cwgentext = await generateFreeText();
  } else {
    cwgentext = generateRandomText(lessonCharacters(), cw_options.grouplen, cw_options.groupsnb);
  }
  cwplayer.Text = cwgentext;
  exerciseText = cwplayer.Text;
  cwplayer.Index=-1;
  return cwgentext;
}
function compareStrings(str1, str2, ignorecase = false) {
  str1 = str1.replaceAll(/\s+/g, ' ');
  str2 = str2.replaceAll(/\s+/g, ' ');
  if (ignorecase) {
    str1 = str1.toUpperCase();
    str2 = str2.toUpperCase();
  }

  function longestCommon(a1, b1, a2, b2) {
    const w = b2 - a2;
    let prevLen = new Int32Array(w + 1), curLen = new Int32Array(w + 1);
    let prevScore = new Int32Array(w + 1), curScore = new Int32Array(w + 1);
    let best = { score: 0, len: 0, i: 0, j: 0 };
    for (let i = a1; i < b1; i++) {
      const c = str1[i];
      const gain = c === ' ' ? 0 : 1;
      for (let j = a2; j < b2; j++) {
        const k = j - a2 + 1;
        if (c !== str2[j]) { curLen[k] = 0; curScore[k] = 0; continue; }
        curLen[k] = prevLen[k - 1] + 1;
        curScore[k] = prevScore[k - 1] + gain;
        if (curScore[k] > best.score || (curScore[k] === best.score && best.score > 0 && curLen[k] > best.len)) {
          best = { score: curScore[k], len: curLen[k], i: i - curLen[k] + 1, j: j - curLen[k] + 1 };
        }
      }
      [prevLen, curLen] = [curLen, prevLen];
      [prevScore, curScore] = [curScore, prevScore];
    }
    return best;
  }

  // Découpage récursif : on prend la plus longue sous-chaîne commune,
  // puis on cherche à gauche et à droite de celle-ci (dans les deux chaînes).
  // Les séquences sont donc toujours dans le même ordre et sans chevauchement.
  const sequences = [];
  (function split(a1, b1, a2, b2) {
    if (a1 >= b1 || a2 >= b2) return;
    const b = longestCommon(a1, b1, a2, b2);
    if (b.score === 0) return;
    split(a1, b.i, a2, b.j);
    sequences.push({ isrc: b.i, idst: b.j, text: str1.slice(b.i, b.i + b.len) });
    split(b.i + b.len, b1, b.j + b.len, b2);
  })(0, str1.length, 0, str2.length);

  const strip = s => s.replaceAll(' ', '');
  return {
    str1, str2,
    errors: strip(str1).length - sequences.reduce((acc, cur) => acc + strip(cur.text).length, 0),
    sequences
  };
}
const emptyChar = '&nbsp;';//'_';
function formatTestString({ str1, str2, sequences }) {
  const emptyCharTmp = '¤3MPTY¤';
  let escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const span = (cls, text) =>
    text ? `<span class="${cls}">${escapeHtml(text).replaceAll(emptyCharTmp, emptyChar)}</span>` : "";

  // Lettres manquantes : leur valeur attendue (str1), un caractère de remplacement, ou un span vide
  const missing = (srcPart) => {
    if (!srcPart) return "";
    return span("empty", emptyCharTmp.repeat(srcPart.length));                 // ex. "_"
  };

  function gap(srcGap, dstGap) {
    const n = Math.min(srcGap.length, dstGap.length);
    return (
      span("wrong", dstGap.slice(0, n)) +
      missing(srcGap.slice(n)) +
      span("invented", dstGap.slice(n))
    );
  }

  let html = "", i = 0, j = 0;
  for (const seq of sequences) {
    html += gap(str1.slice(i, seq.isrc), str2.slice(j, seq.idst));
    html += span("right", seq.text);
    i = seq.isrc + seq.text.length;
    j = seq.idst + seq.text.length;
  }
  html += gap(str1.slice(i), str2.slice(j));
  return html;
}
var fact = [];
function factorial(n) {
  if (n == 0 || n == 1)
    return 1;
  if (fact[n] > 0)
    return fact[n];
  return fact[n] = factorial(n-1) * n;
}
function combinaisons(array, length, action) {
  return array.flatMap((v, i) => {
    if (new Date().getTime() > window.intperm) return [];
    let ret = length > 1
    ? combinaisons(array.slice(i + 1), length - 1, action).map(w => [v, ...w])
    : [[v]];
    action(ret);
    return ret;
  });
}
function coefColor_rg(coef, opacity) {
  let r = Math.trunc(Math.min(255, 510-coef*510));
  let g = Math.trunc(coef*200);
  return `rgb(${r} ${g} 0 / ${opacity})`;
}
function updateStatus() {
  let session = getSession();
  let perc = session.time/9; // 15'=900s
  let time = Math.round(session.time/60);
  if (time) time += ` minute${time>1?'s':''}`;
  else {
    time = Math.round(session.time);
    time += ` second${time>1?'s':''}`;
  }
  sessionstatus.title = `Today: ${time} (${Math.trunc(perc)}% of a 15-minute goal)`;
  sessionstatus.textContent = `${Math.floor(session.time/60)} / 15 min`;
  sessionstatus.style.setProperty('--progress', Math.min(100, perc) + '%');
}
function getSession() {
  if (typeof sessions !== 'object') {
    sessions = {};
  }
  let session = sessions[new Date().toISOString().substring(0, 10)];
  if (typeof session !== 'object' || typeof session.time !== 'number') {
    session = {'time' : 0};
    sessions[new Date().toISOString().substring(0, 10)] = session;
    saveSession();
  }
  return session;
}
function saveSession() {
  try {
    if (window.localStorage) localStorage.setItem('sessions', JSON.stringify(sessions));
  } catch(err){}
}
function setTextVisible(visible) {
  sentText.hidden = !visible;
  sentText.textContent = visible ? cwplayer.Text : '';
  revealText.setAttribute('aria-expanded', String(visible));
  revealText.textContent = visible ? 'Hide sent text' : 'Show sent text';
}

function updateAnswerMode() {
  const typing = cw_options.typeAnswers;
  typeAnswers.checked = typing;
  cwtext.hidden = iptfree.hidden = zoneresultfree.hidden = !typing;
  listenOnly.hidden = typing;
  zoneresult.hidden = !typing || !zonerestext.hasChildNodes();
  cwsbm.hidden = !typing || cw_options.simple_mode || !zoneresult.hidden;
  nextSet.textContent = cw_options.simple_mode ? 'Next character' :
    cw_options.lesson === LSN_FREE_TEXT ? 'Next text' :
    cw_options.lesson === LSN_SIMPLE_PHRASES ? 'Next phrases' : 'Next groups';
  setTextVisible(false);
}

async function verifyCW(e) {
  if (!cw_options.typeAnswers) return;
  if (!cwplayer || cwchecking) return;
  cwchecking = true;
  if (cw_options.simple_mode) {
    await verifySimple(e);
  } else {
    await verifyKoch(e);
  }
}
async function verifySimple(e) {
  if (e?.keyCode == 16 || (e?.key.length>1 && e?.key != 'Unidentified') || !iptfree.value.length) { // shift et autres touches non imprimables
    cwchecking = false;
    return;
  }
  let updateStats = () => zoneresultfree.innerHTML = `Success rate : ${round(100*(freetotal-freeerr)/freetotal, 1)}% (${window.freetotal} symbols)`;
  let cwcar = iptfree.value;
  iptfree.value = '';
  replay.textContent = 'Replay character';
  iptfree.classList.add('nocarret');
  if (cwcar==' ') {
    cwplayer.stop();
    iptfree.classList.add('blue');
    iptfree.value = '\u266A';
    cwplayer.play().then(() => {
      iptfree.classList.remove('blue');
      iptfree.classList.remove('nocarret');
      iptfree.value = '';
      if (!window.mobile) iptfree.focus();
      cwchecking = false;
    });
    return;
  }
  if (cwcar.toUpperCase() != cwplayer.Text[0]) {
    iptfree.classList.add('error');
    iptfree.value = '\u274C';//'ERROR';
    CWPlayer.delay(0.35).then(() => {
      iptfree.classList.remove('error');
      iptfree.classList.remove('nocarret');
      cwchecking = false;
    });
    cwplayer.stop();
    await cwplayer.playBoop();
    if (window.freefirsttry) {
      window.freefirsttry = false;
      window.freeerr++;
      if (cw_options.wrand) {
        // si on s'est trompé on incrémente la probabilité de tomber sur les deux lettres (seulement à la première erreur)
        [cwplayer.Text[0], cwcar.toUpperCase()].forEach(l => {
          let is = els.indexOf(l);
          if (is > -1) {
            pmf[is]+=2;
          }
        });
        updateCDF();
      }
    }
    iptfree.value = '';
    updateStats();
  } else {
    if (window.freefirsttry) {
      if (cw_options.wrand) {
        const maxtime = 4;
        let ttime = 0;
        if (simplemode_starttime>0) {
          ttime = (new Date() - simplemode_starttime)/1000;
          // on ne tient pas compte des temps de réponses trop long pour le calcul de la moyenne
          if (ttime < maxtime) {
            window.wrandtimes.push(ttime);
          }
        }
        // on attend 5 tirages significatifs avant de calculer les probabilités basées sur les temps de réponse
        if (ttime > 0 && window.wrandtimes.length > 5) {
          let is = els.indexOf(cwplayer.Text[0]);
          if (is > -1) {
            let mtime = window.wrandtimes.reduce((a,c) => a+c)/window.wrandtimes.length;
            let diff = ttime - mtime;
            if (diff < 0) {
              // si on répond plus vite que d'habitude on baisse d'1/4 la probabilité de tomber sur cette lettre (sans descendre sous 1)
              pmf[is] -= round3(pmf[is]*0.25);
              pmf[is] = Math.max(1, pmf[is]);
            } else {
              // sinon on l'augmente d'autant qu'on est lent (mais on plafonne pour ne pas trop augmenter drastiquement d'un coup)
              pmf[is] += Math.min(2, diff);
            }
            updateCDF();
          }
        }
      }
    }
    iptfree.classList.add('ok');
    iptfree.value = '\u2714';//'GOOD !';
    if (cwplayer.Playing) {
      cwplayer.stop();
      await CWPlayer.delay(0.25);
    }
    await generateText();
    simplemode_starttime = new Date(); // au cas où on répond avant la fin du prochain play()
    let p = [CWPlayer.delay(0.35), cwplayer.play().then(() => simplemode_starttime = new Date())];
    Promise.race(p).then(() => {
      iptfree.classList.remove('ok');
      iptfree.classList.remove('nocarret');
      iptfree.value = '';
      cwchecking = false;
    });
    updateStats();
    window.freetotal++;
    window.freefirsttry = true;
  }

  if (cw_options.wrand && cw_options.displaystatistics) {
    let lpmf = pmf.map((v,i) => ({'l':els[i], 'p':v})).filter(v => v.p>1).sort((a,b) => b.p-a.p);
    const maxitems = 140;
    if (lpmf.length > maxitems) {
      //zoneresultfree.title += ` (${lpmf.length-maxitems} not shown)`;
    }
    lpmf = lpmf.slice(0, maxitems);
    let color = (q) => `rgb(${round(255*q)},${round(255*(0.75-q/2))},0)`;
    let h = lpmf.map((l,i) => {
      let p = Math.min(6, l.p);
      return `<span class="histocdf" style="height: ${3*p}px; background:${color(p/6)}" title="${Math.round(l.p*10)/10} times more likely to occur">&nbsp;</span>${l.l} `;
    }).join('');
    zoneresultfree.innerHTML += `<div>${h}</div>`;
  }

  if (!window.mobile) iptfree.focus();
}
async function verifyKoch(e) { // KOCH MODE
  if (cwplayer.Playing) cwplayer.stop();
  cwsbm.disabled = true;
  let prosign = cw_options.lesson == LSN_PROSIGNS;
  let cleanText = (t) => encodeProsigns(CWPlayer.cleanText(t.trim()).replaceAll('\t', ' '));//.replaceAll(/[{}]/g, '');
  let extractfn = (t) => [cleanText(t)];
  if (cw_options.lesson <= LSN_CALLSIGNS) {
    extractfn = (t) => cleanText(t).split(' ').filter(e => e.length > 0);
  }
  if (prosign && cwtext.value.trim().length) cwtext.value = cwtext.value.replaceAll(/\s+/g, ' ').replaceAll(/[{}]/g, '').split(' ').map(v=>`{${v}}`).join(' ');
  let inpt = extractfn(cwtext.value).map(e => e.replaceAll(/\s+/g, ' '));
  let verif = extractfn(cwplayer.Text).map(e => e.replaceAll(/\s+/g, ' '));
  let results = verif.map((a, i) => compareStrings(a, inpt[i] ?? ''));
  let nbchars = prosign ? verif.length : verif.reduce((acc, cur) => acc+cur.length, 0);
  let nberr = results.reduce((acc, cur) => acc+cur.errors, 0);
  let maxerrs = nberr;
  if (inpt.length < verif.length) {
    // on cherche si par hasard il n'y aurait pas eu un oubli d'espace
    let toobigwords = cw_options.grouplen < 0 ? [] : inpt.filter(ipt => ipt.length > cw_options.grouplen && ipt.length%cw_options.grouplen == 0);
    if (cw_options.grouplen > 0 && toobigwords.length > 0) {
      let newinpts = [];
      for (let i=0; i<inpt.length; i++) {
        if (inpt[i].length>cw_options.grouplen && inpt[i].length%cw_options.grouplen==0) {
          newinpts.push(...inpt[i].match(new RegExp(`.{1,${cw_options.grouplen}}`, 'g')));
        } else {
          newinpts.push(inpt[i]);
        }
      }
      inpt = newinpts;
      results = verif.map((a, i) => compareStrings(a, inpt[i] ?? ''));
      nberr = results.reduce((acc, cur) => acc+cur.errors, 0);
    }
  }
  if (inpt.length < verif.length) {
    let nbtofill = verif.length-inpt.length;
    // on tente de trouver l'emplacement du/des mot(s) qui manque(nt)
    inpt.push(...Array(nbtofill).fill('')); // on insère pour permettre aux insertions de combinaisons de fonctionner sans soucis
    // on va faire toutes les combinaisons possible pour insérer les 'nbtofill' mots manquants
    // pour chaque combinaison on va calculer le nombre d'erreur et on prendra la combinaison avec le plus faible taux d'erreur
    if (inpt.reduce((a,c)=>a+=c.length,0)>0 && factorial(verif.length)<Number.MAX_VALUE) {
      let temperr = Number.MAX_VALUE;
      let minerrindice = null;//Array(nbtofill).fill(0).map((_,i) => inpt.length-(nbtofill-i)); // valeur par défaut au cas où le traitement est interrompu
      let inpttmp = null;
      loading();
      await CWPlayer.delay(0.05);//sinon l'overlay de chargement ne s'affiche pas
      window.intperm = new Date().getTime() + 5000; // 5s max de traitement
      combinaisons(Array(verif.length).fill(0).map((_,i) => i), nbtofill, perms => perms.forEach(perm => {
        if (perm.length != nbtofill || new Date().getTime() > window.intperm) return;
        inpttmp = inpt.slice();
        for (let y=0; y<nbtofill; y++) {
          inpttmp.splice(perm[y], 0, '');
        }
        results = verif.map((a, i) => compareStrings(a, inpttmp[i] ?? ''));
        nberr = results.reduce((acc, cur) => acc+cur.errors, 0);
        if (nberr < temperr) {
          temperr = nberr;
          minerrindice = perm.slice();
        }
        //inpttmp.splice(-1*nbtofill);
      }));
      loading(false);
      if (minerrindice == null || new Date().getTime() > window.intperm) {
        // emplacements d'origine (en fin de chaîne)
        minerrindice = Array(nbtofill).fill(0).map((_,i) => inpt.length-(nbtofill-i));
      }
      // on a trouvé l'emplacement, on insère et on compare définitivement
      for (let y=0; y<nbtofill; y++) {
        inpt.splice(minerrindice[y], 0, '');
      }
      results = verif.map((a, i) => compareStrings(a, inpt[i] ?? ''));
      nberr = results.reduce((acc, cur) => acc+cur.errors, 0);
    }
  }
  results.forEach(r => {
    r.kqual = 1;
    if (r.errors) {
      r.kqual = (!r.errors || !r.str1.length) ? 1 : (1 - r.errors / Math.max(r.str1.length, 1));
      /* la fonction de comparaison fonctionne mal pour les chaines encodées
      // on compte l'éloignement des symboles : C n'est pas très loin de Y
      let rsymb = compareStrings(CWPlayer.translate(r.str1), CWPlayer.translate(r.str2));
      rsymb.errors = Math.min(rsymb.errors, rsymb.str1.length);
      r.kqual = (!rsymb.errors || !rsymb.str1.length) ? 1 : (1 - rsymb.errors / Math.max(rsymb.str1.length, 1));
      */
    }
    if (cw_options.lesson <= LSN_CUSTOM) {
      r.str1 = r.str1.replaceAll(/\s/g, '\n');
      r.str2 = r.str2.replaceAll(/\s/g, '\n');
      r.str2html = formatTestString(r).replaceAll(/\s/g, '<BR>').replaceAll('<span<BR>class="', '<span class="');
    } else {
      r.str2html = formatTestString(r);
    }
    r.str1 = decodeProsigns(r.str1);
    r.str2 = decodeProsigns(r.str2);
    r.str2html = decodeProsigns(r.str2html);
  });
  let perc = (nbchars-nberr)*100/nbchars;
  perc = round(perc, 1);
  let stats = [`${nbchars-nberr}/${nbchars} characters sent`];
  let missing = results.reduce((a,c) => a+=(c.str2html.match(new RegExp(emptyChar, 'g')) || []).length, 0);
  if (missing > 0) stats.push(`${missing} missing${missing>1?'s':''}`);
  if (nberr > missing) stats.push(`${nberr-missing} error${nberr-missing>1?'s':''}`);
  zonerestext.innerHTML = `<h5><span id="scoreperc">${perc}%</span> success rate</h5><small>(${stats.join(', ')})</small><BR>`;
  getElements('#scoreperc')[0].classList.add(perc<80?'error-text':perc<90?'warning-text':'ok-text');
  let restable = '<table><th>original</th><th>input</th><th>copy</th>';
  let barcol = (per, col) => `<div style="width: ${per}%;background-color: ${col};">&nbsp;</div>`;
  results.forEach(r => {
    restable += `<tr><td><span><a href="#" title="listen" name="listen" onclick="listen('${r.str1.replaceAll('<BR>', ' ').replaceAll('\'', '\\\'').replaceAll('"', '&quot;')}', this);return false;">${r.str1}</a></span></td>`;
    restable += `<td><a href="#" title="listen" name="listen" onclick="listen('${r.str2.replaceAll('\'', '\\\'').replaceAll('"', '&quot;')}', this);return false;">${r.str2html}</a></td>`;
    let color = coefColor_rg(r.kqual, 0.3);
    let kqual = Math.round(r.kqual*100);
    restable += `<td title="${kqual}% copy">${barcol(100, coefColor_rg(r.kqual, 0.1))}${barcol(kqual, color)}${r.sequences.reduce((a,c) => a+=c.text.replaceAll(' ','').length, 0)}</td></tr>`;
  });
  restable += '</table>';
  zonerestext.innerHTML += restable;

  updateAnswerMode();
  zoneresult.scrollIntoView({block: 'nearest'});
  cwsbm.disabled = false;
  cwchecking = false;
}
async function listen(text, elem) {
  if (cwplayer.Playing) {
    cwplayer.stop();
  }
  getElements('a[name="listen"]').forEach(e => e.classList.remove('active'));
  if (elem) elem.classList.add('active');
  cwsbm.disabled = true;
  cwplayer.PreDelay=0.05;
  // Prosigns
  if (cw_options.lesson == LSN_PROSIGNS) text = `{${text}}`;
  cwplayer.Index=-1;
  cwplayer.play(text);
}
async function tryMinify(js) {
  return new Promise(async res => {
    try {
      let minifierjs = await Promise.all(MINIFIER_URLS.map(url => getUrl(url, true)));
      minifierjs.forEach(eval);
      if (typeof window.Terser?.minify !== 'function') {
        res(js);
        return;
      }
      let minjs = (await Terser.minify(js))?.code ?? js;
      res(minjs);
    } catch (e) {
      console.error(e);
      res(js);
    }
  });
}
async function tryLoadFFlate() {
  return new Promise(async res => {
    try {
      let compressjs = await getUrl(COMPRESS_URL, true);
      eval(compressjs);
      let base64js = await getUrl(BASE64_URL, true);
      eval(base64js);
      res([compressjs, base64js]);
    } catch (e) {
      console.error(e);
      res(['','']);
    }
  });
}
function download(data, filename="cw_trainer.html") {
  let url = window.URL.createObjectURL(new Blob([data], {type: 'text/plain'}));
  let a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();    
  a.remove();
}
async function selfDownload() {
  loading();
  let dlpromises = [getUrl(window.location.href, true)];
  if ((!window.cwt_packed || !window.freetext) && confirm('Include Oliver Twist (required for offline free text mode)?\nThis will add ~1MB to the final page.')) {
    dlpromises.push(getUrl(FREETEXT_URL, true));
  }
  let [page, ot] = await Promise.all(dlpromises).catch(console.error);
  if (!page) {
    loading(false);
    if (!window.cwt_packed) {
      message('no connection !', 'error');
    } else {
      page = document.querySelectorAll( '*' )[0].outerHTML;
      download(page);
      alert('you seem to be offline ; a copy of the current page has been used');
    }
    return;
  }
  if (!ot && window.cwt_packed && window.freetext) {
    ot = window.freetext;
  }
  if (!window.cwt_packed) {
    page = page.replace(/<link rel="manifest"[^>]*>/i, '');
    const regstyle = /<link\s+[^>]*href\s*=\s*"([^"]+)"[^>]*>\s*\r?\n?/gi;
    let css = '';
    let occ = [...page.matchAll(regstyle)];
    for (let i=0; i<occ.length; i++) {
      let isicon = occ[i][0].indexOf('icon') > -1;
      let data = await getUrl(occ[i][1], true, isicon) ?? '';
      if (isicon) {
        let bdata = '';
        let bytes = new Uint8Array(data);
        let len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
          bdata += String.fromCharCode( bytes[ i ] );
        }
        data = `\u003clink rel="icon" type="image/x-icon" href="data:image/x-icon;base64, ${window.btoa(bdata)}">`;
        page = page.replace(occ[i][0], data);
      } else if (data.trim().length > 0) {
        css += data+'\n';
        page = page.replace(occ[i][0], '');
      }
    }
    const regscript = /<script\s+src\s*=\s*"([^"]+)"\s*>\s*<\/script>\s*\r?\n?/gi;
    occ = [...page.matchAll(regscript)];
    let script = '';
    for (let i=0; i<occ.length; i++) {
      let s = await getUrl(occ[i][1], true);
      if (!s) continue;
      script += s + '\n';
      if (i>0) {
        page = page.replace(occ[i][0], '');
      }
    }
    let compress = false, compressjs = '', base64js = '';
    if (ot) {
      [compressjs, base64js] = await tryLoadFFlate();
      compress = typeof window.fflate?.compressSync === 'function' && typeof window.Base64?.fromUint8Array === 'function';
      script += 'var cwt_freetextpacked=true;var freetext = `'+ot.replaceAll('`', '\\`')+'`;\n';
    }
    if (!compress && css.length) {
      page = page.replace('\u003c/body\u003e', '\u003cstyle\u003e\n'+css.replaceAll('$', '$$$$')+'\u003c/style\u003e\n\u003c/body\u003e\n');
    }
    if (script) {
      script = await tryMinify(script);
      if (compress) {
        let compressfn = (str) => Base64.fromUint8Array(fflate.compressSync(fflate.strToU8(str)));
        script = `var cwt_packed=true;
  try {
    ${compressjs}
    ${base64js}
    let js='${compressfn(script)}';
    let css='${compressfn(css)}';
    let decompfn = (str) => fflate.strFromU8(fflate.decompressSync(Base64.toUint8Array(str)));
    eval(decompfn(js));
    if (css.length) {
      let style = document.createElement('style');
      document.head.appendChild(style);
      style.type = 'text/css';
      style.appendChild(document.createTextNode(decompfn(css)));
    }
  } catch (e) {
    console.error(e);
    alert('Error during initialization. Either the download was corrupted or your browser is too old!!!');
  }
  `;
      } else {
        script = 'var cwt_packed=true;\n'+script;
      }
      page = page.replace(occ[0][0], '\u003cscript\u003e\n'+script.replaceAll('$', '$$$$')+'\u003c/script\u003e');
    }
  } else if (ot && !window.cwt_freetextpacked) {
    page = page.replace('\u003c/script\u003e', 'var freetext = `'+ot.replaceAll('`', '\\`')+'`;\n\u003c/script\u003e');
  }
  download(page);
  loading(false);
}
function lessonCharacters() {
  const {lesson, customset, simple_mode} = cw_options;
  if (lesson === LSN_LETTERS) return [...ALPHA];
  if (lesson === LSN_NUMBERS) return [...NUMBERS];
  if (lesson === LSN_SYMBOLS) return [...SYMBOLS];
  return [...customset].map(decodeProsigns).filter(c => !simple_mode || c.length === 1);
}

function initMorseTest() {
  testtext.addEventListener('input', () => {
    if (testplayer.Playing) testplayer.stop();
    playtest.disabled = !testtext.value.trim();
  });
  playtest.addEventListener('click', () => {
    if (testplayer.Playing) {
      testplayer.stop();
      return;
    }
    testplayer.Options = {...cwplayer.Options, autoplay: false, predelay: 0};
    testplayer.play(testtext.value);
  });
  testplayer.addEventListener('play', () => {
    playtest.textContent = 'Stop';
    if (!audioSettings.open) queueMicrotask(() => testplayer.stop());
  });
  testplayer.addEventListener('stop', () => playtest.textContent = 'Play');
  audioSettings.addEventListener('close', () => testplayer.stop());
  cwplayer.addEventListener('parameterchanged', name => {
    if (testplayer.Playing && name in cwplayer.configfields) testplayer[name] = cwplayer[name];
  });
}

function initSteppers() {
  for (const row of audioFields.querySelectorAll('span')) row.classList.add('audio-row');
  const fields = document.querySelectorAll('#setup input[type=number], #grplen, #audioFields input:not([type=checkbox])');
  for (const field of fields) {
    const label = field.labels[0].textContent;
    const stepper = document.createElement('span');
    stepper.className = 'stepper';
    field.before(stepper);
    stepper.append(field);
    for (const direction of [-1, 1]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = direction < 0 ? '−' : '+';
      button.setAttribute('aria-label', (direction < 0 ? 'Decrease ' : 'Increase ') + label);
      button.setAttribute('aria-controls', field.id);
      button.addEventListener('click', () => {
        if (field === grplen) field.selectedIndex += direction;
        else if (direction < 0) field.stepDown();
        else field.stepUp();
        field.dispatchEvent(new Event('input', {bubbles: true}));
        field.dispatchEvent(new Event('change', {bubbles: true}));
      });
      if (direction < 0) stepper.prepend(button);
      else stepper.append(button);
    }
    field.addEventListener('input', updateSteppers);
  }
  cwplayer.addEventListener('parameterchanged', name => {
    if (name in cwplayer.configfields) updateSteppers();
  });
}

function updateSteppers() {
  for (const stepper of document.querySelectorAll('.stepper')) {
    const [minus, field, plus] = stepper.children;
    const isLength = field === grplen;
    minus.disabled = field.disabled || (isLength ? field.selectedIndex === 0 : field.valueAsNumber <= Number(field.min));
    plus.disabled = field.disabled || (isLength ? field.selectedIndex === field.length - 1 : field.valueAsNumber >= Number(field.max));
  }
}

function setMinMax() {
  selwpm.min = CWPlayer.MIN_WPM;
  selwpm.max = CWPlayer.MAX_WPM;
  seleffwpm.min = CWPlayer.MIN_WPM;
  seleffwpm.max = CWPlayer.MAX_WPM;
  selews.min = CWPlayer.MIN_EWS;
  selews.max = CWPlayer.MAX_EWS;
}
function decodeParam(val, i) {
  // hormis le cumstomset tout est en numerique
  if (i != 14) {
    val = parseFloat(val);
    if (isNaN(val)) return;
  }
  switch (i) {
    case 0:
      cw_options.lesson = Array.from(sellesson.options).some(o => Number(o.value) === val) ? val : LSN_LETTERS;
      break;
    case 1:
      cw_options.wpm = Math.max(CWPlayer.MIN_WPM, Math.min(CWPlayer.MAX_WPM, Math.trunc(val)));
      break;
    case 2:
      cw_options.eff = Math.max(CWPlayer.MIN_WPM, Math.min(CWPlayer.MAX_WPM, Math.trunc(val)));
      break;
    case 3:
      cw_options.grouplen = Math.max(-1, Math.min(MAX_GROUP_LEN, Math.trunc(val)));
      if (cw_options.grouplen == 0) cw_options.grouplen = 1;
      break;
    case 4:
      cw_options.groupsnb = Math.max(1, Math.min(250, Math.trunc(val)));
      break;
    case 5:
      cw_options.tone = Math.max(CWPlayer.MIN_TONE, Math.min(CWPlayer.MAX_TONE, Math.trunc(val)));
      break;
    case 6:
      cw_options.ews = Math.max(CWPlayer.MIN_EWS, Math.min(CWPlayer.MAX_EWS, val));
      break;
    case 7:
      cw_options.simple_mode = val === 1;
      break;
    case 10:
      cw_options.keyqual = Math.max(CWPlayer.MIN_KEYQUAL, Math.min(CWPlayer.MAX_KEYQUAL, val));
      break;
    case 11:
      cw_options.volume = Math.max(0, Math.min(1, val));
      break;
    case 13:
      cw_options.wrand = val === 1;
      break;
    case 14:
      try {
        val = atob(val);
      } catch(e) {
        val = null;
      }
      cw_options.customset = cleanCustomset(val);
      break;
    case 15:
      cw_options.qrn = Math.max(CWPlayer.MIN_QRN, Math.min(CWPlayer.MAX_QRN, val));
      break;
    case 16:
      cw_options.qrm = Math.max(MorsePlayer.MIN_QRM, Math.min(MorsePlayer.MAX_QRM, val));
      break;
    case 17:
      cw_options.headphone_fix = val === 1;
      break;
    case 18:
      cw_options.qsb = Math.max(CWPlayer.MIN_QSB, Math.min(CWPlayer.MAX_QSB, val));
      break;
    case 19:
      cw_options.typeAnswers = val !== 0;
      break;
  }
}
function deferredSaveParam() {
  // permet d'éviter de freezer quand on bouge le curseur de volume. https://issues.chromium.org/issues/40113103
  window.clearTimeout(window.timeoutSaveParams);
  window.timeoutSaveParams = window.setTimeout(saveParams, 250);
}
function saveParams() {
  let params = [sellesson.value,
  	selwpm.value,
  	seleffwpm.value,
  	grplen.value,
  	groupsnb.value,
  	cw_options.tone,
  	round2(selews.value),
  	(cw_options.simple_mode?1:0),
    0, // Retired play-my-own-text flag in older links.
    0, // Preserve the retired lesson emphasis slot in saved settings.
  	round2(cw_options.keyqual),
  	round2(cw_options.volume),
    0, // Preserve the position of subsequent settings in old links.
  	(cw_options.wrand?1:0),
  	btoa(cw_options.customset),
  	round3(cw_options.qrn),
  	round3(cw_options.qrm),
  	(cw_options.headphone_fix?1:0),
    round3(cw_options.qsb),
    cw_options.typeAnswers ? 1 : 0];
  params = encodeURIComponent(params.join(HASHSEP));
  try {
    window.name = params;
    localStorage.setItem("params", params);
  } catch(e) {}
  window.location.hash = params;
}
function loadParams() {
  let fromhash = false;
  let extractParams = (p) => p.split(HASHSEP);
  let params = decodeURIComponent(window.location.hash.substring(1));
  if (typeof params === 'string' && params?.trim().length > 0) {
    fromhash = true;
    extractParams(params).forEach(decodeParam);
  }
  try {
    if (typeof window.localStorage === 'object' && typeof localStorage.getItem === 'function') {
      params = localStorage.getItem("params");
    }
  } catch(e) {}
  params = decodeURIComponent(params ?? window.name);
  if (typeof params === 'string' && params?.trim().length > 0) {
    // les parametres du hash sont prioritaires sur ceux du localstorage (excepté le volume)
    if (!fromhash) {
      extractParams(params).forEach(decodeParam);
    } else {
      // si dispo en localStorage, le volume est prioritaire sur sa valeur trouvée dans l'URL
      let volume = extractParams(params)[11];
      if (volume) {
        decodeParam(volume, 11);
      }
    }
  }
}
function isTouchDevice() {
  return (('ontouchstart' in window) ||
     (navigator.maxTouchPoints > 0) ||
     (navigator.msMaxTouchPoints > 0));
}
function loading(load=true) {
  window.isLoading = !!load;
  if (typeof load === 'string') loadingzone.innerHTML= load;
  overlayloading.style.display = load?'flex':'none';
  loadingzone.style.display = load?'block':'none';
}
function message(msg='', style=null) {
  msg = typeof msg !== 'string' ? '' : msg;
  if (msg.trim().length <= 0) return;
  toaster.style.visibility = 'visible';
  toaster.removeAttribute('class');
  // https://stackoverflow.com/a/16619298/1346098
  window.setTimeout(() => {
    toaster.innerHTML = msg;
    toaster.classList.add('slidein');
    if (style) {
      toaster.classList.add(style);
    }
  }, 1);
}
function cleanCustomset(cs) {
  cs = [...new Set(encodeProsigns(CWPlayer.cleanText(typeof cs === 'string'?decodeProsigns(cs):'')).replaceAll(/\s/g, '').split(''))];
  if (!cs.length) {
    cs = Array.from(DEFAULT_CUSTOM_SET);
  }
  return cs.sort().join('');
}
function displayCustomSet(e) {
  const display = typeof e === 'boolean' ? e : !cscustom.open;
  if (!display) {
    if (!cscustom.open) return;
    cscustom.close();
    if (current_customset && current_customset !== cw_options.customset) {
      cw_options.customset = current_customset;
      updateValues();
    }
    return;
  }
  current_customset = cw_options.customset;
  cscustom.showModal();
  let cats = [
    [ALPHA.split(''),'Alpha'],
    [NUMBERS.split(''),'Numbers'],
    [SYMBOLS.split(''),'Symbols'],
    // Certains prosigns sont en double, ils sont donc triés par représentation en morse
    [PROSIGNS.sort((a, b) => CWPlayer.translate(a).localeCompare(CWPlayer.translate(b))).map(p => p.replaceAll(/[{}]/g, '')), 'Prosigns']
  ];
  if (customsetcnt.innerText.trim().length <= 0) {
    let updateCustomSetFromCb = () => {
      let customsetvals = [];
      cats.forEach(([cscl,csclass], ikcl) => {
        let gclassname = `cb-customset-${csclass.toUpperCase()}`;
        if (document.getElementById(gclassname).checked) {
          if (ikcl == 3) cscl = cscl.map(s => encodeProsigns(`{${s}}`));
          customsetvals.push(...cscl);
        } else {
          cscl.forEach((s, i) => {
            if (document.getElementById(`${gclassname}-${i}`).checked) {
              if (ikcl == 3) s = encodeProsigns(`{${s}}`);
              customsetvals.push(s);
            }
          });
        }
      });
      current_customset=cleanCustomset(customsetvals.join(''));
      customsettext.value=decodeProsigns(current_customset);
    };
    let cs = '';
    cats.forEach(([cscl,csclass], ikcl) => {
      let gclassname = `cb-customset-${csclass.toUpperCase()}`;
      cs += `<fieldset id="fs-customset-${csclass.toUpperCase()}"><legend><label><input type="checkbox" id="${gclassname}"/>${csclass}</label></legend>`;
      cscl.forEach((s, i) => {
        let sm = s;
        if (s.length > 1) sm = `{${s}}`;
        cs += `<label title="${CWPlayer.translate(sm).split('').join(' ')}"><input type="checkbox" name="${gclassname}" id="${gclassname}-${i}"/>${s}</label>`;
      });
      cs += '</fieldset>';
    });
    customsetcnt.innerHTML = cs;
    cats.forEach(([cscl,csclass], ikcl) => {
      let gclassname = `cb-customset-${csclass.toUpperCase()}`;
      let cbg=document.getElementById(gclassname);
      cbg.addEventListener('click', (e) => {
        cscl.forEach((v,i) => {
          document.getElementById(`${gclassname}-${i}`).checked = cbg.checked;
        });
        updateCustomSetFromCb();
      });
      cscl.forEach((v,i) => {
        let cb=document.getElementById(`${gclassname}-${i}`);
        cb.addEventListener('click', e => {
          cbg.checked = ![...document.getElementsByName(gclassname)].some(cbt => !cbt.checked);
          updateCustomSetFromCb();
        });
      });
    });
    /*let customsettextchange = (e) => {
      console.log('change', customsettext.value);
    };
    customsettext.addEventListener('change', customsettextchange);
    customsettext.addEventListener('keyup', customsettextchange);*/
  }
  let csvalues = cleanCustomset(cw_options.customset).split('');
  cats.forEach(([cscl,csclass], ikcl) => {
    let allchecked = true;
    cscl.forEach((v,i) => {
      if (ikcl == 3) v = encodeProsigns(`{${v}}`);
      let checked = csvalues.includes(v);
      document.getElementById(`cb-customset-${csclass.toUpperCase()}-${i}`).checked = checked;
      if (!checked) {
        allchecked = false;
        return;
      }
    });
    document.getElementById('cb-customset-'+csclass.toUpperCase()).checked = allchecked;
  });
  customsettext.value=decodeProsigns(cw_options.customset);
}
function togglePlayback() {
  if (cwplayer.Playing) cwplayer.pause();
  else cwplayer.play();
}

function initTransport() {
  const player = cwplayer.Player;
  let holdTimer;
  let held = false;
  let lastTap = null;
  let displayedWord = null;

  // -1 means ready to play. The position after the last word means finished.
  function showWord(index) {
    // Reserve the same rows as a grouped lesson without revealing phrase length.
    const hidden = wordboxes.getAttribute('aria-hidden') === 'true';
    const count = hidden ? cw_options.groupsnb : player.wordStarts.length;
    if (wordboxes.childElementCount !== count) {
      wordboxes.replaceChildren(...Array.from({length: count}, () => document.createElement('span')));
    } else if (index === displayedWord) {
      return;
    }
    if (hidden) return;
    displayedWord = index;
    const boxes = wordboxes.children;
    for (let i = 0; i < count; i++) {
      boxes[i].className = i < index ? 'played' : i === index ? 'current' : '';
    }
    const total = count === 1 ? '1 word' : count + ' words';
    wordboxes.setAttribute('aria-label', index < 0 ? total :
      index === count ? total + ' played' : 'Word ' + (index + 1) + ' of ' + count);
    if (index < 0) {
      wordboxes.scrollTop = 0;
    } else if (count && wordboxes.scrollHeight > wordboxes.clientHeight) {
      const box = boxes[Math.min(index, count - 1)];
      const top = box.offsetTop - wordboxes.offsetTop;
      if (top < wordboxes.scrollTop) wordboxes.scrollTop = top;
      if (top + box.offsetHeight > wordboxes.scrollTop + wordboxes.clientHeight) {
        wordboxes.scrollTop = top + box.offsetHeight - wordboxes.clientHeight;
      }
    }
  }

  function updateWordButtons() {
    const index = player.WordIndex;
    nextword.disabled = player.Recording || index >= player.wordStarts.length - 1;
    showWord(player.Playing || player.CurrentTime > 0 ? index : -1);
  }

  function updateTransport() {
    const playing = player.Playing;
    const disabled = player.Recording || !player.TotalTime;
    playpause.disabled = prevword.disabled = disabled;
    updateWordButtons();
    playpause.classList.toggle('playing', playing);
    playpause.title = playing ? 'Pause' : 'Play';
    playpause.setAttribute('aria-label', playpause.title);
  }

  function restart() {
    lastTap = null;
    player.CurrentTime = 0;
  }

  prevword.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    held = false;
    holdTimer = setTimeout(() => {
      held = true;
      restart();
    }, 550);
  });
  for (const event of ['pointerup', 'pointercancel', 'pointerleave']) {
    prevword.addEventListener(event, () => clearTimeout(holdTimer));
  }
  prevword.addEventListener('contextmenu', e => e.preventDefault());
  prevword.addEventListener('click', () => {
    if (held) {
      held = false;
      return;
    }
    const now = performance.now();
    if (lastTap !== null && now - lastTap < 350) {
      restart();
    } else {
      lastTap = now;
      player.seekWord(-1);
    }
  });
  nextword.addEventListener('click', () => {
    lastTap = null;
    player.seekWord(1);
  });
  playpause.addEventListener('click', togglePlayback);
  playpause.addEventListener('contextmenu', e => {
    e.preventDefault();
    cwplayer.AutoPlay = !cwplayer.AutoPlay;
  });
  cwplayer.addEventListener('indexchanged', updateWordButtons);
  cwplayer.addEventListener('ended', () => showWord(player.wordStarts.length));
  // Resume updates the audio clock just after dispatching play.
  cwplayer.addEventListener('play', () => queueMicrotask(updateTransport));
  cwplayer.addEventListener('pause', updateTransport);
  cwplayer.addEventListener('stop', updateTransport);
  cwplayer.addEventListener('parameterchanged', name => {
    if (name === 'Text' || player.Playing || player.Paused) updateTransport();
  });
  updateTransport();
}

window.addEventListener("load", async () => {
  // https://stackoverflow.com/a/25325330
  getElements('*[id]').forEach(e => {
    window[e.id] = e;
  });
  window.modelinks = getElements("button[name='modes']");
  themeToggle.setAttribute('aria-checked', String(initialDark));
  themeToggle.addEventListener('click', () => {
    const dark = !document.documentElement.classList.contains('dark');
    setDarkMode(dark);
    themeToggle.setAttribute('aria-checked', String(dark));
    try { localStorage.setItem('cw-theme', dark ? 'dark' : 'light'); } catch {}
  });
  initTransport();
  // Keep the player's bindings and move its settings into the header dialog.
  audioFields.append(cwplayer.configzone.firstElementChild);
  initMorseTest();
  openSettings.addEventListener('click', () => {
    audioSettings.showModal();
    audioSettings.querySelector('.popup-cnt').scrollTop = 0;
  });
  closeSettings.addEventListener('click', () => audioSettings.close());
  setMinMax();
  let grplen_options = '';
  for (let i=1; i<=MAX_GROUP_LEN; i++) {
    grplen_options += `<option value="${i}">${i}</option>`;
  }
  grplen.innerHTML += grplen_options;
  loadParams();
  sellesson.value = cw_options.lesson;
  selwpm.value = cw_options.wpm;
  seleffwpm.value = cw_options.eff;
  grplen.value = cw_options.grouplen;
  groupsnb.value = cw_options.groupsnb;
  selews.value = cw_options.ews;
  cwplayer.addEventListener('play', () => {
    // on ne focus le texte que si on vient de démarrer la lecture, qu'on est en mode normal et qu'on est pas en train d'écouter un résultat
    if (cw_options.simple_mode && !cw_options.typeAnswers) replay.textContent = 'Replay character';
    if (!cw_options.simple_mode && !getElements('a[name="listen"].active').length && cwplayer.CurrentTime < 0.5) {
      if (!window.mobile && cw_options.typeAnswers) cwtext.focus();
      if (window.mobile) practice.scrollIntoView({block: 'nearest'});
    }
    lastplaystart = new Date().getTime()/1000 + (cwplayer.CurrentTime<cwplayer.PreDelay ? cwplayer.PreDelay-cwplayer.CurrentTime : 0);
  });
  let stopsessiontime = () => {
    let timeplayed = new Date().getTime()/1000 - lastplaystart;
    if (timeplayed<0 || lastplaystart<=0) return;
    lastplaystart = 0;
    getSession().time += timeplayed;
    updateStatus();
    saveSession();
  };
  cwplayer.addEventListener('pause', stopsessiontime);
  cwplayer.addEventListener('stop', stopsessiontime);
  cwplayer.addEventListener('parameterchanged', (arg) => {
    if (arg == 'AutoPlay') {
      playpause.classList.toggle('autoplay', cwplayer.AutoPlay);
      message(`Autoplay ${cwplayer.AutoPlay?'':'de'}activated!`);
    } else if (arg == 'Tone') {
      cw_options.tone = cwplayer.Tone;
      saveParams();
    } else if (arg == 'Volume') {
      cw_options.volume = cwplayer.Volume;
      deferredSaveParam();
    } else if (arg == 'KeyingQuality') {
      cw_options.keyqual = cwplayer.KeyingQuality;
      saveParams();
    } else if (arg == 'QRN') {
      cw_options.qrn = cwplayer.QRN;
      deferredSaveParam();
    } else if (arg == 'QSB') {
      cw_options.qsb = cwplayer.QSB;
      deferredSaveParam();
    } else if (arg == 'QRM') {
      cw_options.qrm = cwplayer.QRM;
      deferredSaveParam();
    } else if (arg == 'WPM') {
      selwpm.value = cw_options.wpm = cwplayer.WPM;
      saveParams();
    } else if (arg == 'EffWPM') {
      seleffwpm.value = cw_options.eff = cwplayer.EffWPM;
      saveParams();
    } else if (arg == 'EWS') {
      selews.value = cw_options.ews = cwplayer.EWS;
      saveParams();
    } else if (arg == 'HPFix') {
      cw_options.headphone_fix = cwplayer.HPFix;
      saveParams();
    } else if (arg == 'Text') {
      newexercice = true;
    }
  });
  initSteppers();
  window.mobile = isTouchDevice();
  replay.addEventListener('click', () => {
    if (cwchecking || window.isLoading) return;
    if (!cw_options.typeAnswers) {
      cwplayer.stop();
      cwplayer.play();
      return;
    }
    iptfree.value = ' ';
    verifyCW();
  });
  typeAnswers.addEventListener('change', () => {
    cw_options.typeAnswers = typeAnswers.checked;
    // A replay from the results table may have replaced the exercise with one group.
    const replaying = zonerestext.querySelector('a.active');
    if (!typeAnswers.checked && replaying) {
      cwplayer.stop();
      replaying.classList.remove('active');
      cwplayer.PreDelay = 2;
      cwplayer.Text = exerciseText;
    }
    updateAnswerMode();
    saveParams();
  });
  revealText.addEventListener('click', () => setTextVisible(sentText.hidden));
  nextSet.addEventListener('click', async () => {
    if (window.isLoading) return;
    await updateValues();
    if (cwplayer.Text && !cwplayer.AutoPlay) cwplayer.play();
  });
  let kochLesson;
  modelinks.forEach(button => {
    button.addEventListener('click', () => {
      const simple = button.dataset.mode === 'simple';
      if (simple === cw_options.simple_mode) return;
      if (simple) kochLesson = sellesson.value;
      else if (kochLesson) sellesson.value = kochLesson;
      cw_options.simple_mode = simple;
      updateValues();
    });
  });
  updateValues();
  customsetclosebtn.addEventListener("click", displayCustomSet);
  selfdl.addEventListener('click', e => {
    e.preventDefault();
    audioSettings.close();
    selfDownload();
  });
  selfdl.hidden = !window.location.protocol.startsWith('http');
  for (const dialog of [cscustom, audioSettings]) {
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
        if (dialog === cscustom) displayCustomSet(false);
        else dialog.close();
      }
    });
  }
  cscustom.addEventListener('cancel', () => displayCustomSet(false));
  sessionstatus.addEventListener('click', () => {
    if (!window.mobile) console.log('sessions', sessions);
    alert(sessionstatus.title);
  });
  document.body.addEventListener("keydown",  onkeydown);
  document.body.addEventListener("keyup", onkeyup);
  sellesson.addEventListener("change", updateValues);
  grplen.addEventListener("change", updateValues);
  groupsnb.addEventListener("change", () => {
    groupsnb.value = Math.min(250, Math.max(1, parseInt(groupsnb.value, 10) || 1));
    updateValues();
  });
  selwpm.addEventListener("change", () => {
    if (!cwplayer) return;
    cwplayer.WPM = selwpm.value;
    selwpm.value = cwplayer.WPM;
    seleffwpm.value = cwplayer.EffWPM;
  });
  seleffwpm.addEventListener("change", () => {
    if (!cwplayer) return;
    cwplayer.EffWPM = seleffwpm.value;
    seleffwpm.value = cwplayer.EffWPM;
    selwpm.value = cwplayer.WPM;
  });
  selews.addEventListener("change",  () => {
    if (!cwplayer) return;
    cwplayer.EWS = selews.value;
    selews.value = cwplayer.EWS;
  });
  cwsbm.addEventListener("click", verifyCW);
  retrybtn.addEventListener("click", updateValues);
  prevlesson.addEventListener("click", () => {
    sellesson.selectedIndex--;
    updateValues();
  });
  nxtlesson.addEventListener("click", () => {
    sellesson.selectedIndex++;
    updateValues();
  });
  cfgcustom.addEventListener("click", displayCustomSet);
  chkwrand.addEventListener("change", (e) => {
    cw_options.wrand = chkwrand.checked;
    updateValues();
  });
  // Software keyboards may send input without a corresponding keyup.
  iptfree.addEventListener('beforeinput', e => {
    if (cwchecking) e.preventDefault();
  });
  iptfree.addEventListener('input', e => {
    if (!e.isComposing && iptfree.value) verifyCW();
  });
  zoneresultfree.addEventListener('dblclick', (e) => {
    cw_options.displaystatistics=!cw_options.displaystatistics;
    zoneresultfree.title = 'Statistics';
    if (cw_options.displaystatistics) {
      zoneresultfree.title += ' & recents/mistaken symbols probability to occur';
    }
    if (zoneresultfree.firstElementChild) {
      zoneresultfree.firstElementChild.style.display = cw_options.displaystatistics?'block':'none';
    }
  });
  if (window.localStorage) {
    try {
      let tmpsessions = JSON.parse(localStorage.getItem("sessions"));
      if (tmpsessions && typeof tmpsessions === 'object') {
        sessions = tmpsessions;
      }
    } catch(err){}
  }
  getSession(); // force l'éventuelle création de la session du jour
  updateStatus();
});
window.addEventListener("error", (e) => {
  let err = e;
  let msg = 'unknow error';
  if (e instanceof ErrorEvent) {
    err = `${e.message}`;
    msg = err;
    err += `\n - source: ${e.filename}`;
    err += `\n - lineno: ${e.lineno}`;
    err += `\n - colno: ${e.lineno}`;
    err += `\n - error: ${e.error}`;
  }
  message(msg, 'error');
  console.error(err)
  return false;
});
function onkeydown(e) {
  if (!cwplayer || audioSettings.open) return;
  e = e || window.event;
  let keyCode = e.charCode || e.keyCode || e.which,
      keycodes = {control: 17, escape: 27, enter: 13, space: 32, scrollend: 35, scrolltop: 36, left: 37, up: 38, right: 39, down: 40 },
      keynames = {'ControlLeft': keycodes.control, 'ControlRight': keycodes.control,
      'Escape': keycodes.escape, 'Enter': keycodes.enter, 'Esc': keycodes.escape, 'Space' : keycodes.space,
      'End' : keycodes.scrollend, 'Home' : keycodes.scrolltop,
      'ArrowLeft' : keycodes.left, 'ArrowUp' : keycodes.up, 'ArrowRight' : keycodes.right, 'ArrowDown' : keycodes.down };
  // on pause via ctrl-space si on est en train de saisir sinon directement space
  let isPlayKeybCtrlOk = e.ctrlKey || !['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'SUMMARY', 'MORSE-PLAYER'].includes(document.activeElement.tagName);
  keyCode = keyCode || keynames[e.code];
  if (keyCode == keycodes.escape) {
    displayCustomSet(false);
    e.preventDefault();
  } else if (e.ctrlKey && keyCode === 82) { // 82 == R
    e.preventDefault();
    updateValues();
  } else if (e.ctrlKey && keyCode === keycodes.enter) {
    e.preventDefault();
    if (cw_options.typeAnswers) verifyCW();
    else revealText.click();
  } else if (keyCode !== keycodes.control && !cw_options.simple_mode && isPlayKeybCtrlOk) {
    let playControls = {
      [keycodes.space] : 'playpause', 
      [keycodes.scrolltop] : 'backtostart', 
      [keycodes.scrollend] : 'fwdtoend', 
      [keycodes.left] : 'indexdec', 
      [keycodes.right] : 'indexinc'
    };
    Object.keys(playControls).forEach(k => {
      if (keyCode == k) {
        /*if (keyCode == keycodes.space || cwplayer.Playing || document.activeElement !== cwtext)*/ keystates[playControls[k]].pressed = true;
        if (/*cwplayer.Playing && */document.activeElement === cwtext) e.preventDefault();
      }
    });
  }
}
function onkeyup(e) {
  if (!cwplayer) return;
  if (cw_options.simple_mode) {
    Object.keys(keystates).forEach(k => keystates[k].pressed = false);
    return;
  }
  Object.keys(keystates).forEach(k => {
    let key = keystates[k];
    if (!key.pressed) return;
    switch(k) {
      case 'playpause':
        togglePlayback();
        break;
      case 'backtostart':
        cwplayer.CurrentTime = 0;
        break;
      case 'fwdtoend':
        cwplayer.Index = cwplayer.TextArray.length-1;
        break;
      case 'indexdec':
        cwplayer.Player.seekWord(-1);
        break;
      case 'indexinc':
        cwplayer.Player.seekWord(1);
        break;
    }
    key.pressed = false;
  });
}
async function updateValues() {
  if (!cwplayer) return;
  if (cwplayer.Playing || cwplayer.Paused) cwplayer.stop();
  getElements('#sellesson>option').forEach(o => {
    if (o.value < LSN_PROSIGNS) return;
    o.disabled = cw_options.simple_mode;
    o.title=cw_options.simple_mode?'disabled in simple mode':'';
  });
  if (cw_options.simple_mode && sellesson.value > LSN_CUSTOM) {
    sellesson.value = LSN_LETTERS;
  }
  // A prosign-only custom set cannot supply a single-character answer.
  if (cw_options.simple_mode && sellesson.value == LSN_CUSTOM &&
      ![...cw_options.customset].some(c => decodeProsigns(c).length === 1)) {
    message('Choose at least one single character for Simple mode.');
    sellesson.value = LSN_LETTERS;
  }
  cwplayer.PreDelay = cw_options.simple_mode ? 0.05 : 2;
  iptfree.value = cwtext.value = '';
  replay.textContent = 'Play character';
  cw_options.lesson = Number(sellesson.value) || LSN_LETTERS;
  cwplayer.WPM = cw_options.wpm = parseInt(selwpm.value, 10);
  cwplayer.EffWPM = cw_options.eff = parseInt(seleffwpm.value, 10);
  cw_options.grouplen = parseInt(grplen.value, 10);
  cw_options.groupsnb = parseInt(groupsnb.value, 10);
  cwplayer.EWS = cw_options.ews = parseFloat(selews.value);
  cwplayer.Tone = cw_options.tone;
  cwplayer.Volume = cw_options.volume;
  cwplayer.KeyingQuality = cw_options.keyqual;
  cwplayer.QRN = cw_options.qrn;
  cwplayer.QSB = cw_options.qsb;
  cwplayer.QRM = cw_options.qrm;
  cwplayer.HPFix = cw_options.headphone_fix;
  // on remet à jour les contrôles si'il y'a eu des bornages
  sellesson.value = cw_options.lesson;
  selwpm.value = cw_options.wpm = cwplayer.WPM;
  seleffwpm.value = cw_options.eff = cwplayer.EffWPM;
  selews.value = cw_options.ews = cwplayer.EWS;
  cw_options.tone = cwplayer.Tone;
  cw_options.volume = cwplayer.Volume;
  cw_options.keyqual = cwplayer.KeyingQuality;
  cw_options.qrn = cwplayer.QRN;
  cw_options.qsb = cwplayer.QSB;
  cw_options.qrm = cwplayer.QRM;
  chkwrand.checked = cw_options.wrand;
  if (cw_options.wrand && cw_options.simple_mode) reinitPMF();
  const lastLesson = cw_options.simple_mode ? LSN_CUSTOM : LSN_FREE_TEXT;
  nxtlesson.disabled = cw_options.lesson >= lastLesson;
  prevlesson.disabled = cw_options.lesson <= LSN_LETTERS;
  practiceoptions.hidden = cw_options.simple_mode;
  chkwrandwrapper.hidden = !cw_options.simple_mode;
  effspeed.hidden = cw_options.simple_mode;
  cwplayer.configfields.EffWPM.closest('.audio-row').hidden = cw_options.simple_mode;
  cwplayer.configfields.EWS.closest('.audio-row').hidden = cw_options.simple_mode;
  zonerestext.replaceChildren();
  updateAnswerMode();
  zonefree.style.display = cw_options.simple_mode?'block':'none';
  zonekoch.hidden = cw_options.simple_mode;
  wordboxes.setAttribute('aria-hidden', cw_options.lesson === LSN_SIMPLE_PHRASES || cw_options.lesson === LSN_FREE_TEXT);
  zonewords.hidden = cw_options.lesson === LSN_FREE_TEXT;
  lessonheading.textContent = cw_options.simple_mode ? 'Lesson' : 'Lesson & practice';
  lessonsummary.textContent = sellesson.selectedOptions[0].text;
  groupsummary.textContent = '';
  if (!cw_options.simple_mode && !zonewords.hidden) {
    groupsummary.textContent = `${groupsnb.value} group${groupsnb.value === '1' ? '' : 's'}`;
    if (sellesson.value < LSN_PROSIGNS) groupsummary.textContent += ' × ' + grplen.selectedOptions[0].text;
  }
  zonetrainer.classList[sellesson.value == LSN_CUSTOM ? 'add':'remove']('lessoncustom');
  grplen.disabled = sellesson.value >= LSN_PROSIGNS;
  grplen.title = grplen.disabled ? 'disabled in this mode' : '';
  grplen.labels[0].title = grplen.title;
  cwsbm.disabled = false;
  updateSteppers();
  simplemode_starttime = 0;
  const mode = cw_options.simple_mode ? 'simple' : 'koch';
  modelinks.forEach(button => {
    const active = button.dataset.mode === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active);
  });
  if (cw_options.typeAnswers && !window.mobile && !cscustom.open && !lessonoptions.contains(document.activeElement)) {
    (cw_options.simple_mode ? iptfree : cwtext).focus();
  }
  saveParams();

  await generateText();
  zoneresultfree.innerHTML = window.mobile ? '' : 'Press space to hear the character';
  window.freeerr = 0;
  window.freetotal = 1;
  window.freefirsttry = true;
}
