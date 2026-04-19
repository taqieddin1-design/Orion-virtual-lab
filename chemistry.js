window.Experiments = window.Experiments || {};

window.Experiments['chemistry'] = {
    canvas: null,
    ctx: null,
    animId: null,

    selectedAcid: null,
    selectedBase: null,
    isMixing: false,
    mixProgress: 0,
    pH: 7,
    targetPH: 7,
    bubbles: [],
    steamParticles: [],
    liquidColor: { r: 64, g: 164, b: 223 }, // neutral blue water
    targetColor: { r: 64, g: 164, b: 223 },
    reactionText: '',
    shakeOffset: 0,
    glowIntensity: 0,

    chemicals: {
        acids: [
            { id: 'hcl', nameAr: 'حمض الهيدروكلوريك (HCl)', nameEn: 'Hydrochloric Acid (HCl)', pH: 1, color: { r: 255, g: 60, b: 60 } },
            { id: 'vinegar', nameAr: 'خل (CH₃COOH)', nameEn: 'Vinegar (CH₃COOH)', pH: 3, color: { r: 255, g: 180, b: 50 } },
            { id: 'lemon', nameAr: 'عصير ليمون', nameEn: 'Lemon Juice', pH: 2, color: { r: 255, g: 230, b: 50 } },
        ],
        bases: [
            { id: 'naoh', nameAr: 'هيدروكسيد الصوديوم (NaOH)', nameEn: 'Sodium Hydroxide (NaOH)', pH: 14, color: { r: 100, g: 80, b: 220 } },
            { id: 'baking', nameAr: 'بيكربونات الصودا (NaHCO₃)', nameEn: 'Baking Soda (NaHCO₃)', pH: 9, color: { r: 200, g: 220, b: 255 } },
            { id: 'ammonia', nameAr: 'أمونيا (NH₃)', nameEn: 'Ammonia (NH₃)', pH: 11, color: { r: 150, g: 220, b: 180 } },
        ]
    },

    reactions: {
        'hcl+naoh': { eq: 'HCl + NaOH → NaCl + H₂O', nameAr: 'ملح الطعام + ماء', nameEn: 'Table Salt + Water', pH: 7, intense: true },
        'hcl+baking': { eq: 'HCl + NaHCO₃ → NaCl + H₂O + CO₂↑', nameAr: 'ملح + ماء + غاز CO₂', nameEn: 'Salt + Water + CO₂ Gas', pH: 6, intense: true },
        'hcl+ammonia': { eq: 'HCl + NH₃ → NH₄Cl', nameAr: 'كلوريد الأمونيوم', nameEn: 'Ammonium Chloride', pH: 5, intense: false },
        'vinegar+naoh': { eq: 'CH₃COOH + NaOH → CH₃COONa + H₂O', nameAr: 'أسيتات الصوديوم + ماء', nameEn: 'Sodium Acetate + Water', pH: 8, intense: false },
        'vinegar+baking': { eq: 'CH₃COOH + NaHCO₃ → CO₂↑ + H₂O + NaCH₃COO', nameAr: 'فوران شديد + غاز CO₂', nameEn: 'Strong fizz + CO₂ Gas', pH: 7, intense: true },
        'vinegar+ammonia': { eq: 'CH₃COOH + NH₃ → CH₃COONH₄', nameAr: 'أسيتات الأمونيوم', nameEn: 'Ammonium Acetate', pH: 7, intense: false },
        'lemon+naoh': { eq: 'C₆H₈O₇ + 3NaOH → Na₃C₆H₅O₇ + 3H₂O', nameAr: 'سيترات الصوديوم + ماء', nameEn: 'Sodium Citrate + Water', pH: 8, intense: false },
        'lemon+baking': { eq: 'C₆H₈O₇ + NaHCO₃ → CO₂↑ + H₂O + NaC₆H₇O₇', nameAr: 'فوران + غاز CO₂', nameEn: 'Fizz + CO₂ Gas', pH: 6, intense: true },
        'lemon+ammonia': { eq: 'C₆H₈O₇ + NH₃ → (NH₄)₃C₆H₅O₇', nameAr: 'سيترات الأمونيوم', nameEn: 'Ammonium Citrate', pH: 7, intense: false },
    },

    init: function(containerEl, controlsEl) {
        this.isMixing = false;
        this.mixProgress = 0;
        this.pH = 7;
        this.targetPH = 7;
        this.bubbles = [];
        this.steamParticles = [];
        this.selectedAcid = null;
        this.selectedBase = null;
        this.reactionText = '';
        this.liquidColor = { r: 64, g: 164, b: 223 };
        this.targetColor = { r: 64, g: 164, b: 223 };
        this.shakeOffset = 0;
        this.glowIntensity = 0;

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

        this.buildControls(controlsEl);
        this.loop();
    },

    loop: function() {
        if (!this.canvas) return;
        this.update();
        this.draw();
        this.animId = requestAnimationFrame(() => this.loop());
    },

    update: function() {
        const w = this.canvas.width;
        const h = this.canvas.height;

        // Smooth pH transition
        this.pH += (this.targetPH - this.pH) * 0.02;

        // Smooth color transition
        this.liquidColor.r += (this.targetColor.r - this.liquidColor.r) * 0.03;
        this.liquidColor.g += (this.targetColor.g - this.liquidColor.g) * 0.03;
        this.liquidColor.b += (this.targetColor.b - this.liquidColor.b) * 0.03;

        // Mixing animation
        if (this.isMixing && this.mixProgress < 100) {
            this.mixProgress += 0.5;
            this.shakeOffset = Math.sin(this.mixProgress * 0.5) * (5 - this.mixProgress * 0.04);
            this.glowIntensity = Math.min(1, this.mixProgress / 50);

            // Generate bubbles during mixing
            if (Math.random() > 0.3) {
                const beakerCenterX = w / 2;
                const beakerBottom = h * 0.75;
                this.bubbles.push({
                    x: beakerCenterX + (Math.random() - 0.5) * 120,
                    y: beakerBottom - Math.random() * 30,
                    r: 2 + Math.random() * 6,
                    speed: 1 + Math.random() * 3,
                    opacity: 0.4 + Math.random() * 0.5,
                    wobble: Math.random() * Math.PI * 2
                });
            }

            // Generate steam for intense reactions
            const reaction = this.getCurrentReaction();
            if (reaction && reaction.intense && this.mixProgress > 20 && Math.random() > 0.4) {
                this.steamParticles.push({
                    x: w / 2 + (Math.random() - 0.5) * 80,
                    y: h * 0.38,
                    r: 5 + Math.random() * 10,
                    speed: 0.5 + Math.random() * 1.5,
                    opacity: 0.6,
                    life: 60
                });
            }
        }

        if (this.mixProgress >= 100) {
            this.shakeOffset *= 0.95;
            this.glowIntensity *= 0.98;
        }

        // Update bubbles
        for (let i = this.bubbles.length - 1; i >= 0; i--) {
            let b = this.bubbles[i];
            b.y -= b.speed;
            b.x += Math.sin(b.wobble += 0.05) * 0.5;
            b.opacity -= 0.008;
            if (b.opacity <= 0 || b.y < h * 0.35) {
                this.bubbles.splice(i, 1);
            }
        }

        // Update steam
        for (let i = this.steamParticles.length - 1; i >= 0; i--) {
            let s = this.steamParticles[i];
            s.y -= s.speed;
            s.x += Math.sin(s.life * 0.1) * 0.8;
            s.r += 0.2;
            s.opacity -= 0.012;
            s.life--;
            if (s.life <= 0 || s.opacity <= 0) {
                this.steamParticles.splice(i, 1);
            }
        }

        // Update stat display
        const phText = `pH: ${this.pH.toFixed(1)}`;
        const typeText = this.pH < 6.5 ? (currentLang === 'ar' ? ' (حمضي)' : ' (Acidic)') :
                         this.pH > 7.5 ? (currentLang === 'ar' ? ' (قاعدي)' : ' (Basic)') :
                         (currentLang === 'ar' ? ' (متعادل)' : ' (Neutral)');
        window.updateStat(phText + typeText);
    },

    getCurrentReaction: function() {
        if (!this.selectedAcid || !this.selectedBase) return null;
        const key = this.selectedAcid.id + '+' + this.selectedBase.id;
        return this.reactions[key] || null;
    },

    draw: function() {
        const w = this.canvas.width;
        const h = this.canvas.height;
        const ctx = this.ctx;

        ctx.clearRect(0, 0, w, h);

        // Dark lab background
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#0a0a14');
        bgGrad.addColorStop(1, '#111122');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Grid lines for lab feel
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.03)';
        ctx.lineWidth = 1;
        for (let i = 0; i < w; i += 40) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
        }
        for (let i = 0; i < h; i += 40) {
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
        }

        // Draw pH Scale on the left
        this.drawPHScale(ctx, 40, h * 0.1, 30, h * 0.75);

        // Draw Beaker (centered)
        this.drawBeaker(ctx, w, h);

        // Draw Bubbles
        for (let b of this.bubbles) {
            ctx.beginPath();
            ctx.arc(b.x + this.shakeOffset, b.y, b.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${b.opacity * 0.4})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(255, 255, 255, ${b.opacity * 0.6})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }

        // Draw Steam
        for (let s of this.steamParticles) {
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(200, 210, 230, ${s.opacity * 0.3})`;
            ctx.fill();
        }

        // Draw Reaction Equation
        if (this.reactionText) {
            ctx.save();
            ctx.font = 'bold 18px Orbitron, monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + this.glowIntensity * 0.5})`;
            ctx.shadowColor = '#3b82f6';
            ctx.shadowBlur = 15 * this.glowIntensity;
            ctx.fillText(this.reactionText, w / 2, h * 0.15);
            ctx.restore();

            // Product name
            const reaction = this.getCurrentReaction();
            if (reaction && this.mixProgress > 30) {
                ctx.save();
                ctx.font = '16px Cairo, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#94a3b8';
                const name = currentLang === 'ar' ? reaction.nameAr : reaction.nameEn;
                ctx.fillText('→ ' + name, w / 2, h * 0.20);
                ctx.restore();
            }
        }

        // Draw chemical labels on sides
        this.drawChemicalLabels(ctx, w, h);
    },

    drawPHScale: function(ctx, x, y, barWidth, barHeight) {
        // pH gradient bar
        const phColors = [
            { stop: 0, color: '#dc2626' },     // pH 0 - strong acid
            { stop: 0.14, color: '#f97316' },   // pH 2
            { stop: 0.28, color: '#facc15' },   // pH 4
            { stop: 0.43, color: '#84cc16' },   // pH 6
            { stop: 0.50, color: '#22c55e' },   // pH 7 - neutral
            { stop: 0.57, color: '#06b6d4' },   // pH 8
            { stop: 0.71, color: '#3b82f6' },   // pH 10
            { stop: 0.85, color: '#6366f1' },   // pH 12
            { stop: 1.0, color: '#7c3aed' },    // pH 14 - strong base
        ];

        const grad = ctx.createLinearGradient(x, y, x, y + barHeight);
        phColors.forEach(c => grad.addColorStop(c.stop, c.color));

        // Bar background
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(x - 2, y - 2, barWidth + 4, barHeight + 4);

        ctx.fillStyle = grad;
        ctx.fillRect(x, y, barWidth, barHeight);

        // pH labels
        ctx.font = '10px Orbitron';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 14; i++) {
            const posY = y + (i / 14) * barHeight;
            ctx.fillText(i.toString(), x - 5, posY + 4);
            // Tick mark
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.fillRect(x, posY, barWidth, 1);
            ctx.fillStyle = '#94a3b8';
        }

        // Current pH indicator (arrow)
        const indicatorY = y + (this.pH / 14) * barHeight;
        ctx.save();
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(x + barWidth + 5, indicatorY);
        ctx.lineTo(x + barWidth + 15, indicatorY - 6);
        ctx.lineTo(x + barWidth + 15, indicatorY + 6);
        ctx.closePath();
        ctx.fill();

        ctx.font = 'bold 14px Orbitron';
        ctx.textAlign = 'left';
        ctx.fillText(this.pH.toFixed(1), x + barWidth + 18, indicatorY + 5);
        ctx.restore();

        // "pH" Label
        ctx.save();
        ctx.font = 'bold 12px Orbitron';
        ctx.fillStyle = '#60a5fa';
        ctx.textAlign = 'center';
        ctx.fillText('pH', x + barWidth / 2, y - 10);
        ctx.restore();
    },

    drawBeaker: function(ctx, w, h) {
        const cx = w / 2 + this.shakeOffset;
        const beakerW = 180;
        const beakerH = 250;
        const beakerTop = h * 0.38;
        const beakerLeft = cx - beakerW / 2;

        // Beaker glass body
        ctx.save();

        // Glow effect during reaction
        if (this.glowIntensity > 0) {
            ctx.shadowColor = `rgb(${Math.round(this.liquidColor.r)}, ${Math.round(this.liquidColor.g)}, ${Math.round(this.liquidColor.b)})`;
            ctx.shadowBlur = 30 * this.glowIntensity;
        }

        // Beaker outline
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(beakerLeft, beakerTop);
        ctx.lineTo(beakerLeft, beakerTop + beakerH);
        ctx.lineTo(beakerLeft + beakerW, beakerTop + beakerH);
        ctx.lineTo(beakerLeft + beakerW, beakerTop);
        ctx.stroke();

        // Beaker rim
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.7)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(beakerLeft - 10, beakerTop);
        ctx.lineTo(beakerLeft + beakerW + 10, beakerTop);
        ctx.stroke();

        // Liquid fill
        const liquidLevel = beakerH * 0.65;
        const liquidTop = beakerTop + beakerH - liquidLevel;
        const lGrad = ctx.createLinearGradient(0, liquidTop, 0, beakerTop + beakerH);
        const r = Math.round(this.liquidColor.r);
        const g = Math.round(this.liquidColor.g);
        const b = Math.round(this.liquidColor.b);
        lGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.6)`);
        lGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.85)`);

        ctx.fillStyle = lGrad;
        ctx.fillRect(beakerLeft + 2, liquidTop, beakerW - 4, liquidLevel - 2);

        // Liquid surface highlight
        ctx.fillStyle = `rgba(255, 255, 255, 0.1)`;
        ctx.fillRect(beakerLeft + 2, liquidTop, beakerW - 4, 3);

        // Measurement lines on beaker
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
            const my = beakerTop + beakerH - (i + 1) * (beakerH / 6);
            ctx.beginPath();
            ctx.moveTo(beakerLeft + 5, my);
            ctx.lineTo(beakerLeft + 25, my);
            ctx.stroke();
        }

        ctx.restore();

        // Lab table surface
        const tableY = beakerTop + beakerH + 5;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, tableY, w, h - tableY);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.05)';
        ctx.fillRect(0, tableY, w, 3);
    },

    drawChemicalLabels: function(ctx, w, h) {
        if (!this.selectedAcid && !this.selectedBase) return;

        ctx.save();
        ctx.font = '13px Cairo, sans-serif';
        ctx.textAlign = 'center';

        // Acid label (left)
        if (this.selectedAcid) {
            const name = currentLang === 'ar' ? this.selectedAcid.nameAr : this.selectedAcid.nameEn;
            ctx.fillStyle = `rgb(${this.selectedAcid.color.r}, ${this.selectedAcid.color.g}, ${this.selectedAcid.color.b})`;
            ctx.fillText(name, w * 0.2, h * 0.88);
            ctx.fillStyle = '#64748b';
            ctx.fillText(`pH ${this.selectedAcid.pH}`, w * 0.2, h * 0.92);
        }

        // Base label (right)
        if (this.selectedBase) {
            const name = currentLang === 'ar' ? this.selectedBase.nameAr : this.selectedBase.nameEn;
            ctx.fillStyle = `rgb(${this.selectedBase.color.r}, ${this.selectedBase.color.g}, ${this.selectedBase.color.b})`;
            ctx.fillText(name, w * 0.8, h * 0.88);
            ctx.fillStyle = '#64748b';
            ctx.fillText(`pH ${this.selectedBase.pH}`, w * 0.8, h * 0.92);
        }

        ctx.restore();
    },

    mix: function() {
        if (!this.selectedAcid || !this.selectedBase) return;

        this.isMixing = true;
        this.mixProgress = 0;
        this.bubbles = [];
        this.steamParticles = [];

        const reaction = this.getCurrentReaction();
        if (reaction) {
            this.reactionText = reaction.eq;
            this.targetPH = reaction.pH;

            // Calculate resulting color (blend of both chemicals)
            const a = this.selectedAcid.color;
            const b = this.selectedBase.color;
            this.targetColor = {
                r: (a.r + b.r) / 2,
                g: (a.g + b.g) / 2,
                b: (a.b + b.b) / 2
            };
        }
    },

    resetExperiment: function() {
        this.isMixing = false;
        this.mixProgress = 0;
        this.pH = 7;
        this.targetPH = 7;
        this.bubbles = [];
        this.steamParticles = [];
        this.selectedAcid = null;
        this.selectedBase = null;
        this.reactionText = '';
        this.liquidColor = { r: 64, g: 164, b: 223 };
        this.targetColor = { r: 64, g: 164, b: 223 };
        this.shakeOffset = 0;
        this.glowIntensity = 0;

        // Reset selects
        const acidSel = document.getElementById('input_acid');
        const baseSel = document.getElementById('input_base');
        if (acidSel) acidSel.value = '';
        if (baseSel) baseSel.value = '';
    },

    buildControls: function(controlsEl) {
        const t = translations[currentLang];
        const acids = this.chemicals.acids;
        const bases = this.chemicals.bases;

        const acidOptions = acids.map(a => {
            const name = currentLang === 'ar' ? a.nameAr : a.nameEn;
            return `<option value="${a.id}">${name}</option>`;
        }).join('');

        const baseOptions = bases.map(b => {
            const name = currentLang === 'ar' ? b.nameAr : b.nameEn;
            return `<option value="${b.id}">${name}</option>`;
        }).join('');

        controlsEl.innerHTML = `
            <div class="control-group">
                <label><span data-i18n="select_acid">${t.select_acid || 'Select Acid'}</span></label>
                <select id="input_acid" class="custom-select">
                    <option value="" data-i18n="choose">${t.choose || '-- Choose --'}</option>
                    ${acidOptions}
                </select>
            </div>
            <div class="control-group">
                <label><span data-i18n="select_base">${t.select_base || 'Select Base'}</span></label>
                <select id="input_base" class="custom-select">
                    <option value="" data-i18n="choose">${t.choose || '-- Choose --'}</option>
                    ${baseOptions}
                </select>
            </div>
            <button id="btn_mix" class="btn-primary"><i class="fa-solid fa-flask text-emerald-300"></i> <span data-i18n="mix">${t.mix || 'Mix!'}</span></button>
            <button id="btn_chem_reset" class="btn-primary bg-slate-500 hover:bg-slate-400"><i class="fa-solid fa-rotate-right"></i> <span data-i18n="reset">${t.reset || 'Reset'}</span></button>
        `;

        document.getElementById('input_acid').addEventListener('change', (e) => {
            const id = e.target.value;
            this.selectedAcid = acids.find(a => a.id === id) || null;
            if (this.selectedAcid && !this.isMixing) {
                this.targetPH = this.selectedAcid.pH;
                this.targetColor = { ...this.selectedAcid.color };
            }
        });

        document.getElementById('input_base').addEventListener('change', (e) => {
            const id = e.target.value;
            this.selectedBase = bases.find(b => b.id === id) || null;
            if (this.selectedBase && !this.selectedAcid && !this.isMixing) {
                this.targetPH = this.selectedBase.pH;
                this.targetColor = { ...this.selectedBase.color };
            }
        });

        document.getElementById('btn_mix').addEventListener('click', () => {
            this.mix();
        });

        document.getElementById('btn_chem_reset').addEventListener('click', () => {
            this.resetExperiment();
        });
    },

    updateTranslations: function() {
        // Rebuild controls with new language
        const controlsEl = document.getElementById('controls_panel');
        if (controlsEl) {
            const savedAcid = this.selectedAcid;
            const savedBase = this.selectedBase;
            this.buildControls(controlsEl);
            // Restore selections
            if (savedAcid) {
                document.getElementById('input_acid').value = savedAcid.id;
                this.selectedAcid = savedAcid;
            }
            if (savedBase) {
                document.getElementById('input_base').value = savedBase.id;
                this.selectedBase = savedBase;
            }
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
