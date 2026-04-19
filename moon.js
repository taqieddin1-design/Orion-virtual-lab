window.Experiments = window.Experiments || {};

window.Experiments['moon'] = {
    container: null,
    controlsPanel: null,
    animId: null,

    // Three.js objects
    scene: null,
    camera: null,
    renderer: null,
    composer: null,
    moonMesh: null,
    earthMesh: null,
    cloudsMesh: null,
    orbitControls: null,
    stars: null,

    // Cinematic Travel State
    isTraveling: false,
    travelState: 'moon',
    targetCamPos: null,
    targetOrbitPos: null,

    // State
    autoRotate: true,
    rotationSpeed: 0.002,

    init: function(containerEl, controlsEl) {
        this.container = containerEl;
        this.controlsPanel = controlsEl;

        // Initialize Three.js Scene
        this.setupScene();
        this.buildMoon();
        this.buildEarth();
        this.buildStars();
        this.buildUI();

        // Handle window resize
        this.onResize = this.onResize.bind(this);
        window.addEventListener('resize', this.onResize);

        // Start Loop
        this.loop();
    },

    setupScene: function() {
        // Clear container
        this.container.innerHTML = '';
        this.container.style.position = 'relative';
        this.container.style.backgroundColor = '#000'; // Space background
        this.container.style.overflow = 'hidden';

        // Scene
        this.scene = new THREE.Scene();
        // Add a subtle dark blue/purple ambient fog for cinematic feel
        this.scene.fog = new THREE.FogExp2(0x020205, 0.015);

        // Camera
        const width = this.container.clientWidth || 800;
        const height = this.container.clientHeight || 600;
        this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        this.camera.position.set(0, 0, 35); // Initial zoom

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Cap pixel ratio for performance
        // Filmic tone mapping for realistic lighting
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;
        
        this.container.appendChild(this.renderer.domElement);

        // POST PROCESSING COMPOSER
        const renderScene = new THREE.RenderPass(this.scene, this.camera);
        
        // Bloom pass (Resolution, strength, radius, threshold)
        // This will make illuminated crater edges glow brightly
        const bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(width, height), 0.5, 0.4, 0.6);

        // Film pass (noise intensity, scanline intensity, scanlines, grayscale)
        // Adds a cinematic realistic telescope camera grain
        const filmPass = new THREE.FilmPass(0.35, 0.025, 648, false);

        this.composer = new THREE.EffectComposer(this.renderer);
        this.composer.addPass(renderScene);
        this.composer.addPass(bloomPass);
        this.composer.addPass(filmPass);

        // OrbitControls
        this.orbitControls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.orbitControls.enableDamping = true; // Smooth inertia
        this.orbitControls.dampingFactor = 0.05;
        this.orbitControls.minDistance = 15; // Prevent zooming inside the moon
        this.orbitControls.maxDistance = 60; // Prevent zooming out entirely
        this.orbitControls.enablePan = false;

        // Lights
        // Strong directional light (The Sun)
        const sunLight = new THREE.DirectionalLight(0xfff4e5, 2.0); // Slightly warm
        sunLight.position.set(20, 10, 20);
        this.scene.add(sunLight);

        // Soft ambient light (Earthshine / Starlight)
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.05); 
        this.scene.add(ambientLight);

        // Subtle blue rim light from opposite side
        const rimLight = new THREE.DirectionalLight(0x4466ff, 0.3);
        rimLight.position.set(-20, -10, -20);
        this.scene.add(rimLight);
    },

    buildMoon: function() {
        // Upgraded High density sphere geometry (128 segments) for silhouette realism
        const geometry = new THREE.SphereGeometry(10, 128, 128);
        
        const textureLoader = new THREE.TextureLoader();
        
        const moonTextureUrl = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/moon_1024.jpg';
        
        const material = new THREE.MeshStandardMaterial({
            color: 0xdddddd, // Brighter base to catch bloom better
            roughness: 0.9,  
            metalness: 0.05   
        });

        // Load texture asynchronously
        textureLoader.load(moonTextureUrl, (texture) => {
            // Anisotropic filtering makes texture vastly sharper at grazing angles
            texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
            material.map = texture;
            material.bumpMap = texture;
            material.bumpScale = 0.25; // Deeper craters
            material.needsUpdate = true;
        });

        this.moonMesh = new THREE.Mesh(geometry, material);
        // Tilt the moon slightly
        this.moonMesh.rotation.z = Math.PI / 180 * 5; 
        
        this.scene.add(this.moonMesh);
    },

    buildEarth: function() {
        // Position Earth far away
        const earthPos = new THREE.Vector3(-150, 0, 0);

        // Earth is ~3.6x larger than the moon, but we use an aesthetic scale of 28
        const geometry = new THREE.SphereGeometry(28, 128, 128);
        const textureLoader = new THREE.TextureLoader();

        // High quality NASA 2K earth maps from mrdoob examples
        const earthColor = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg';
        const earthSpecular = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_specular_2048.jpg';
        const earthNormal = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_normal_2048.jpg';
        const earthClouds = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png';

        const material = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.6,
            metalness: 0.1
        });

        textureLoader.load(earthColor, (texture) => { texture.anisotropy = 4; material.map = texture; material.needsUpdate = true; });
        textureLoader.load(earthSpecular, (texture) => { material.roughnessMap = texture; material.metalnessMap = texture; material.needsUpdate = true; });
        textureLoader.load(earthNormal, (texture) => { material.normalMap = texture; material.needsUpdate = true; });

        this.earthMesh = new THREE.Mesh(geometry, material);
        this.earthMesh.position.copy(earthPos);
        this.earthMesh.rotation.z = Math.PI / 180 * 23.5; // Earth axial tilt
        this.scene.add(this.earthMesh);

        // Cloud Layer (Slightly larger sphere)
        const cloudGeom = new THREE.SphereGeometry(28.3, 128, 128);
        const cloudMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.8,
            roughness: 1.0,
            depthWrite: false
        });

        textureLoader.load(earthClouds, (texture) => {
            texture.anisotropy = 4;
            cloudMat.map = texture;
            cloudMat.alphaMap = texture; // Use colors as transparency
            cloudMat.needsUpdate = true;
        });

        this.cloudsMesh = new THREE.Mesh(cloudGeom, cloudMat);
        this.cloudsMesh.position.copy(earthPos);
        this.cloudsMesh.rotation.z = Math.PI / 180 * 23.5;
        this.scene.add(this.cloudsMesh);
    },

    buildStars: function() {
        const starGeom = new THREE.BufferGeometry();
        const starCount = 3000;
        const posArray = new Float32Array(starCount * 3);

        for(let i = 0; i < starCount * 3; i++) {
            // Spread stars far away
            posArray[i] = (Math.random() - 0.5) * 200;
        }

        starGeom.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
        const starMat = new THREE.PointsMaterial({
            size: 0.1,
            color: 0xffffff,
            transparent: true,
            opacity: 0.7,
            sizeAttenuation: true
        });

        this.stars = new THREE.Points(starGeom, starMat);
        this.scene.add(this.stars);
    },

    buildUI: function() {
        this.controlsPanel.innerHTML = `
            <div class="control-group">
                <label data-i18n="speed">Speed:</label>
                <input type="range" id="moon_speed" min="0" max="0.02" step="0.001" value="0.002">
            </div>
            <div class="control-group">
                <button id="moon_toggle_rot" class="btn-primary">
                    <i class="fa-solid fa-pause"></i> <span id="moon_rot_lbl">إيقاف الدوران</span>
                </button>
            </div>
            <div class="control-group flex flex-row gap-2">
                <button id="btn_travel_earth" class="btn-primary btn-warning text-[11px] px-3">
                    <i class="fa-solid fa-earth-americas"></i> <span data-i18n="travel_earth">السفر إلى الأرض</span>
                </button>
                <button id="btn_travel_moon" class="btn-primary text-[11px] px-3">
                    <i class="fa-solid fa-moon"></i> <span data-i18n="travel_moon">العودة للقمر</span>
                </button>
            </div>
            <div class="control-group justify-center text-slate-400 text-xs">
                <p><i class="fa-solid fa-mouse"></i> اسحب للتدوير | <i class="fa-solid fa-scroll"></i> للتكبير</p>
            </div>
        `;

        const speedSlider = document.getElementById('moon_speed');
        const toggleBtn = document.getElementById('moon_toggle_rot');
        const rotLbl = document.getElementById('moon_rot_lbl');

        speedSlider.addEventListener('input', (e) => {
            this.rotationSpeed = parseFloat(e.target.value);
            if(this.rotationSpeed > 0 && !this.autoRotate) {
                this.autoRotate = true;
                toggleBtn.querySelector('i').className = 'fa-solid fa-pause';
                rotLbl.innerText = currentLang === 'ar' ? 'إيقاف الدوران' : 'Pause Rotation';
            }
        });

        toggleBtn.addEventListener('click', () => {
            this.autoRotate = !this.autoRotate;
            if (this.autoRotate) {
                toggleBtn.querySelector('i').className = 'fa-solid fa-pause';
                rotLbl.innerText = currentLang === 'ar' ? 'إيقاف الدوران' : 'Pause Rotation';
            } else {
                toggleBtn.querySelector('i').className = 'fa-solid fa-play';
                rotLbl.innerText = currentLang === 'ar' ? 'تشغيل الدوران' : 'Resume Rotation';
            }
        });

        const btnEarth = document.getElementById('btn_travel_earth');
        const btnMoon = document.getElementById('btn_travel_moon');

        btnEarth.addEventListener('click', () => {
            if (this.travelState === 'earth' || this.isTraveling) return;
            this.isTraveling = true;
            this.targetState = 'earth';
            this.targetOrbitPos = new THREE.Vector3(-150, 0, 0); // Earth location
            this.targetCamPos = new THREE.Vector3(-150, 0, 80); // Camera distance from Earth
        });

        btnMoon.addEventListener('click', () => {
            if (this.travelState === 'moon' || this.isTraveling) return;
            this.isTraveling = true;
            this.targetState = 'moon';
            this.targetOrbitPos = new THREE.Vector3(0, 0, 0); // Moon location
            this.targetCamPos = new THREE.Vector3(0, 0, 35); // Camera distance from Moon
        });
    },

    onResize: function() {
        if (!this.camera || !this.renderer || !this.container) return;
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
        if (this.composer) {
            this.composer.setSize(width, height);
        }
    },

    loop: function() {
        if (!this.renderer) return;

        // Auto rotation
        if (this.autoRotate) {
            if (this.moonMesh) this.moonMesh.rotation.y += this.rotationSpeed;
            if (this.earthMesh) this.earthMesh.rotation.y += this.rotationSpeed * 0.4;
            if (this.cloudsMesh) this.cloudsMesh.rotation.y += this.rotationSpeed * 0.5; // Clouds move slightly faster
        }

        // Cinematic Camera Travel
        if (this.isTraveling && this.targetOrbitPos && this.targetCamPos) {
            // Disable interaction temporarily
            this.orbitControls.enabled = false;
            
            // Lerp is a mathematical function to smoothly interpolate between two vectors
            this.orbitControls.target.lerp(this.targetOrbitPos, 0.03);
            this.camera.position.lerp(this.targetCamPos, 0.03);
            
            if (this.orbitControls.target.distanceTo(this.targetOrbitPos) < 1.0) {
                this.isTraveling = false;
                this.travelState = this.targetState;
                this.orbitControls.target.copy(this.targetOrbitPos);
                this.camera.position.copy(this.targetCamPos);
                this.orbitControls.enabled = true;
            }
        }

        // Slowly rotate stars for cinematic effect
        if (this.stars) {
            this.stars.rotation.y += 0.0002;
        }

        this.orbitControls.update();
        if (this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.camera);
        }
        this.animId = requestAnimationFrame(() => this.loop());
    },

    updateTranslations: function() {
        const toggleBtn = document.getElementById('moon_toggle_rot');
        if (toggleBtn) {
            const rotLbl = document.getElementById('moon_rot_lbl');
            if (this.autoRotate) {
                rotLbl.innerText = currentLang === 'ar' ? 'إيقاف الدوران' : 'Pause Rotation';
            } else {
                rotLbl.innerText = currentLang === 'ar' ? 'تشغيل الدوران' : 'Resume Rotation';
            }
        }
        if (typeof translateUI === 'function') {
            translateUI(); // Refresh standard attributes
        }
    },

    cleanup: function() {
        cancelAnimationFrame(this.animId);
        window.removeEventListener('resize', this.onResize);
        
        // Clean up Three.js memory to prevent leaks
        if (this.scene) {
            this.scene.clear();
        }
        if (this.renderer) {
            this.renderer.dispose();
            if(this.renderer.domElement && this.renderer.domElement.parentNode) {
                this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
            }
        }
        if (this.orbitControls) {
            this.orbitControls.dispose();
        }
        
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.composer = null;
        this.moonMesh = null;
        this.earthMesh = null;
        this.cloudsMesh = null;
        this.orbitControls = null;
        this.stars = null;
    }
};
