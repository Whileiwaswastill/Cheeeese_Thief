// 简易音效系统 —— 使用 Web Audio API 生成音效
// 无需外部音频文件即可运行

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioContext;
}

function playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume = 0.3) {
  try {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

    gainNode.gain.setValueAtTime(volume, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + duration);
  } catch {
    // 静默处理，游戏不受音效影响
  }
}

export const Sound = {
  // 骰子摇动
  diceRoll: () => {
    for (let i = 0; i < 5; i++) {
      setTimeout(() => playTone(200 + Math.random() * 400, 0.1, 'square', 0.15), i * 80);
    }
  },

  // 夜晚叫号
  numberCall: (number: number) => {
    playTone(440 + number * 80, 0.3, 'sine', 0.25);
    setTimeout(() => playTone(660 + number * 80, 0.3, 'sine', 0.2), 150);
  },

  // 睁眼
  wakeUp: () => {
    playTone(523, 0.2, 'sine', 0.3);
    setTimeout(() => playTone(659, 0.2, 'sine', 0.3), 100);
    setTimeout(() => playTone(784, 0.3, 'sine', 0.3), 200);
  },

  // 偷奶酪
  cheeseSteal: () => {
    playTone(300, 0.15, 'sawtooth', 0.2);
    setTimeout(() => playTone(200, 0.3, 'sawtooth', 0.2), 100);
  },

  // 投票
  vote: () => {
    playTone(600, 0.1, 'sine', 0.2);
  },

  // 胜利
  win: () => {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => playTone(freq, 0.3, 'sine', 0.3), i * 150);
    });
  },

  // 失败
  lose: () => {
    playTone(400, 0.5, 'sawtooth', 0.2);
    setTimeout(() => playTone(300, 0.5, 'sawtooth', 0.2), 300);
  },

  // 按钮点击
  click: () => {
    playTone(800, 0.05, 'sine', 0.1);
  },
};
