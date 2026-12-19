class AudioManager {
    static ctx = null;
    static masterGain = null;
    static volume = 0.8;
    static muted = false;
    static musicOn = true;
    static sfxOn = true;
    static musicTimer = null;
    static musicStep = 0;
    static lastShootSound = 0;
    static lastExplosionSound = 0;

    static getSettings() {
        try {
            let data = SaveData.load();
            return data.settings || { volume: 0.8, muted: false, music: true, sfx: true };
        } catch (e) {
            return { volume: 0.8, muted: false, music: true, sfx: true };
        }
    }

    static applySettings() {
        let s = AudioManager.getSettings();
        AudioManager.volume = (s.volume !== undefined) ? s.volume : 0.8;
        AudioManager.muted = !!s.muted;
        AudioManager.musicOn = (s.music !== false);
        AudioManager.sfxOn = (s.sfx !== false);

        if (AudioManager.masterGain) {
            AudioManager.masterGain.gain.value = AudioManager.muted ? 0 : AudioManager.volume;
        }
    }

    static saveSettings() {
        let data = SaveData.load();
        if (!data.settings) data.settings = {};
        data.settings.volume = AudioManager.volume;
        data.settings.muted = AudioManager.muted;
        data.settings.music = AudioManager.musicOn;
        data.settings.sfx = AudioManager.sfxOn;
        SaveData.save(data);
        AudioManager.applySettings();
    }

    static init() {
        if (AudioManager.ctx) {
            if (AudioManager.ctx.state === 'suspended') {
                AudioManager.ctx.resume();
            }
            AudioManager.applySettings();
            return true;
        }

        try {
            let AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return false;

            AudioManager.ctx = new AudioContextClass();
            AudioManager.masterGain = AudioManager.ctx.createGain();
            AudioManager.masterGain.connect(AudioManager.ctx.destination);
            AudioManager.applySettings();
            return true;
        } catch (e) {
            return false;
        }
    }

    static tone(freq, endFreq, duration, type, vol, delay, channel) {
        if (!AudioManager.ctx || !AudioManager.masterGain) return;
        if (channel === 'music' && !AudioManager.musicOn) return;
        if (channel !== 'music' && !AudioManager.sfxOn) return;
        if (AudioManager.muted) return;

        try {
            let t = AudioManager.ctx.currentTime + (delay || 0);
            let osc = AudioManager.ctx.createOscillator();
            let gain = AudioManager.ctx.createGain();

            osc.type = type || 'square';
            osc.frequency.setValueAtTime(freq, t);
            if (endFreq && endFreq !== freq) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
            }

            gain.gain.setValueAtTime(vol || 0.12, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

            osc.connect(gain);
            gain.connect(AudioManager.masterGain);
            osc.start(t);
            osc.stop(t + duration + 0.02);
        } catch (e) {}
    }

    static noise(duration, vol, delay) {
        if (!AudioManager.ctx || !AudioManager.masterGain) return;
        if (!AudioManager.sfxOn || AudioManager.muted) return;

        try {
            let t = AudioManager.ctx.currentTime + (delay || 0);
            let size = Math.floor(AudioManager.ctx.sampleRate * duration);
            let buffer = AudioManager.ctx.createBuffer(1, size, AudioManager.ctx.sampleRate);
            let data = buffer.getChannelData(0);
            for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;

            let source = AudioManager.ctx.createBufferSource();
            source.buffer = buffer;

            let filter = AudioManager.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1200, t);
            filter.frequency.exponentialRampToValueAtTime(120, t + duration);

            let gain = AudioManager.ctx.createGain();
            gain.gain.setValueAtTime(vol || 0.2, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

            source.connect(filter);
            filter.connect(gain);
            gain.connect(AudioManager.masterGain);
            source.start(t);
        } catch (e) {}
    }

    static click() {
        AudioManager.tone(600, 400, 0.07, 'square', 0.08, 0, 'sfx');
    }

    static shoot() {
        let now = Date.now();
        if (now - AudioManager.lastShootSound < 70) return;
        AudioManager.lastShootSound = now;
        AudioManager.tone(820, 180, 0.08, 'sawtooth', 0.035, 0, 'sfx');
    }

    static explosion(big) {
        let now = Date.now();
        if (now - AudioManager.lastExplosionSound < 60) return;
        AudioManager.lastExplosionSound = now;

        if (big) {
            AudioManager.noise(0.7, 0.35, 0);
            AudioManager.tone(160, 35, 0.7, 'sawtooth', 0.22, 0, 'sfx');
        } else {
            AudioManager.noise(0.3, 0.18, 0);
            AudioManager.tone(220, 50, 0.3, 'sawtooth', 0.12, 0, 'sfx');
        }
    }

    static pickup() {
        AudioManager.tone(660, 660, 0.08, 'square', 0.1, 0, 'sfx');
        AudioManager.tone(990, 990, 0.12, 'square', 0.1, 0.08, 'sfx');
    }

    static powerup() {
        let notes = [523, 659, 784, 1046];
        notes.forEach((f, i) => {
            AudioManager.tone(f, f, 0.12, 'triangle', 0.12, i * 0.08, 'sfx');
        });
    }

    static hurt() {
        AudioManager.tone(200, 80, 0.2, 'sawtooth', 0.16, 0, 'sfx');
    }

    static bossWarn() {
        for (let i = 0; i < 3; i++) {
            AudioManager.tone(440, 440, 0.15, 'square', 0.14, i * 0.35, 'sfx');
            AudioManager.tone(440, 440, 0.15, 'square', 0.14, i * 0.35 + 0.17, 'sfx');
        }
    }

    static victory() {
        let notes = [523, 659, 784, 1046, 784, 1046];
        notes.forEach((f, i) => {
            AudioManager.tone(f, f, 0.18, 'triangle', 0.14, i * 0.13, 'sfx');
        });
    }

    static gameOverSound() {
        let notes = [392, 330, 262, 196];
        notes.forEach((f, i) => {
            AudioManager.tone(f, f, 0.3, 'triangle', 0.14, i * 0.22, 'sfx');
        });
    }

    static toggleMute() {
        AudioManager.muted = !AudioManager.muted;
        AudioManager.saveSettings();
        if (AudioManager.muted) {
            AudioManager.stopMusic();
        } else if (AudioManager.musicOn) {
            AudioManager.startMusic();
        }
    }

    static toggleMusic() {
        AudioManager.musicOn = !AudioManager.musicOn;
        AudioManager.saveSettings();
        if (AudioManager.musicOn) {
            AudioManager.startMusic();
        } else {
            AudioManager.stopMusic();
        }
    }

    static changeVolume(delta) {
        AudioManager.volume = Phaser.Math.Clamp(AudioManager.volume + delta, 0, 1);
        if (AudioManager.volume > 0) AudioManager.muted = false;
        AudioManager.saveSettings();
    }

    static startMusic() {
        if (!AudioManager.ctx) return;
        if (AudioManager.musicTimer) return;
        if (!AudioManager.musicOn || AudioManager.muted) return;

        let melody = [220, 262, 330, 392, 330, 262, 294, 220, 247, 294, 330, 392, 440, 392, 330, 294];

        AudioManager.musicTimer = setInterval(() => {
            if (!AudioManager.musicOn || AudioManager.muted || !AudioManager.ctx) return;

            let step = AudioManager.musicStep % melody.length;
            let freq = melody[step];

            AudioManager.tone(freq, freq, 0.28, 'triangle', 0.045, 0, 'music');

            if (step % 4 === 0) {
                AudioManager.tone(110, 110, 0.4, 'sine', 0.05, 0, 'music');
            }

            AudioManager.musicStep++;
        }, 320);
    }

    static stopMusic() {
        if (AudioManager.musicTimer) {
            clearInterval(AudioManager.musicTimer);
            AudioManager.musicTimer = null;
        }
    }
}