import * as Tone from "tone";

let playerPiano: Tone.Sampler | null = null;
let enemyViolin: Tone.MonoSynth | null = null;
let metronome: Tone.MembraneSynth | null = null;
let bgmSynth: Tone.PolySynth | null = null;
let bgmLoop: Tone.Loop | null = null;
let isInitialized = false;

export const initAudio = async () => {
  if (isInitialized) return;
  await Tone.start();
  
  playerPiano = new Tone.Sampler({
    urls: {
      A0: "A0.mp3",
      C1: "C1.mp3",
      "D#1": "Ds1.mp3",
      "F#1": "Fs1.mp3",
      A1: "A1.mp3",
      C2: "C2.mp3",
      "D#2": "Ds2.mp3",
      "F#2": "Fs2.mp3",
      A2: "A2.mp3",
      C3: "C3.mp3",
      "D#3": "Ds3.mp3",
      "F#3": "Fs3.mp3",
      A3: "A3.mp3",
      C4: "C4.mp3",
      "D#4": "Ds4.mp3",
      "F#4": "Fs4.mp3",
      A4: "A4.mp3",
      C5: "C5.mp3",
      "D#5": "Ds5.mp3",
      "F#5": "Fs5.mp3",
      A5: "A5.mp3",
      C6: "C6.mp3",
      "D#6": "Ds6.mp3",
      "F#6": "Fs6.mp3",
      A6: "A6.mp3",
      C7: "C7.mp3",
      "D#7": "Ds7.mp3",
      "F#7": "Fs7.mp3",
      A7: "A7.mp3",
      C8: "C8.mp3"
    },
    release: 1.5,
    baseUrl: "https://tonejs.github.io/audio/salamander/"
  }).toDestination();
  playerPiano.volume.value = 5;

  const vibrato = new Tone.Vibrato(5, 0.2).toDestination();
  enemyViolin = new Tone.MonoSynth({
    oscillator: { type: "sawtooth" },
    envelope: { attack: 0.15, decay: 0.2, sustain: 0.8, release: 1.5 },
    filterEnvelope: { attack: 0.15, decay: 0.2, sustain: 0.8, release: 1.5, baseFrequency: 300, octaves: 4 }
  }).connect(vibrato);
  enemyViolin.volume.value = -3;
  
  metronome = new Tone.MembraneSynth({
    pitchDecay: 0.01,
    octaves: 1.5,
    envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.01 }
  }).toDestination();
  metronome.volume.value = -10;
  
  bgmSynth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "triangle" },
    envelope: { attack: 2.0, decay: 1.0, sustain: 0.8, release: 3.0 }
  }).toDestination();
  bgmSynth.volume.value = -20;
  
  await Tone.loaded();
  isInitialized = true;
};

export const playNote = (note: string, isEnemy: boolean = false, duration: string = "8n", time?: number) => {
  if (isEnemy && enemyViolin) {
    enemyViolin.triggerAttackRelease(note, duration, time || Tone.now());
  } else if (!isEnemy && playerPiano) {
    playerPiano.triggerAttackRelease(note, duration, time || Tone.now());
  }
};

export const playSequence = async (sequence: { note: string; timeOffset: number }[]): Promise<void> => {
  // Not heavily used anymore due to manual loop, but keeping for compatibility
  const now = Tone.now() + 0.5;
  sequence.forEach(({ note, timeOffset }) => {
    if (enemyViolin) enemyViolin.triggerAttackRelease(note, "8n", now + timeOffset);
  });
  const lastEvent = sequence[sequence.length - 1];
  const totalWaitTime = lastEvent ? lastEvent.timeOffset + 1.5 : 1.0;
  return new Promise((resolve) => {
    setTimeout(resolve, totalWaitTime * 1000);
  });
};

export const playCountIn = async (bpm: number = 120): Promise<void> => {
  if (!metronome) return;
  const beatDuration = 60 / bpm;
  const now = Tone.now() + 0.1;
  for (let i = 0; i < 4; i++) {
    const pitch = i === 0 ? "C6" : "C5"; 
    metronome.triggerAttackRelease(pitch, "32n", now + i * beatDuration);
  }
  return new Promise((resolve) => setTimeout(resolve, beatDuration * 4 * 1000));
};

export const startBGM = () => {
  if (!bgmSynth || bgmLoop) return;
  Tone.Transport.start();
  const chords = [
    ["C3", "E3", "G3"], ["F2", "A2", "C3"], ["G2", "B2", "D3"], ["A2", "C3", "E3"]
  ];
  let chordIndex = 0;
  bgmLoop = new Tone.Loop(time => {
    const chord = chords[chordIndex];
    bgmSynth!.triggerAttackRelease(chord, "1m", time);
    chordIndex = (chordIndex + 1) % chords.length;
  }, "2m");
  bgmLoop.start(0);
};

export const stopBGM = () => {
  if (bgmLoop) {
    bgmLoop.stop();
    bgmLoop.dispose();
    bgmLoop = null;
  }
};
