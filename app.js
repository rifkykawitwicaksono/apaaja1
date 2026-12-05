
/* =========================================================
   AI VIDEO STUDIO
   Prompt Generator - Browser Only
   ========================================================= */

(() => {
    "use strict";

    const $ = (id) => document.getElementById(id);

    const state = {
        currentSection: 0,
        selectedActivityCategory: "",
        selectedActivity: "",
        selectedFashionCategory: "",
        selectedClothing: [],
        references: [],
        generatedResults: []
    };

    const sections = [
        "profil",
        "aktivitas",
        "fashion",
        "adegan",
        "kamera",
        "audio",
        "pengaturan",
        "hasil"
    ];

    /* =====================================================
       DATA AKTIVITAS
       ===================================================== */

    const ACTIVITY_DATABASE = [
        {
            name: "Aktivitas Rumah",
            activities: [
                "Bangun tidur",
                "Merapikan tempat tidur",
                "Memasak",
                "Makan",
                "Membersihkan rumah",
                "Menonton televisi",
                "Membaca buku",
                "Bersantai"
            ]
        },
        {
            name: "Aktivitas Luar",
            activities: [
                "Berjalan santai",
                "Berbelanja",
                "Jalan-jalan",
                "Mengunjungi taman",
                "Naik kendaraan",
                "Menikmati pemandangan"
            ]
        },
        {
            name: "Pekerjaan & Pendidikan",
            activities: [
                "Bekerja",
                "Mengetik di laptop",
                "Mengikuti rapat",
                "Belajar",
                "Membaca materi",
                "Presentasi",
                "Bekerja menggunakan laptop"
            ]
        },
        {
            name: "Olahraga",
            activities: [
                "Berjalan santai",
                "Berlari",
                "Yoga",
                "Peregangan tubuh",
                "Bersepeda",
                "Fitness"
            ]
        },
        {
            name: "Sosial & Hiburan",
            activities: [
                "Nongkrong di kafe",
                "Mengobrol",
                "Bertemu teman",
                "Berfoto",
                "Bermain",
                "Menikmati hiburan"
            ]
        },
        {
            name: "Perjalanan & Liburan",
            activities: [
                "Berwisata",
                "Berenang",
                "Beraktivitas di hotel",
                "Berjalan di pantai",
                "Menjelajahi tempat baru",
                "Menikmati liburan"
            ]
        }
    ];

    /* =====================================================
       PILIHAN ADEGAN
       ===================================================== */

    const SCENE_ACTIONS = [
        "Memulai aktivitas secara natural",
        "Menggerakkan tangan dengan lembut",
        "Melakukan aktivitas utama",
        "Berinteraksi dengan objek di sekitar",
        "Menoleh ke arah tertentu",
        "Melihat ke arah kamera",
        "Melihat ke arah objek aktivitas",
        "Mengubah posisi tubuh secara natural",
        "Berjalan perlahan",
        "Duduk dengan santai",
        "Tersenyum secara natural",
        "Mengakhiri aktivitas dengan gerakan lembut"
    ];

    const SCENE_EXPRESSIONS = [
        "Ekspresi netral natural",
        "Senyum tipis",
        "Senyum lebar natural",
        "Ekspresi bahagia",
        "Ekspresi fokus",
        "Ekspresi santai",
        "Ekspresi percaya diri",
        "Ekspresi serius",
        "Ekspresi terkejut ringan",
        "Ekspresi mengantuk"
    ];

    const SCENE_GAZES = [
        "Melihat ke arah kamera",
        "Melihat ke arah aktivitas",
        "Melihat ke arah objek",
        "Melihat ke samping",
        "Melihat ke bawah",
        "Pandangan natural tanpa fokus ke kamera"
    ];

    /* =====================================================
       NEGATIVE PROMPT DEFAULT
       ===================================================== */

    const DEFAULT_NEGATIVE = [
        "Different face",
        "Identity inconsistency",
        "Different eye shape",
        "Different nose shape",
        "Different lips",
        "Different skin tone",
        "Different hairstyle",
        "Incorrect body proportions",
        "Anatomically incorrect body",
        "Deformed hands",
        "Extra fingers",
        "Missing fingers",
        "Extra limbs",
        "Missing limbs",
        "Distorted face",
        "Asymmetrical eyes",
        "Unnatural body movement",
        "Broken motion",
        "Jerky animation",
        "Flickering frames",
        "Unnatural walking",
        "Floating objects",
        "Object deformation",
        "Clothing deformation",
        "Sudden clothing changes",
        "Sudden background changes",
        "Inconsistent lighting",
        "Duplicate person",
        "Ghosting",
        "Blurry image",
        "Low resolution",
        "Pixelation",
        "Watermark",
        "Random text",
        "Logo"
    ];

    /* =====================================================
       HELPER
       ===================================================== */

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (char) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function getValue(id, fallback = "") {
        const element = $(id);
        return element ? element.value.trim() || fallback : fallback;
    }

    function getCharacterDescription() {
        try {
            if (typeof getCharacterDescription === "function") {
                return window.CHARACTER_PROFILE?.description || "";
            }
        } catch (error) {
            console.warn(error);
        }

        if (typeof window.CHARACTER_PROFILE !== "undefined") {
            const profile = window.CHARACTER_PROFILE;
            return profile.description ||
                profile.identity ||
                profile.permanentDescription ||
                "";
        }

        return "A consistent fictional adult woman, 21 years old";
    }

    function getIdentityLock() {
        try {
            if (typeof window.getIdentityLockPrompt === "function") {
                return window.getIdentityLockPrompt();
            }
        } catch (error) {
            console.warn(error);
        }

        return [
            "Maintain exactly the same fictional adult female character.",
            "Preserve facial identity, eyes, nose, lips, skin tone, hairstyle,",
            "height, body proportions and natural anatomy throughout the video.",
            "Do not redesign or replace the character."
        ].join(" ");
    }

    function getCharacterProfileText() {
        if (typeof window.getCharacterDescription === "function") {
            try {
                return window.getCharacterDescription();
            } catch (error) {
                console.warn("Character profile function:", error);
            }
        }

        const profile = window.CHARACTER_PROFILE;

        if (profile) {
            return profile.description ||
                profile.identity ||
                profile.permanentDescription ||
                "Fictional adult woman, 21 years old";
        }

        return "Fictional adult woman, 21 years old";
    }

    function getFashionDatabase() {
        const database = window.FASHION_DATABASE;

        if (!database) return [];

        if (Array.isArray(database)) {
            return database;
        }

        if (Array.isArray(database.categories)) {
            return database.categories;
        }

        if (Array.isArray(database.items)) {
            return database.items;
        }

        return Object.entries(database).map(([name, value]) => ({
            name,
            items: Array.isArray(value)
                ? value
                : value.items || value.types || []
        }));
    }

    function getCategoryName(category) {
        return category.name ||
            category.title ||
            category.label ||
            category.id ||
            "Kategori";
    }

    function getCategoryItems(category) {
        return category.items ||
            category.types ||
            category.products ||
            category.clothing ||
            [];
    }

    function getItemName(item) {
        if (typeof item === "string") return item;

        return item.name ||
            item.title ||
            item.label ||
            item.id ||
            "";
    }

    function normalizeFashionDatabase() {
        return getFashionDatabase().map((category) => ({
            name: getCategoryName(category),
            items: getCategoryItems(category).map(getItemName).filter(Boolean)
        }));
    }

    function showNotice(message) {
        let notice = $("videoStudioNotice");

        if (!notice) {
            notice = document.createElement("div");
            notice.id = "videoStudioNotice";

            Object.assign(notice.style, {
                position: "fixed",
                bottom: "20px",
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: "9999",
                padding: "12px 20px",
                background: "#211c35",
                color: "#b7ff52",
                border: "1px solid #b7ff52",
                borderRadius: "10px",
                fontSize: "13px",
                boxShadow: "0 8px 30px rgba(0,0,0,.4)",
                maxWidth: "90%",
                textAlign: "center"
            });

            document.body.appendChild(notice);
        }

        notice.textContent = message;
        notice.style.display = "block";

        clearTimeout(notice._hideTimer);

        notice._hideTimer = setTimeout(() => {
            notice.style.display = "none";
        }, 2800);
    }

    /* =====================================================
       NAVIGASI
       ===================================================== */

    function showSection(index) {
        state.currentSection = Math.max(
            0,
            Math.min(index, sections.length - 1)
        );

        document.querySelectorAll(".studio-section").forEach((section) => {
            section.classList.remove("active");
        });

        document.querySelectorAll(".step-button").forEach((button) => {
            button.classList.remove("active");
        });

        const sectionId = sections[state.currentSection];

        $("section-" + sectionId)?.classList.add("active");

        document.querySelector(
            `.step-button[data-section="${sectionId}"]`
        )?.classList.add("active");

        $("previousSection").disabled = state.currentSection === 0;

        $("nextSection").textContent =
            state.currentSection === sections.length - 1
                ? "Kembali ke Profil"
                : "Berikutnya";

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    function initNavigation() {
        document.querySelectorAll(".step-button").forEach((button) => {
            button.addEventListener("click", () => {
                const index = sections.indexOf(button.dataset.section);
                if (index !== -1) showSection(index);
            });
        });

        $("previousSection").addEventListener("click", () => {
            showSection(state.currentSection - 1);
        });

        $("nextSection").addEventListener("click", () => {
            if (state.currentSection === sections.length - 1) {
                showSection(0);
            } else {
                showSection(state.currentSection + 1);
            }
        });
    }

    /* =====================================================
       PROFIL KARAKTER
       ===================================================== */

    function initCharacter() {
        const identity = getCharacterProfileText();

        $("characterIdentity").textContent = identity;

        if (typeof window.AIStudioStorage === "undefined") {
            console.warn("AIStudioStorage tidak ditemukan.");
            return;
        }

        loadSavedReferences();
    }

    async function loadSavedReferences() {
        try {
            const storage = window.AIStudioStorage;

            if (!storage || typeof storage.getReferences !== "function") {
                return;
            }

            const references = await storage.getReferences();

            if (!Array.isArray(references)) return;

            state.references = references;

            renderReferencePreview();
        } catch (error) {
            console.warn("Gagal memuat foto referensi:", error);
        }
    }

    async function uploadReference(file) {
        if (!file || !file.type.startsWith("image/")) {
            showNotice("Pilih file gambar yang valid.");
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            showNotice("Ukuran gambar maksimal 10 MB.");
            return;
        }

        const storage = window.AIStudioStorage;

        if (!storage || typeof storage.saveReference !== "function") {
            showNotice("Penyimpanan referensi tidak tersedia.");
            return;
        }

        try {
            await storage.saveReference(file);
            await loadSavedReferences();

            showNotice("Foto referensi berhasil disimpan.");
        } catch (error) {
            console.error(error);
            showNotice("Gagal menyimpan foto referensi.");
        }
    }

    function renderReferencePreview() {
        const container = $("videoReferencePreview");

        if (!container) return;

        container.innerHTML = "";

        if (!state.references.length) {
            container.innerHTML =
                '<p class="field-description">Belum ada foto referensi tersimpan.</p>';
            return;
        }

        state.references.forEach((reference, index) => {
            const imageUrl = URL.createObjectURL(reference.file || reference.blob);

            const card = document.createElement("div");
            card.className = "reference-image-card";

            const image = document.createElement("img");
            image.src = imageUrl;
            image.alt = "Foto referensi karakter " + (index + 1);

            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "×";
            remove.title = "Hapus foto referensi";

            remove.addEventListener("click", async () => {
                try {
                    const storage = window.AIStudioStorage;

                    if (storage && typeof storage.deleteReference === "function") {
                        await storage.deleteReference(reference.id);
                        await loadSavedReferences();
                        showNotice("Foto referensi dihapus.");
                    }
                } catch (error) {
                    console.error(error);
                    showNotice("Gagal menghapus foto.");
                }
            });

            card.append(image, remove);
            container.appendChild(card);
        });
    }

    /* =====================================================
       AKTIVITAS
       ===================================================== */

    function renderActivityCategories() {
        const container = $("activityCategories");

        container.innerHTML = ACTIVITY_DATABASE.map((category) => `
            <button
                type="button"
                class="category-card ${
                    state.selectedActivityCategory === category.name ? "selected" : ""
                }"
                data-activity-category="${escapeHTML(category.name)}">
                ${escapeHTML(category.name)}
            </button>
        `).join("");

        container.querySelectorAll("[data-activity-category]").forEach((button) => {
            button.addEventListener("click", () => {
                state.selectedActivityCategory = button.dataset.activityCategory;

                const category = ACTIVITY_DATABASE.find(
                    item => item.name === state.selectedActivityCategory
                );

                if (
                    category &&
                    !category.activities.includes(state.selectedActivity)
                ) {
                    state.selectedActivity = "";
                }

                renderActivityCategories();
                renderActivityOptions();
            });
        });
    }

    function renderActivityOptions() {
        const container = $("activityOptions");

        const category = ACTIVITY_DATABASE.find(
            item => item.name === state.selectedActivityCategory
        );

        if (!category) {
            container.innerHTML =
                '<p class="empty-message">Pilih kategori aktivitas terlebih dahulu.</p>';
            return;
        }

        container.innerHTML = category.activities.map((activity) => `
            <button
                type="button"
                class="option-card ${
                    state.selectedActivity === activity ? "selected" : ""
                }"
                data-activity="${escapeHTML(activity)}">
                ${escapeHTML(activity)}
            </button>
        `).join("");

        container.querySelectorAll("[data-activity]").forEach((button) => {
            button.addEventListener("click", () => {
                state.selectedActivity = button.dataset.activity;

                renderActivityOptions();
                renderSceneEditor();
            });
        });
    }

    /* =====================================================
       FASHION DATABASE
       ===================================================== */

    function renderFashionCategories() {
        const database = normalizeFashionDatabase();
        const container = $("videoFashionCategories");

        if (!database.length) {
            container.innerHTML =
                '<p class="empty-message">Database fashion tidak ditemukan. Periksa shared/fashion-database.js.</p>';
            return;
        }

        container.innerHTML = database.map((category) => `
            <button
                type="button"
                class="category-card ${
                    state.selectedFashionCategory === category.name ? "selected" : ""
                }"
                data-fashion-category="${escapeHTML(category.name)}">
                ${escapeHTML(category.name)}
            </button>
        `).join("");

        container.querySelectorAll("[data-fashion-category]").forEach((button) => {
            button.addEventListener("click", () => {
                state.selectedFashionCategory = button.dataset.fashionCategory;

                renderFashionCategories();
                renderFashionOptions();
            });
        });
    }

    function renderFashionOptions() {
        const container = $("videoFashionOptions");

        const category = normalizeFashionDatabase().find(
            item => item.name === state.selectedFashionCategory
        );

        if (!category) {
            container.innerHTML =
                '<p class="empty-message">Pilih kategori pakaian terlebih dahulu.</p>';
            return;
        }

        container.innerHTML = category.items.map((item) => {
            const selected = state.selectedClothing.some(
                clothing => clothing.name === item
            );

            return `
                <button
                    type="button"
                    class="option-card ${selected ? "selected" : ""}"
                    data-fashion-item="${escapeHTML(item)}">
                    ${escapeHTML(item)}
                </button>
            `;
        }).join("");

        container.querySelectorAll("[data-fashion-item]").forEach((button) => {
            button.addEventListener("click", () => {
                const name = button.dataset.fashionItem;

                const index = state.selectedClothing.findIndex(
                    clothing => clothing.name === name
                );

                if (index >= 0) {
                    state.selectedClothing.splice(index, 1);
                } else {
                    state.selectedClothing.push({
                        name,
                        color: "",
                        material: "",
                        pattern: "",
                        style: "",
                        custom: ""
                    });
                }

                renderFashionOptions();
                renderSelectedFashion();
            });
        });
    }

    function renderSelectedFashion() {
        const container = $("videoSelectedFashion");

        if (!state.selectedClothing.length) {
            container.textContent = "Belum ada pakaian dipilih.";
            return;
        }

        container.innerHTML = state.selectedClothing.map((item, index) => `
            <div class="scene-card" data-clothing-index="${index}">
                <h3>${escapeHTML(item.name)}</h3>

                <div class="form-group">
                    <label>Warna</label>
                    <input data-fashion-field="color"
                        value="${escapeHTML(item.color)}"
                        placeholder="Contoh: hitam, putih, merah marun">
                </div>

                <div class="form-group">
                    <label>Bahan</label>
                    <input data-fashion-field="material"
                        value="${escapeHTML(item.material)}"
                        placeholder="Contoh: katun, denim, satin">
                </div>

                <div class="form-group">
                    <label>Motif</label>
                    <input data-fashion-field="pattern"
                        value="${escapeHTML(item.pattern)}"
                        placeholder="Contoh: polos, floral, garis-garis">
                </div>

                <div class="form-group">
                    <label>Model / Potongan</label>
                    <input data-fashion-field="style"
                        value="${escapeHTML(item.style)}"
                        placeholder="Contoh: oversized, slim fit, loose">
                </div>

                <div class="form-group">
                    <label>Detail Tambahan</label>
                    <input data-fashion-field="custom"
                        value="${escapeHTML(item.custom)}"
                        placeholder="Detail pakaian lainnya">
                </div>

                <button type="button"
                    class="secondary-button"
                    data-remove-fashion="${index}">
                    Hapus Pakaian
                </button>
            </div>
        `).join("");

        container.querySelectorAll("[data-clothing-index]").forEach((card) => {
            const index = Number(card.dataset.clothingIndex);

            card.querySelectorAll("[data-fashion-field]").forEach((input) => {
                input.addEventListener("input", () => {
                    state.selectedClothing[index][input.dataset.fashionField] =
                        input.value;
                });
            });
        });

        container.querySelectorAll("[data-remove-fashion]").forEach((button) => {
            button.addEventListener("click", () => {
                state.selectedClothing.splice(
                    Number(button.dataset.removeFashion),
                    1
                );

                renderFashionOptions();
                renderSelectedFashion();
            });
        });
    }

    /* =====================================================
       EDITOR ADEGAN
       ===================================================== */

    function renderSceneEditor() {
        const container = $("sceneEditor");

        if (!container) return;

        const count = Number(getValue("sceneCount", "4"));

        container.innerHTML = Array.from({ length: count }, (_, index) => `
            <div class="scene-card" data-scene-index="${index}">
                <h3>Adegan ${index + 1}</h3>

                <div class="form-group">
                    <label>Gerakan / Aktivitas</label>
                    <select data-scene-field="action">
                        ${SCENE_ACTIONS.map(action => `
                            <option value="${escapeHTML(action)}"
                                ${index === 0 && action === "Memulai aktivitas secara natural" ? "selected" : ""}
                                ${index === 1 && action === "Melakukan aktivitas utama" ? "selected" : ""}
                                ${index === 2 && action === "Berinteraksi dengan objek di sekitar" ? "selected" : ""}
                                ${index === 3 && action === "Mengakhiri aktivitas dengan gerakan lembut" ? "selected" : ""}>
                                ${escapeHTML(action)}
                            </option>
                        `).join("")}
                    </select>
                </div>

                <div class="form-group">
                    <label>Ekspresi</label>
                    <select data-scene-field="expression">
                        ${SCENE_EXPRESSIONS.map((expression, i) => `
                            <option value="${escapeHTML(expression)}"
                                ${i === 0 ? "selected" : ""}>
                                ${escapeHTML(expression)}
                            </option>
                        `).join("")}
                    </select>
                </div>

                <div class="form-group">
                    <label>Arah Pandangan</label>
                    <select data-scene-field="gaze">
                        ${SCENE_GAZES.map((gaze) => `
                            <option value="${escapeHTML(gaze)}">
                                ${escapeHTML(gaze)}
                            </option>
                        `).join("")}
                    </select>
                </div>

                <div class="form-group">
                    <label>Detail Gerakan Tambahan</label>
                    <textarea data-scene-field="detail"
                        placeholder="Contoh: tangan kanan mengambil cangkir secara perlahan..."></textarea>
                </div>
            </div>
        `).join("");
    }

    function getSceneData() {
        const cards = document.querySelectorAll(".scene-card[data-scene-index]");

        return Array.from(cards).map((card) => ({
            action: card.querySelector('[data-scene-field="action"]').value,
            expression: card.querySelector('[data-scene-field="expression"]').value,
            gaze: card.querySelector('[data-scene-field="gaze"]').value,
            detail: card.querySelector('[data-scene-field="detail"]').value.trim()
        }));
    }

    /* =====================================================
       PEMBAGIAN DURASI ADEGAN
       ===================================================== */

    function getSceneTimings(duration, count) {
        const seconds = Number.parseInt(duration, 10) || 12;

        const base = Math.floor(seconds / count);
        const remainder = seconds % count;

        let current = 0;

        return Array.from({ length: count }, (_, index) => {
            const length = base + (index < remainder ? 1 : 0);
            const start = current;

            current += length;

            return {
                start,
                end: current
            };
        });
    }

    /* =====================================================
       MEMBANGUN DETAIL PAKAIAN
       ===================================================== */

    function buildFashionPrompt() {
        if (!state.selectedClothing.length) {
            return "Wear natural, activity-appropriate clothing.";
        }

        return state.selectedClothing.map((item) => {
            const details = [
                item.color ? `${item.color} color` : "",
                item.material ? `${item.material} material` : "",
                item.pattern ? `${item.pattern} pattern` : "",
                item.style ? `${item.style} style` : "",
                item.custom
            ].filter(Boolean).join(", ");

            return details
                ? `${item.name}, ${details}`
                : item.name;
        }).join("; ");
    }

    /* =====================================================
       MEMBANGUN PROMPT ADEGAN
       ===================================================== */

    function buildScenePrompt(variation = 0) {
        const duration = getValue("videoDuration", "12 seconds");
        const count = Number(getValue("sceneCount", "4"));

        const scenes = getSceneData();
        const timings = getSceneTimings(duration, scenes.length);

        const variationActions = [
            [
                "beginning with a natural subtle movement",
                "performing the main activity with realistic gestures",
                "interacting naturally with the surroundings",
                "finishing with a gentle relaxed movement"
            ],
            [
                "beginning with a calm body movement",
                "continuing the activity with smooth hand movements",
                "briefly changing body position while interacting with an object",
                "ending with a natural glance and relaxed expression"
            ],
            [
                "starting with a gentle look toward the surroundings",
                "performing the main activity with fluid realistic motion",
                "showing a subtle natural facial expression",
                "concluding the action in a relaxed position"
            ],
            [
                "starting with a small natural gesture",
                "continuing the activity with coordinated body movement",
                "briefly shifting gaze and posture",
                "ending with a smooth natural movement"
            ]
        ];

        const variationSet = variationActions[variation % variationActions.length];

        return scenes.map((scene, index) => {
            const timing = timings[index];

            const action = getValue("sceneMode", "Otomatis") === "Otomatis"
                ? variationSet[index % variationSet.length]
                : scene.action;

            const expression = scene.expression;
            const gaze = scene.gaze;

            const details = [
                `${action}`,
                `Facial expression: ${expression}`,
                `Eye direction: ${gaze}`,
                scene.detail
            ].filter(Boolean).join(". ");

            return `Scene ${index + 1} (${timing.start}-${timing.end} seconds): ${details}.`;
        }).join("\n");
    }

    /* =====================================================
       MEMBANGUN PROMPT UTAMA
       ===================================================== */

    function buildMainPrompt(variation = 0) {
        const activity = state.selectedActivity ||
            "Performing a natural everyday activity";

        const category = state.selectedActivityCategory || "Everyday activity";

        const duration = getValue("videoDuration", "12 seconds");
        const location = getValue("videoLocation", "A natural realistic environment");
        const atmosphere = getValue("videoAtmosphere", "Natural ambient atmosphere");

        const character = getCharacterProfileText();
        const identityLock = getIdentityLock();

        const fashion = buildFashionPrompt();

        const phase = getValue("cyclePhase");

        const phaseInstruction = phase
            ? `Optional fictional character context: ${phase} phase. Treat this only as a creative character note and do not imply medical diagnosis or predict biological effects.`
            : "";

        const scenePrompt = buildScenePrompt(variation);

        const sections = [
            "Create one coherent AI-generated video clip.",
            "",
            "CHARACTER IDENTITY:",
            character,
            identityLock,
            "",
            "MAIN ACTIVITY:",
            `Activity category: ${category}.`,
            `Main activity: ${activity}.`,
            getValue("activityDetails"),
            "",
            "CLOTHING AND APPEARANCE:",
            fashion,
            `Accessories: ${getValue("videoAccessories", "No additional accessories specified")}.`,
            "Keep clothing, colors, materials, hairstyle and accessories consistent throughout the entire clip.",
            "",
            "SCENE LOCATION AND ATMOSPHERE:",
            `Location: ${location}.`,
            `Atmosphere: ${atmosphere}.`,
            "",
            "SCENE SEQUENCE:",
            scenePrompt,
            "",
            "MOVEMENT AND BODY LANGUAGE:",
            getValue("movementIntensity", "Natural relaxed movement"),
            "Use realistic human biomechanics, coordinated hand movements, natural posture, subtle head movement, realistic blinking and continuous fluid motion.",
            "",
            "CAMERA:",
            `Camera movement: ${getValue("cameraMovement", "Kamera statis")}.`,
            `Camera angle: ${getValue("videoCameraAngle", "Eye-level angle")}.`,
            `Movement speed: ${getValue("videoMotionSpeed", "Kecepatan natural dan realistis")}.`,
            "",
            "VISUAL STYLE:",
            `Visual style: ${getValue("videoVisualStyle", "Photorealistic")}.`,
            `Lighting: ${getValue("videoLighting", "Natural lighting")}.`,
            `Resolution target: ${getValue("videoResolution", "1080p")}.`,
            `Aspect ratio: ${getValue("videoAspect", "9:16 vertical")}.`,
            `Frame rate target: ${getValue("videoFPS", "30 FPS")}.`,
            `Visual detail: ${getValue("videoDetail", "High visual details")}.`,
            "",
            "AUDIO DIRECTION:",
            `Audio mode: ${getValue("audioMode", "Tanpa audio")}.`,
            `Character voice: ${getValue("characterVoice", "Tanpa suara karakter")}.`,
            `Voice language: ${getValue("voiceLanguage", "Bahasa Indonesia")}.`,
            `Dialogue: ${getValue("videoDialogue", "No dialogue specified")}.`,
            `Audio atmosphere: ${getValue("audioDetails", "No additional audio details")}.`,
            "",
            "CONTINUITY:",
            "Maintain the same face, body proportions, skin tone, hairstyle, outfit, accessories, location and lighting from the beginning to the end.",
            "No sudden character replacement, no abrupt outfit changes, no unnatural movement, no inconsistent background.",
            `Transition: ${getValue("sceneTransition", "Transisi halus dan natural")}.`,
            `Clip duration: ${duration}.`,
            phaseInstruction,
            getValue("characterCondition"),
            getValue("videoExtraInstructions")
        ];

        return sections.filter(Boolean).join("\n");
    }

    /* =====================================================
       NEGATIVE PROMPT
       ===================================================== */

    function buildNegativePrompt() {
        const custom = getValue("videoNegativeExtra");

        return [
            ...DEFAULT_NEGATIVE,
            custom
        ].filter(Boolean).join(", ");
    }

    /* =====================================================
       VARIASI PROMPT
       ===================================================== */

    function generatePrompts() {
        if (!state.selectedActivity) {
            showNotice("Pilih aktivitas karakter terlebih dahulu.");
            showSection(1);
            return;
        }

        const variationCount = Number(getValue("videoVariations", "3"));

        state.generatedResults = [];

        for (let i = 0; i < variationCount; i++) {
            const mainPrompt = buildMainPrompt(i);

            state.generatedResults.push({
                number: i + 1,
                main: mainPrompt,
                negative: buildNegativePrompt()
            });
        }

        renderPromptResults();

        showNotice(`${variationCount} variasi prompt berhasil dibuat.`);
    }

    /* =====================================================
       TAMPILKAN HASIL
       ===================================================== */

    function renderPromptResults() {
        const container = $("videoPromptResults");

        if (!state.generatedResults.length) {
            container.innerHTML = "";
            return;
        }

        container.innerHTML = state.generatedResults.map((result, index) => `
            <div class="prompt-result">
                <h3>Prompt Utama - Variasi ${result.number}</h3>
                <p>${escapeHTML(result.main)}</p>
                <button type="button"
                    class="prompt-copy"
                    data-copy-main="${index}">
                    Salin Prompt Utama
                </button>
            </div>

            <div class="prompt-result negative">
                <h3>Negative Prompt - Variasi ${result.number}</h3>
                <p>${escapeHTML(result.negative)}</p>
                <button type="button"
                    class="prompt-copy"
                    data-copy-negative="${index}">
                    Salin Negative Prompt
                </button>
            </div>
        `).join("");

        container.querySelectorAll("[data-copy-main]").forEach((button) => {
            button.addEventListener("click", () => {
                const result = state.generatedResults[
                    Number(button.dataset.copyMain)
                ];

                copyText(result.main);
            });
        });

        container.querySelectorAll("[data-copy-negative]").forEach((button) => {
            button.addEventListener("click", () => {
                const result = state.generatedResults[
                    Number(button.dataset.copyNegative)
                ];

                copyText(result.negative);
            });
        });
    }

    /* =====================================================
       SALIN TEKS
       ===================================================== */

    async function copyText(text) {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                const textarea = document.createElement("textarea");
                textarea.value = text;
                textarea.style.position = "fixed";
                textarea.style.opacity = "0";

                document.body.appendChild(textarea);
                textarea.select();

                const success = document.execCommand("copy");
                textarea.remove();

                if (!success) throw new Error("Copy gagal.");
            }

            showNotice("Teks berhasil disalin.");
        } catch (error) {
            console.error(error);
            showNotice("Tidak dapat menyalin teks. Coba pilih teks secara manual.");
        }
    }

    /* =====================================================
       SALIN SEMUA PROMPT
       ===================================================== */

    function copyAllPrompts() {
        if (!state.generatedResults.length) {
            showNotice("Buat prompt terlebih dahulu.");
            return;
        }

        const text = state.generatedResults.map((result) => `
VARIASI ${result.number}

MAIN PROMPT:
${result.main}

NEGATIVE PROMPT:
${result.negative}

----------------------------------------
`).join("\n");

        copyText(text);
    }

    /* =====================================================
       UNDUH TXT
       ===================================================== */

    function downloadPrompts() {
        if (!state.generatedResults.length) {
            showNotice("Buat prompt terlebih dahulu.");
            return;
        }

        const content = [
            "AI VIDEO STUDIO",
            "VIDEO PROMPT GENERATOR",
            "========================================",
            "",
            ...state.generatedResults.flatMap((result) => [
                `VARIASI ${result.number}`,
                "",
                "MAIN PROMPT:",
                result.main,
                "",
                "NEGATIVE PROMPT:",
                result.negative,
                "",
                "========================================",
                ""
            ])
        ].join("\n");

        const blob = new Blob(
            ["\uFEFF" + content],
            { type: "text/plain;charset=utf-8" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "AI-Video-Studio-Prompts.txt";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

        showNotice("File TXT berhasil diunduh.");
    }

    /* =====================================================
       INISIALISASI
       ===================================================== */

    function init() {
        initNavigation();
        initCharacter();

        renderActivityCategories();
        renderActivityOptions();

        renderFashionCategories();
        renderFashionOptions();
        renderSelectedFashion();

        renderSceneEditor();

        $("videoReferenceUpload").addEventListener("change", (event) => {
            const file = event.target.files?.[0];

            if (file) uploadReference(file);

            event.target.value = "";
        });

        $("sceneCount").addEventListener("change", renderSceneEditor);

        $("generateVideoPrompt").addEventListener("click", generatePrompts);

        $("copyAllVideoPrompts").addEventListener("click", copyAllPrompts);

        $("downloadVideoPrompts").addEventListener("click", downloadPrompts);

        showSection(0);

        console.log("AI Video Studio berhasil diinisialisasi.");
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();
