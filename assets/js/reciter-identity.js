/* Shared reciter-name identity. Loaded before reciters-data.js.
   Keep behavior covered by scripts/test-reciters.mjs. */
(function (root) {
  function reciterTokens(name) {
    var text = String(name || '')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/مع الأطفال|مع اطفال/g, ' ')
      .normalize('NFKD')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ـ/g, '')
      .replace(/[^\u0600-\u06FF\s]/g, ' ')
      .replace(/عبد(?=ال)/g, 'عبد ')
      .replace(/ابو(?=ال)/g, 'ابو ')
      .replace(/ابوبكر/g, 'ابو بكر')
      .replace(/ابوعبد/g, 'ابو عبد')
      .replace(/بوخاطر/g, 'بو خاطر')
      .replace(/\s+/g, ' ')
      .trim();
    var raw = text ? text.split(' ') : [];
    var tokens = [];
    raw.forEach(function (token) {
      if (!token || token === 'بن' || token === 'ابن') return;
      var word = token;
      if (word.indexOf('ال') === 0 && word.length >= 5) word = word.slice(2);
      if (word.length >= 3 && word.slice(-2) === 'وا') word = word.slice(0, -1) + 'ي';
      if (word && word !== 'بن' && word !== 'ابن' && word !== 'شيخ' && word !== 'دكتور') tokens.push(word);
    });
    return tokens;
  }

  function sameReciter(a, b) {
    var left = reciterTokens(a);
    var right = reciterTokens(b);
    if (left.length < 2 || right.length < 2) return false;
    if (left.join('\0') === right.join('\0')) return true;
    var shorter = left.length <= right.length ? left : right;
    var longer = left.length <= right.length ? right : left;
    if (longer.length - shorter.length > 4) return false;
    var longerSet = {};
    longer.forEach(function (token) { longerSet[token] = 1; });
    var subset = shorter.every(function (token) { return longerSet[token]; });
    var sameLast = shorter[shorter.length - 1] === longer[longer.length - 1];
    if (subset && sameLast) return true;
    var prefix = shorter.every(function (token, index) { return longer[index] === token; });
    return prefix && shorter.length >= 2;
  }

  root.reciterTokens = reciterTokens;
  root.sameReciter = sameReciter;
})(typeof window !== 'undefined' ? window : globalThis);
