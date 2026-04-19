// --- Main Application Logic (v2.0) ---

window.Experiments = window.Experiments || {};
let currentExperiment = null;
let currentExpId = 'home';

// ===== THEME LOGIC =====
let themeBtn, themeIcon;

function initTheme() {
    themeBtn = document.getElementById('btn_theme_toggle');
    themeIcon = document.getElementById('theme_icon');
    
    if (!themeBtn || !themeIcon) return;

    themeBtn.addEventListener('click', () => {
        const isDark = document.documentElement.classList.contains('dark');
        setTheme(isDark ? 'light' : 'dark');
    });

    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
        setTheme('dark');
    } else {
        setTheme('light');
    }
}

function setTheme(mode) {
    if (mode === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
        themeIcon.className = 'fa-solid fa-sun';
        localStorage.setItem('theme', 'dark');
    } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
        themeIcon.className = 'fa-solid fa-moon';
        localStorage.setItem('theme', 'light');
    }
}
// Initialize on load - moved to bottom listener

// Get UI Elements
const btnAr = document.getElementById('btn_lang_ar');
const btnEn = document.getElementById('btn_lang_en');
const navBtns = document.querySelectorAll('.nav-btn');
const expTitle = document.getElementById('current_exp_title');
const container = document.getElementById('experiment_container');
const controlsPanel = document.getElementById('controls_panel');

// ===== PARTICLE BACKGROUND =====
(function initParticles() {
    const canvas = document.getElementById('particle_bg');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let particles = [];
    const MAX_PARTICLES = 60;

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < MAX_PARTICLES; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: Math.random() * 2 + 0.5,
            dx: (Math.random() - 0.5) * 0.3,
            dy: (Math.random() - 0.5) * 0.3,
            opacity: Math.random() * 0.4 + 0.1
        });
    }

    function drawParticles() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw particles
        for (let p of particles) {
            p.x += p.dx;
            p.y += p.dy;

            if (p.x < 0) p.x = canvas.width;
            if (p.x > canvas.width) p.x = 0;
            if (p.y < 0) p.y = canvas.height;
            if (p.y > canvas.height) p.y = 0;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(96, 165, 250, ${p.opacity})`;
            ctx.fill();
        }

        // Draw connection lines between nearby particles
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 120) {
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(59, 130, 246, ${0.06 * (1 - dist / 120)})`;
                    ctx.lineWidth = 0.5;
                    ctx.stroke();
                }
            }
        }

        requestAnimationFrame(drawParticles);
    }
    drawParticles();
})();

// ===== LANGUAGE SWITCHING =====
btnAr.addEventListener('click', () => setLang('ar'));
btnEn.addEventListener('click', () => setLang('en'));

function setLang(lang) {
    currentLang = lang;
    btnAr.classList.toggle('active', lang === 'ar');
    btnEn.classList.toggle('active', lang === 'en');
    translateUI();
    
    // Update active experiment UI texts
    if (currentExpId === 'home') {
        showDashboard();
    } else if (currentExperiment && currentExperiment.updateTranslations) {
        currentExperiment.updateTranslations();
    }
}

// ===== EXPERIMENT SWITCHING =====
navBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        const target = e.currentTarget;
        const targetExp = target.getAttribute('data-exp');
        loadExperiment(targetExp);
        
        // Update nav UI
        navBtns.forEach(b => b.classList.remove('active'));
        target.classList.add('active');
    });
});

function loadExperiment(expId) {
    if (currentExperiment) {
        currentExperiment.cleanup();
        currentExperiment = null;
    }

    currentExpId = expId;

    if (expId === 'home') {
        showDashboard();
        return;
    }

    // Clear dashboard/previous HTML content from container
    container.innerHTML = '';
    
    // Set title based on lang
    const titleKey = `nav_${expId}`;
    const t = translations[currentLang];
    expTitle.querySelector('span').innerText = t[titleKey] || expId;

    // Initialize new experiment
    if (window.Experiments[expId]) {
        currentExperiment = window.Experiments[expId];
        currentExperiment.init(container, controlsPanel);
        translateUI();
    } else {
        console.error("Experiment not found: " + expId);
    }
}

