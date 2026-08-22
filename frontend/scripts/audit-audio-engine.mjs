import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as alphaTab from "@coderline/alphatab";

const root = dirname(fileURLToPath(import.meta.url));
const soundFontPath = process.env.ALPHATAB_SOUNDFONT_PATH ||
  join(root, "..", "public", "soundfont", "FluidR3Mono_GM.sf3");
const scorePath = join(root, "..", "..", "backend", "assets", "demo", "aurora-de-cristal.full.musicxml");

function event() {
  const listeners = [];
  return {
    on(listener) {
      listeners.push(listener);
      return () => {
        const index = listeners.indexOf(listener);
        if (index >= 0) listeners.splice(index, 1);
      };
    },
    trigger(value) {
      listeners.forEach((listener) => listener(value));
    },
  };
}

const output = {
  sampleRate: 44100,
  ready: event(),
  samplesPlayed: event(),
  sampleRequest: event(),
  open() {},
  play() {},
  destroy() {},
  pause() {},
  addSamples() {},
  resetSamples() {},
  activate() {},
  async enumerateOutputDevices() { return []; },
  async setOutputDevice() {},
  async getOutputDevice() { return null; },
};

const synth = new alphaTab.synth.AlphaSynth(output, 750);
let loaded = false;
let failure = null;
synth.soundFontLoaded.on(() => { loaded = true; });
synth.soundFontLoadFailed.on((error) => { failure = error; });

const soundFont = new Uint8Array(readFileSync(soundFontPath));
synth.loadSoundFont(soundFont, false);
if (!loaded || failure) {
  throw failure || new Error("AlphaSynth did not accept the SoundFont.");
}

const settings = new alphaTab.Settings();
const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(
  new Uint8Array(readFileSync(scorePath)),
  settings,
);
const expectedPrograms = [73, 71, 40, 41, 42, 0];
if (score.tracks.length !== expectedPrograms.length) {
  throw new Error("Expected 6 alphaTab tracks, found " + score.tracks.length);
}
score.tracks.forEach((track, index) => {
  if (track.playbackInfo.program !== expectedPrograms[index]) {
    throw new Error(track.name + " imported as MIDI program " + track.playbackInfo.program);
  }
  if (track.staves[0]?.bars.length !== 16) {
    throw new Error(track.name + " imported with an invalid measure count.");
  }
});

console.table(score.tracks.map((track, index) => ({
  track: track.name,
  program: track.playbackInfo.program,
  staves: track.staves.length,
  measures: track.staves[0]?.bars.length ?? 0,
  expected: expectedPrograms[index],
})));
console.log("AlphaSynth loaded", soundFont.length, "SoundFont bytes and imported Aurora successfully.");
