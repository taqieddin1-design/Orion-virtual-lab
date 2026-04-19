window.Experiments = window.Experiments || {};

window.Experiments['redox'] = {
    container: null,
    controlsEl: null,
    animId: null,

    // Three.js instances
    scene: null,
    camera: null,
    renderer: null,
    composer: null,
    controls: null,

    // State
    mode: 'galvanic', // 'galvanic' or 'direct'
    isRunning: false,
    progress: 0,
    
    // Objects
    galvanicGroup: null,
    directGroup: null,
    electronParticles: null,
    ionParticles: null,
    
    // Materials that update
    znStripMat: null,
    cuStripMat: null,
    cuSolutionMat: null,
    znSolutionMat: null,
    directZnStripMat: null,
    directSolutionMat: null,

    init: function(containerEl, controlsEl) {
        this.container = containerEl;
        this.controlsEl = controlsEl;
        this.isRunning = false;
        this.progress = 0;
        this.mode = 'galvanic';

        this.initThreeJS();
        this.buildScene();
        this.buildControls(controlsEl);
        
        this.loop();
    },

    initThreeJS: function() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x050508);
        this.scene.fog = new THREE.FogExp2(0x050508, 0.02);

        this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
        this.camera.position.set(0, 8, 20); // Moved camera closer from (0, 15, 30) to make it larger

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;
        this.container.appendChild(this.renderer.domElement);

        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxPolarAngle = Math.PI / 2 - 0.05; // Don't go below ground
        this.controls.minDistance = 5;
        this.controls.maxDistance = 40;

        // Post-processing for Glow (UnrealBloom)
        const renderScene = new THREE.RenderPass(this.scene, this.camera);
        // Reduce bloom strength for better clarity but keep it "Unreal"
        const bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(width, height), 0.7, 0.4, 0.4);
        
        this.composer = new THREE.EffectComposer(this.renderer);
        this.composer.addPass(renderScene);
        this.composer.addPass(bloomPass);

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
        this.scene.add(ambientLight);

        const spotLight = new THREE.SpotLight(0xffffff, 1.2);
        spotLight.position.set(0, 20, 10);
        spotLight.angle = Math.PI / 3;
        spotLight.penumbra = 0.5;
        this.scene.add(spotLight);

        const pointLight1 = new THREE.PointLight(0x60a5fa, 0.6, 50);
        pointLight1.position.set(-10, 5, 0);
        this.scene.add(pointLight1);
        
        const pointLight2 = new THREE.PointLight(0xf59e0b, 0.6, 50);
        pointLight2.position.set(10, 5, 0);
        this.scene.add(pointLight2);

        // Grid/Table
        const gridHelper = new THREE.GridHelper(50, 50, 0x334155, 0x1e293b);
        gridHelper.position.y = -0.01;
        this.scene.add(gridHelper);

        // Resize handler
        this.onWindowResize = () => {
            if (!this.container) return;
            const w = this.container.clientWidth;
            const h = this.container.clientHeight;
            this.camera.aspect = w / h;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(w, h);
            this.composer.setSize(w, h);
        };
        window.addEventListener('resize', this.onWindowResize);
    },

    buildScene: function() {
        // Create the two modes groups
        this.galvanicGroup = new THREE.Group();
        this.directGroup = new THREE.Group();
        this.scene.add(this.galvanicGroup);
        this.scene.add(this.directGroup);

        this.buildGalvanicCell();
        this.buildDirectReaction();
        this.createParticles();

        this.updateModeVisibility();
    },

    createBeaker: function(x, z, label) {
        const group = new THREE.Group();
        group.position.set(x, 0, z);

        // Glass material
        const glassMat = new THREE.MeshPhysicalMaterial({
            color: 0xbdd4e7,
            metalness: 0.1,
            roughness: 0.1,
            transmission: 0.2,
            opacity: 0.25,
            transparent: true,
            thickness: 0.5,
            side: THREE.DoubleSide
        });

        const cylinderGeo = new THREE.CylinderGeometry(3, 3, 6, 32, 1, true);
        const glassMesh = new THREE.Mesh(cylinderGeo, glassMat);
        glassMesh.position.y = 3;
        group.add(glassMesh);

        // Bottom
        const bottomGeo = new THREE.CircleGeometry(3, 32);
        const bottomMesh = new THREE.Mesh(bottomGeo, glassMat);
        bottomMesh.rotation.x = -Math.PI / 2;
        group.add(bottomMesh);

        return group;
    },

    buildGalvanicCell: function() {
        // Left beaker (Zn)
        const leftBeaker = this.createBeaker(-6, 0, 'Zn');
        this.galvanicGroup.add(leftBeaker);

        // Right beaker (Cu)
        const rightBeaker = this.createBeaker(6, 0, 'Cu');
        this.galvanicGroup.add(rightBeaker);

        // Liquids
        this.znSolutionMat = new THREE.MeshPhysicalMaterial({
            color: 0xffffff, // Clear/whiteish for ZnSO4
            transmission: 0.2,
            opacity: 0.3,
            transparent: true,
            roughness: 0.1
        });
        const znLiquid = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 4.5, 32), this.znSolutionMat);
        znLiquid.position.set(-6, 2.25, 0);
        this.galvanicGroup.add(znLiquid);

        this.cuSolutionMat = new THREE.MeshPhysicalMaterial({
            color: 0x1d4ed8, // Deep Blue for CuSO4
            transmission: 0.2,
            opacity: 0.5,
            transparent: true,
            roughness: 0.1
        });
        const cuLiquid = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 4.5, 32), this.cuSolutionMat);
        cuLiquid.position.set(6, 2.25, 0);
        this.galvanicGroup.add(cuLiquid);

        // Electrodes
        this.znStripMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.5 }); // Darker zinc
        const znStrip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 7, 0.2), this.znStripMat);
        znStrip.position.set(-6, 3.5, 0);
        this.galvanicGroup.add(znStrip);

        this.cuStripMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, metalness: 0.6, roughness: 0.4 }); // Deeper orange copper
        const cuStrip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 7, 0.2), this.cuStripMat);
        cuStrip.position.set(6, 3.5, 0);
        this.galvanicGroup.add(cuStrip);

        // Salt Bridge
        const bridgeCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-4.5, 3, 0),
            new THREE.Vector3(-4.5, 7, 0),
            new THREE.Vector3(4.5, 7, 0),
            new THREE.Vector3(4.5, 3, 0)
        ]);
        const bridgeGeo = new THREE.TubeGeometry(bridgeCurve, 20, 0.4, 8, false);
        const bridgeMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, opacity: 0.3, transparent: true, roughness: 0.1 });
        const saltBridge = new THREE.Mesh(bridgeGeo, bridgeMat);
        this.galvanicGroup.add(saltBridge);

        // Wires
        const wireCurveLeft = new THREE.CatmullRomCurve3([new THREE.Vector3(-6, 7, 0), new THREE.Vector3(-6, 10, 0), new THREE.Vector3(-1.5, 10.5, 0)]);
        const wireCurveRight = new THREE.CatmullRomCurve3([new THREE.Vector3(6, 7, 0), new THREE.Vector3(6, 10, 0), new THREE.Vector3(1.5, 10.5, 0)]);
        const wireMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
        
        this.galvanicGroup.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurveLeft, 20, 0.08, 8, false), wireMat));
        this.galvanicGroup.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurveRight, 20, 0.08, 8, false), wireMat));

        // Voltmeter
        const meterGroup = new THREE.Group();
        meterGroup.position.set(0, 10.5, 0);
        
        const meterBody = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 1), new THREE.MeshStandardMaterial({color: 0x1e293b}));
        meterGroup.add(meterBody);
        
        const meterScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.2), new THREE.MeshBasicMaterial({color: 0x0f172a}));
        meterScreen.position.set(0, 0, 0.51);
        meterGroup.add(meterScreen);

        // Voltmeter needle (will animate)
        this.meterNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.02), new THREE.MeshBasicMaterial({color: 0xef4444}));
        this.meterNeedle.position.set(0, -0.4, 0.52);
        this.meterNeedle.rotation.z = Math.PI / 4; // Initial 0 V position
        meterGroup.add(this.meterNeedle);

        this.galvanicGroup.add(meterGroup);
    },

    buildDirectReaction: function() {
        // Direct Reaction (Zinc in Copper Sulfate)
        const beaker = this.createBeaker(0, 0, 'Mix');
        this.directGroup.add(beaker);

        // Liquid
        this.directSolutionMat = new THREE.MeshPhysicalMaterial({
            color: 0x1d4ed8, // Deep Blue
            transmission: 0.2,
            opacity: 0.5,
            transparent: true,
            roughness: 0.1
        });
        const liquid = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 4.5, 32), this.directSolutionMat);
        liquid.position.set(0, 2.25, 0);
        this.directGroup.add(liquid);

        // Strip
        this.directZnStripMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.5 });
        const strip = new THREE.Mesh(new THREE.BoxGeometry(2, 7, 0.2), this.directZnStripMat);
        strip.position.set(0, 3.5, 0);
        this.directGroup.add(strip);
    },

    createParticles: function() {
        // Electrons in wire
        const eGeo = new THREE.SphereGeometry(0.15, 8, 8);
        const eMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa });
        
        this.galvanicElectrons = new THREE.Group();
        for (let i = 0; i < 20; i++) {
            const e = new THREE.Mesh(eGeo, eMat);
            e.userData = { t: Math.random() }; // Parametric position 0 to 1
            this.galvanicElectrons.add(e);
        }
        this.galvanicGroup.add(this.galvanicElectrons);

        // Direct reflection particles (sparks/bubbles)
        this.directParticles = new THREE.Group();
        const pMat = new THREE.MeshBasicMaterial({ color: 0xb45309 }); // Copper color precipitating
        for(let i = 0; i < 40; i++) {
            const p = new THREE.Mesh(new THREE.SphereGeometry(Math.random()*0.1+0.05, 8,8), pMat);
            p.position.set((Math.random()-0.5)*2, Math.random()*4, (Math.random()-0.5)*0.5);
            p.userData = { offset: Math.random() * Math.PI*2, speed: Math.random()*0.02 + 0.01 };
            this.directParticles.add(p);
        }
        this.directGroup.add(this.directParticles);
    },

    updateModeVisibility: function() {
        if (this.mode === 'galvanic') {
            this.galvanicGroup.visible = true;
            this.directGroup.visible = false;
        } else {
            this.galvanicGroup.visible = false;
            this.directGroup.visible = true;
        }
        this.resetRxn();
    },

    startRxn: function() {
        this.isRunning = true;
    },

    stopRxn: function() {
        this.isRunning = false;
    },

    resetRxn: function() {
        this.isRunning = false;
        this.progress = 0;

        // Reset materials
        if (this.znStripMat) this.znStripMat.color.setHex(0x64748b);
        if (this.cuStripMat) this.cuStripMat.color.setHex(0xc2410c);
        if (this.znSolutionMat) this.znSolutionMat.color.setHex(0xffffff);
        if (this.cuSolutionMat) this.cuSolutionMat.color.setHex(0x1d4ed8);
        
        if (this.directZnStripMat) this.directZnStripMat.color.setHex(0x64748b);
        if (this.directSolutionMat) this.directSolutionMat.color.setHex(0x1d4ed8);
        
        if (this.meterNeedle) this.meterNeedle.rotation.z = Math.PI / 4; // 0 V
    },

    buildControls: function(controlsEl) {
        const t = translations[currentLang];
        controlsEl.innerHTML = `
            <div class="control-group">
                <label><span data-i18n="redox_mode">${t.redox_mode || 'Experiment Mode'}</span></label>
                <select id="input_redox_mode" class="custom-select w-64">
                    <option value="galvanic" data-i18n="mode_galvanic">${t.mode_galvanic || 'Galvanic Cell'}</option>
                    <option value="direct" data-i18n="mode_direct">${t.mode_direct || 'Direct Reaction'}</option>
                </select>
            </div>
            
            <div class="flex gap-4">
                <button id="btn_redox_start" class="btn-primary flex items-center gap-2">
                    <i class="fa-solid fa-play text-emerald-400"></i> <span data-i18n="start_rxn">${t.start_rxn || 'Start Rxn'}</span>
                </button>
                <button id="btn_redox_stop" class="btn-primary bg-slate-500 hover:bg-slate-400">
                    <i class="fa-solid fa-pause"></i> <span data-i18n="stop_rxn">${t.stop_rxn || 'Stop'}</span>
                </button>
                <button id="btn_redox_reset" class="btn-primary bg-[#333] hover:bg-[#444]">
                    <i class="fa-solid fa-rotate-right"></i> <span data-i18n="reset_rxn">${t.reset_rxn || 'Reset'}</span>
                </button>
            </div>
            
            <div class="w-full mt-4 glass-panel p-4 text-center rounded-lg">
                <p id="rxn_info" class="text-brand-400 font-bold text-sm"></p>
            </div>
        `;

        document.getElementById('input_redox_mode').addEventListener('change', (e) => {
            this.mode = e.target.value;
            this.updateModeVisibility();
            this.updateInfoText();
        });

        document.getElementById('btn_redox_start').addEventListener('click', () => this.startRxn());
        document.getElementById('btn_redox_stop').addEventListener('click', () => this.stopRxn());
        document.getElementById('btn_redox_reset').addEventListener('click', () => this.resetRxn());

        this.updateInfoText();
    },
    
    updateInfoText: function() {
        const t = translations[currentLang];
        const infoEl = document.getElementById('rxn_info');
        if (!infoEl) return;
        
        if (this.mode === 'galvanic') {
            infoEl.innerText = t.info_galvanic || "Galvanic Cell: Electrons flow through the wire to reduce Cu ions.";
        } else {
            infoEl.innerText = t.info_direct || "Direct Rxn: Zinc directly displaces Copper in the solution without wire.";
        }
    },

    updateTranslations: function() {
        const controlsEl = document.getElementById('controls_panel');
        if (controlsEl) {
            const savedMode = this.mode;
            this.buildControls(controlsEl);
            document.getElementById('input_redox_mode').value = savedMode;
            this.updateInfoText();
        }
    },

    loop: function() {
        if (!this.renderer) return;

        // Animation update
        if (this.isRunning && this.progress < 1) {
            this.progress += 0.002;
            window.updateStat(`${(this.progress * 100).toFixed(1)}%`);

            if (this.mode === 'galvanic') {
                // Voltmeter needle (1.1 Volts for Zn/Cu)
                // From initial PI/4 (0V) to -PI/4 (~2V full scale). 1.1V is about 0 to left.
                this.meterNeedle.rotation.z = Math.PI / 4 - (1.1 / 2) * (Math.PI / 2);

                // Anode (Zn) gets smaller/darker
                this.znStripMat.color.setHex(0x64748b).lerp(new THREE.Color(0x1e293b), this.progress);
                
                // Cathode (Cu) gets thicker/brighter crust
                this.cuStripMat.color.setHex(0xc2410c).lerp(new THREE.Color(0xf59e0b), this.progress);

                // Solution colors fade
                this.cuSolutionMat.color.setHex(0x1d4ed8).lerp(new THREE.Color(0x93c5fd), this.progress); // Blue fades as Cu2+ is used

                // Electrons movement along the path
                const pathA = new THREE.CatmullRomCurve3([new THREE.Vector3(-6, 7, 0), new THREE.Vector3(-6, 10, 0), new THREE.Vector3(-1.5, 10.5, 0)]);
                const pathB = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.5, 10.5, 0), new THREE.Vector3(1.5, 10.5, 0)]); // through voltmeter conceptually
                const pathC = new THREE.CatmullRomCurve3([new THREE.Vector3(1.5, 10.5, 0), new THREE.Vector3(6, 10, 0), new THREE.Vector3(6, 7, 0)]);
                
                this.galvanicElectrons.children.forEach(e => {
                    e.userData.t += 0.01;
                    if (e.userData.t > 1) e.userData.t = 0;
                    
                    const t = e.userData.t;
                    let pos;
                    if (t < 0.45) {
                        pos = pathA.getPointAt(t / 0.45);
                    } else if (t < 0.55) {
                        // In meter (hide or skip)
                        pos = pathB.getPointAt((t - 0.45) / 0.1);
                    } else {
                        pos = pathC.getPointAt((t - 0.55) / 0.45);
                    }
                    e.position.copy(pos);
                    e.visible = this.progress < 1; 
                });

            } else if (this.mode === 'direct') {
                // Direct reaction
                // Cu forms on Zn strip, blue color fades
                const startCu = new THREE.Color(0xc2410c);
                const startZn = new THREE.Color(0x64748b);
                this.directZnStripMat.color.copy(startZn).lerp(startCu, this.progress);
                
                this.directSolutionMat.color.setHex(0x1d4ed8).lerp(new THREE.Color(0xffffff), this.progress);

                // Particles on surface
                this.directParticles.children.forEach(p => {
                    p.userData.offset += p.userData.speed;
                    p.position.y -= p.userData.speed * 2;
                    if (p.position.y < 0) p.position.y = 4;
                    // stick to strip horizontally
                    p.position.x = (Math.sin(p.userData.offset) * 0.1) + ((p.position.x > 0) ? 1.05 : -1.05);
                });
            }
        }

        this.controls.update();
        this.composer.render();

        this.animId = requestAnimationFrame(() => this.loop());
    },

    cleanup: function() {
        this.isRunning = false;
        cancelAnimationFrame(this.animId);
        window.removeEventListener('resize', this.onWindowResize);

        if (this.renderer) {
            this.container.removeChild(this.renderer.domElement);
            this.renderer.dispose();
            this.renderer = null;
        }

        if (this.scene) {
            this.scene.clear();
        }
    }
};
