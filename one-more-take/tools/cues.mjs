// export the subtitle cues the page computes (window.SRT) without a browser: re-run setup() in node
const P = new URL('..', import.meta.url).pathname;
const fs = await import('fs');
globalThis.document = undefined;
const film = await import(P + 'film.js');
film.setup(JSON.parse(fs.readFileSync(P + 'voices/dur.json')));
console.log(JSON.stringify(film.SRT.map(c => ({ t0: c.t0, t1: c.t1, text: c.text }))));
