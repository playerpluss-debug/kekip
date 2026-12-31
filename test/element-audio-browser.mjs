// Run from an HTTP origin serving public/ and test/ on the same host.
// A button click must precede this test in browsers with autoplay restrictions.
export async function verifyAudio() {
  const { setup, harbor } = await import("../public/element/v5/harbor.mjs");
  const { bank, urlFor, tracks } =
    await import("../public/element/v5/soundings.mjs");
  const { world, tick } = await import("../public/element/v5/world.mjs");
  const { story } = await import("../public/element/v5/story.mjs");
  const { pilot } = await import("./tide-pilot.mjs");
  const audio = setup(),
    controller = new AbortController();
  document.dispatchEvent(new Event("pointerdown"));
  const run = harbor(null, controller.signal);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ctx = new AudioContext();
  for (const url of [
    ...new Set(
      tracks.map(
        (n) =>
          new URL("../public/element/v5/score/" + n + ".mp3", import.meta.url),
      ),
    ),
    ...Object.keys(bank).map(urlFor),
  ]) {
    const data = await ctx.decodeAudioData(
      await (await fetch(url)).arrayBuffer(),
    );
    if (!data.getChannelData(0).some((x) => Math.abs(x) > 0.001))
      throw Error("Silent " + url);
  }
  await ctx.close();
  await wait(500);
  if (audio.count() !== 2) throw Error("Missing ambience");
  const s = story(world(), 4);
  s.singleChapter = true;
  for (let i = 0; i < 8000 && !s.tale.finished; i++) {
    tick(s, [pilot(s, 0), pilot(s, 1)]);
    if (i % 5 === 0 || s.tale.finished) run(s.tale, s.players);
    if (i % 240 === 0) await wait(30);
  }
  await wait(1500);
  if (!s.tale.finished || audio.count() || document.body.dataset.cue !== "17")
    throw Error("Victory left ambience running");
  controller.abort();
  if (audio.count()) throw Error("Lobby leak");
  return { ticks: s.t, clips: Object.keys(bank).length, loops: audio.count() };
}
