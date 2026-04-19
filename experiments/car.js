window.Experiments = window.Experiments || {};

window.Experiments.car = {
    engine: null,
    render: null,
    runner: null,
    car: null,

    init: function(containerEl, controlsEl) {
        const { Engine, Render, Runner, World, Bodies, Body, Composite, Constraint, Events } = Matter;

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

        // Ground and Ramp
        const ground = Bodies.rectangle(width / 2, height - 100, width * 3, 50, { isStatic: true, render: { fillStyle: '#1e293b' } });
        const ramp = Bodies.rectangle(width / 2 + 300, height - 130, 400, 50, { 
            isStatic: true, 
            angle: -Math.PI / 12, // Slanted ramp
            render: { fillStyle: '#334155' } 
        });
        World.add(this.engine.world, [ground, ramp]);

        // Create simple Car (Composite)
        const carBody = Bodies.rectangle(150, height - 180, 160, 40, { mass: 20, render: { fillStyle: '#8b5cf6' } });
        const wheelA = Bodies.circle(100, height - 140, 20, { friction: 0.9, render: { fillStyle: '#fff' } });
        const wheelB = Bodies.circle(200, height - 140, 20, { friction: 0.9, render: { fillStyle: '#fff' } });

        const axelA = Constraint.create({
            bodyA: carBody,
            pointA: { x: -50, y: 20 },
            bodyB: wheelA,
            stiffness: 0.2
        });

        const axelB = Constraint.create({
            bodyA: carBody,
            pointA: { x: 50, y: 20 },
            bodyB: wheelB,
            stiffness: 0.2
        });

        this.car = Composite.create();
        Composite.add(this.car, [carBody, wheelA, wheelB, axelA, axelB]);
        World.add(this.engine.world, this.car);

        this.wheelA = wheelA;
        this.wheelB = wheelB;

        Render.run(this.render);
        this.runner = Runner.create();
        Runner.run(this.runner, this.engine);

        this.buildControls(controlsEl);

        Events.on(this.engine, 'afterUpdate', () => {
             const speed = Math.round(Math.abs(carBody.velocity.x));
             window.updateStat(translations[currentLang].speed + " " + speed + " m/s");
             
             // Endless scrolling effect or reset position
             if (carBody.position.x > width + 100) {
                 Matter.Composite.translate(this.car, { x: -width - 200, y: -50 });
             }
        });
    },

    buildControls: function(controlsEl) {
        controlsEl.innerHTML = `
            <div class="control-group">
                <label><span data-i18n="car_mass">Car Mass</span> <span id="val_car_mass">20</span></label>
                <input type="range" id="input_car_mass" min="10" max="100" value="20">
            </div>
            <div class="control-group">
                <label><span data-i18n="engineForce">Engine Power</span> <span id="val_car_eng">0.5</span></label>
                <input type="range" id="input_car_eng" min="0.1" max="5" step="0.1" value="0.5">
            </div>
            <button id="btn_gas" class="btn-primary"><i class="fa-solid fa-gas-pump"></i> <span data-i18n="push">Gas</span></button>
            <button id="btn_brake" class="btn-primary btn-danger"><i class="fa-solid fa-hand"></i> <span data-i18n="brake">Brake</span></button>
            <button id="btn_car_reset" class="btn-primary bg-slate-500 hover:bg-slate-400"><i class="fa-solid fa-rotate-right"></i> <span data-i18n="reset">Reset</span></button>
        `;

        // Handlers
        document.getElementById('input_car_mass').addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('val_car_mass').innerText = val;
            Matter.Body.setMass(this.car.bodies[0], val);
        });

        document.getElementById('input_car_eng').addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('val_car_eng').innerText = val;
        });

        let isGas = false;
        const gasBtn = document.getElementById('btn_gas');
        
        gasBtn.addEventListener('mousedown', () => isGas = true);
        gasBtn.addEventListener('mouseup', () => isGas = false);
        gasBtn.addEventListener('mouseleave', () => isGas = false);
        gasBtn.addEventListener('touchstart', (e) => { e.preventDefault(); isGas = true; });
        gasBtn.addEventListener('touchend', (e) => { e.preventDefault(); isGas = false; });

        Matter.Events.on(this.engine, 'beforeUpdate', () => {
            if (isGas) {
                const torque = parseFloat(document.getElementById('input_car_eng').value);
                this.wheelA.torque = torque;
                this.wheelB.torque = torque;
            }
        });

        document.getElementById('btn_brake').addEventListener('click', () => {
            Matter.Body.setAngularVelocity(this.wheelA, 0);
            Matter.Body.setAngularVelocity(this.wheelB, 0);
            Matter.Body.setVelocity(this.car.bodies[0], {x:0, y:0});
        });
        
        document.getElementById('btn_car_reset').addEventListener('click', () => {
            Matter.Composite.translate(this.car, { 
                x: 150 - this.car.bodies[0].position.x, 
                y: (this.render.options.height - 180) - this.car.bodies[0].position.y 
            });
            Matter.Body.setVelocity(this.car.bodies[0], {x:0, y:0});
        });
    },

    cleanup: function() {
        if (this.render) {
            Matter.Render.stop(this.render);
            this.render.canvas.remove();
        }
        if (this.runner) Matter.Runner.stop(this.runner);
        if (this.engine) Matter.Engine.clear(this.engine);
        this.car = null;
    }
};
