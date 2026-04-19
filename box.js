window.Experiments = window.Experiments || {};

window.Experiments.box = {
    engine: null,
    render: null,
    runner: null,
    box: null,
    ground: null,
    isLocked: true,

    init: function(containerEl, controlsEl) {
        const { Engine, Render, Runner, World, Bodies, Body, Events, Composite } = Matter;

        // Clear previous canvas
        const canvasContainers = containerEl.querySelectorAll('canvas');
        canvasContainers.forEach(c => c.remove());

        // Create Engine with sleeping enabled for stability
        this.engine = Engine.create({ enableSleeping: true });
        this.engine.world.gravity.y = 1;

        const width = containerEl.clientWidth;
        const height = containerEl.clientHeight;

        // Create Renderer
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

        // Add Ground - Extra thick for collision stability
        this.ground = Bodies.rectangle(width / 2, height - 100, width * 5, 150, { 
            isStatic: true, 
            render: { fillStyle: '#1e293b' },
            label: 'ground'
        });
        
        // Massive walls to catch rogue boxes
        const wallLeft = Bodies.rectangle(-150, height/2, 300, height * 10, { isStatic: true });
        const wallRight = Bodies.rectangle(width + 150, height/2, 300, height * 10, { isStatic: true });

        World.add(this.engine.world, [this.ground, wallLeft, wallRight]);

        // Start engine
        Render.run(this.render);
        this.runner = Runner.create();
        Runner.run(this.runner, this.engine);

        this.buildControls(controlsEl);
        
        // Final initial setup (creates the first box)
        this.resetBox();

        // Update Stats loop
        Events.on(this.engine, 'afterUpdate', () => {
            if (!this.box || isNaN(this.box.position.x)) return;
            
            // Check for NaN explosion and auto-reset
            if (isNaN(this.box.position.x) || isNaN(this.box.velocity.x)) {
                console.warn("Physics NaN detected, auto-resetting box...");
                this.resetBox();
                return;
            }

            const speed = Math.round(this.box.speed * 10) / 10;
            const aX = this.box.force.x / this.box.mass;
            const aVal = Math.round(Math.abs(aX * 1000) * 10) / 10;
            
            const t = translations[currentLang];
            const txt = `${t.speed} ${speed} m/s | ${t.accel} ${aVal} m/s²`;
            window.updateStat(txt);
        });

        // Custom Drawing for Force Arrows
        Events.on(this.render, 'afterRender', () => {
            if (!this.box || isNaN(this.box.position.x)) return;
            const ctx = this.render.context;
            const t = translations[currentLang];
            this.drawForceArrows(ctx, t);
        });
    },

    createBoxBody: function(x, y, angle) {
        const { Bodies, World, Body } = Matter;
        const massVal = parseFloat(document.getElementById('input_mass')?.value || 10);
        const frictionVal = parseFloat(document.getElementById('input_surface')?.value || 0.1);

        // Remove old box if it exists
        if (this.box) {
            Matter.Composite.remove(this.engine.world, this.box);
        }

        // Create fresh box
        this.box = Bodies.rectangle(x, y, 100, 100, {
            friction: frictionVal,
            frictionStatic: frictionVal * 2,
            frictionAir: 0.01,
            restitution: 0.1,
            render: { fillStyle: '#3b82f6' },
            label: 'box'
        });

        // Set initial state
        Matter.Body.setMass(this.box, massVal);
        Matter.Body.setAngle(this.box, angle);
        Matter.Body.setStatic(this.box, true); // Start locked
        this.isLocked = true;

        World.add(this.engine.world, this.box);
    },

    drawForceArrows: function(ctx, t) {
        const boxPos = this.box.position;
        const forceVal = parseFloat(document.getElementById('input_force')?.value || 0);
        const angle = this.ground.angle;
        
        // --- 1. Blue: Applied Force ---
        if (forceVal > 0) {
            const arrowLen = forceVal * 0.8;
            this.drawArrow(ctx, boxPos.x, boxPos.y, boxPos.x + arrowLen, boxPos.y, '#3b82f6', t.f_applied);
        }

        // --- 2. Gravity & Components (Only when active/moving) ---
        if (!this.isLocked || this.box.speed > 0.1) {
            const gScale = 1.2; // Adjusted scale to keep vectors clearly visible on screen
            const weight = this.box.mass * 9.8;
            
            // Yellow: Total Gravity (Weight)
            const gLen = weight * gScale;
            this.drawArrow(ctx, boxPos.x, boxPos.y, boxPos.x, boxPos.y + gLen, '#fbbf24', t.f_weight);

            // Green: Normal Component (F_ny = mg * cos(theta))
            const fNormalLen = weight * Math.cos(angle) * gScale;
            // Normal is perpendicular to ramp: Vector (-sin(a), cos(a))
            const nx = boxPos.x - Math.sin(angle) * fNormalLen;
            const ny = boxPos.y + Math.cos(angle) * fNormalLen;
            this.drawArrow(ctx, boxPos.x, boxPos.y, nx, ny, '#10b981', t.f_normal);

            // Green: Parallel Component (F_gx = mg * sin(theta))
            const fParallelLen = weight * Math.sin(angle) * gScale;
            // Parallel is along the ramp slope: Vector (cos(a), sin(a))
            const px = boxPos.x + Math.cos(angle) * fParallelLen;
            const py = boxPos.y + Math.sin(angle) * fParallelLen;
            this.drawArrow(ctx, boxPos.x, boxPos.y, px, py, '#10b981', t.f_parallel);

            // --- 3. Red: Friction Force (Only when moving) ---
            if (this.box.speed > 0.1) {
                const frictionCoeff = this.box.friction;
                const normalForce = this.box.mass * 1.0; // simplified
                const maxFriction = frictionCoeff * normalForce * 100;
                
                const direction = -Math.sign(this.box.velocity.x);
                const frictionLen = Math.min(forceVal || maxFriction * 50, maxFriction * 50);
                
                if (Math.abs(frictionLen) > 5) {
                    this.drawArrow(ctx, boxPos.x, boxPos.y, boxPos.x + (frictionLen * direction), boxPos.y, '#ef4444', t.f_friction);
                }
            }
        }
    },

    drawArrow: function(ctx, fromx, fromy, tox, toy, color, label) {
        const headlen = 10;
        const dx = tox - fromx;
        const dy = toy - fromy;
        const angle = Math.atan2(dy, dx);

        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(fromx, fromy);
        ctx.lineTo(tox, toy);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(tox, toy);
        ctx.lineTo(tox - headlen * Math.cos(angle - Math.PI / 6), toy - headlen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(tox - headlen * Math.cos(angle + Math.PI / 6), toy - headlen * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();

        if (label) {
            ctx.font = 'bold 13px Cairo';
            // Slight offset to the right and bottom of the arrow head
            ctx.fillText(label, tox + 10, toy + 10);
        }
    },

    buildControls: function(controlsEl) {
        const t = translations[currentLang];
        controlsEl.innerHTML = `
            <div class="control-group">
                <label><span data-i18n="mass">${t.mass}</span> <span id="val_mass">10</span></label>
                <input type="range" id="input_mass" min="1" max="100" value="10">
            </div>
            <div class="control-group">
                <label><span data-i18n="force">${t.force}</span> <span id="val_force">50</span></label>
                <input type="range" id="input_force" min="0" max="300" step="10" value="50">
            </div>
            <div class="control-group">
                <label><span data-i18n="ramp_angle">${t.ramp_angle}</span> <span id="val_angle">0</span>°</label>
                <input type="range" id="input_angle" min="0" max="45" step="1" value="0">
            </div>
            <div class="control-group">
                <label><span data-i18n="surface">${t.surface}</span></label>
                <select id="input_surface" class="custom-select">
                    <option value="0.01" data-i18n="surf_ice">${t.surf_ice}</option>
                    <option value="0.1" data-i18n="surf_wood" selected>${t.surf_wood}</option>
                    <option value="0.4" data-i18n="surf_sand">${t.surf_sand}</option>
                </select>
            </div>
            <div class="flex gap-2">
                <button id="btn_push" class="btn-primary flex-1"><i class="fa-solid fa-hand-fist"></i> <span data-i18n="push">${t.push}</span></button>
                <button id="btn_pause" class="btn-primary btn-warning"><i class="fa-solid fa-pause"></i> <span data-i18n="pause">${t.pause}</span></button>
                <button id="btn_reset_pos" class="btn-primary"><i class="fa-solid fa-box-open"></i> <span data-i18n="reset_box">${t.reset_box}</span></button>
                <button id="btn_reset" class="btn-primary btn-danger"><i class="fa-solid fa-rotate-right"></i> <span data-i18n="reset">${t.reset}</span></button>
            </div>
        `;

        const inputMass = document.getElementById('input_mass');
        const inputAngle = document.getElementById('input_angle');
        const inputSurface = document.getElementById('input_surface');
        const inputForce = document.getElementById('input_force');

        inputMass.addEventListener('input', (e) => {
            document.getElementById('val_mass').innerText = e.target.value;
            // Nuclear fix: Recreate box when mass changes to ensure stability
            this.resetBox();
        });

        inputForce.addEventListener('input', (e) => {
            document.getElementById('val_force').innerText = e.target.value;
        });

        inputAngle.addEventListener('input', (e) => {
            const angleDeg = parseFloat(e.target.value);
            const angleRad = angleDeg * (Math.PI / 180);
            document.getElementById('val_angle').innerText = angleDeg;
            Matter.Body.setAngle(this.ground, angleRad);
            this.resetBox(); 
        });

        inputSurface.addEventListener('change', (e) => {
            // Nuclear fix: Recreate box when surface changes
            this.resetBox();
        });

        document.getElementById('btn_push').addEventListener('click', () => {
            if (!this.box || isNaN(this.box.position.x)) this.resetBox();
            
            const forceVal = parseFloat(inputForce.value);
            
            // Unlock box and clear any previous sleeping state
            Matter.Body.setStatic(this.box, false);
            this.isLocked = false;
            
            // Apply actual force vector
            const angle = this.ground.angle;
            const fMultiplier = 0.0025; // Balanced force factor
            const fx = Math.cos(angle) * forceVal * fMultiplier;
            const fy = Math.sin(angle) * forceVal * fMultiplier;
            
            Matter.Body.applyForce(this.box, this.box.position, { x: fx, y: fy });
            
            const pBtn = document.getElementById('btn_pause');
            if (pBtn) pBtn.innerHTML = `<i class="fa-solid fa-pause"></i> <span>${t.pause}</span>`;
        });

        document.getElementById('btn_pause').addEventListener('click', (e) => {
            if (!this.box) return;
            const wasLocked = this.box.isStatic;
            Matter.Body.setStatic(this.box, !wasLocked);
            this.isLocked = !wasLocked;
            e.currentTarget.innerHTML = wasLocked ? 
                `<i class="fa-solid fa-pause"></i> <span>${t.pause}</span>` : 
                `<i class="fa-solid fa-play"></i> <span>${t.resume}</span>`;
        });

        document.getElementById('btn_reset_pos').addEventListener('click', () => this.resetBox());
        
        document.getElementById('btn_reset').addEventListener('click', () => {
            inputAngle.value = 0;
            document.getElementById('val_angle').innerText = 0;
            inputForce.value = 50;
            document.getElementById('val_force').innerText = 50;
            Matter.Body.setAngle(this.ground, 0);
            this.resetBox();
        });
    },

    resetBox: function() {
        const height = this.render?.options.height || 600;
        const angle = this.ground?.angle || 0;
        
        const gx = this.ground?.position.x || 400;
        const gy = this.ground?.position.y || 500;
        
        // Exact surface calculation: 
        // Ground height 150 (half 75), Box height 100 (half 50) -> total 125
        const dist = 75 + 50 + 4; // 4px margin of error
        
        const startX = gx - Math.sin(angle) * dist;
        const startY = gy - Math.cos(angle) * dist;
        
        // RECREATION PATTERN: Create a brand new body instead of moving the old one
        this.createBoxBody(startX, startY, angle);
        
        const pBtn = document.getElementById('btn_pause');
        if (pBtn) pBtn.innerHTML = `<i class="fa-solid fa-pause"></i> <span>${t.pause}</span>`;
    },

    updateTranslations: function() {
        const controlsEl = document.getElementById('controls_panel');
        if (controlsEl) this.buildControls(controlsEl);
    },

    cleanup: function() {
        if (this.render) {
            Matter.Render.stop(this.render);
            this.render.canvas.remove();
        }
        if (this.runner) Matter.Runner.stop(this.runner);
        if (this.engine) Matter.Engine.clear(this.engine);
        this.box = null;
        this.ground = null;
    }
};
