const translations = {
    ar: {
        logo: "مختبر أوريون الافتراضي",
        nav_title: "التجارب المتاحة",
        nav_physics: "الفيزياء الكلاسيكية",
        nav_earth: "علوم الأرض",
        nav_space: "علوم الفضاء والفلك",
        nav_chem: "الكيمياء",
        nav_elec: "الكهرباء والدوائر",
        soon: "قريباً...",
        nav_box: "تجربة الصندوق (قوتين)",
        nav_car: "تجربة السيارة (تسارع)",
        nav_proj: "حركة المقذوفات",
        nav_plates: "حركة الصفائح الأرضية",
        nav_atmos: "الغلاف الجوي والأوزون",
        nav_salinity: "كثافة الماء المالح",
        nav_moon: "القمر ثلاثي الأبعاد",
        nav_chemistry: "التفاعلات الكيميائية وpH",
        nav_circuits: "الدوائر الكهربائية",
        nav_redox: "تأكسد واختزال",
        nav_home: "الرئيسية",

        // Dashboard
        dash_title: "مرحباً بك في مختبر أوريون الافتراضي",
        dash_subtitle: "اختر تجربة من القائمة الجانبية لبدء الاستكشاف",
        dash_physics_desc: "اكتشف قوانين نيوتن والحركة والمقذوفات",
        dash_earth_desc: "استكشف طبقات الأرض وصفائحها وغلافها الجوي",
        dash_space_desc: "استكشف الكواكب والمجرات بنماذج ثلاثية الأبعاد",
        dash_chem_desc: "امزج المواد الكيميائية وراقب التفاعلات",
        dash_elec_desc: "ابنِ دوائر كهربائية وتعلّم قانون أوم",
        dash_exp_count: "تجربة",
        dash_start: "ابدأ الاستكشاف",

        // Controls Box
        mass: "الكتلة (كجم)",
        force: "قوة الدفع (نيوتن)",
        surface: "نوع السطح",
        surf_ice: "جليد (انزلاق)",
        surf_wood: "خشب (متوسط)",
        surf_sand: "رمل (خشن)",
        push: "دفع",
        reset: "إعادة الضبط",
        ramp_angle: "زاوية المنحدر",
        f_friction: "قوة الاحتكاك",
        f_applied: "القوة المطبقة",
        reset_box: "إعادة الصندوق",
        f_weight: "قوة الوزن (الجاذبية)",
        f_normal: "المركبة العمودية (Y)",
        f_parallel: "المركبة الموازية (X)",

        // Controls Car
        engineForce: "قوة المحرك",
        car_mass: "كتلة السيارة",
        brake: "فرامل (إيقاف)",

        // Controls Projectile
        angle: "زاوية الإطلاق (°)",
        velocity: "السرعة",
        gravity: "الكوكب (الجاذبية)",
        grav_earth: "الأرض (9.8)",
        grav_moon: "القمر (1.6)",
        grav_jupiter: "المشتري (24.7)",
        fire: "إطلاق النار",
        pause: "إيقاف مؤقت",
        resume: "استئناف",

        // Stats
        accel: "التسارع:",
        speed: "السرعة:",
        travel_earth: "السفر إلى الأرض",
        travel_moon: "العودة للقمر",

        // Earth
        type: "نوع الحد (Movement)",
        type_conv: "تقاربي (تصادم)",
        type_div: "تباعدي (افتراق)",
        type_trans: "انزلاقي (احتكاك)",
        dens_left: "اليسرى",
        dens_right: "اليمنى",
        dens_cont: "قارية (خفيفة)",
        dens_ocean: "محيطية (ثقيلة)",
        animate: "تشغيل الزمن",

        // Salinity
        salinity: "درجة الملوحة",
        sal_fresh: "ماء عذب (1.0 g/cm³)",
        sal_sea: "ماء بحر (1.03 g/cm³)",
        sal_dead_sea: "البحر الميت (1.24 g/cm³)",
        temperature: "درجة الحرارة (°C)",
        temp_cold: "بارد (0°)",
        temp_hot: "ساخن (100°)",
        drop_human: "إسقاط إنسان",
        drop_wood: "إسقاط خشب",
        drop_iron: "إسقاط حديد",
        clear_pool: "تنظيف الحوض",

        // Atmosphere
        ozone_lvl: "نسبة درع الأوزون (%)",
        uv_rays: "توليد الأشعة البنفسجية (UV)",
        l_exo: "الإكسوسفير (Exosphere)",
        l_exo_desc: "الطبقة الخارجية الرقيقة، تندمج مع الفضاء الخارجي. مأوى للأقمار الصناعية.",
        l_exo_imp: "تحمي الأرض من الجسيمات المشحونة القادمة من الشمس وتعتبر نقطة الانطلاق للفضاء.",
        
        l_thermo: "الثيرموسفير (Thermosphere)",
        l_thermo_desc: "شديدة الحرارة (تصل لـ 1500°C). تحتوي على محطة الفضاء الدولية (ISS).",
        l_thermo_imp: "تساعد في امتصاص الأشعة السينية الضارة وتحدث فيها ظاهرة الشفق القطبي المذهلة.",
        
        l_meso: "الميزوسفير (Mesosphere)",
        l_meso_desc: "أبرد طبقة في الغلاف الجوي (-90°C).",
        l_meso_imp: "تعمل كدرع يحرق النيازك والشهب قبل وصولها لسطح الأرض.",
        
        l_strato: "الستراتوسفير (Stratosphere)",
        l_strato_desc: "طبقة مستقرة، تخلو من السحب والطقس العنيف، ومثالية للطيران.",
        l_strato_imp: "تحتوي على 'طبقة الأوزون' الحيوية التي تمنع الأشعة فوق البنفسجية القاتلة من الوصول إلينا.",
        
        l_tropo: "التروبوسفير (Troposphere)",
        l_tropo_desc: "الطبقة الدنيا حيث يعيش البشر وتحدث كافة تقلبات الطقس والسحب.",
        l_tropo_imp: "توفر الأوكسجين والضغط الجوي اللازم للحياة، وهي مخزن الرطوبة في الكوكب.",
        desc_label: "الوصف:",
        imp_label: "الأهمية:",

        // Chemistry
        select_acid: "اختر الحمض",
        select_base: "اختر القاعدة",
        choose: "-- اختر --",
        mix: "امزج!",

        // Circuits
        voltage_lbl: "الجهد الكهربائي (V)",
        resistance_lbl: "المقاومة (Ω)",
        toggle_switch: "تشغيل / إيقاف المفتاح",

        // Redox
        redox_mode: "نوع التجربة",
        mode_galvanic: "خلية جلفانية",
        mode_direct: "تفاعل مباشر (صفيحة ومحلول)",
        start_rxn: "شغّل التفاعل",
        stop_rxn: "إيقاف التفاعل",
        reset_rxn: "تصفير",
        anode_lbl: "المصعد (Zn) - تأكسد",
        cathode_lbl: "المهبط (Cu) - اختزال",
        flow_lbl: "حركة الإلكترونات e⁻",
        info_galvanic: "الخلية الجلفانية: الإلكترونات تنتقل عبر السلك لتختزل أيونات النحاس.",
        info_direct: "التفاعل المباشر: الزنك يحل محل النحاس مباشرة دون سلك خارجي."
    },
    en: {
        logo: "Orion Virtual Lab",
        nav_title: "Available Labs",
        nav_physics: "Physics Labs",
        nav_earth: "Earth Science",
        nav_space: "Space & Astronomy",
        nav_chem: "Chemistry",
        nav_elec: "Electricity & Circuits",
        soon: "Coming soon...",
        nav_box: "Box Experiment (Forces)",
        nav_car: "Car Experiment (Accel)",
        nav_proj: "Projectile Motion",
        nav_plates: "Tectonic Plates",
        nav_atmos: "Atmosphere & Ozone",
        nav_salinity: "Saltwater Density",
        nav_moon: "3D Moon Simulation",
        nav_chemistry: "Chemical Reactions & pH",
        nav_circuits: "Electric Circuits",
        nav_redox: "Oxidation-Reduction",
        nav_home: "Home",

        // Dashboard
        dash_title: "Welcome to Orion Virtual Lab",
        dash_subtitle: "Select an experiment from the sidebar to start exploring",
        dash_physics_desc: "Discover Newton's Laws, Motion, and Projectiles",
        dash_earth_desc: "Explore Earth's layers, plates, and atmosphere",
        dash_space_desc: "Explore planets and galaxies with 3D models",
        dash_chem_desc: "Mix chemicals and observe reactions",
        dash_elec_desc: "Build circuits and learn Ohm's Law",
        dash_exp_count: "Experiments",
        dash_start: "Start Exploring",

        mass: "Mass (kg)",
        force: "Push Force (N)",
        surface: "Surface Type",
        surf_ice: "Ice (Slippery)",
        surf_wood: "Wood (Medium)",
        surf_sand: "Sand (Rough)",
        push: "Push",
        reset: "Reset",
        ramp_angle: "Ramp Angle",
        f_friction: "Friction Force",
        f_applied: "Applied Force",
        reset_box: "Reset Box",
        f_weight: "Weight Force (Gravity)",
        f_normal: "Normal Component (Y)",
        f_parallel: "Parallel Component (X)",

        engineForce: "Engine Power",
        car_mass: "Car Mass",
        brake: "Brake",

        angle: "Launch Angle (°)",
        velocity: "Velocity",
        gravity: "Planet (Gravity)",
        grav_earth: "Earth (9.8)",
        grav_moon: "Moon (1.6)",
        grav_jupiter: "Jupiter (24.7)",
        fire: "Fire",
        pause: "Pause",
        resume: "Resume",

        accel: "Accel:",
        speed: "Speed:",
        travel_earth: "Travel to Earth",
        travel_moon: "Return to Moon",

        type: "Boundary Type",
        type_conv: "Convergent",
        type_div: "Divergent",
        type_trans: "Transform",
        dens_left: "Left Plate",
        dens_right: "Right Plate",
        dens_cont: "Continental (Light)",
        dens_ocean: "Oceanic (Heavy)",
        animate: "Animate",

        // Salinity
        salinity: "Salinity (Density)",
        sal_fresh: "Fresh Water (1.0 g/cm³)",
        sal_sea: "Sea Water (1.03 g/cm³)",
        sal_dead_sea: "Dead Sea (1.24 g/cm³)",
        temperature: "Temperature (°C)",
        temp_cold: "Cold (0°)",
        temp_hot: "Hot (100°)",
        drop_human: "Drop Human",
        drop_wood: "Drop Wood",
        drop_iron: "Drop Iron",
        clear_pool: "Clear Pool",

        ozone_lvl: "Ozone Shield Level (%)",
        uv_rays: "Generate UV Rays",
        l_exo: "Exosphere",
        l_exo_desc: "Outermost thin layer, merging with space. Home to satellites.",
        l_exo_imp: "Protects Earth from solar winds and serves as the gateway to deep space.",

        l_thermo: "Thermosphere",
        l_thermo_desc: "Extremely hot (1500°C). Contains the International Space Station (ISS).",
        l_thermo_imp: "Absorbs harmful X-rays and hosts the beautiful Aurora Borealis.",

        l_meso: "Mesosphere",
        l_meso_desc: "The coldest layer (-90°C) with high winds.",
        l_meso_imp: "Acts as a shield, burning up most meteors before they hit Earth.",

        l_strato: "Stratosphere",
        l_strato_desc: "Stable layer with no clouds, perfect for long-distance air travel.",
        l_strato_imp: "Contains the critical Ozone Layer that blocks lethal UV radiation.",

        l_tropo: "Troposphere",
        l_tropo_desc: "Lowest layer where humans live and all weather/clouds occur.",
        l_tropo_imp: "Provides the oxygen and air pressure needed for life and regulates temperature.",
        desc_label: "Description:",
        imp_label: "Importance:",

        // Chemistry
        select_acid: "Select Acid",
        select_base: "Select Base",
        choose: "-- Choose --",
        mix: "Mix!",

        // Circuits
        voltage_lbl: "Voltage (V)",
        resistance_lbl: "Resistance (Ω)",
        toggle_switch: "Toggle Switch",

        // Redox
        redox_mode: "Experiment Mode",
        mode_galvanic: "Galvanic Cell",
        mode_direct: "Direct Reaction",
        start_rxn: "Start Reaction",
        stop_rxn: "Stop Reaction",
        reset_rxn: "Reset",
        anode_lbl: "Anode (Zn) - Oxidation",
        cathode_lbl: "Cathode (Cu) - Reduction",
        flow_lbl: "Electron Flow e⁻",
        info_galvanic: "Galvanic Cell: Electrons flow through the wire to reduce Cu ions.",
        info_direct: "Direct Rxn: Zinc directly displaces Copper in the solution without wire."
    }
};

let currentLang = 'ar';

function translateUI() {
    const t = translations[currentLang];
    
    // Set document properties
    document.title = t.logo;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = currentLang;

    // Translate elements with ID and specific keys
    const elementMap = {
        'logo_text': 'logo',
        'nav_title': 'nav_title',
        'nav_physics': 'nav_physics',
        'nav_earth': 'nav_earth',
        'nav_space_title': 'nav_space',
        'nav_chem_title': 'nav_chem',
        'nav_elec_title': 'nav_elec'
    };

    for (const [id, key] of Object.entries(elementMap)) {
        const el = document.getElementById(id);
        if (el && t[key]) el.innerText = t[key];
    }

    // Translate any element with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (t[key]) {
            el.innerText = t[key];
        }
    });
}
