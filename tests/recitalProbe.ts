import { recital } from "../src/recital/recital";
import { Music } from "../src/music";
import { split, twoScreens } from "../src/duo";

// Isolate the performer's output, including its echoes, from the score.
// No speaker is opened. The test records the fundamental and note decay.
async function study(instrument: "organ" | "harp") {
  const recorder = new OfflineAudioContext(1, 44100 * 3, 44100);
  const music = new Music(recorder);
  music.setLevels({ effects: 100, score: 0, environment: 0 });
  await music.prepare();
  music.unlock();
  music.note(instrument, 0)?.();
  const buffer = await recorder.startRendering();
  const channel = buffer.getChannelData(0);
  const section = channel.subarray(400, 4400);
  const loudest = Math.max(...section);
  // The pipe overtones introduce extra zero-crossings. Compare spectral
  // energy in the playing range to find the strongest pitch instead.
  let peak = 0;
  let hz = 0;
  for (let frequency = 64; frequency < 560; frequency += 4) {
    let sine = 0;
    let cosine = 0;
    const step = (frequency * 2 * Math.PI) / buffer.sampleRate;
    for (let i = 0; i < section.length; i++) {
      sine += section[i] * Math.sin(step * i);
      cosine += section[i] * Math.cos(step * i);
    }
    const strength = Math.hypot(sine, cosine);
    if (strength > peak) {
      peak = strength;
      hz = frequency;
    }
  }
  return {
    loudest,
    hz,
    tail: Math.max(...channel.subarray(-512)),
  };
}

async function start() {
  const live = new Music();
  let silent = false;
  const concert = recital(
    live,
    () => {
      silent = !silent;
      live.mute(silent);
    },
    () => silent,
  );
  await live.prepare();
  if (!split) {
    const results = await Promise.all([study("harp"), study("organ")]);
    document.body.dataset.recordings = JSON.stringify(results);
  }
  for (const instrument of ["harp", "organ"] as const) {
    const button = document.createElement("button");
    button.textContent = instrument;
    button.onclick = () => {
      live.unlock();
      concert.open(instrument);
    };
    document.body.append(button);
  }
  window.addEventListener("keydown", concert.key);
}
if (!twoScreens()) {
  void start();
}
