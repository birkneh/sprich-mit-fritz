ObjC.import('Foundation');
function read(p) { return $.NSString.stringWithContentsOfFileEncodingError(p, $.NSUTF8StringEncoding, null).js; }
function run(argv) {
  const root = argv[0];
  const files = ['base', 'a0', 'a1', 'a2', 'b1', 'b2', 'c1'].map(f => read(`${root}/js/course/${f}.js`)).join('\n');
  const COURSE = eval(files + '\n;COURSE');
  const out = [];
  COURSE.forEach(L => L.units.forEach(u => {
    u.words.forEach(w => out.push(w.de));
    u.phrases.forEach(p => out.push(p.de));
    u.questions.forEach(q => { out.push(q.de); out.push(q.model); });
    u.dialogue.turns.forEach(t => { out.push(t.de); out.push(t.model); });
    out.push(u.dialogue.outro[0]);
  }));
  return JSON.stringify(out);
}
