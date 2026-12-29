declare global {
  interface Window {
    mixOutput?: AnalyserNode;
  }
}

// Read the exact signal sent by Godot to the browser. The meter isn't
// connected back to the speakers and doesn't change any gain or routing.
export function attachMeter() {
  const send = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (
    destination: AudioNode | AudioParam,
    output?: number,
    input?: number,
  ) {
    if (destination instanceof AudioDestinationNode) {
      const analyser = window.mixOutput ?? this.context.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0;
      Reflect.apply(send, this, [analyser]);
      window.mixOutput = analyser;
    }
    return Reflect.apply(send, this, Array.from(arguments));
  } as typeof send;
}
