/*
 * Only for the copy inside Claude (tools/make_claude_page.py): there each story's recordings
 * come as one file, audio-packs/<story>.json, instead of one mp3 per line.
 */
{
  const have = {}, asked = {};
  window.FRITZ_CLIP = h => {
    const v = have[h]; if (!v) return null;
    if (!v.url) v.url = URL.createObjectURL(new Blob([Uint8Array.from(atob(v.b64), c => c.charCodeAt(0))], { type: 'audio/mpeg' }));
    return v.url;
  };
  const get = id => asked[id] = asked[id] || fetch(`audio-packs/${id}.json`).then(r => r.json()).then(o => { for (const k in o) have[k] = { b64: o[k] }; }).catch(() => { delete asked[id]; });
  window.FRITZ_LOAD = (...ids) => { window.FRITZ_READY = Promise.all([...ids.filter(id => STORIES.some(s => s.id === id)), 'lines'].map(get)); };
}
