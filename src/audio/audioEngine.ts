export interface EngineOptions {
  frequency: number;
  gain: number;
  preamp: number;
  bypass: boolean;
}

export function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

export class UniversalAudioEngine {
  private readonly context: AudioContext;
  private source: MediaStreamAudioSourceNode | null = null;
  private readonly preamp: GainNode;
  private readonly eq: BiquadFilterNode;
  private readonly output: GainNode;
  private bypassed = false;

  constructor() {
    this.context = new AudioContext();
    this.preamp = this.context.createGain();
    this.eq = this.context.createBiquadFilter();
    this.output = this.context.createGain();

    this.eq.type = "peaking";
    this.eq.frequency.value = 1000;
    this.eq.Q.value = 1;
    this.eq.gain.value = 0;
    this.preamp.gain.value = 1;
    this.output.gain.value = 1;
  }

  connectStream(stream: MediaStream): void {
    this.disconnect();
    this.source = this.context.createMediaStreamSource(stream);
    this.applyGraph();
  }

  setOptions(options: EngineOptions): void {
    const now = this.context.currentTime;
    const safeFrequency = clamp(options.frequency, 20, 20000);
    const safeGain = clamp(options.gain, -12, 12);
    const safePreamp = clamp(options.preamp, -12, 12);

    this.eq.frequency.setTargetAtTime(safeFrequency, now, 0.01);
    this.eq.gain.setTargetAtTime(safeGain, now, 0.01);
    this.preamp.gain.setTargetAtTime(dbToGain(safePreamp), now, 0.01);
    this.bypassed = options.bypass;
    this.applyGraph();
  }

  async resume(): Promise<void> {
    await this.context.resume();
  }

  disconnect(): void {
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
  }

  close(): Promise<void> {
    this.disconnect();
    return this.context.close();
  }

  private applyGraph(): void {
    if (!this.source) {
      return;
    }

    this.source.disconnect();
    this.preamp.disconnect();
    this.eq.disconnect();
    this.output.disconnect();

    if (this.bypassed) {
      this.source.connect(this.context.destination);
      return;
    }

    this.source.connect(this.preamp);
    this.preamp.connect(this.eq);
    this.eq.connect(this.output);
    this.output.connect(this.context.destination);
  }
}
