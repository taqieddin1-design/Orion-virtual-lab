window.Experiments = window.Experiments || {};

window.Experiments['circuits'] = {
    canvas: null,
    ctx: null,
    animId: null,
    time: 0,

    // Circuit state
    voltage: 9,
    resistance: 100,
    switchOn: false,
    current: 0,
    ledBrightness: 0,
    electrons: [],
    sparkParticles: [],
    isShortCircuit: false,

    // Circuit layout coordinates (will be calculated on init)
    layout: null,

    init: function(containerEl, controlsEl) {
        this.switchOn = false;
        this.current = 0;
        this.ledBrightness = 0;
        this.electrons = [];
        this.sparkParticles = [];
        this.isShortCircuit = false;
        this.time = 0;

        const width = containerEl.clientWidth;
        const height = containerEl.clientHeight;

        const oldCanvases = containerEl.querySelectorAll('canvas');
        oldCanvases.forEach(c => c.remove());

        this.canvas = document.createElement('canvas');
        this.canvas.width = width;
        this.canvas.height = height;
        this.canvas.style.display = 'block';
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
        containerEl.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');

        // Define circuit path as waypoints (rectangular circuit)
        const cx = width / 2;
        const cy = height / 2;
        const hw = 220; // half width of circuit
        const hh = 130; // half height of circuit

        this.layout = {
            cx, cy, hw, hh,
            // Corner points (clockwise from top-left)
            topLeft: { x: cx - hw, y: cy - hh },
            topRight: { x: cx + hw, y: cy - hh },
            bottomRight: { x: cx + hw, y: cy + hh },
            bottomLeft: { x: cx - hw, y: cy + hh },
            // Component positions along the path
            battery: { x: cx, y: cy + hh, side: 'bottom' },
            resistor: { x: cx + hw, y: cy, side: 'right' },
            led: { x: cx, y: cy - hh, side: 'top' },
            switch: { x: cx - hw, y: cy, side: 'left' }
        };

        // Generate electrons along the circuit path
        this.generateElectrons();

        this.buildControls(controlsEl);
        this.loop();
    },

    generateElectrons: function() {
        this.electrons = [];
        const totalElectrons = 24;
        // Path segments: bottom-left -> bottom -> bottom-right -> right -> top-right -> top -> top-left -> left -> bottom-left
        for (let i = 0; i < totalElectrons; i++) {
            this.electrons.push({
                progress: i / totalElectrons, // 0-1 position along full circuit
                size: 3 + Math.random() * 2,
                glow: 0.3 + Math.random() * 0.7
            });
        }
    },

    getPositionOnCircuit: function(t) {
        // t: 0-1 mapping around the circuit path clockwise
        // Segments: bottom (0-0.25), right (0.25-0.5), top (0.5-0.75), left (0.75-1.0)
        const L = this.layout;

        t = t % 1;
        if (t < 0) t += 1;

        if (t < 0.25) {
            // Bottom: left to right
            const seg = t / 0.25;
            return {
                x: L.bottomLeft.x + (L.bottomRight.x - L.bottomLeft.x) * seg,
                y: L.bottomLeft.y
            };
        } else if (t < 0.5) {
            // Right: bottom to top
            const seg = (t - 0.25) / 0.25;
            return {
                x: L.bottomRight.x,
                y: L.bottomRight.y + (L.topRight.y - L.bottomRight.y) * seg
            };
        } else if (t < 0.75) {
            // Top: right to left
            const seg = (t - 0.5) / 0.25;
            return {
                x: L.topRight.x + (L.topLeft.x - L.topRight.x) * seg,
                y: L.topRight.y
            };
        } else {
            // Left: top to bottom
            const seg = (t - 0.75) / 0.25;
            return {
                x: L.topLeft.x,
                y: L.topLeft.y + (L.bottomLeft.y - L.topLeft.y) * seg
            };
        }
    },

    loop: function() {
        if (!this.canvas) return;
        this.update();
        this.draw();
        this.animId = requestAnimationFrame(() => this.loop());
    },

    update: function() {
        this.time += 1;

        // Calculate current: I = V / R (Ohm's Law)
        if (this.switchOn) {
            this.current = this.voltage / this.resistance;
            this.isShortCircuit = this.resistance < 5;
        } else {
            this.current = 0;
            this.isShortCircuit = false;
        }

        // LED brightness proportional to current (max at ~0.09A = 9V/100ohm)
        const targetBright = this.switchOn ? Math.min(1, this.current / 0.09) : 0;
        this.ledBrightness += (targetBright - this.ledBrightness) * 0.1;

        // Move electrons if switch is on
        if (this.switchOn && !this.isShortCircuit) {
            const speed = 0.002 + this.current * 0.02;
            for (let e of this.electrons) {
                e.progress = (e.progress + speed) % 1;
            }
        }

        // Short circuit sparks
        if (this.isShortCircuit && Math.random() > 0.3) {
            const L = this.layout;
            this.sparkParticles.push({
                x: L.resistor.x,
                y: L.resistor.y,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                life: 15 + Math.random() * 10,
                r: 1 + Math.random() * 3
            });
        }

        // Update sparks
        for (let i = this.sparkParticles.length - 1; i >= 0; i--) {
            let s = this.sparkParticles[i];
            s.x += s.vx;
            s.y += s.vy;
            s.life--;
            if (s.life <= 0) this.sparkParticles.splice(i, 1);
        }

        // Stats
        const cStr = (this.current * 1000).toFixed(1);
        const pStr = (this.voltage * this.current).toFixed(2);
        const statLabel = currentLang === 'ar'
            ? `التيار: ${cStr} mA | القدرة: ${pStr} W`
            : `Current: ${cStr} mA | Power: ${pStr} W`;
        window.updateStat(statLabel);
    },

    draw: function() {
        const w = this.canvas.width;
        const h = this.canvas.height;
        const ctx = this.ctx;
        const L = this.layout;

        ctx.clearRect(0, 0, w, h);

        // Background
        const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.6);
        bgGrad.addColorStop(0, '#0d1117');
        bgGrad.addColorStop(1, '#060609');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Subtle blueprint grid
        ctx.strokeStyle = 'rgba(30, 58, 138, 0.08)';
        ctx.lineWidth = 1;
        for (let i = 0; i < w; i += 30) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
        }
        for (let i = 0; i < h; i += 30) {
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }

        // Draw circuit wires
        const wireColor = this.switchOn ? (this.isShortCircuit ? '#ef4444' : '#3b82f6') : '#334155';
        const wireGlow = this.switchOn ? (this.isShortCircuit ? 'rgba(239,68,68,0.4)' : 'rgba(59,130,246,0.2)') : 'transparent';

        ctx.save();
        ctx.strokeStyle = wireColor;
        ctx.lineWidth = 3;
        ctx.shadowColor = wireGlow;
        ctx.shadowBlur = this.switchOn ? 8 : 0;
        ctx.lineJoin = 'round';

        // Draw circuit rectangle
        ctx.beginPath();
        ctx.moveTo(L.bottomLeft.x, L.bottomLeft.y);
        ctx.lineTo(L.bottomRight.x, L.bottomRight.y);
        ctx.lineTo(L.topRight.x, L.topRight.y);
        ctx.lineTo(L.topLeft.x, L.topLeft.y);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();

        // Draw Components
        this.drawBattery(ctx, L.battery.x, L.battery.y);
        this.drawResistor(ctx, L.resistor.x, L.resistor.y);
        this.drawLED(ctx, L.led.x, L.led.y);
        this.drawSwitch(ctx, L.switch.x, L.switch.y);

        // Draw electrons
        if (this.switchOn && !this.isShortCircuit) {
            ctx.save();
            for (let e of this.electrons) {
                const pos = this.getPositionOnCircuit(e.progress);
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, e.size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(96, 165, 250, ${e.glow})`;
                ctx.shadowColor = '#60a5fa';
                ctx.shadowBlur = 10;
                ctx.fill();
            }
            ctx.restore();
        }

        // Draw sparks
        ctx.save();
        for (let s of this.sparkParticles) {
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, ${150 + Math.random() * 100}, 0, ${s.life / 25})`;
            ctx.shadowColor = '#ff8800';
            ctx.shadowBlur = 8;
            ctx.fill();
        }
        ctx.restore();

        // Ohm's Law Display
        this.drawOhmLaw(ctx, w, h);
    },

    drawBattery: function(ctx, x, y) {
        ctx.save();
        // Battery body
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        const bw = 60, bh = 30;
        ctx.fillRect(x - bw / 2, y - bh / 2, bw, bh);
        ctx.strokeRect(x - bw / 2, y - bh / 2, bw, bh);

        // + and - terminals
        ctx.font = 'bold 16px Orbitron';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ef4444';
        ctx.fillText('+', x + bw / 2 + 12, y + 5);
        ctx.fillStyle = '#3b82f6';
        ctx.fillText('−', x - bw / 2 - 12, y + 5);

        // voltage label
        ctx.font = '11px Orbitron';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(this.voltage + 'V', x, y + 4);

        // Label
        ctx.font = '12px Cairo';
        ctx.fillStyle = '#64748b';
        const label = currentLang === 'ar' ? 'البطارية' : 'Battery';
        ctx.fillText(label, x, y + bh / 2 + 18);

        ctx.restore();
    },

    drawResistor: function(ctx, x, y) {
        ctx.save();

        // Zigzag resistor symbol (vertical)
        const zigW = 12;
        const zigH = 40;
        const steps = 6;

        ctx.strokeStyle = this.isShortCircuit ? '#ef4444' : '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = this.isShortCircuit ? '#ef4444' : 'transparent';
        ctx.shadowBlur = this.isShortCircuit ? 15 : 0;

        ctx.beginPath();
        ctx.moveTo(x, y - zigH / 2);
        for (let i = 0; i < steps; i++) {
            const yy = y - zigH / 2 + (zigH / steps) * (i + 0.5);
            const xOff = (i % 2 === 0 ? zigW : -zigW);
            ctx.lineTo(x + xOff, yy);
        }
        ctx.lineTo(x, y + zigH / 2);
        ctx.stroke();

        // Label
        ctx.font = '11px Orbitron';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'center';
        ctx.fillText(this.resistance + 'Ω', x + 30, y + 4);

        ctx.font = '12px Cairo';
        ctx.fillStyle = '#64748b';
        const label = currentLang === 'ar' ? 'المقاومة' : 'Resistor';
        ctx.fillText(label, x + 30, y + 20);

        ctx.restore();
    },

    drawLED: function(ctx, x, y) {
        ctx.save();

        // LED triangle
        const size = 16;
        ctx.beginPath();
        ctx.moveTo(x - size, y - size / 2);
        ctx.lineTo(x - size, y + size / 2);
        ctx.lineTo(x + size / 2, y);
        ctx.closePath();

        // Fill based on brightness
        if (this.ledBrightness > 0.05) {
            const glow = this.ledBrightness;
            ctx.fillStyle = `rgba(34, 197, 94, ${0.3 + glow * 0.7})`;
            ctx.shadowColor = '#22c55e';
            ctx.shadowBlur = 20 * glow;
        } else {
            ctx.fillStyle = '#1e293b';
        }
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // LED line
        ctx.beginPath();
        ctx.moveTo(x + size / 2, y - size / 2);
        ctx.lineTo(x + size / 2, y + size / 2);
        ctx.strokeStyle = '#475569';
        ctx.stroke();

        // Glow aura
        if (this.ledBrightness > 0.1) {
            const grad = ctx.createRadialGradient(x, y, 0, x, y, 50);
            grad.addColorStop(0, `rgba(34, 197, 94, ${this.ledBrightness * 0.3})`);
            grad.addColorStop(1, 'transparent');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(x, y, 50, 0, Math.PI * 2);
            ctx.fill();

            // Light rays
            ctx.strokeStyle = `rgba(34, 197, 94, ${this.ledBrightness * 0.15})`;
            ctx.lineWidth = 1;
            for (let i = 0; i < 3; i++) {
                const angle = -Math.PI / 4 + (i * Math.PI / 4);
                ctx.beginPath();
                ctx.moveTo(x + Math.cos(angle) * 20, y + Math.sin(angle) * 20);
                ctx.lineTo(x + Math.cos(angle) * 40, y + Math.sin(angle) * 40);
                ctx.stroke();
            }
        }

        // Label
        ctx.shadowBlur = 0;
        ctx.font = '12px Cairo';
        ctx.fillStyle = '#64748b';
        ctx.textAlign = 'center';
        const label = currentLang === 'ar' ? 'ثنائي مُضيء (LED)' : 'LED';
        ctx.fillText(label, x, y - size - 10);

        ctx.restore();
    },

    drawSwitch: function(ctx, x, y) {
        ctx.save();

        const dotR = 5;
        // Two terminals
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(x, y - 15, dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y + 15, dotR, 0, Math.PI * 2);
        ctx.fill();

        // Switch lever
        ctx.strokeStyle = this.switchOn ? '#22c55e' : '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y + 15);
        if (this.switchOn) {
            // Closed - connected
            ctx.lineTo(x, y - 15);
        } else {
            // Open - disconnected
            ctx.lineTo(x + 20, y - 15);
        }
        ctx.stroke();

        // Status indicator
        const statusColor = this.switchOn ? '#22c55e' : '#ef4444';
        ctx.fillStyle = statusColor;
        ctx.beginPath();
        ctx.arc(x - 20, y, 4, 0, Math.PI * 2);
        ctx.fill();

        // Label
        ctx.font = '12px Cairo';
        ctx.fillStyle = '#64748b';
        ctx.textAlign = 'center';
        const label = currentLang === 'ar' ? 'المفتاح' : 'Switch';
        ctx.fillText(label, x - 30, y + 5);

        const stateLabel = this.switchOn
            ? (currentLang === 'ar' ? 'مغلق ●' : 'ON ●')
            : (currentLang === 'ar' ? 'مفتوح ○' : 'OFF ○');
        ctx.fillStyle = statusColor;
        ctx.font = '10px Orbitron';
        ctx.fillText(stateLabel, x - 30, y + 20);

        ctx.restore();
    },

    drawOhmLaw: function(ctx, w, h) {
        ctx.save();

        // Ohm's Law panel (bottom-right area)
        const px = w - 200;
        const py = 30;
        const pw = 170;
        const ph = 110;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)';
        ctx.lineWidth = 1;
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeRect(px, py, pw, ph);

        ctx.font = 'bold 11px Orbitron';
        ctx.fillStyle = '#60a5fa';
        ctx.textAlign = 'center';
        ctx.fillText("OHM'S LAW", px + pw / 2, py + 18);

        ctx.font = '20px Orbitron';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText('V = I × R', px + pw / 2, py + 48);

        ctx.font = '11px Cairo';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'left';
        ctx.fillText(`V = ${this.voltage}V`, px + 15, py + 72);
        ctx.fillText(`R = ${this.resistance}Ω`, px + 15, py + 90);
        ctx.fillText(`I = ${(this.current * 1000).toFixed(1)} mA`, px + 15, py + 108);

        // Short circuit warning
        if (this.isShortCircuit) {
            ctx.save();
            ctx.font = 'bold 14px Cairo';
            ctx.fillStyle = '#ef4444';
            ctx.textAlign = 'center';
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 15;
            const warn = currentLang === 'ar' ? '⚠ دائرة قصر!' : '⚠ SHORT CIRCUIT!';
            ctx.fillText(warn, w / 2, h - 30);
            ctx.restore();
        }

        ctx.restore();
    },

    buildControls: function(controlsEl) {
        const t = translations[currentLang];

        controlsEl.innerHTML = `
            <div class="control-group">
                <label><span data-i18n="voltage_lbl">${t.voltage_lbl || 'Voltage (V)'}</span> <span id="val_voltage">${this.voltage}</span>V</label>
                <input type="range" id="input_voltage" min="1" max="24" value="${this.voltage}">
            </div>
            <div class="control-group">
                <label><span data-i18n="resistance_lbl">${t.resistance_lbl || 'Resistance (Ω)'}</span> <span id="val_resistance">${this.resistance}</span>Ω</label>
                <input type="range" id="input_resistance" min="1" max="1000" value="${this.resistance}">
            </div>
            <button id="btn_switch" class="btn-primary"><i class="fa-solid fa-power-off"></i> <span data-i18n="toggle_switch">${t.toggle_switch || 'Toggle Switch'}</span></button>
            <button id="btn_circuit_reset" class="btn-primary bg-slate-500 hover:bg-slate-400"><i class="fa-solid fa-rotate-right"></i> <span data-i18n="reset">${t.reset || 'Reset'}</span></button>
        `;

        document.getElementById('input_voltage').addEventListener('input', (e) => {
            this.voltage = parseFloat(e.target.value);
            document.getElementById('val_voltage').innerText = this.voltage;
        });

        document.getElementById('input_resistance').addEventListener('input', (e) => {
            this.resistance = parseFloat(e.target.value);
            document.getElementById('val_resistance').innerText = this.resistance;
        });

        document.getElementById('btn_switch').addEventListener('click', () => {
            this.switchOn = !this.switchOn;
            const icon = document.getElementById('btn_switch').querySelector('i');
            if (this.switchOn) {
                if (icon) icon.className = 'fa-solid fa-power-off text-emerald-400';
            } else {
                if (icon) icon.className = 'fa-solid fa-power-off';
            }
        });

        document.getElementById('btn_circuit_reset').addEventListener('click', () => {
            this.switchOn = false;
            this.voltage = 9;
            this.resistance = 100;
            this.sparkParticles = [];
            this.ledBrightness = 0;
            document.getElementById('input_voltage').value = 9;
            document.getElementById('val_voltage').innerText = 9;
            document.getElementById('input_resistance').value = 100;
            document.getElementById('val_resistance').innerText = 100;
            const icon = document.getElementById('btn_switch').querySelector('i');
            if (icon) icon.className = 'fa-solid fa-power-off';
        });
    },

    updateTranslations: function() {
        const controlsEl = document.getElementById('controls_panel');
        if (controlsEl) {
            this.buildControls(controlsEl);
        }
    },

    cleanup: function() {
        cancelAnimationFrame(this.animId);
        if (this.canvas) {
            this.canvas.remove();
            this.canvas = null;
        }
    }
};
