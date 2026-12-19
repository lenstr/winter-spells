import { houses, type House } from "../src/houses";

// Cut the four calls out of one continuous Russian performance. Keeping
// the dry take avoids introducing a different timbre on later rebuilds.
const cues: Record<House["id"], [number, number]> = {
  wing: [2.57, 3.8],
  grove: [3.8, 5.095],
  star: [5.18, 6.42],
  tide: [7.02, 8.28],
};
for (const { id } of houses) {
  const [start, end] = cues[id];
  const audio = [
    "atrim=start=" + start + ":end=" + end,
    "asetpts=PTS-STARTPTS",
    "asetrate=22600",
    "aresample=44100",
    "atempo=0.93",
    "highpass=f=82",
    "equalizer=f=238:t=q:w=1:g=1.6",
    "equalizer=f=4880:t=q:w=1:g=-2.3",
    "afade=t=in:st=0:d=0.04",
    "aecho=0.87:0.91:43|76|123|189|268|370:0.19|0.11|0.1|0.08|0.045|0.025",
    "loudnorm=I=-16:LRA=7:TP=-2.3",
    "aresample=44100",
  ];
  const process = Bun.spawn(
    [
      "ffmpeg",
      "-v",
      "error",
      "-y",
      "-i",
      "assets/voices/ceremony.flac",
      "-af",
      audio.join(","),
      "-map_metadata",
      "-1",
      "-ac",
      "1",
      "-b:a",
      "128k",
      "assets/voices/" + id + ".mp3",
    ],
    { stderr: "inherit" },
  );
  if ((await process.exited) !== 0) {
    throw new Error("Не удалось подготовить голос шляпы · " + id);
  }
}
