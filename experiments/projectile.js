window.Experiments = window.Experiments || {};

window.Experiments.projectile = {
    engine: null,
    render: null,
    runner: null,
    ball: null,
    isPaused: false,

    init: function(containerEl, controlsEl) {
        this.isPaused = false;
        const { Engine, Render, Runner, World, Bodies, Body, Events } = Matter;

        const canvasContainers = containerEl.querySelectorAll('canvas');
        canvasContainers.forEach(c => c.remove());

        this.engine = Engine.create();
        const width = containerEl.clientWidth;
        const height = containerEl.clientHeight;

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

        // Ground
        const ground = Bodies.rectangle(width / 2, height - 50, width, 50, { isStatic: true, render: { fillStyle: '#1e293b' } });
        
        // Cannon pedestal
        const pedestal = Bodies.rectangle(100, height - 100, 50, 50, { isStatic: true, render: { fillStyle: '#475569' } });

        this.ball = Bodies.circle(100, height - 150, 15, { 
            restitution: 0.5,
            density: 0.04,
            render: { fillStyle: 'transparent', lineWidth: 0 } 
        });

        World.add(this.engine.world, [ground, pedestal, this.ball]);

        Render.run(this.render);
        this.runner = Runner.create();
        Runner.run(this.runner, this.engine);

        this.buildControls(controlsEl);

        let frameCount = 0;
        Events.on(this.engine, 'afterUpdate', () => {
             const h = Math.round(height - 150 - this.ball.position.y);
             const heightTxt = h > 0 ? h : 0;
             window.updateStat("Height: " + heightTxt + " m");

             // Draw trajectory dots when moving
             if (this.ball.speed > 0.5) {
                frameCount++;
                if (frameCount % 10 === 0) {
                    const dot = Bodies.circle(this.ball.position.x, this.ball.position.y, 2, {
                        isStatic: true,
                        isSensor: true,
                        isDot: true,
                        render: { fillStyle: 'rgba(239, 68, 68, 0.5)' }
                    });
                    World.add(this.engine.world, dot);
                }
             }
        });

        Events.on(this.render, 'afterRender', () => {
            const ctx = this.render.context;
            if (this.ball) {
                const pos = this.ball.position;
                
                // --- 1. Draw 3D Professional Ball Overlay ---
                const radius = this.ball.circleRadius;
                ctx.save();
                const grad = ctx.createRadialGradient(pos.x - radius*0.3, pos.y - radius*0.3, radius*0.1, pos.x, pos.y, radius);
                grad.addColorStop(0, '#93c5fd'); // very light blue 
                grad.addColorStop(1, '#1d4ed8'); // deep true blue
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, radius, 0, 2 * Math.PI);
                ctx.fillStyle = grad;
                ctx.shadowColor = 'rgba(29, 78, 216, 0.8)';
                ctx.shadowBlur = 12;
                ctx.fill();
                ctx.restore();
                // ---------------------------------------------
            
                if (this.ball.speed > 0.1 || this.isPaused) {
                    ctx.beginPath();
                    ctx.strokeStyle = 'rgba(59, 130, 246, 0.4)';
                    ctx.lineWidth = 1;
                    ctx.setLineDash([5, 5]); 
                    ctx.moveTo(pos.x, 0);
                    ctx.lineTo(pos.x, height);
                    ctx.moveTo(0, pos.y);
                    ctx.lineTo(width, pos.y);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    const h = Math.round(height - 150 - this.ball.position.y);
                    const actualX = Math.round(pos.x - 100);
                    ctx.fillStyle = '#fff';
                    ctx.font = "14px bold Orbitron";
                    ctx.fillText(`X: ${actualX}m  Y: ${h > 0 ? h : 0}m`, pos.x + 20, pos.y - 20);

                    // --- 2. Draw Professional Blue Vectors ---
                    const vx = this.ball.velocity.x;
                    const vy = this.ball.velocity.y;
                    
                    if (this.ball.speed > 1 && pos.y < height - 60) {
                        const scale = 12; // Length multiplier
                        const arrowSize = 8;
                        const vColor = '#3b82f6'; // Bright Blue
                        
                        ctx.strokeStyle = vColor;
                        ctx.fillStyle = vColor;
                        ctx.lineWidth = 3;

                        // X Vector
                        ctx.beginPath();
                        ctx.moveTo(pos.x, pos.y);
                        const endX = pos.x + vx * scale;
                        ctx.lineTo(endX, pos.y);
                        ctx.stroke();
                        // X Arrowhead
                        ctx.beginPath();
                        ctx.moveTo(endX + (vx > 0 ? arrowSize : -arrowSize), pos.y);
                        ctx.lineTo(endX, pos.y - arrowSize*0.6);
                        ctx.lineTo(endX, pos.y + arrowSize*0.6);
                        ctx.fill();

                        // Y Vector 
                        ctx.beginPath();
                        ctx.moveTo(pos.x, pos.y);
                        const endY = pos.y + vy * scale;
                        ctx.lineTo(pos.x, endY);
                        ctx.stroke();
                        // Y Arrowhead
                        ctx.beginPath();
                        ctx.moveTo(pos.x, endY + (vy > 0 ? arrowSize : -arrowSize));
                        ctx.lineTo(pos.x - arrowSize*0.6, endY);
                        ctx.lineTo(pos.x + arrowSize*0.6, endY);
                        ctx.fill();
                    }
                }
            }
        });
    },

    buildControls: function(controlsEl) {
        controlsEl.innerHTML = `
            <div class="control-group">
                <label><span data-i18n="gravity">Planet</span></label>
                <select id="input_grav" class="custom-select">
                    <option value="1" data-i18n="grav_earth" selected>Earth</option>
                    <option value="0.16" data-i18n="grav_moon">Moon</option>
                    <option value="2.5" data-i18n="grav_jupiter">Jupiter</option>
                </select>
            </div>
            <div class="control-group">
                <label><span data-i18n="angle">Angle</span> <span id="val_angle">45</span>°</label>
                <input type="range" id="input_angle" min="0" max="90" value="45">
            </div>
            <div class="control-group">
                <label><span data-i18n="velocity">Velocity</span> <span id="val_vel">20</span></label>
                <input type="range" id="input_vel" min="5" max="200" value="20">
            </div>
            <button id="btn_fire" class="btn-primary"><i class="fa-solid fa-fire text-orange-300"></i> <span id="btn_fire_txt" data-i18n="fire">Fire!</span></button>
            <button id="btn_pause_proj" class="btn-primary btn-warning"><i class="fa-solid fa-pause"></i> <span id="btn_pause_txt" data-i18n="pause">Pause</span></button>
            <button id="btn_proj_reset" class="btn-primary bg-slate-500 hover:bg-slate-400"><i class="fa-solid fa-rotate-right"></i> <span data-i18n="reset">Reset</span></button>
        `;

        document.getElementById('input_grav').addEventListener('change', (e) => {
            this.engine.world.gravity.y = parseFloat(e.target.value);
        });

        document.getElementById('input_angle').addEventListener('input', (e) => {
            document.getElementById('val_angle').innerText = e.target.value;
        });

        document.getElementById('input_vel').addEventListener('input', (e) => {
            document.getElementById('val_vel').innerText = e.target.value;
        });

        document.getElementById('btn_fire').addEventListener('click', () => {
            const angle = parseFloat(document.getElementById('input_angle').value);
            const vel = parseFloat(document.getElementById('input_vel').value);
            
            // Clear previous trajectory markers
            const bodies = Matter.Composite.allBodies(this.engine.world);
            const dots = bodies.filter(b => b.isDot);
            Matter.World.remove(this.engine.world, dots);

            // Re-position ball
            Matter.Body.setPosition(this.ball, { x: 100, y: this.render.options.height - 150 });
            Matter.Body.setVelocity(this.ball, { x: 0, y: 0 });

            // Convert angle to radians
            const rad = angle * (Math.PI / 180);
            
            // Calculate Force Vector (up and right)
            const forceX = Math.cos(rad) * (vel * 0.01);
            const forceY = -Math.sin(rad) * (vel * 0.01);

            Matter.Body.applyForce(this.ball, this.ball.position, { x: forceX, y: forceY });
        });

        document.getElementById('btn_pause_proj').addEventListener('click', (e) => {
            this.isPaused = !this.isPaused;
            const txtSpan = document.getElementById('btn_pause_txt');
            const icon = document.getElementById('btn_pause_proj').querySelector('i');
            if (this.isPaused) {
                Matter.Runner.stop(this.runner);
                if(txtSpan) txtSpan.innerText = translations[currentLang].resume;
                if(icon) icon.className = 'fa-solid fa-play';
            } else {
                Matter.Runner.run(this.runner, this.engine);
                if(txtSpan) txtSpan.innerText = translations[currentLang].pause;
                if(icon) icon.className = 'fa-solid fa-pause';
            }
        });

        document.getElementById('btn_proj_reset').addEventListener('click', () => {
            Matter.Body.setPosition(this.ball, { x: 100, y: this.render.options.height - 150 });
            Matter.Body.setVelocity(this.ball, { x: 0, y: 0 });
        });
    },

    updateTranslations: function() {
        if(document.getElementById('btn_fire_txt')) {
            document.getElementById('btn_fire_txt').innerText = translations[currentLang].fire;
        }
        if(document.getElementById('btn_pause_txt')) {
            document.getElementById('btn_pause_txt').innerText = this.isPaused ? translations[currentLang].resume : translations[currentLang].pause;
            const icon = document.getElementById('btn_pause_proj').querySelector('i');
            if(icon) {
                icon.className = this.isPaused ? 'fa-solid fa-play' : 'fa-solid fa-pause';
            }
        }
    },

    cleanup: function() {
        if (this.render) {
            Matter.Render.stop(this.render);
            this.render.canvas.remove();
        }
        if (this.runner) Matter.Runner.stop(this.runner);
        if (this.engine) Matter.Engine.clear(this.engine);
        this.ball = null;
    }
};