// ===== DASHBOARD =====
function showDashboard() {
    const t = translations[currentLang];
    
    expTitle.querySelector('span').innerText = t.logo;
    controlsPanel.innerHTML = '';

    const categories = [
        {
            id: 'physics',
            icon: 'fa-solid fa-atom',
            color: '#3b82f6',
            titleKey: 'nav_physics',
            descKey: 'dash_physics_desc',
            count: 3,
            firstExp: 'box'
        },
        {
            id: 'chem',
            icon: 'fa-solid fa-flask',
            color: '#22c55e',
            titleKey: 'nav_chem',
            descKey: 'dash_chem_desc',
            count: 2,
            firstExp: 'chemistry'
        },
        {
            id: 'elec',
            icon: 'fa-solid fa-bolt',
            color: '#f59e0b',
            titleKey: 'nav_elec',
            descKey: 'dash_elec_desc',
            count: 1,
            firstExp: 'circuits'
        },
        {
            id: 'space',
            icon: 'fa-solid fa-moon',
            color: '#a855f7',
            titleKey: 'nav_space_title',
            descKey: 'dash_space_desc',
            count: 1,
            firstExp: 'moon'
        },
        {
            id: 'earth',
            icon: 'fa-solid fa-earth-americas',
            color: '#06b6d4',
            titleKey: 'nav_earth',
            descKey: 'dash_earth_desc',
            count: 3,
            firstExp: 'plates'
        }
    ];

    let cardsHTML = categories.map((cat, index) => `
        <div class="category-square group" onclick="navigateToExp('${cat.firstExp}', 'list_${cat.id}')" 
             style="animation: fadeInUp 0.6s ease ${index * 0.12}s both; --accent-color: ${cat.color};">
            <div class="glow-portal"></div>
            
            <div class="flex flex-col items-center justify-center flex-1">
                <div class="category-icon" style="color: ${cat.color};">
                    <i class="${cat.icon}"></i>
                </div>
                <h3 class="category-title">${t[cat.titleKey]}</h3>
                <p class="category-desc">${t[cat.descKey]}</p>
            </div>

            <div class="flex items-center gap-2 mb-8 relative z-10">
                <span class="text-xs font-mono px-3 py-1 rounded-full border border-white/10 text-slate-400 bg-black/30 backdrop-blur-md">
                    ${cat.count} ${t.dash_exp_count}
                </span>
            </div>

            <div class="launch-btn">
                <span>${t.dash_start}</span>
                <i class="fa-solid fa-arrow-right"></i>
            </div>
        </div>
    `).join('');

    container.innerHTML = `
        <div class="w-full h-full flex flex-col items-center justify-center p-6 md:p-12 overflow-y-auto overflow-x-hidden">
            <div class="text-center mb-12 max-w-4xl" style="animation: fadeInUp 0.6s ease both;">
                <div class="inline-flex items-center gap-4 mb-6">
                    <i class="fa-solid fa-atom text-brand-500 text-5xl" style="animation: spin 6s linear infinite;"></i>
                </div>
                <h2 class="text-3xl md:text-5xl font-extrabold bg-gradient-to-r from-[#60a5fa] via-[#818cf8] to-[#c084fc] bg-clip-text text-transparent mb-6 text-glow leading-tight">
                    ${t.dash_title}
                </h2>
                <p class="text-slate-300 text-xl font-semibold opacity-90">${t.dash_subtitle}</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 max-w-7xl w-full px-4">
                ${cardsHTML}
            </div>
            <div class="mt-16 text-center" style="animation: fadeInUp 0.6s ease 0.6s both;">
                <div class="inline-block p-[2px] rounded-full bg-gradient-to-r from-blue-500/50 to-purple-500/50">
                    <p class="text-slate-300 text-sm font-mono tracking-widest uppercase py-2 bg-[#0f0f13] rounded-full px-8 backdrop-blur-sm">
                        9 ${currentLang === 'ar' ? 'تجارب تفاعلية' : 'Interactive Experiments'} • 5 ${currentLang === 'ar' ? 'أقسام علمية' : 'Science Categories'}
                    </p>
                </div>
            </div>
        </div>
    `;

    // Update stat
    window.updateStat(currentLang === 'ar' ? '🏠 الصفحة الرئيسية' : '🏠 Home');
}

window.navigateToExp = function(expId, listIdToExpand) {
    // Expand category if listId provided
    if (listIdToExpand) {
        const list = document.getElementById(listIdToExpand);
        if (list && (list.style.maxHeight === '0px' || !list.style.maxHeight)) {
            window.toggleNavMenu(listIdToExpand);
        }
    }

    // Find the nav button for this experiment
    const btn = document.querySelector(`.nav-btn[data-exp="${expId}"]`);
    if (btn) {
        navBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    }
    loadExperiment(expId);
};

// ===== INITIALIZE ON LOAD =====
window.addEventListener('load', () => {
    initTheme();
    translateUI();
    showDashboard();
});

// ===== NAV MENU TOGGLE =====
window.toggleNavMenu = function(listId) {
    const list = document.getElementById(listId);
    const icon = document.getElementById('icon_' + listId);
    if (!list) return;

    if (list.style.maxHeight === '0px' || !list.style.maxHeight) {
        // Expand
        list.style.maxHeight = '500px';
        list.style.opacity = '1';
        list.style.marginTop = '0.5rem';
        if (icon) icon.style.transform = 'rotate(0deg)';
    } else {
        // Collapse
        list.style.maxHeight = '0px';
        list.style.opacity = '0';
        list.style.marginTop = '0';
        if (icon) icon.style.transform = 'rotate(-90deg)';
    }
};

// ===== UTILITY FUNCTIONS =====
window.updateStat = function(text) {
    const el = document.getElementById('stat_time');
    if (el) {
        el.innerHTML = '<i class="fa-solid fa-chart-line"></i> ' + text;
    }
};
