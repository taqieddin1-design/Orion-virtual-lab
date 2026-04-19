window.Experiments = window.Experiments || {};

window.Experiments.salinity = {
    engine: null,
    render: null,
    runner: null,
    poolBounds: [],
    fluidDensity: 1.0,
    temperature: 25,
    waterLevel: 0,

    init: function(containerEl, controlsEl) {
        const { Engine, Render, Runner, World, Bodies, Events, Composite } = Matter;

        // Clear previous canvas
        const canvasContainers = containerEl.querySelectorAll('canvas');
        canvasContainers.forEach(c => c.remove());

        this.engine = Engine.create({ enableSleeping: false }); // keep awake for fluid dynamics
        this.engine.world.gravity.y = 1;

        const width = containerEl.clientWidth;
        const height = containerEl.clientHeight;
        this.waterLevel = height * 0.45; // Water surface near middle

        this.render = Render.create({
            element: containerEl,
            engine: this.engine,
            options: {
                width,
                height,
                wireframes: false,
                background: 'transparent'
            }
        });

        // Physics Borders
        const ground = Bodies.rectangle(width / 2, height + 50, width * 2, 100, { isStatic: true, render: { fillStyle: '#1e293b' } });
        const wallLeft = Bodies.rectangle(-50, height/2, 100, height * 2, { isStatic: true, render: { fillStyle: '#1e293b' } });
        const wallRight = Bodies.rectangle(width + 50, height/2, 100, height * 2, { isStatic: true, render: { fillStyle: '#1e293b' } });

        this.poolBounds = [ground, wallLeft, wallRight];
        World.add(this.engine.world, this.poolBounds);

        Render.run(this.render);
        this.runner = Runner.create();
        Runner.run(this.runner, this.engine);

        this.buildControls(controlsEl);

        // Core Buoyancy Logic
        Events.on(this.engine, 'beforeUpdate', () => {
            const grav = this.engine.world.gravity;
            const bodies = Composite.allBodies(this.engine.world);

            bodies.forEach(body => {
                if (!body.isSalinityObj) return;

                const top = body.bounds.min.y;
                const bottom = body.bounds.max.y;
                
                // If touching the water
                if (bottom > this.waterLevel) {
                    let submerged_ratio = 0;
                    if (top >= this.waterLevel) {
                        submerged_ratio = 1; // fully submerged
                    } else {
                        submerged_ratio = (bottom - this.waterLevel) / (bottom - top); // partial
                    }

                    // Effective density based on base salinity and temperature
                    // Water density drops slightly as it heats, increases as it cools
                    const effDensity = this.fluidDensity * (1.0 - (this.temperature - 25) * 0.0015);

                    // Buoyant force calculation
                    // F_up = (fluid_density / body_density) * body.mass * gravity * submerged_ratio
                    const f_up = (effDensity / body.customDensity) * body.mass * (grav.y * grav.scale) * submerged_ratio;
                    
                    Matter.Body.applyForce(body, body.position, { x: 0, y: -f_up });

                    // Fluid drag (damping) proportional to submerged ratio and fluid density
                    const drag = 0.03 * effDensity * submerged_ratio;
                    Matter.Body.setVelocity(body, {
                        x: body.velocity.x * (1 - drag),
                        y: body.velocity.y * (1 - drag)
                    });
                    Matter.Body.setAngularVelocity(body, body.angularVelocity * (1 - drag));
                }
            });
        });

        // Water rendering
        Events.on(this.render, 'afterRender', () => {
            const ctx = this.render.context;
            const effDensity = this.fluidDensity * (1.0 - (this.temperature - 25) * 0.0015);
            
            // Adjust water color based on salinity
            const colorRatio = (this.fluidDensity - 1.0) / 0.25; 
            
            // Temperature color tint (Red for hot, Blue for cold)
            const tempDiff = this.temperature - 25;
            const rTemp = tempDiff > 0 ? (tempDiff * 2) : 0;
            const bTemp = tempDiff < 0 ? (Math.abs(tempDiff) * 2) : 0;

            const r = Math.min(255, 14 + (colorRatio * 20) + rTemp);
            const g = Math.max(0, 165 - (colorRatio * 40));
            const b = Math.min(255, 233 - (colorRatio * 20) + bTemp);
            const a = Math.max(0.3, Math.min(0.9, 0.5 + (colorRatio * 0.3) - (tempDiff * 0.002))); 

            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a})`;
            ctx.fillRect(0, this.waterLevel, width, height - this.waterLevel);

            // Draw surface line
            ctx.beginPath();
            ctx.moveTo(0, this.waterLevel);
            ctx.lineTo(width, this.waterLevel);
            ctx.strokeStyle = `rgba(${255}, ${255}, ${255}, 0.5)`;
            ctx.lineWidth = 3;
            ctx.stroke();

            // Render labels on bodies
            const bodies = Composite.allBodies(this.engine.world);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = 'bold 12px Cairo';
            
            bodies.forEach(body => {
                if (body.isSalinityObj && body.labelName) {
                    ctx.fillStyle = body.labelColor || '#ffffff';
                    ctx.fillText(body.labelName, body.position.x, body.position.y);
                }
            });

            // Status Text Overlay
            const t = translations[currentLang];
            ctx.font = 'bold 22px Cairo';
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            const txt = `${t.salinity || 'Salinity'}: ${effDensity.toFixed(3)} g/cm³ | ${t.temperature || 'Temp'}: ${this.temperature}°C`;
            
            // Text shadow
            ctx.shadowColor = "rgba(0,0,0,0.5)";
            ctx.shadowBlur = 10;
            ctx.textAlign = 'left';
            if(document.documentElement.dir === 'rtl') {
                ctx.textAlign = 'right';
                ctx.fillText(txt, width - 20, this.waterLevel + 40);
            } else {
                ctx.fillText(txt, 20, this.waterLevel + 40);
            }
            ctx.shadowBlur = 0;
        });

        // Dashboard Stats
        Events.on(this.engine, 'afterUpdate', () => {
            const effDensity = this.fluidDensity * (1.0 - (this.temperature - 25) * 0.0015);
            const t = translations[currentLang];
            const objCount = Composite.allBodies(this.engine.world).filter(b => b.isSalinityObj).length;
            window.updateStat(`${t.salinity || 'Salinity'}: ${effDensity.toFixed(3)} g/cm³ | ${t.dash_exp_count || 'Objects'}: ${objCount}`);
        });
    },

    spawnObj: function(type) {
        const { Bodies, Body, World } = Matter;
        const width = this.render.options.width;
        let density, w, h, color, labelName, labelColor, body, area;
        
        const x = width / 2 + (Math.random() * 300 - 150);
        const y = this.waterLevel - 150; // Drop from above water

        switch(type) {
            case 'human':
                density = 0.98; // Slightly less than 1 so they barely float in fresh water
                color = '#fde047'; labelName = ''; labelColor = '#000';
                
                // Compound body for a human figure
                const head = Bodies.circle(x, y - 35, 15, { render: { fillStyle: color } });
                const torso = Bodies.rectangle(x, y, 30, 45, { render: { fillStyle: '#3b82f6' }, chamfer: { radius: 5 } }); // Blue shirt
                const leftArm = Bodies.rectangle(x - 20, y, 10, 35, { render: { fillStyle: color }, chamfer: { radius: 5 } });
                const rightArm = Bodies.rectangle(x + 20, y, 10, 35, { render: { fillStyle: color }, chamfer: { radius: 5 } });
                const leftLeg = Bodies.rectangle(x - 8, y + 38, 12, 40, { render: { fillStyle: '#1e293b' }, chamfer: { radius: 3 } }); // Dark pants
                const rightLeg = Bodies.rectangle(x + 8, y + 38, 12, 40, { render: { fillStyle: '#1e293b' }, chamfer: { radius: 3 } });

                body = Body.create({
                    parts: [torso, head, leftArm, rightArm, leftLeg, rightLeg],
                    restitution: 0.1,
                    angle: (Math.random() - 0.5) * 0.5
                });
                area = 3600; // Approximate area for mass scaling
                break;
            case 'wood':
                density = 0.6; // High buoyancy
                w = 80; h = 40; 
                color = '#78350f'; labelName = currentLang === 'ar' ? 'خشب' : 'Wood'; labelColor = '#fff';
                body = Bodies.rectangle(x, y, w, h, { 
                    render: { fillStyle: color },
                    chamfer: { radius: 4 },
                    restitution: 0.1,
                    angle: (Math.random() - 0.5) * 0.5
                });
                area = w * h;
                break;
            case 'iron':
                density = 7.8; // Immediate sink
                w = 40; h = 40; 
                color = '#475569'; labelName = currentLang === 'ar' ? 'حديد' : 'Iron'; labelColor = '#fff';
                body = Bodies.rectangle(x, y, w, h, { 
                    render: { fillStyle: color },
                    chamfer: { radius: 4 },
                    restitution: 0.1,
                    angle: (Math.random() - 0.5) * 0.5
                });
                area = w * h;
                break;
        }

        const baseMass = density * (area / 1000); 
        
        body.customDensity = density; // Custom property for our logic
        body.isSalinityObj = true;
        body.labelName = labelName;
        body.labelColor = labelColor;
        
        Matter.Body.setMass(body, baseMass);

        World.add(this.engine.world, body);
    },

    buildControls: function(controlsEl) {
        const t = translations[currentLang];
        controlsEl.innerHTML = `
            <div class="control-group" style="min-w: 220px;">
                <label><span>${t.salinity || 'Salinity'}</span> <span id="val_sal">${this.fluidDensity.toFixed(2)}</span></label>
                <input type="range" id="input_sal" min="1.0" max="1.25" step="0.01" value="${this.fluidDensity}">
                <div class="flex justify-between text-[10px] text-slate-500 mt-1 uppercase font-bold tracking-wider">
                    <span>${t.sal_fresh || 'Fresh'}</span>
                    <span>${t.sal_dead_sea || 'Dead Sea'}</span>
                </div>
            </div>
            
            <div class="control-group" style="min-w: 220px;">
                <label><span>${t.temperature || 'Temperature'}</span> <span id="val_temp">${this.temperature}°C</span></label>
                <input type="range" id="input_temp" min="0" max="100" step="1" value="${this.temperature}">
                <div class="flex justify-between text-[10px] text-slate-500 mt-1 uppercase font-bold tracking-wider">
                    <span class="text-blue-400">${t.temp_cold || 'Cold (0°)'}</span>
                    <span class="text-red-400">${t.temp_hot || 'Hot (100°)'}</span>
                </div>
            </div>
            
            <div class="flex gap-3 min-w-[300px]">
                <button class="btn-primary flex-1 btn-warning drop-btn" data-type="human" style="background:#b45309;">
                    <i class="fa-solid fa-person"></i> <span>${t.drop_human || 'Drop Human'}</span>
                </button>
                <button class="btn-primary flex-1 drop-btn" data-type="wood" style="background:#451a03; border-color:#78350f;">
                    <i class="fa-solid fa-tree"></i> <span>${t.drop_wood || 'Drop Wood'}</span>
                </button>
                <button class="btn-primary flex-1 drop-btn" data-type="iron" style="background:#1e293b; border-color:#475569;">
                    <i class="fa-solid fa-cube"></i> <span>${t.drop_iron || 'Drop Iron'}</span>
                </button>
            </div>
            
            <div class="flex gap-2">
                <button id="btn_clear_pool" class="btn-primary btn-danger">
                    <i class="fa-solid fa-trash"></i> <span>${t.clear_pool || 'Clear Pool'}</span>
                </button>
            </div>
        `;

        const inputSal = document.getElementById('input_sal');
        inputSal.addEventListener('input', (e) => {
            this.fluidDensity = parseFloat(e.target.value);
            document.getElementById('val_sal').innerText = this.fluidDensity.toFixed(2);
            this.wakeObjects();
        });

        const inputTemp = document.getElementById('input_temp');
        inputTemp.addEventListener('input', (e) => {
            this.temperature = parseInt(e.target.value);
            document.getElementById('val_temp').innerText = this.temperature + '°C';
            this.wakeObjects();
        });

        controlsEl.querySelectorAll('.drop-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const type = e.currentTarget.getAttribute('data-type');
                this.spawnObj(type);
            });
        });

        document.getElementById('btn_clear_pool').addEventListener('click', () => {
            const bodies = Matter.Composite.allBodies(this.engine.world).filter(b => b.isSalinityObj);
            bodies.forEach(b => Matter.World.remove(this.engine.world, b));
        });
    },

    wakeObjects: function() {
        const bodies = Matter.Composite.allBodies(this.engine.world).filter(b => b.isSalinityObj);
        bodies.forEach(b => Matter.Body.setAwake(b, true));
    },

    updateTranslations: function() {
        const controlsEl = document.getElementById('controls_panel');
        if (controlsEl) this.buildControls(controlsEl);
        
        // Update labels on existing bodies if needed
        const bodies = Matter.Composite.allBodies(this.engine.world).filter(b => b.isSalinityObj);
        bodies.forEach(body => {
            if(body.customDensity === 0.98) body.labelName = currentLang === 'ar' ? 'إنسان' : 'Human';
            if(body.customDensity === 0.6) body.labelName = currentLang === 'ar' ? 'خشب' : 'Wood';
            if(body.customDensity === 7.8) body.labelName = currentLang === 'ar' ? 'حديد' : 'Iron';
        });
    },

    cleanup: function() {
        if (this.render) {
            Matter.Render.stop(this.render);
            this.render.canvas.remove();
        }
        if (this.runner) Matter.Runner.stop(this.runner);
        if (this.engine) Matter.Engine.clear(this.engine);
        this.poolBounds = [];
    }
};
