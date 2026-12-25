'use strict';

// Works out formulas for the practice sheets. The text is parsed, never run as code.
const formula = (() => {
  const token = /\s*(?:(\d+(?:\.\d+)?|\.\d+)|"((?:[^"]|"")*)"|(\$?[A-Za-z]{1,2}\$?\d{1,3})(?![\w(])|([A-Za-z][A-Za-z.]*)|(<=|>=|<>|[-+*/^&=<>(),:;%]))/y;
  const fail = message => { throw new Error(message); };

  function number(value) {
    if (Array.isArray(value)) return value.length === 1 ? number(value[0]) : fail('A group of cells such as B2:B4 needs a function around it, such as SUM.');
    if (value === '') return 0;
    const result = Number(value);
    return Number.isFinite(result) ? result : fail(`“${value}” is text, so the sheet cannot calculate with it.`);
  }
  const numbers = args => args.flatMap(arg => Array.isArray(arg) ? arg.filter(v => typeof v === 'number') : number(arg));
  const truth = value => typeof value === 'string' && value ? fail(`“${value}” is not a yes-or-no test.`) : Boolean(number(value));
  const each = (a, b, run) => {
    if (!Array.isArray(a) && !Array.isArray(b)) return run(a, b);
    const size = Math.max(Array.isArray(a) ? a.length : 1, Array.isArray(b) ? b.length : 1);
    const at = (value, i) => !Array.isArray(value) ? value : value.length === 1 ? value[0] : value[i];
    if ([a, b].some(v => Array.isArray(v) && v.length !== 1 && v.length !== size)) fail('The two groups of cells have different sizes.');
    return Array.from({ length: size }, (_, i) => run(at(a, i), at(b, i)));
  };
  function compare(a, b) {
    if (a === '' && typeof b === 'number') a = 0;
    if (b === '' && typeof a === 'number') b = 0;
    if (typeof a !== typeof b) return typeof a === 'number' || typeof b === 'boolean' ? -1 : 1;
    if (typeof a === 'string') [a, b] = [a.toLowerCase(), b.toLowerCase()];
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const maths = {
    '+': (a, b) => number(a) + number(b),
    '-': (a, b) => number(a) - number(b),
    '*': (a, b) => number(a) * number(b),
    '/': (a, b) => number(b) === 0 ? fail('This divides by zero.') : number(a) / number(b),
    '^': (a, b) => number(a) ** number(b),
    '&': (a, b) => String(a) + String(b),
    '=': (a, b) => compare(a, b) === 0,
    '<>': (a, b) => compare(a, b) !== 0,
    '<': (a, b) => compare(a, b) < 0,
    '>': (a, b) => compare(a, b) > 0,
    '<=': (a, b) => compare(a, b) <= 0,
    '>=': (a, b) => compare(a, b) >= 0
  };
  const total = values => values.reduce((sum, v) => sum + v, 0);
  const functions = {
    SUM: args => total(numbers(args)),
    AVERAGE: args => numbers(args).length ? total(numbers(args)) / numbers(args).length : fail('There is nothing to average.'),
    MIN: args => Math.min(...numbers(args)),
    MAX: args => Math.max(...numbers(args)),
    COUNT: args => numbers(args).length,
    ROUND: ([value, places = 0]) => Number(number(value).toFixed(Math.max(0, number(places)))),
    ABS: ([value]) => Math.abs(number(value)),
    IF: ([test, yes = true, no = false]) => truth(test) ? yes : no,
    AND: args => args.flat().every(truth),
    OR: args => args.flat().some(truth),
    NOT: ([value]) => !truth(value),
    SUMPRODUCT: args => total(numbers([args.reduce((a, b) => each(a, b, maths['*']))])),
    ARRAYFORMULA: ([value]) => value
  };
  const levels = [['=', '<>', '<', '>', '<=', '>='], ['&'], ['+', '-'], ['*', '/'], ['^']];

  function read(text) {
    const source = text.replace(/[“”„]/g, '"').replace(/[−–]/g, '-').replace(/×/g, '*').trim();
    if (source[0] !== '=') fail('Start the formula with =');
    const parts = [];
    token.lastIndex = 1;
    while (source.slice(token.lastIndex).trim()) {
      const at = token.lastIndex;
      const found = token.exec(source);
      if (!found) fail(`The sheet cannot read this part: ${source.slice(at).trim().slice(0, 12)}`);
      const [, digits, words, cell, name, sign] = found;
      parts.push(digits !== undefined ? { value: Number(digits) } : words !== undefined ? { value: words.replaceAll('""', '"') }
        : cell ? { cell: cell.replaceAll('$', '').toUpperCase() } : name ? { name: name.toUpperCase() } : { sign });
    }
    return parts.length ? parts : fail('Add something after =');
  }

  function evaluate(text, cells, own) {
    const parts = read(text);
    let at = 0;
    const sign = () => parts[at]?.sign;
    const need = mark => sign() === mark ? at++ : fail(mark === ')' ? 'A closing bracket is missing.' : `The sheet expected ${mark} here.`);
    const lookup = name => name === own ? fail(`This formula includes its own cell, ${own}.`) : cells[name] ?? '';
    function range(from, to) {
      const [[c1, r1], [c2, r2]] = [from, to].map(name => [name.replace(/\d/g, ''), Number(name.replace(/\D/g, ''))]);
      if (c1.length > 1 || c2.length > 1 || c1 > c2 || r1 > r2) fail(`The sheet cannot read ${from}:${to}.`);
      const list = [];
      for (let r = r1; r <= r2; r++) {
        for (let c = c1.charCodeAt(0); c <= c2.charCodeAt(0); c++) list.push(lookup(String.fromCharCode(c) + r));
      }
      return list;
    }
    function single() {
      const part = parts[at++] || fail('The formula stops too early.');
      let value;
      if ('value' in part) value = part.value;
      else if (part.cell) {
        if (sign() === ':') {
          at++;
          value = range(part.cell, parts[at++]?.cell || fail('A cell name is missing after the colon.'));
        } else value = lookup(part.cell);
      } else if (part.name) {
        if (['TRUE', 'FALSE'].includes(part.name) && sign() !== '(') value = part.name === 'TRUE';
        else {
          if (!functions[part.name]) fail(`This practice sheet does not know ${part.name}.`);
          need('(');
          const args = [];
          while (sign() !== ')') {
            args.push([',', ';'].includes(sign()) ? '' : level(0));
            if (sign() === ')') break;
            if (![',', ';'].includes(sign())) fail('A comma or closing bracket is missing.');
            at++;
            if (sign() === ')') args.push('');
          }
          need(')');
          value = functions[part.name](args);
        }
      } else if (part.sign === '(') {
        value = level(0);
        need(')');
      } else if (part.sign === '-') value = each(single(), -1, maths['*']);
      else if (part.sign === '+') value = single();
      else fail(`The sheet did not expect ${part.sign} here.`);
      while (sign() === '%') { at++; value = number(value) / 100; }
      return value;
    }
    function level(n) {
      if (n === levels.length) return single();
      let left = level(n + 1);
      while (levels[n].includes(sign())) {
        const run = maths[parts[at++].sign];
        left = each(left, level(n + 1), run);
      }
      return left;
    }
    const result = level(0);
    if (at < parts.length) fail('Something is left over at the end of the formula.');
    if (Array.isArray(result)) return result.length === 1 ? result[0] : fail('This gives several results. One cell needs one, so try SUM.');
    return result;
  }

  // Finds the first complete formula inside a reply, so it can be copied without the words around it.
  function find(text) {
    for (const [line] of text.matchAll(/=\s*[A-Za-z(][^\n]*/g)) {
      const words = line.split(' ');
      while (words.length) {
        const candidate = words.join(' ').replace(/[.,;`]+$/, '');
        try { evaluate(candidate, {}, ''); return candidate; }
        catch { words.pop(); }
      }
    }
    return '';
  }
  return { evaluate, find };
})();
