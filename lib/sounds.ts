// Retro game sound effects using Web Audio API

class SoundEffects {
  private audioContext: AudioContext | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  private createOscillator(frequency: number, type: OscillatorType = 'square'): OscillatorNode | null {
    if (!this.audioContext) return null;
    const oscillator = this.audioContext.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
    return oscillator;
  }

  private createGainNode(initialValue: number = 1): GainNode | null {
    if (!this.audioContext) return null;
    const gainNode = this.audioContext.createGain();
    gainNode.gain.setValueAtTime(initialValue, this.audioContext.currentTime);
    return gainNode;
  }

  // Coin sound - for task completion
  taskComplete() {
    if (!this.audioContext) return;
    
    const oscillator = this.createOscillator(523.25); // C5
    const gainNode = this.createGainNode(0.3);
    
    if (!oscillator || !gainNode) return;

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    oscillator.frequency.setValueAtTime(523.25, now); // C5
    oscillator.frequency.exponentialRampToValueAtTime(659.25, now + 0.1); // E5
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    
    oscillator.start(now);
    oscillator.stop(now + 0.15);
  }

  // Swoosh - for postman delivery
  delivery() {
    if (!this.audioContext) return;
    
    const oscillator = this.createOscillator(800, 'sine');
    const gainNode = this.createGainNode(0.2);
    
    if (!oscillator || !gainNode) return;

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    oscillator.frequency.exponentialRampToValueAtTime(200, now + 0.2);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    
    oscillator.start(now);
    oscillator.stop(now + 0.2);
  }

  // Bell - for timer complete
  timerComplete() {
    if (!this.audioContext) return;
    
    const oscillator1 = this.createOscillator(1046.5, 'sine'); // C6
    const oscillator2 = this.createOscillator(1318.5, 'sine'); // E6
    const gainNode = this.createGainNode(0.25);
    
    if (!oscillator1 || !oscillator2 || !gainNode) return;

    oscillator1.connect(gainNode);
    oscillator2.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
    
    oscillator1.start(now);
    oscillator2.start(now);
    oscillator1.stop(now + 0.5);
    oscillator2.stop(now + 0.5);
  }

  // Click - for button press
  click() {
    if (!this.audioContext) return;
    
    const oscillator = this.createOscillator(150, 'square');
    const gainNode = this.createGainNode(0.1);
    
    if (!oscillator || !gainNode) return;

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
    
    oscillator.start(now);
    oscillator.stop(now + 0.05);
  }

  // Start working sound
  startWork() {
    if (!this.audioContext) return;
    
    const oscillator = this.createOscillator(440, 'triangle'); // A4
    const gainNode = this.createGainNode(0.2);
    
    if (!oscillator || !gainNode) return;

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    oscillator.frequency.exponentialRampToValueAtTime(880, now + 0.15); // A5
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    
    oscillator.start(now);
    oscillator.stop(now + 0.15);
  }

  // Priority alert (for high-priority tasks)
  priorityAlert() {
    if (!this.audioContext) return;
    
    const oscillator = this.createOscillator(880, 'sawtooth');
    const gainNode = this.createGainNode(0.15);
    
    if (!oscillator || !gainNode) return;

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    
    // Alternating tones for alert
    oscillator.frequency.setValueAtTime(880, now);
    oscillator.frequency.setValueAtTime(1046.5, now + 0.1);
    oscillator.frequency.setValueAtTime(880, now + 0.2);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    
    oscillator.start(now);
    oscillator.stop(now + 0.25);
  }

  // Task created - uplifting chime
  taskCreated() {
    if (!this.audioContext) return;
    
    const oscillator = this.createOscillator(523.25, 'sine'); // C5
    const gainNode = this.createGainNode(0.25);
    
    if (!oscillator || !gainNode) return;

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    oscillator.frequency.exponentialRampToValueAtTime(783.99, now + 0.1); // G5
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    
    oscillator.start(now);
    oscillator.stop(now + 0.2);
  }

  // Task deleted - descending tones
  taskDeleted() {
    if (!this.audioContext) return;
    
    const oscillator = this.createOscillator(659.25, 'triangle'); // E5
    const gainNode = this.createGainNode(0.2);
    
    if (!oscillator || !gainNode) return;

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    oscillator.frequency.exponentialRampToValueAtTime(329.63, now + 0.15); // E4
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    
    oscillator.start(now);
    oscillator.stop(now + 0.15);
  }

  // Task assigned - quick beep
  taskAssigned() {
    if (!this.audioContext) return;
    
    const oscillator = this.createOscillator(698.46, 'square'); // F5
    const gainNode = this.createGainNode(0.2);
    
    if (!oscillator || !gainNode) return;

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    
    oscillator.start(now);
    oscillator.stop(now + 0.1);
  }

  // Day started - triumphant fanfare
  dayStarted() {
    if (!this.audioContext) return;
    
    const osc1 = this.createOscillator(523.25, 'sine'); // C5
    const osc2 = this.createOscillator(659.25, 'sine'); // E5
    const osc3 = this.createOscillator(783.99, 'sine'); // G5
    const gainNode = this.createGainNode(0.2);
    
    if (!osc1 || !osc2 || !osc3 || !gainNode) return;

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    osc3.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    
    // Quick ascending fanfare
    osc1.start(now);
    osc2.start(now + 0.05);
    osc3.start(now + 0.1);
    
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    
    osc1.stop(now + 0.3);
    osc2.stop(now + 0.3);
    osc3.stop(now + 0.3);
  }

  // Day ended - calming descending tones
  dayEnded() {
    if (!this.audioContext) return;
    
    const oscillator = this.createOscillator(783.99, 'sine'); // G5
    const gainNode = this.createGainNode(0.25);
    
    if (!oscillator || !gainNode) return;

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    oscillator.frequency.exponentialRampToValueAtTime(523.25, now + 0.1); // C5
    oscillator.frequency.exponentialRampToValueAtTime(392.00, now + 0.2); // G4
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    
    oscillator.start(now);
    oscillator.stop(now + 0.3);
  }

  // Error sound - dissonant beep
  error() {
    if (!this.audioContext) return;
    
    const oscillator = this.createOscillator(200, 'sawtooth');
    const gainNode = this.createGainNode(0.15);
    
    if (!oscillator || !gainNode) return;

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    oscillator.frequency.setValueAtTime(200, now);
    oscillator.frequency.setValueAtTime(150, now + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    
    oscillator.start(now);
    oscillator.stop(now + 0.15);
  }

  // Success sound - quick positive chime
  success() {
    if (!this.audioContext) return;
    
    const osc1 = this.createOscillator(659.25, 'sine'); // E5
    const osc2 = this.createOscillator(783.99, 'sine'); // G5
    const gainNode = this.createGainNode(0.2);
    
    if (!osc1 || !osc2 || !gainNode) return;

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    const now = this.audioContext.currentTime;
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.15);
    osc2.stop(now + 0.15);
  }
}

// Singleton instance
let soundEffects: SoundEffects | null = null;

export function getSoundEffects(): SoundEffects {
  if (!soundEffects) {
    soundEffects = new SoundEffects();
  }
  return soundEffects;
}

export type SoundName = 
  | 'taskComplete' 
  | 'delivery' 
  | 'timerComplete' 
  | 'click' 
  | 'startWork' 
  | 'priorityAlert'
  | 'taskCreated'
  | 'taskDeleted'
  | 'taskAssigned'
  | 'dayStarted'
  | 'dayEnded'
  | 'error'
  | 'success';

export function playSound(soundName: SoundName) {
  const sounds = getSoundEffects();
  sounds[soundName]();
}

