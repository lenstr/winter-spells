import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { houses, type House } from "../src/houses";

// Render the calls only when recording new lines on macOS. The shipped
// game uses its own four clips, even on a phone without a Russian voice.
const lines: Record<House["id"], string> = {
  wing: "Златокрыл!",
  grove: "Лунолесье!",
  star: "Звездочёт!",
  tide: "Море-глас!",
};

async function run(command: string[]) {
  const process = Bun.spawn(command, { stdout: "ignore", stderr: "inherit" });
  if ((await process.exited) !== 0) {
    throw new Error("Не удалось записать голос шляпы · " + command[0]);
  }
}
const directory = await mkdtemp(join(tmpdir(), "hat-"));
try {
  await mkdir("assets/voices", { recursive: true });
  for (const { id } of houses) {
    const source = join(directory, id + ".aiff");
    await run(["say", "-v", "Milena", "-r", "136", "-o", source, lines[id]]);
    await run([
      "ffmpeg",
      "-v",
      "error",
      "-y",
      "-i",
      source,
      "-af",
      [
        "aresample=44100",
        "asetrate=37300",
        "aresample=44100",
        "highpass=f=105",
        "equalizer=f=2700:t=q:w=1:g=3",
        "chorus=0.76:0.93:29:0.19:0.62:1.75",
        "aecho=0.81:0.85:53|141|284:0.25|0.15|0.07",
        "loudnorm=I=-16:TP=-2.2:LRA=8",
        "aresample=44100",
      ].join(","),
      "-map_metadata",
      "-1",
      "-ac",
      "1",
      "-b:a",
      "128k",
      "assets/voices/" + id + ".mp3",
    ]);
  }
} finally {
  await rm(directory, { force: true, recursive: true });
}
