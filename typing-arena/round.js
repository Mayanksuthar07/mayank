'use strict';

// All times are monotonic milliseconds. A round never counts paused time.
class Round {
  constructor(words, seconds = 0, code = false) {
    this.code = code;
    this.separator = code ? '\n' : ' ';
    this.words = words.slice();
    this.limit = seconds * 1000;
    this.state = 'ready';
    this.typed = [''];
    this.correctKeys = 0;
    this.keyCount = 0;
    this.omitted = 0;
    this.elapsedBefore = 0;
    this.mistakes = new Set();
    this.samples = [];
  }

  get cursor() { return this.typed.length - 1; }
  get target() { return this.words[this.cursor]; }
  get current() { return this.typed[this.cursor]; }
  get atEnd() { return this.cursor === this.words.length - 1; }

  elapsed(now) {
    const ms = this.elapsedBefore + (this.state === 'running' ? now - this.start : 0);
    return this.limit ? Math.min(this.limit, ms) : ms;
  }

  pause(now) {
    if (this.state !== 'running' || this.tick(now)) return;
    this.elapsedBefore = this.elapsed(now);
    this.state = 'paused';
  }

  resume(now) {
    if (this.state !== 'paused') return;
    this.start = now;
    this.state = 'running';
  }

  tick(now) {
    if (this.state === 'running') {
      const time = this.elapsed(now);
      if (this.limit && time >= this.limit) this.finish(now);
      else if (time >= (this.samples.length + 1) * 1000) this.sample(now);
    }
    return this.state === 'done';
  }

  type(key, now) {
    if (this.tick(now) || this.state === 'paused') return;
    if (key === this.separator && !this.current) return;
    if (this.state === 'ready') {
      this.state = 'running';
      this.start = now;
    }
    if (key === this.separator) {
      const match = this.current === this.target;
      if (!match) this.mistakes.add(this.target);
      this.omitted += Math.max(0, this.target.length - this.current.length);
      if (this.atEnd) {
        this.finish(now);
      } else {
        this.typed.push('');
        this.keyCount++;
        this.correctKeys++;
      }
      return match;
    }
    const match = this.target[this.current.length] === key;
    this.keyCount++;
    if (match) this.correctKeys++;
    else this.mistakes.add(this.target);
    // Bound overflow for a held key without losing those errors in accuracy.
    if (this.current.length < this.target.length + 12) this.typed[this.cursor] += key;
    if (this.atEnd && this.current === this.target) this.finish(now);
    return match;
  }

  backspace(wholeWord, now) {
    if (this.tick(now) || this.state !== 'running') return;
    if (!this.current && this.cursor > 0) {
      this.typed.pop();
      if (!wholeWord) return;
    }
    this.typed[this.cursor] = wholeWord ? '' : this.current.slice(0, -1);
  }

  metrics(now) {
    let correct = 0, complete = 0;
    this.typed.forEach((entry, i) => {
      const word = this.words[i];
      for (let j = 0; j < entry.length; j++) if (entry[j] === word[j]) correct++;
      if (entry === word) complete++;
      if (i < this.cursor) correct++;
    });
    const ms = this.elapsed(now);
    const attempts = this.keyCount + this.omitted;
    // Five correct characters equal one word. Use a floor of one second
    // for a stable first reading. Corrections cannot inflate net speed.
    const perMinute = 12000 / Math.max(1000, ms);
    return {
      ms, correct, complete, errors: attempts - this.correctKeys,
      wpm: Math.round(correct * perMinute),
      raw: Math.round(this.keyCount * perMinute),
      accuracy: attempts ? Math.round(this.correctKeys / attempts * 100) : 100
    };
  }

  sample(now) {
    const {ms, wpm} = this.metrics(now);
    const prev = this.samples[this.samples.length - 1];
    if (prev && ms - prev.ms < 250) this.samples.pop();
    this.samples.push({ms, wpm});
  }

  finish(now) {
    this.elapsedBefore = this.elapsed(now);
    this.state = 'done';
    this.sample(now);
  }
}
if (typeof module === 'object' && module.exports) module.exports = Round;
