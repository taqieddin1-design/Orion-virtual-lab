window.Experiments = window.Experiments || {};

window.Experiments['plates'] = {
    engine: null,
    render: null,
    runner: null,
    plateLeft: null,
    plateRight: null,
    isAnimating: false,
    animTime: 0,
    
    // state
    boundType: 'conv',
    densLeft: 0,
    densRight: 0,

    init: function(containerEl, controlsEl) {
        this.isAnimating = false;
        this.animTime = 0;

        const Engine = Matter.Engine,
              Render = Matter.Render,
              Runner = Matter.Runner,
              Bodies = Matter.Bodies,
              Composite = Matter.Composite,
              Events = Matter.Events;

        this.engine = Engine.create();
        this.engine.world.gravity.y = 0; // Top-down or cross-section without gravity interference

        const width = containerEl.clientWidth;
        const height = containerEl.clientHeight;

        this.render = Render.create({
            element: containerEl,
            engine: this.engine,
            options: {
                width,
                height,
                wireframes: false,
                background: '#451a03' // Dark magma background
            }
        });

        // Add Magma visual context
        Events.on(this.render, 'beforeRender', () => {
            const context = this.render.context;
            // Draw Magma gradient background
            const gradient = context.createLinearGradient(0, height/2, 0, height);
            gradient.addColorStop(0, '#7c2d12'); // dark red/orange
            gradient.addColorStop(1, '#ffedd5'); // bright heat
            context.fillStyle = gradient;
            context.fillRect(0, height/2 + 20, width, height);
        });

        this.buildControls(controlsEl);
        this.resetWorld(width, height);

        Render.run(this.render);
        this.runner = Runner.create();
        Runner.run(this.runner, this.engine);

        // Animation logic
        Events.on(this.engine, 'beforeUpdate', () => {
            if (!this.isAnimating) return;
            this.animTime += 1;
            
            const speed = 0.5;
            
            // Shake effect for transform
            if (this.boundType === 'trans') {
                containerEl.style.transform = `translate(${(Math.random()-0.5)*10}px, ${(Math.random()-0.5)*10}px)`;
            } else {
                containerEl.style.transform = 'translate(0px, 0px)';
            }

            if (this.boundType === 'conv') {
                // Convergent
                if (this.plateLeft.position.x + 150 < this.plateRight.position.x - 150) {
                    Matter.Body.translate(this.plateLeft, { x: speed, y: 0 });
                    Matter.Body.translate(this.plateRight, { x: -speed, y: 0 });
                } else {
                    // Collision mechanics
                    if (this.densLeft > this.densRight) {
                        // Left goes under
                        Matter.Body.translate(this.plateLeft, { x: speed, y: speed*0.5 });
                        Matter.Body.translate(this.plateRight, { x: -speed*0.1, y: 0 });
                    } else if (this.densRight > this.densLeft) {
                        // Right goes under
                        Matter.Body.translate(this.plateLeft, { x: speed*0.1, y: 0 });
                        Matter.Body.translate(this.plateRight, { x: -speed, y: speed*0.5 });
                    } else {
                        // Same density - just push against
                        Matter.Body.translate(this.plateLeft, { x: speed*0.2, y: 0 });
                        Matter.Body.translate(this.plateRight, { x: -speed*0.2, y: 0 });
                    }
                }
            } else if (this.boundType === 'div') {
                // Divergent
                Matter.Body.translate(this.plateLeft, { x: -speed, y: 0 });
                Matter.Body.translate(this.plateRight, { x: speed, y: 0 });
            } else if (this.boundType === 'trans') {
                // Transform - one up, one down
                Matter.Body.translate(this.plateLeft, { x: 0, y: speed });
                Matter.Body.translate(this.plateRight, { x: 0, y: -speed });
            }
        });

        // Visual Additions
        Events.on(this.render, 'afterRender', () => {
             const ctx = this.render.context;
             const center_x = width / 2;
             
             if (this.boundType === 'div' && this.isAnimating) {
                 // Draw erupting magma
                 let gapWidth = (this.plateRight.position.x - 150) - (this.plateLeft.position.x + 150);
                 if (gapWidth > 0) {
                     ctx.fillStyle = '#ef4444'; // Magma
                     ctx.beginPath();
                     ctx.moveTo(center_x, height / 2 - gapWidth*0.5);
                     ctx.lineTo(center_x - gapWidth/2, height/2 + 30);
                     ctx.lineTo(center_x + gapWidth/2, height/2 + 30);
                     ctx.fill();
                 }
             }

             if (this.boundType === 'conv' && this.isAnimating) {
                 // Check if collided
                 if (this.plateLeft.position.x + 150 >= this.plateRight.position.x - 150) {
                     let collisionTime = this.animTime - ((600 - 300) / 1); // rough estimate
                     if (collisionTime > 0) {
                         if (this.densLeft === this.densRight) {
                             // Draw Mountain forming in middle
                             const h = Math.min(collisionTime * 0.5, 100);
                             ctx.fillStyle = '#78716c';
                             ctx.beginPath();
                             ctx.moveTo(center_x, height/2 - h);
                             ctx.lineTo(center_x - 100, height/2 + 30);
                             ctx.lineTo(center_x + 100, height/2 + 30);
                             ctx.fill();
                         } else {
                             // Draw small mountain on lighter plate side
                             const h = Math.min(collisionTime * 0.3, 60);
                             const mX = this.densLeft > this.densRight ? center_x + 50 : center_x - 50;
                             ctx.fillStyle = '#78716c';
                             ctx.beginPath();
                             ctx.moveTo(mX, height/2 - h);
                             ctx.lineTo(mX - 60, height/2 + 30);
                             ctx.lineTo(mX + 60, height/2 + 30);
                             ctx.fill();
                             
                             // Draw trench marker
                             ctx.fillStyle = '#0284c7'; // water/trench
                             ctx.font = '16px Cairo';
                             ctx.fillText(translations[currentLang].logo.includes('أور') ? 'خندق محيطي' : 'Trench', center_x - 40, height/2 + 10);
                         }
                     }
                 }
             }
        });

        this.updateTranslations();
    },

    resetWorld: function(w, h) {
        Matter.Composite.clear(this.engine.world);
        Matter.Engine.clear(this.engine);
        
        this.animTime = 0;
        this.isAnimating = false;
        if(document.getElementById('experiment_container')) {
             document.getElementById('experiment_container').style.transform = 'translate(0,0)';
        }
        
        let icon = document.getElementById('btn_animate').querySelector('i');
        if (icon) icon.className = 'fa-solid fa-play';

        const Bodies = Matter.Bodies;
        const Composite = Matter.Composite;

        let leftColor = this.densLeft == 0 ? '#b45309' : '#0369a1';
        let rightColor = this.densRight == 0 ? '#b45309' : '#0369a1';

        // 300 width plates, placed symmetrically
        this.plateLeft = Bodies.rectangle(w / 2 - 160, h / 2, 300, 60, { 
            isStatic: true, 
            render: { fillStyle: leftColor, strokeStyle: '#000', lineWidth: 2 } 
        });
        
        this.plateRight = Bodies.rectangle(w / 2 + 160, h / 2, 300, 60, { 
            isStatic: true, 
            render: { fillStyle: rightColor, strokeStyle: '#000', lineWidth: 2 } 
        });

        Composite.add(this.engine.world, [this.plateLeft, this.plateRight]);
        
        if (window.updateStat) {
             window.updateStat(translations[currentLang].logo.includes('أور') ? "جاهز للمحاكاة" : "Ready");
        }
    },

    buildControls: function(controlsEl) {
        controlsEl.innerHTML = `
            <div class="control-group">
                <label><span data-i18n="type">Boundary Type</span></label>
                <select id="input_bound" class="custom-select">
                    <option value="conv" data-i18n="type_conv" selected>Convergent</option>
                    <option value="div" data-i18n="type_div">Divergent</option>
                    <option value="trans" data-i18n="type_trans">Transform</option>
                </select>
            </div>
            <div class="control-group">
                <label><span data-i18n="dens_right">Right Plate</span></label>
                <select id="input_dRight" class="custom-select">
                    <option value="0" data-i18n="dens_cont" selected>Continental</option>
                    <option value="1" data-i18n="dens_ocean">Oceanic</option>
                </select>
            </div>
            <div class="control-group">
                <label><span data-i18n="dens_left">Left Plate</span></label>
                <select id="input_dLeft" class="custom-select">
                    <option value="0" data-i18n="dens_cont" selected>Continental</option>
                    <option value="1" data-i18n="dens_ocean">Oceanic</option>
                </select>
            </div>
            <button id="btn_animate" class="btn-primary"><i class="fa-solid fa-play"></i> <span id="btn_anim_txt" data-i18n="animate">Animate</span></button>
            <button id="btn_plate_reset" class="btn-primary bg-slate-500 hover:bg-slate-400"><i class="fa-solid fa-rotate-right"></i> <span data-i18n="reset">Reset</span></button>
        `;

        document.getElementById('input_bound').addEventListener('change', (e) => {
            this.boundType = e.target.value;
            this.resetWorld(this.render.options.width, this.render.options.height);
        });

        document.getElementById('input_dLeft').addEventListener('change', (e) => {
            this.densLeft = parseInt(e.target.value);
            this.resetWorld(this.render.options.width, this.render.options.height);
        });

        document.getElementById('input_dRight').addEventListener('change', (e) => {
            this.densRight = parseInt(e.target.value);
            this.resetWorld(this.render.options.width, this.render.options.height);
        });

        document.getElementById('btn_animate').addEventListener('click', () => {
            this.isAnimating = !this.isAnimating;
            let icon = document.getElementById('btn_animate').querySelector('i');
            if(this.isAnimating) {
                if(icon) icon.className = 'fa-solid fa-pause';
                if (window.updateStat) {
                     window.updateStat(translations[currentLang].logo.includes('أور') ? "المحاكاة قيد التشغيل..." : "Animating...");
                }
            } else {
                if(icon) icon.className = 'fa-solid fa-play';
                if (window.updateStat) {
                     window.updateStat(translations[currentLang].logo.includes('أور') ? "متوقف" : "Paused");
                }
            }
        });

        document.getElementById('btn_plate_reset').addEventListener('click', () => {
            this.resetWorld(this.render.options.width, this.render.options.height);
        });
    },

    updateTranslations: function() {
        if(document.getElementById('btn_anim_txt')) {
            document.getElementById('btn_anim_txt').innerText = translations[currentLang].animate;
        }
    },

    cleanup: function() {
        this.isAnimating = false;
        if (document.getElementById('experiment_container')) {
             document.getElementById('experiment_container').style.transform = 'translate(0,0)';
        }
        if (this.render) {
            Matter.Render.stop(this.render);
            this.render.canvas.remove();
        }
        if (this.runner) {
            Matter.Runner.stop(this.runner);
        }
        if (this.engine) {
            Matter.Engine.clear(this.engine);
        }
    }
};
