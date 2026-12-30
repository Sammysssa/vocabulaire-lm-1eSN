/* Le son du micro, par paquets d'environ 85 ms, vers la page. Rien n'est enregistré ici. */
registerProcessor('micro', class extends AudioWorkletProcessor {
  constructor(){ super(); this.b = new Float32Array(4096); this.n = 0; }
  process(inputs){
    const c = inputs[0] && inputs[0][0];
    if (c) for (let i = 0; i < c.length; i++){ this.b[this.n++] = c[i]; if (this.n === this.b.length){ this.port.postMessage(this.b, [this.b.buffer]); this.b = new Float32Array(4096); this.n = 0; } }
    return true;
  }
});
