import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const sounds = {
  wand: {
    duration: 1.55,
    prompt:
      "One quick airy swish of a magic wand, a soft warm rush of air immediately followed by delicate sparkling crystal dust that fades away. Intimate, bright and whimsical fantasy film foley, a single gentle spell. No speech, no music, no hard impact.",
  },
  bell: {
    duration: 3.2,
    prompt:
      "Single clear note on a medium bronze handbell, a felt mallet strikes once immediately, round mellow attack with a rich sustained resonant metallic decay into silence. One isolated real acoustic bell in a quiet room, not repeated. No other sounds.",
  },
  snow: {
    duration: 0.72,
    prompt:
      "Close natural foley, one soft single boot step pressing into fresh fluffy snow with a short velvety crunch. Single isolated footfall, starts immediately, quiet clean background, no wind.",
  },
  floor: {
    duration: 0.64,
    prompt:
      "One soft leather boot footstep on a polished old wood floor inside a room. Short low heel pat, quiet, natural, one isolated close foley sound. No creak, no voices.",
  },
  pages: {
    duration: 1.15,
    prompt:
      "One quick soft flutter of thick parchment pages followed by a padded heavy leather book gently snapping shut, crisp warm close-up foley. No music, no background.",
  },
  star: {
    duration: 1.8,
    prompt:
      "One delightful little star pickup sound. Soft bright glass wind chimes and harp harmonics cascading gently upward in a short shimmering flourish, with an airy trailing shimmer fading out. Acoustic fantasy game sound, subtle rounded attack, no electronic beeps, no voices.",
  },
  lift: {
    duration: 2.5,
    prompt:
      "Gentle rising magical levitation, warm ethereal harmonic swell with softly swirling air and a few luminous crystalline sparkles. Continuous smooth upward movement like a feather floating, delicate, no sharp sounds, no voice, no beats.",
  },
  seal: {
    duration: 3.25,
    prompt:
      "Short triumphant fairy tale quest completion flourish. A delicate rising glissando on a real harp resolves into a warm glowing major chord of chamber strings and a single celesta twinkle with soft hall decay. Tasteful cinematic orchestral stinger. No percussion, no singing.",
  },
  wind: {
    duration: 9,
    loop: true,
    prompt:
      "Subtle steady winter ambience, soft breeze through distant pine trees in a sheltered snow covered courtyard, hushed and tranquil, light natural rustling, very gentle airy movement, no howling, no music, no people, no animals, no footsteps.",
  },
  hearth: {
    duration: 8,
    loop: true,
    prompt:
      "Warm interior ambience, a cozy small fireplace crackling gently in the background of an ancient quiet library, distant soft pops of wood, quiet indoor space, no conversation, no footsteps, no music.",
  },
  fireworks: {
    duration: 4.7,
    prompt:
      "A small cluster of distant festive fireworks blooming high in a snowy sky, soft low poofs and delicate sparkling fizzles echoing across a valley. Muffled, distant, gentle and celebratory. No voices, no music, no bangs close to listener.",
  },
  theme: {
    duration: 48,
    prompt:
      "Original purely instrumental fantasy adventure game underscore, quiet winter twilight at a whimsical enchanted castle. Graceful slow lilting waltz in G major, 90 beats per minute. Start softly with a memorable delicate celesta motif, warm legato chamber strings and lightly plucked acoustic harp. Answer with a tender flute phrase, then return to the opening motif and resolve gently on G major. Intimate cinematic acoustic ensemble in a warm concert hall. Sparkling snowy wonder and gentle curiosity. Restrained soft dynamics, plenty of space for gameplay sound effects, no drums, no choir, no vocals, no synthesizers. Smooth natural ending suitable for a repeating background theme.",
  },
};
export type SoundName = keyof typeof sounds;
export const soundNames = Object.keys(sounds) as SoundName[];
type Sound = { duration: number; prompt: string; loop?: boolean };

async function generate(name: SoundName) {
  const sound: Sound = sounds[name];
  const path = join("assets/sound", name + ".mp3");
  if (existsSync(path)) {
    console.log("Пропуск", path);
    return;
  }
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) {
    throw new Error("Нет ELEVENLABS_API_KEY в окружении");
  }
  const score = name === "theme";
  const request = score
    ? {
        prompt: sound.prompt,
        music_length_ms: sound.duration * 1000,
        force_instrumental: true,
        model_id: "music_v1",
      }
    : {
        text: sound.prompt,
        duration_seconds: sound.duration,
        loop: sound.loop ?? false,
        prompt_influence: 0.42,
        model_id: "eleven_text_to_sound_v2",
      };
  const endpoint = score ? "music" : "sound-generation";
  const response = await fetch(
    "https://api.elevenlabs.io/v1/" + endpoint + "?output_format=mp3_44100_128",
    {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify(request),
      redirect: "error",
      signal: AbortSignal.timeout(150000),
    },
  );
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      detail?: { status?: string };
    };
    const code = body.detail?.status;
    const reason =
      typeof code === "string" && /^[a-z_]+$/.test(code) ? code : "unknown";
    throw new Error(`${name} — HTTP ${response.status} (${reason})`);
  }
  const data = await response.bytes();
  if (
    !response.headers.get("content-type")?.startsWith("audio/") ||
    data.length < 1024
  ) {
    throw new Error("Некорректный ответ для " + name);
  }
  await Bun.write(path, data);
  console.log(
    path,
    data.length,
    "bytes, credits",
    response.headers.get("character-cost") ?? "unknown",
  );
}

if (import.meta.main) {
  const names = process.argv.slice(2);
  if (!names.length || names.some((name) => !Object.hasOwn(sounds, name))) {
    throw new Error("Укажите нужные звуки из списка " + soundNames.join(", "));
  }
  await mkdir("assets/sound", { recursive: true });
  for (const name of names) {
    await generate(name as SoundName);
  }
}
