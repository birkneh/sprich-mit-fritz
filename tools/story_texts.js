// Lists every German line of the stories with its level, for tools/make_story_audio.py.
const { STORIES, LINES } = require('../js/stories.js');
const out = [];
for (const s of STORIES) {
  out.push([s.title, s.level]);
  s.s.forEach(x => out.push([x.de, s.level]));
  s.q.forEach(q => out.push([q.de, s.level], [q.a, s.level]));
  s.neu.forEach(w => out.push([w.de, 'A0']));
  s.mc.forEach(q => out.push([q.de, s.level]));
  s.rf.forEach(q => out.push([q.de, s.level]));
  s.ask.forEach(q => out.push([q.de, s.level], [q.a, s.level]));
}
for (const v of Object.values(LINES)) (Array.isArray(v[0]) ? v : [v]).forEach(l => out.push([l[0], 'A0']));
console.log(JSON.stringify(out));
