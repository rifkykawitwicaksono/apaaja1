
/* =========================================================
   AI VIDEO STUDIO — FULL APP.JS
   Browser-only prompt generator.
   Tanpa API Key dan tanpa backend.
   Database bersama dari AI Image Studio:
   fashion-database.js, character.js, storage.js
   ========================================================= */

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const savedFlow = window.AIStudioStorage?.load("video_flow_state", {}) || {};
  const state = {
    currentSection: 0,
    selectedActivityCategory: savedFlow.selectedActivityCategory || "",
    selectedActivity: savedFlow.selectedActivity || "",
    selectedActivityDetails: Array.isArray(savedFlow.selectedActivityDetails) ? savedFlow.selectedActivityDetails : [],
    selectedFashionCategory: "",
    selectedClothing: [],
    selectedAccessories: [],
    references: [],
    generatedResults: [],
    storySlides: Array.isArray(savedFlow.storySlides) ? savedFlow.storySlides : [],
    editedFields: new Set()
  };

  if (savedFlow.studioState && typeof savedFlow.studioState === "object") {
    const restored = { ...savedFlow.studioState };
    if (Array.isArray(restored.editedFields)) restored.editedFields = new Set(restored.editedFields);
    Object.assign(state, restored);
  }

  // Hasil prompt hanya berlaku untuk sesi halaman saat ini.
  // Riwayat slide tetap disimpan agar cerita bisa dilanjutkan setelah refresh.
  state.generatedResults = [];

  function restoreVideoFormFields() {
    const fields = savedFlow.formFields || {};
    Object.entries(fields).forEach(([id, value]) => {
      const element = $(id);
      if (!element) return;
      if (element.type === "checkbox") element.checked = Boolean(value);
      else element.value = value ?? "";
    });
  }

  const sections = [
    "profil", "aktivitas", "fashion", "adegan",
    "kamera", "audio", "pengaturan", "hasil"
  ];

  /* =====================================================
     DATABASE AKTIVITAS
     ===================================================== */

  const ACTIVITY_DATABASE = [
    { name: "Pagi Hari (Bangun hingga Berangkat)", activities: [
      "Bangun tidur, mematikan alarm, menguap, dan meregangkan tubuh",
      "Berdoa atau melaksanakan ibadah pagi",
      "Buang air kecil/besar, mencuci muka, dan menyikat gigi",
      "Minum segelas air putih hangat atau dingin",
      "Merapikan tempat tidur, membuka jendela, dan menyalakan sirkulasi udara",
      "Mengecek ponsel, notifikasi, pesan, atau berita pagi",
      "Berolahraga ringan: jalan kaki, lari pagi, atau senam",
      "Mandi, menyisir rambut, bercukur, dan memakai produk perawatan diri",
      "Memilih pakaian, berpakaian, dan merapikan penampilan",
      "Memasak atau menyiapkan sarapan dan minuman",
      "Menyantap sarapan dan minum vitamin rutin",
      "Memberi makan hewan peliharaan",
      "Mengantar anak sekolah atau berpamitan kepada keluarga",
      "Mengunci pintu rumah dan berangkat bekerja, berdagang, bertani, atau kuliah"
    ]},
    { name: "Siang Hari (Produktivitas & Istirahat)", activities: [
      "Melaksanakan pekerjaan utama atau mengikuti kegiatan belajar",
      "Berpikir, berdiskusi, menghadiri rapat, dan mengambil keputusan",
      "Berinteraksi dengan rekan kerja, teman, pelanggan, atau masyarakat",
      "Mengecek dan membalas pesan atau panggilan telepon",
      "Mengisi daya ponsel atau perangkat elektronik",
      "Beribadah siang",
      "Makan siang dan minum air putih",
      "Beristirahat, mengobrol santai, atau tidur siang singkat",
      "Mengonsumsi camilan di sela kesibukan",
      "Mengurus keperluan insidental, berbelanja, mengantre layanan, atau mengisi bahan bakar"
    ]},
    { name: "Sore Hari (Pulang & Urusan Rumah)", activities: [
      "Perjalanan pulang dari tempat kerja atau sekolah",
      "Bertegur sapa dengan tetangga atau orang sekitar rumah",
      "Membersihkan rumah: menyapu, mengepel, mengelap debu, dan membuang sampah",
      "Menyiram tanaman atau merawat pekarangan",
      "Mencuci, menjemur, mengangkat, menyetrika, atau melipat pakaian",
      "Merawat kendaraan atau memperbaiki barang rumah tangga ringan",
      "Mandi sore dan berganti pakaian santai",
      "Berolahraga sore atau bermain bersama anak dan keluarga",
      "Menerima paket belanjaan atau tamu",
      "Berbelanja bahan masakan dan menyiapkan makan malam"
    ]},
    { name: "Malam Hari (Keluarga, Santai & Tidur)", activities: [
      "Menyalakan lampu teras, menutup jendela, dan mengunci rumah",
      "Beribadah petang atau malam",
      "Makan malam bersama keluarga",
      "Mencuci piring, membersihkan kompor, dan merapikan dapur",
      "Mendampingi anak belajar atau mengerjakan pekerjaan rumah",
      "Mengatur keuangan harian dan membayar tagihan",
      "Menonton film, membaca buku, mendengarkan musik, bermain gim, atau media sosial",
      "Mengobrol santai dengan pasangan dan anggota keluarga",
      "Mempersiapkan pakaian, tas, dan perlengkapan untuk esok hari",
      "Memeriksa keamanan rumah, kompor, keran, dan listrik",
      "Skincare malam, menyikat gigi, dan merawat kuku",
      "Berdoa sebelum tidur, mematikan lampu, berbaring, dan tidur"
    ]},
    { name: "Aktivitas Biologis & Mental (Sepanjang Hari)", activities: [
      "Bernapas, berkedip, dan mencerna makanan secara alami",
      "Menunjukkan emosi: senang, lelah, tertawa, mengeluh, atau menghela napas",
      "Melamun, mengingat pengalaman, dan merencanakan sesuatu"
    ]}
  ];

  const CYCLE_PHASE_DATA = {
    "Menstruasi": { description:"Fase menstruasi. Karakter mungkin merasa kurang nyaman, lebih lesu, dan membutuhkan istirahat. Kondisi tiap individu dapat berbeda.", mood:"lebih tenang, ekspresi lembut, dan gerakan tidak terburu-buru", prompt:"show a possibly lower-energy, calm and comfort-seeking mood; use gentle expressions and unhurried movements", activities:["Bersantai","Membaca buku","Menonton televisi","Yoga","Peregangan tubuh"] },
    "Folikuler": { description:"Fase setelah menstruasi. Karakter mungkin merasa lebih segar, optimis, dan bersemangat.", mood:"lebih segar, optimis, dan bersemangat", prompt:"show a refreshed, optimistic and energetic mood with relaxed confidence", activities:["Berjalan santai","Bersepeda","Belajar","Berbelanja","Menjelajahi tempat baru"] },
    "Ovulasi": { description:"Fase ovulasi. Karakter mungkin merasa lebih percaya diri, ekspresif, dan mudah bergaul.", mood:"percaya diri, ekspresif, dan komunikatif", prompt:"show confident, expressive and sociable body language with natural eye contact", activities:["Bertemu teman","Mengobrol","Berfoto","Presentasi","Fitness"] },
    "Luteal": { description:"Fase menjelang menstruasi berikutnya. Karakter mungkin lebih sensitif atau mengalami perubahan suasana hati; gejala dapat berbeda pada setiap individu.", mood:"lebih sensitif, membutuhkan suasana nyaman, dan dapat mengalami perubahan suasana hati", prompt:"show a potentially more sensitive mood, subtle expressions and a preference for a comfortable, calm environment", activities:["Memasak","Membaca buku","Yoga","Bersantai","Menonton televisi"] }
  };
  function getCyclePhaseData() { return CYCLE_PHASE_DATA[getValue("cyclePhase")] || null; }
  function renderCyclePhaseContext() {
    const panel = $("cyclePhaseActivitySuggestions");
    if (!panel) return;
    const phase = getValue("cyclePhase"), data = getCyclePhaseData();
    if (!data) { panel.innerHTML = '<p class="field-description">Pilih fase pada bagian Profil untuk melihat rekomendasi aktivitas. Kamu tetap bebas memilih aktivitas apa pun.</p>'; return; }
    panel.innerHTML = `<div class="form-group"><strong>${escapeHTML(phase)} — kondisi karakter</strong><p class="field-description">${escapeHTML(data.description)}</p><p class="field-description"><strong>Rekomendasi aktivitas:</strong> pilih salah satu untuk langsung mengaturnya.</p><div class="option-grid">${data.activities.map(activity => `<button type="button" class="option-card" data-cycle-activity="${escapeHTML(activity)}">${escapeHTML(activity)}</button>`).join("")}</div><p class="field-description">Rekomendasi ini tidak wajib. Aktivitas lain tetap bisa dipilih secara manual.</p></div>`;
    panel.querySelectorAll("[data-cycle-activity]").forEach(button => button.addEventListener("click", () => {
      const activity = button.dataset.cycleActivity, category = ACTIVITY_DATABASE.find(item => item.activities.includes(activity));
      if (!category) return;
      state.selectedActivityCategory = category.name; state.selectedActivity = activity; state.selectedActivityDetails = [];
      renderActivityCategories(); renderActivityOptions(); renderActivityDetailOptions(); syncActivityContext(); renderSceneEditor(); saveFlowState();
    }));
  }

  /* =====================================================
     DATABASE PILIHAN VISUAL
     ===================================================== */

  const OPTIONS = {
    colors: [
      "Putih", "Hitam", "Abu-abu", "Merah",
      "Merah marun", "Merah muda", "Pink pastel",
      "Peach", "Oranye", "Kuning", "Kuning mustard",
      "Hijau", "Hijau sage", "Hijau olive",
      "Hijau mint", "Biru", "Biru navy",
      "Biru muda", "Biru denim", "Ungu",
      "Lilac", "Cokelat", "Cokelat muda",
      "Beige", "Cream", "Khaki", "Silver", "Gold"
    ],

    materials: [
      "Katun", "Katun combed", "Polyester",
      "Spandex", "Linen", "Denim", "Jeans",
      "Satin", "Silk", "Chiffon", "Organza",
      "Tulle", "Lace", "Brokat", "Rayon",
      "Viscose", "Jersey", "Rib knit", "Wool",
      "Cashmere", "Fleece", "Leather", "Suede",
      "Nylon", "Mesh", "Knit", "Crepe", "Voal"
    ],

    patterns: [
      "Polos", "Garis-garis", "Kotak-kotak",
      "Floral", "Polkadot", "Abstrak",
      "Geometris", "Animal print", "Camouflage",
      "Tie-dye", "Batik", "Paisley",
      "Motif etnik", "Motif bordir"
    ],

    cuts: [
      "Regular fit", "Slim fit", "Oversized",
      "Loose fit", "Relaxed fit", "Body fit",
      "Cropped", "High waist", "Low waist",
      "A-line", "Pleated", "Wrap style",
      "Layered", "Straight cut", "Wide leg",
      "Flared", "Asymmetrical", "Tailored"
    ],

    accessoryTypes: [
      "Anting", "Kalung", "Gelang", "Cincin",
      "Jam tangan", "Kacamata", "Kacamata hitam",
      "Topi", "Ikat rambut", "Jepit rambut",
      "Bandana", "Syal", "Tas tangan",
      "Tas selempang", "Ransel", "Ikat pinggang",
      "Sepatu", "Sandal"
    ],

    shapes: [
      "Minimalis", "Bulat", "Oval", "Geometris",
      "Rantai", "Bertekstur", "Klasik",
      "Modern", "Sporty", "Elegan"
    ],

    sizes: [
      "Sangat kecil", "Kecil", "Sedang",
      "Besar", "Oversized"
    ],

    models: [
      "Sederhana", "Casual", "Formal",
      "Elegan", "Sporty", "Vintage",
      "Modern", "Luxury", "Natural"
    ]
  };

  /* =====================================================
     PENGATURAN ADEGAN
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

  const EXPRESSIONS = [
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

  const GAZES = [
    "Melihat ke arah kamera",
    "Melihat ke arah aktivitas",
    "Melihat ke arah objek",
    "Melihat ke samping",
    "Melihat ke bawah",
    "Pandangan natural tanpa fokus ke kamera"
  ];

  /* =====================================================
     NEGATIVE PROMPT
     ===================================================== */

  const NEGATIVE_DEFAULT = [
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
     FUNGSI DASAR
     ===================================================== */

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[ch]);
  }

  function getValue(id, fallback = "") {
    const element = $(id);

    if (!element) {
      return fallback;
    }

    return element.value.trim() || fallback;
  }

  function showNotice(message) {
    let element = $("videoStudioNotice");

    if (!element) {
      element = document.createElement("div");
      element.id = "videoStudioNotice";

      Object.assign(element.style, {
        position: "fixed",
        bottom: "20px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: "99999",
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

      document.body.appendChild(element);
    }

    element.textContent = message;
    element.style.display = "block";

    clearTimeout(element._timer);

    element._timer = setTimeout(() => {
      element.style.display = "none";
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

    document.querySelectorAll(".studio-section")
      .forEach(element => element.classList.remove("active"));

    document.querySelectorAll(".step-button")
      .forEach(element => element.classList.remove("active"));

    const name = sections[state.currentSection];

    $("section-" + name)?.classList.add("active");

    document.querySelector(
      `.step-button[data-section="${name}"]`
    )?.classList.add("active");

    if ($("previousSection")) {
      $("previousSection").disabled =
        state.currentSection === 0;
    }

    if ($("nextSection")) {
      $("nextSection").textContent =
        state.currentSection === sections.length - 1
          ? "Kembali ke Profil"
          : "Berikutnya";
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  function initNavigation() {
    document.querySelectorAll(".step-button")
      .forEach(button => {
        button.addEventListener("click", () => {
          const index = sections.indexOf(
            button.dataset.section
          );

          if (index >= 0) {
            showSection(index);
          }
        });
      });

    $("previousSection")?.addEventListener(
      "click",
      () => showSection(state.currentSection - 1)
    );

    $("nextSection")?.addEventListener(
      "click",
      () => {
        showSection(
          state.currentSection === sections.length - 1
            ? 0
            : state.currentSection + 1
        );
      }
    );
  }

  /* =====================================================
     IDENTITAS KARAKTER BERSAMA
     ===================================================== */

  function getCharacterDescription() {
    if (typeof window.getCharacterDescription === "function") {
      try {
        return window.getCharacterDescription();
      } catch (error) {
        console.warn(error);
      }
    }

    return "A consistent fictional adult woman, 21 years old.";
  }

  function getIdentityLock() {
    if (typeof window.getIdentityLockPrompt === "function") {
      try {
        return window.getIdentityLockPrompt();
      } catch (error) {
        console.warn(error);
      }
    }

    return [
      "Maintain exactly the same fictional adult female character.",
      "Preserve facial identity, eyes, nose, lips, skin tone, hairstyle,",
      "height, body proportions and natural anatomy.",
      "Do not replace or redesign the character."
    ].join(" ");
  }

  async function loadSavedReferences() {
    try {
      const storage = window.AIStudioStorage;

      if (!storage?.getReferences) {
        return;
      }

      state.references = await storage.getReferences();

      renderReferencePreview();

    } catch (error) {
      console.warn("Gagal memuat foto referensi:", error);
      showNotice("Foto referensi belum dapat dimuat.");
    }
  }

  function renderReferencePreview() {
    const container = $("videoReferencePreview");

    if (!container) {
      return;
    }

    container.innerHTML = "";

    if (!state.references.length) {
      container.innerHTML =
        '<p class="field-description">Belum ada foto referensi tersimpan.</p>';

      return;
    }

    state.references.forEach((reference, index) => {
      const imageFile =
        reference.image ||
        reference.file ||
        reference.blob;

      if (!imageFile) {
        return;
      }

      const imageURL = URL.createObjectURL(imageFile);

      const card = document.createElement("div");
      card.className = "reference-image-card";

      const image = document.createElement("img");
      image.src = imageURL;
      image.alt = "Foto referensi karakter " + (index + 1);

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.textContent = "×";
      removeButton.title = "Hapus foto referensi";

      removeButton.addEventListener("click", async () => {
        try {
          await window.AIStudioStorage.deleteReference(
            reference.id
          );

          URL.revokeObjectURL(imageURL);

          await loadSavedReferences();

          showNotice("Foto referensi dihapus.");

        } catch (error) {
          console.error(error);
          showNotice("Gagal menghapus foto.");
        }
      });

      card.append(image, removeButton);

      container.appendChild(card);
    });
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

    if (!window.AIStudioStorage?.saveReference) {
      showNotice(
        "Penyimpanan foto bersama tidak ditemukan. Periksa storage.js."
      );

      return;
    }

    try {
      await window.AIStudioStorage.saveReference(file);

      await loadSavedReferences();

      showNotice("Foto referensi berhasil disimpan bersama.");

    } catch (error) {
      console.error(error);
      showNotice("Gagal menyimpan foto referensi.");
    }
  }

  function initCharacter() {
    if ($("characterIdentity")) {
      $("characterIdentity").textContent =
        getCharacterDescription();
    }

    loadSavedReferences();
  }

  /* =====================================================
     DATABASE PAKAIAN BERSAMA
     ===================================================== */

  function getFashionDatabase() {
    const database = window.FASHION_DATABASE;

    if (!database) {
      return [];
    }

    if (Array.isArray(database)) {
      return database.map(category => ({
        name: category.name || category.title || "Kategori",
        items: category.items || category.types || []
      }));
    }

    return Object.entries(database).map(([name, items]) => ({
      name,
      items: Array.isArray(items) ? items : []
    }));
  }

  function renderFashionCategories() {
    const container = $("videoFashionCategories");

    if (!container) {
      return;
    }

    const database = getFashionDatabase();

    if (!database.length) {
      container.innerHTML =
        '<p class="empty-message">Database pakaian tidak ditemukan. Pastikan fashion-database.js dimuat.</p>';

      return;
    }

    container.innerHTML = database.map(category => `
      <button
        type="button"
        class="category-card ${
          state.selectedFashionCategory === category.name
            ? "selected"
            : ""
        }"
        data-fashioncat="${escapeHTML(category.name)}"
      >
        ${escapeHTML(category.name)}
      </button>
    `).join("");

    container.querySelectorAll("[data-fashioncat]")
      .forEach(button => {
        button.addEventListener("click", () => {
          state.selectedFashionCategory =
            button.dataset.fashioncat;

          renderFashionCategories();
          renderFashionOptions();
        });
      });
  }

  function renderFashionOptions() {
    const container = $("videoFashionOptions");

    if (!container) {
      return;
    }

    const category = getFashionDatabase().find(
      item => item.name === state.selectedFashionCategory
    );

    if (!category) {
      container.innerHTML =
        '<p class="empty-message">Pilih kategori pakaian terlebih dahulu.</p>';

      return;
    }

    container.innerHTML = category.items.map(name => {
      const selected = state.selectedClothing.some(
        item => item.name === name
      );

      return `
        <button
          type="button"
          class="option-card ${selected ? "selected" : ""}"
          data-clothing="${escapeHTML(name)}"
        >
          ${escapeHTML(name)}
        </button>
      `;
    }).join("");

    container.querySelectorAll("[data-clothing]")
      .forEach(button => {
        button.addEventListener("click", () => {
          const name = button.dataset.clothing;

          const index = state.selectedClothing.findIndex(
            item => item.name === name
          );

          if (index >= 0) {
            state.selectedClothing.splice(index, 1);
          } else {
            state.selectedClothing.push({
              name,
              color: "",
              material: "",
              pattern: "",
              cut: "",
              custom: ""
            });
          }

          renderFashionOptions();
          renderSelectedFashion();
        });
      });
  }

  const OPTION_LABELS_ID = {
    "Polyester":"Poliester", "Spandex":"Spandeks", "Silk":"Sutra",
    "Chiffon":"Sifon", "Organza":"Organza", "Tulle":"Tule",
    "Lace":"Renda", "Viscose":"Viskosa", "Rib knit":"Rajut rib",
    "Wool":"Wol", "Cashmere":"Kasmir", "Fleece":"Kain fleece",
    "Leather":"Kulit", "Suede":"Kulit suede", "Nylon":"Nilon",
    "Mesh":"Kain jaring", "Knit":"Rajut", "Crepe":"Krep",
    "Floral":"Motif bunga", "Polkadot":"Titik-titik",
    "Animal print":"Motif kulit hewan", "Camouflage":"Motif kamuflase",
    "Tie-dye":"Ikat celup", "Paisley":"Motif paisley",
    "Regular fit":"Potongan standar", "Slim fit":"Potongan ramping",
    "Oversized":"Potongan longgar besar", "Loose fit":"Potongan longgar",
    "Relaxed fit":"Potongan santai", "Body fit":"Mengikuti bentuk tubuh",
    "Cropped":"Potongan pendek", "High waist":"Pinggang tinggi",
    "Low waist":"Pinggang rendah", "Pleated":"Berlipit",
    "Wrap style":"Model lilit", "Layered":"Berlapis",
    "Straight cut":"Potongan lurus", "Wide leg":"Kaki lebar",
    "Flared":"Melebar di bagian bawah", "Asymmetrical":"Tidak simetris",
    "Tailored":"Potongan pas badan", "Casual":"Santai",
    "Formal":"Resmi", "Sporty":"Gaya olahraga", "Vintage":"Klasik retro",
    "Luxury":"Mewah", "Natural":"Alami"
  };

  function selectHTML(field, options, current = "") {
    return `
      <select data-field="${field}">
        <option value="">Tidak ditentukan</option>
        <option value="__custom__">Bebas / Tulis sendiri</option>
        ${options.map(option => `
          <option
            value="${escapeHTML(option)}"
            ${option === current ? "selected" : ""}
          >
            ${escapeHTML(OPTION_LABELS_ID[option] || option)}
          </option>
        `).join("")}
      </select>
    `;
  }

  function selectWithCustomHTML(field, options, item) {
    const customKey = field + "Custom";
    const selected = item[field] || "";
    const custom = item[customKey] || "";
    return `
      ${selectHTML(field, options, selected)}
      <input
        type="text"
        data-field="${customKey}"
        value="${escapeHTML(custom)}"
        placeholder="Bebas / Tulis sendiri untuk ${field === "color" ? "warna" : field === "material" ? "bahan" : field === "pattern" ? "motif" : field === "cut" ? "potongan" : field}"
        aria-label="Bebas atau tulis sendiri: ${field}"
      >
    `;
  }

  function renderSelectedFashion() {
    const container = $("videoSelectedFashion");

    if (!container) {
      return;
    }

    if (!state.selectedClothing.length) {
      container.textContent = "Belum ada pakaian dipilih.";
      return;
    }

    container.innerHTML = state.selectedClothing.map(
      (item, index) => `
        <div class="scene-card" data-cloth-index="${index}">

          <h3>${escapeHTML(item.name)}</h3>

          <div class="form-group">
            <label>Warna</label>
            ${selectWithCustomHTML("color", OPTIONS.colors, item)}
          </div>

          <div class="form-group">
            <label>Bahan</label>
            ${selectWithCustomHTML("material", OPTIONS.materials, item)}
          </div>

          <div class="form-group">
            <label>Motif</label>
            ${selectWithCustomHTML("pattern", OPTIONS.patterns, item)}
          </div>

          <div class="form-group">
            <label>Model / Potongan</label>
            ${selectWithCustomHTML("cut", OPTIONS.cuts, item)}
          </div>

          <div class="form-group">
            <label>Detail tambahan</label>
            <input
              data-field="custom"
              value="${escapeHTML(item.custom)}"
              placeholder="Contoh: kancing depan, lengan panjang"
            >
          </div>

          <button
            type="button"
            class="secondary-button"
            data-remove-cloth="${index}"
          >
            Hapus Pakaian
          </button>

        </div>
      `
    ).join("");

    container.querySelectorAll("[data-cloth-index]")
      .forEach(card => {
        const index = Number(card.dataset.clothIndex);

        card.querySelectorAll("[data-field]")
          .forEach(element => {
            const update = () => {
              state.selectedClothing[index][
                element.dataset.field
              ] = element.value === "__custom__" ? "" : element.value;
            };

            element.addEventListener("change", update);
            element.addEventListener("input", update);
          });
      });

    container.querySelectorAll("[data-remove-cloth]")
      .forEach(button => {
        button.addEventListener("click", () => {
          state.selectedClothing.splice(
            Number(button.dataset.removeCloth),
            1
          );

          renderFashionOptions();
          renderSelectedFashion();
        });
      });
  }

  /* =====================================================
     AKSESORI
     ===================================================== */

  function ensureAccessoryUI() {
    const oldInput = $("videoAccessories");

    if (!oldInput) {
      return;
    }

    const parent = oldInput.parentElement;

    oldInput.remove();

    let container = $("videoAccessoryBuilder");

    if (!container) {
      container = document.createElement("div");
      container.id = "videoAccessoryBuilder";

      parent.appendChild(container);
    }

    renderAccessories();
  }

  function renderAccessories() {
    const container = $("videoAccessoryBuilder");

    if (!container) {
      return;
    }

    container.innerHTML = `
      <div class="option-grid">

        ${OPTIONS.accessoryTypes.map(type => `
          <button
            type="button"
            class="option-card"
            data-add-accessory="${escapeHTML(type)}"
          >
            + ${escapeHTML(type)}
          </button>
        `).join("")}

      </div>

      <div class="selected-list" id="selectedAccessoryList"></div>
    `;

    const list = $("selectedAccessoryList");

    if (!state.selectedAccessories.length) {
      list.textContent = "Belum ada aksesori dipilih.";
    } else {
      list.innerHTML = state.selectedAccessories.map(
        (accessory, index) => `
          <div class="scene-card" data-acc-index="${index}">

            <h3>${escapeHTML(accessory.type)}</h3>

            <div class="form-group">
              <label>Warna</label>
              ${selectWithCustomHTML("color", OPTIONS.colors, accessory)}
            </div>

            <div class="form-group">
              <label>Bahan</label>
              ${selectWithCustomHTML("material", OPTIONS.materials, accessory)}
            </div>

            <div class="form-group">
              <label>Bentuk</label>
              ${selectWithCustomHTML("shape", OPTIONS.shapes, accessory)}
            </div>

            <div class="form-group">
              <label>Ukuran</label>
              ${selectWithCustomHTML("size", OPTIONS.sizes, accessory)}
            </div>

            <div class="form-group">
              <label>Model</label>
              ${selectWithCustomHTML("model", OPTIONS.models, accessory)}
            </div>

            <button
              type="button"
              class="secondary-button"
              data-remove-acc="${index}"
            >
              Hapus Aksesori
            </button>

          </div>
        `
      ).join("");
    }

    container.querySelectorAll("[data-add-accessory]")
      .forEach(button => {
        button.addEventListener("click", () => {
          const type = button.dataset.addAccessory;

          if (
            state.selectedAccessories.some(
              item => item.type === type
            )
          ) {
            showNotice("Aksesori tersebut sudah dipilih.");
            return;
          }

          state.selectedAccessories.push({
            type,
            color: "",
            material: "",
            shape: "",
            size: "",
            model: ""
          });

          renderAccessories();
        });
      });

    container.querySelectorAll("[data-acc-index]")
      .forEach(card => {
        const index = Number(card.dataset.accIndex);

        card.querySelectorAll("[data-field]")
          .forEach(element => {
            const update = () => {
              state.selectedAccessories[index][
                element.dataset.field
              ] = element.value === "__custom__" ? "" : element.value;
            };

            element.addEventListener("change", update);
            element.addEventListener("input", update);
          });
      });

    container.querySelectorAll("[data-remove-acc]")
      .forEach(button => {
        button.addEventListener("click", () => {
          state.selectedAccessories.splice(
            Number(button.dataset.removeAcc),
            1
          );

          renderAccessories();
        });
      });
  }

  /* =====================================================
     AKTIVITAS
     ===================================================== */

  function renderActivityCategories() {
    const container = $("activityCategories");

    if (!container) {
      return;
    }

    container.innerHTML = ACTIVITY_DATABASE.map(category => `
      <button
        type="button"
        class="category-card ${
          state.selectedActivityCategory === category.name
            ? "selected"
            : ""
        }"
        data-actcat="${escapeHTML(category.name)}"
      >
        ${escapeHTML(category.name)}
      </button>
    `).join("");

    container.querySelectorAll("[data-actcat]")
      .forEach(button => {
        button.addEventListener("click", () => {
          state.selectedActivityCategory =
            button.dataset.actcat;

          const category = ACTIVITY_DATABASE.find(
            item => item.name === state.selectedActivityCategory
          );

          if (!category.activities.includes(state.selectedActivity)) {
            state.selectedActivity = "";
            state.selectedActivityDetails = [];
          }

          renderActivityCategories();
          renderActivityOptions();
          renderActivityDetailOptions();
          syncActivityContext();
          renderSceneEditor();
        });
      });
  }

  function renderActivityOptions() {
    const container = $("activityOptions");

    if (!container) {
      return;
    }

    const category = ACTIVITY_DATABASE.find(
      item => item.name === state.selectedActivityCategory
    );

    if (!category) {
      container.innerHTML =
        '<p class="empty-message">Pilih kategori aktivitas terlebih dahulu.</p>';

      return;
    }

    container.innerHTML = category.activities.map(activity => `
      <button
        type="button"
        class="option-card ${
          state.selectedActivity === activity ? "selected" : ""
        }"
        data-act="${escapeHTML(activity)}"
      >
        ${escapeHTML(activity)}
      </button>
    `).join("");

    container.querySelectorAll("[data-act]")
      .forEach(button => {
        button.addEventListener("click", () => {
          state.selectedActivity = button.dataset.act;
          state.selectedActivityDetails = [];

          renderActivityOptions();
          renderActivityDetailOptions();
          syncActivityContext();
          renderSceneEditor();
          saveFlowState();
        });
      });
  }

  const ACTIVITY_DETAIL_OPTIONS = {
    "Memasak":["Mengambil bahan makanan","Mencuci sayuran","Memotong bahan makanan","Menyiapkan bumbu","Mengaduk masakan","Mencicipi masakan","Menyajikan makanan"],
    "Makan":["Mengambil makanan dengan sendok","Menyuapkan makanan","Mengunyah secara natural","Minum dari gelas","Menikmati makanan"],
    "Berjalan":["Melangkah perlahan","Mengayunkan tangan natural","Melihat ke sekitar","Sesekali menoleh","Berhenti sejenak"],
    "Berbelanja":["Melihat-lihat barang","Memilih produk","Mengambil barang dari rak","Memeriksa label","Memasukkan barang ke keranjang","Membayar di kasir"],
    "Mengetik":["Membuka laptop","Mengetik dengan kedua tangan","Menggunakan touchpad","Melihat layar dengan fokus","Berhenti untuk berpikir"],
    "Bekerja":["Memeriksa dokumen","Menulis catatan","Membaca berkas","Menggunakan komputer","Berdiskusi"],
    "Belajar":["Membuka buku pelajaran","Membaca materi","Menulis catatan","Menggarisbawahi teks","Memeriksa hasil latihan"],
    "Membaca":["Membuka halaman","Membalik halaman","Membaca dengan fokus","Menandai bagian penting"],
    "Berlari":["Mulai berlari perlahan","Mengayunkan lengan","Menjaga ritme langkah","Mempercepat langkah","Memperlambat lari"],
    "Yoga":["Mengatur posisi tubuh","Mengangkat kedua tangan","Melakukan pose yoga","Menjaga keseimbangan","Mengatur pernapasan"],
    "Bersepeda":["Memegang setang","Mengayuh pedal","Melihat arah jalan","Mengatur kecepatan"],
    "Fitness":["Mengatur posisi latihan","Mengangkat beban","Melakukan repetisi","Mengatur napas","Beristirahat sejenak"],
    "Mengobrol":["Memulai percakapan","Menggerakkan tangan saat berbicara","Tersenyum","Mengangguk saat mendengarkan","Tertawa ringan"],
    "Berfoto":["Mengangkat ponsel","Mengatur posisi tubuh","Melihat kamera","Mengubah pose","Tersenyum ke kamera"],
    "Berenang":["Masuk ke kolam perlahan","Menggerakkan kedua tangan","Mengayunkan kaki","Mengapung santai"],
    "Bangun tidur":["Membuka mata perlahan","Meregangkan tubuh","Duduk di tepi tempat tidur","Merapikan rambut","Mengambil ponsel"],
    "Merapikan tempat tidur":["Melipat selimut","Menarik seprai","Menata bantal","Merapikan selimut"],
    "Membersihkan rumah":["Menyapu lantai","Mengepel lantai","Mengelap meja","Merapikan barang"],
    "Menonton televisi":["Duduk menghadap televisi","Mengambil remote","Mengganti saluran","Tersenyum melihat tayangan"],
    "Nongkrong di kafe":["Duduk di meja kafe","Melihat menu","Memesan minuman","Mengangkat cangkir","Menikmati suasana"],
    "Bertemu teman":["Menyapa teman","Melambaikan tangan","Berjabat tangan","Mengobrol bersama"],
    "Berwisata":["Mengamati tempat wisata","Berjalan menjelajah","Mengambil foto","Membaca papan informasi"],
    "Berjalan di pantai":["Berjalan di pasir","Memandang laut","Menyentuh air laut","Mengibaskan rambut tertiup angin"]
  };

  function renderActivityDetailOptions() {
    const container = $("activityDetailOptions");
    if (!container) return;
    if (!state.selectedActivity) {
      container.innerHTML = '<p class="empty-message">Pilih aktivitas utama terlebih dahulu.</p>';
      renderSelectedActivityDetails();
      return;
    }
    const key = Object.keys(ACTIVITY_DETAIL_OPTIONS).find(item =>
      state.selectedActivity.toLowerCase().includes(item.toLowerCase())
    );
    const options = ACTIVITY_DETAIL_OPTIONS[key] || [
      "Memulai aktivitas secara perlahan",
      "Menggunakan tangan untuk berinteraksi dengan objek",
      "Melihat objek yang sedang digunakan",
      "Mengubah posisi tubuh secara natural",
      "Mengakhiri aktivitas dengan gerakan lembut"
    ];
    container.innerHTML = options.map(detail => `
      <button type="button" class="option-card ${state.selectedActivityDetails.includes(detail) ? "selected" : ""}" data-activity-detail="${escapeHTML(detail)}">${escapeHTML(detail)}</button>
    `).join("");
    container.querySelectorAll("[data-activity-detail]").forEach(button => {
      button.addEventListener("click", () => {
        const detail = button.dataset.activityDetail;
        const index = state.selectedActivityDetails.indexOf(detail);
        if (index >= 0) state.selectedActivityDetails.splice(index, 1);
        else state.selectedActivityDetails.push(detail);
        saveFlowState();
        renderActivityDetailOptions();
        renderSceneEditor();
      });
    });
    renderSelectedActivityDetails();
  }

  function renderSelectedActivityDetails() {
    const container = $("selectedActivityDetails");
    if (!container) return;
    container.textContent = state.selectedActivityDetails.length
      ? "Pilihan aktif: " + state.selectedActivityDetails.join(" • ")
      : "Belum ada detail pilihan.";
  }

  /* =====================================================
     SINKRONISASI KONTEKS ANTARKATEGORI
     ===================================================== */
  function saveFlowState() {
    const formFields = {};
    document.querySelectorAll("input[id], select[id], textarea[id]").forEach(element => {
      formFields[element.id] = element.type === "checkbox" ? element.checked : element.value;
    });
    const studioState = { ...state, editedFields: Array.from(state.editedFields || []) };
    window.AIStudioStorage?.save("video_flow_state", {
      selectedActivityCategory: state.selectedActivityCategory,
      selectedActivity: state.selectedActivity,
      selectedActivityDetails: state.selectedActivityDetails,
      studioState,
      formFields,
      scenes: getSceneData(),
      storySlides: state.storySlides,
      sceneContext: getSceneContextKey(),
      savedAt: new Date().toISOString()
    });
  }

  function getActivityContext() {
    const category = state.selectedActivityCategory || "Aktivitas umum";
    const activity = state.selectedActivity || "aktivitas yang dipilih";
    const text = (category + " " + activity).toLowerCase();
    let outfit = "Pilih pakaian yang nyaman dan sesuai dengan kegiatan.";
    let scene = "Tampilkan kegiatan utama secara runtut, natural, dan mudah dipahami.";
    let camera = "Kamera mengikuti kegiatan secara stabil dan natural.";
    let audio = "Gunakan suara lingkungan yang relevan dengan kegiatan.";
    let duration = "12 seconds";
    let aspect = "9:16 vertical";
    let fps = "30 FPS";
    let cameraMove = "Kamera mengikuti karakter";

    if (/olahraga|berlari|yoga|fitness|bersepeda|peregangan/.test(text)) {
      outfit = "Gunakan pakaian olahraga yang sesuai, nyaman, dan tidak berubah sepanjang video.";
      scene = "Awali dengan persiapan, tampilkan gerakan olahraga utama, lalu akhiri dengan pendinginan atau jeda natural.";
      camera = "Gunakan framing yang memperlihatkan gerakan tubuh secara utuh dan tetap menjaga karakter di dalam frame.";
      audio = "Utamakan suara lingkungan dan suara gerakan olahraga; musik latar bersifat opsional.";
      duration = "15 seconds"; fps = "60 FPS"; cameraMove = "Tracking dari samping";
    } else if (/pekerjaan|pendidikan|bekerja|mengetik|belajar|presentasi|rapat/.test(text)) {
      outfit = "Gunakan pakaian rapi dan sesuai suasana kerja atau belajar.";
      scene = "Tampilkan persiapan alat, fokus pada pekerjaan utama, interaksi dengan objek kerja, lalu penutup natural.";
      camera = "Gunakan komposisi stabil, medium shot, dan close-up seperlunya pada aktivitas tangan atau objek.";
      audio = "Utamakan suara aktivitas seperti mengetik, membalik halaman, atau suasana ruang kerja.";
      cameraMove = "Kamera statis";
    } else if (/rumah|memasak|makan|tidur|membersihkan|televisi|membaca|bersantai/.test(text)) {
      outfit = "Gunakan pakaian rumahan yang nyaman dan sesuai kegiatan di dalam rumah.";
      scene = "Tampilkan urutan kegiatan rumah secara alami dengan interaksi yang jelas terhadap benda di sekitar.";
      camera = "Gunakan kamera stabil dengan framing natural seperti video lifestyle.";
      audio = "Gunakan suara lingkungan rumah dan suara aktivitas yang relevan.";
      cameraMove = "Kamera statis";
    } else if (/luar|berjalan|berbelanja|taman|kendaraan|pemandangan|perjalanan|liburan|wisata|pantai|hotel/.test(text)) {
      outfit = "Gunakan pakaian yang sesuai lokasi, cuaca, dan kegiatan luar ruangan.";
      scene = "Tampilkan lingkungan, perpindahan karakter, interaksi dengan lokasi atau objek, dan penutup kegiatan.";
      camera = "Gunakan framing yang memperlihatkan karakter sekaligus lingkungan sekitar.";
      audio = "Gunakan ambience lokasi seperti suasana jalan, taman, toko, atau pantai sesuai konteks.";
      cameraMove = "Tracking dari depan";
    } else if (/sosial|hiburan|mengobrol|teman|kafe|berfoto|bermain/.test(text)) {
      outfit = "Gunakan pakaian casual atau sesuai suasana sosial dan tempat kegiatan.";
      scene = "Tampilkan interaksi sosial, ekspresi wajah, gestur tangan, dan respons natural.";
      audio = "Gunakan ambience tempat dan dialog natural bila diperlukan.";
      cameraMove = "Tracking dari depan";
    }
    if (/berenang/.test(text)) outfit = "Gunakan pakaian renang yang sesuai dan tetap konsisten sepanjang klip.";
    if (/berlari|bersepeda|berjalan/.test(text)) duration = "15 seconds";
    return { category, activity, outfit, scene, camera, audio, duration, aspect, fps, cameraMove };
  }

  function ensureContextPanels() {
    [
      ["section-fashion","videoFashionContext"],
      ["section-adegan","videoSceneContext"],
      ["section-kamera","videoCameraContext"],
      ["section-audio","videoAudioContext"],
      ["section-pengaturan","videoSettingsContext"]
    ].forEach(([sectionId,id]) => {
      const section = $(sectionId);
      if (!section || $(id)) return;
      const panel = document.createElement("div");
      panel.id = id;
      panel.className = "field-description activity-context-panel";
      panel.style.cssText = "margin:12px 0 18px;padding:12px 14px;border:1px solid rgba(160,130,255,.35);border-radius:10px;background:rgba(120,90,220,.08);line-height:1.6";
      const heading = section.querySelector(".section-heading");
      if (heading?.nextSibling) section.insertBefore(panel,heading.nextSibling);
      else section.prepend(panel);
    });
  }

  function syncActivityContext() {
    const c = getActivityContext();
    ensureContextPanels();
    const notes = {
      videoFashionContext: ["Konteks pakaian",c.outfit],
      videoSceneContext: ["Arah adegan",c.scene],
      videoCameraContext: ["Arah kamera",c.camera],
      videoAudioContext: ["Arah audio",c.audio],
      videoSettingsContext: ["Saran pengaturan",`Durasi ${c.duration} · Rasio ${c.aspect} · ${c.fps}`]
    };
    Object.entries(notes).forEach(([id,[label,detail]]) => {
      if ($(id)) $(id).textContent = `${label} — ${c.category} / ${c.activity}. ${detail}`;
    });
    const defaults = {cameraMovement:c.cameraMove,videoDuration:c.duration,videoAspect:c.aspect,videoFPS:c.fps};
    Object.entries(defaults).forEach(([id,value]) => {
      const field = $(id);
      if (field && !state.editedFields.has(id) && [...field.options].some(o=>o.value===value)) field.value=value;
    });
    const sceneDefaults = {
      action: "Melakukan aktivitas utama",
      body: /olahraga/i.test(c.category) ? "Gerakan aktif dan energik" : (/luar/i.test(c.category) ? "Berjalan natural" : "Berdiri santai"),
      hands: /pekerjaan|pendidikan/i.test(c.category) ? "Melakukan aktivitas dengan jari secara natural" : "Mengambil objek",
      gaze: "Melihat ke arah aktivitas"
    };
    Object.entries(sceneDefaults).forEach(([key,value]) => {
      document.querySelectorAll('#sceneEditor [data-field="' + key + '"]').forEach(field => {
        if (!state.editedFields.has("scene-" + key) && [...field.options].some(option => option.value === value)) field.value = value;
      });
    });
    const intensity=$("movementIntensity");
    if(intensity&&!state.editedFields.has("movementIntensity")) intensity.value=/olahraga/i.test(c.category)?"Gerakan aktif dan energik":"Gerakan santai dan natural";
    const audio=$("audioMode");
    if(audio&&!state.editedFields.has("audioMode")) audio.value=/sosial|pekerjaan|pendidikan/i.test(c.category)?"Suara lingkungan dan aktivitas":"Audio lengkap sesuai aktivitas";

    const activityText = (state.selectedActivity || "").toLowerCase();
    const locationPreset = $("videoLocationPreset");
    const atmospherePreset = $("videoAtmospherePreset");
    const dialoguePreset = $("dialoguePreset");
    const audioDetailsPreset = $("audioDetailsPreset");
    const audioCustomPreset = $("audioCustomPreset");
    const autoSet = (id, value, fieldId) => {
      const preset = $(id), field = $(fieldId);
      if (!preset || !field || state.editedFields.has(id) || state.editedFields.has(fieldId)) return;
      if ([...preset.options].some(option => option.value === value)) {
        preset.value = value;
        field.value = value;
      }
    };

    let place = "Ruang dalam rumah yang nyaman";
    if (/memasak|mencuci piring|menyiapkan makanan/i.test(activityText)) place = "Dapur rumah modern";
    else if (/tidur|bangun|bersantai|membaca|menonton/i.test(activityText)) place = "Kamar tidur yang nyaman";
    else if (/berolahraga|yoga|lari|jogging|fitness/i.test(activityText)) place = "Gym atau pusat kebugaran";
    else if (/berjalan|bersepeda|berlari|piknik/i.test(activityText)) place = "Taman hijau";
    else if (/belanja/i.test(activityText)) place = "Pusat perbelanjaan";
    else if (/bekerja|mengetik|belajar/i.test(activityText)) place = "Ruang kerja minimalis";
    else if (/kopi|kafe|makan/i.test(activityText)) place = "Kafe yang nyaman";
    autoSet("videoLocationPreset", place, "videoLocation");

    let atmosphere = "Pagi hari dengan cahaya matahari lembut";
    if (/malam|tidur/i.test(activityText)) atmosphere = "Malam hari dengan pencahayaan lembut";
    else if (/pantai|berenang/i.test(activityText)) atmosphere = "Cuaca cerah dan langit biru";
    else if (/olahraga|lari|jogging/i.test(activityText)) atmosphere = "Pagi hari dengan cahaya matahari lembut";
    else if (/bersantai|membaca|menonton/i.test(activityText)) atmosphere = "Suasana santai dan nyaman";
    autoSet("videoAtmospherePreset", atmosphere, "videoAtmosphere");

    const setAutoText = (id, value) => {
      const field = $(id);
      if (field && !state.editedFields.has(id) && !field.value.trim()) field.value = value;
    };
    if (dialoguePreset && !state.editedFields.has("dialoguePreset") && !state.editedFields.has("videoDialogue")) {
      dialoguePreset.value = "";
      setAutoText("videoDialogue", "Tidak ada dialog khusus. Karakter cukup melakukan aktivitas secara natural.");
    }
    let audioDetail = "Suara langkah kaki dan gerakan pakaian yang lembut, dengan suasana lingkungan natural.";
    if (/memasak|makanan|dapur/i.test(activityText)) audioDetail = "Suara aktivitas dapur, peralatan masak, air mengalir, dan langkah kaki.";
    else if (/olahraga|lari|jogging|fitness/i.test(activityText)) audioDetail = "Suara langkah atau gerakan olahraga, napas natural, dan ambience sekitar.";
    else if (/kafe|kopi|makan/i.test(activityText)) audioDetail = "Suara percakapan samar, peralatan makan atau cangkir, dan ambience kafe.";
    else if (/taman|berjalan|bersepeda|piknik/i.test(activityText)) audioDetail = "Suara angin sepoi-sepoi, burung berkicau, dan ambience alam.";
    setAutoText("audioDetails", audioDetail);
    if (audioDetailsPreset && !state.editedFields.has("audioDetailsPreset")) audioDetailsPreset.value = "Otomatis sesuai aktivitas";
    setAutoText("audioCustomDetails", "Audio natural dan seimbang. Pastikan suara utama terdengar jelas tanpa efek berlebihan.");
    if (audioCustomPreset && !state.editedFields.has("audioCustomPreset")) audioCustomPreset.value = "Otomatis sesuai aktivitas";
    saveFlowState();
  }

  function initContextSync() {
    document.addEventListener("change",event=>{
      if(event.target?.id) state.editedFields.add(event.target.id);
      if(event.target?.matches?.('#sceneEditor [data-field]')) state.editedFields.add("scene-" + event.target.dataset.field);
    });
    document.addEventListener("input",event=>{
      if(event.target?.id) state.editedFields.add(event.target.id);
    });
  }

  /* =====================================================
     EDITOR ADEGAN
     ===================================================== */

  function buildAutoSceneDescriptions() {
    const activity = state.selectedActivity || "aktivitas sehari-hari";
    const details = [...state.selectedActivityDetails, getValue("activityCustomDetails")].filter(Boolean).join(", ");
    const extra = details ? " Rangkaian tindakan: " + details + "." : "";
    const phaseData = getCyclePhaseData();
    const phaseHint = phaseData ? " Kondisi karakter: " + phaseData.mood + "." : "";
    const duration = Number.parseInt(getValue("videoDuration", "5 seconds"), 10) || 12;
    const count = duration <= 10 ? 2 : 3;
    const templates = count === 2
      ? [
          "Pembukaan: karakter mulai melakukan " + activity + " secara natural." + phaseHint + extra,
          "Aksi utama: lanjutkan " + activity + " dengan gerakan yang jelas, lalu akhiri secara natural."
        ]
      : [
          "Pembukaan: karakter bersiap dan mulai melakukan " + activity + " secara natural." + phaseHint,
          "Aksi utama: karakter melakukan " + activity + "." + extra,
          "Penutup: karakter menyelesaikan aktivitas, menunjukkan respons natural, lalu berhenti dengan gerakan halus."
        ];
    const seconds = Math.floor(duration / count);
    let elapsed = 0;
    return templates.map((description, index) => {
      const length = index === count - 1 ? duration - elapsed : seconds;
      const start = elapsed;
      elapsed += length;
      return { description, start, end: elapsed };
    });
  }

  function getSceneContextKey() {
    return JSON.stringify({
      activity: state.selectedActivity || "",
      details: state.selectedActivityDetails || [],
      custom: getValue("activityCustomDetails", ""),
      duration: getValue("videoDuration", "5 seconds"),
      phase: getValue("cyclePhase", "")
    });
  }

  let pendingRestoredScenes = Array.isArray(savedFlow.scenes) ? savedFlow.scenes : null;

  function renderSceneEditor() {
    const container = $("sceneEditor");
    if (!container) return;
    const defaults = buildAutoSceneDescriptions();
    const canRestore = pendingRestoredScenes &&
      savedFlow.sceneContext === getSceneContextKey() &&
      pendingRestoredScenes.length === defaults.length;
    const scenes = canRestore
      ? defaults.map((scene, index) => ({ ...scene, ...pendingRestoredScenes[index] }))
      : defaults;
    pendingRestoredScenes = null;
    container.innerHTML = scenes.map((scene, index) => `
      <div class="scene-card" data-scene-index="${index}">
        <h3>Adegan ${index + 1} <span class="field-description">(${scene.start}–${scene.end} detik)</span></h3>
        <div class="form-group">
          <label>Deskripsi adegan otomatis — boleh diedit</label>
          <textarea data-field="description" rows="3">${escapeHTML(scene.description)}</textarea>
        </div>
        <div class="form-group">
          <label>Ekspresi (opsional)</label>
          ${selectHTML("expression", EXPRESSIONS, scene.expression || "Ekspresi santai")}
        </div>
        <div class="form-group">
          <label>Arah pandangan (opsional)</label>
          ${selectHTML("gaze", GAZES, scene.gaze || "Melihat ke arah aktivitas")}
        </div>
        <div class="form-group">
          <label>Catatan tambahan (opsional)</label>
          <textarea data-field="detail" rows="2" placeholder="Isi hanya jika ingin mengubah atau menambahkan sesuatu pada adegan ini.">${escapeHTML(scene.detail || "")}</textarea>
        </div>
      </div>
    `).join("");
  }

  function getSceneData() {
    return [...document.querySelectorAll(".scene-card[data-scene-index]")].map(card => ({
      description: card.querySelector('[data-field="description"]')?.value.trim() || "",
      expression: card.querySelector('[data-field="expression"]')?.value || "",
      gaze: card.querySelector('[data-field="gaze"]')?.value || "",
      detail: card.querySelector('[data-field="detail"]')?.value.trim() || ""
    }));
  }

  function getSceneTimings(duration, scenes) {
    const total = Number.parseInt(duration, 10) || 5;
    const base = Math.floor(total / scenes.length);
    let cursor = 0;
    return scenes.map((scene, index) => {
      const length = index === scenes.length - 1 ? total - cursor : base;
      const start = cursor;
      cursor += length;
      return { start, end: cursor };
    });
  }

  /* =====================================================
     SUSUNAN PAKAIAN DAN AKSESORI
     ===================================================== */

  function buildFashionPrompt() {
    const context = getActivityContext();
    if (!state.selectedClothing.length) {
      return context.outfit + " Keep the outfit visually consistent throughout the clip.";
    }
    const selected = state.selectedClothing.map(item => [
      item.name,
      (item.colorCustom || item.color) && `${item.colorCustom || item.color} color`,
      (item.materialCustom || item.material) && `${item.materialCustom || item.material} material`,
      (item.patternCustom || item.pattern) && `${item.patternCustom || item.pattern} pattern`,
      (item.cutCustom || item.cut) && `${item.cutCustom || item.cut} cut`,
      item.custom
    ].filter(Boolean).join(", ")).join("; ");
    return selected + ". " + context.outfit;
  }

  function buildAccessoryPrompt() {
    if (!state.selectedAccessories.length) {
      return "No additional accessories specified.";
    }

    return state.selectedAccessories.map(item => [
      item.type,
      (item.colorCustom || item.color) && `${item.colorCustom || item.color} color`,
      (item.materialCustom || item.material) && `${item.materialCustom || item.material} material`,
      (item.shapeCustom || item.shape) && `${item.shapeCustom || item.shape} shape`,
      (item.sizeCustom || item.size) && `${item.sizeCustom || item.size} size`,
      (item.modelCustom || item.model) && `${item.modelCustom || item.model} style`
    ].filter(Boolean).join(", ")).join("; ");
  }

  /* =====================================================
     SUSUNAN ADEGAN DALAM PROMPT
     ===================================================== */

  function buildScenePrompt(variation = 0) {
    const scenes = getSceneData();
    const duration = getValue("videoDuration", "5 seconds");
    const timings = getSceneTimings(duration, scenes);
    const variationHints = [
      "subtle cinematic framing and restrained gestures",
      "slightly more expressive but natural body language",
      "documentary-like spontaneous movement",
      "calm lifestyle-commercial visual rhythm",
      "gentle camera-aware moments and fluid transitions"
    ];
    return scenes.map((scene, index) => {
      const timing = timings[index];
      const detail = [
        scene.description,
        scene.expression && "Facial expression: " + scene.expression,
        scene.gaze && "Eye direction: " + scene.gaze,
        scene.detail,
        variationHints[variation % variationHints.length]
      ].filter(Boolean).join(". ");
      return `Scene ${index + 1} (${timing.start}-${timing.end} seconds):\n${detail}.`;
    }).join("\n\n");
  }

  /* =====================================================
     PROMPT UTAMA
     ===================================================== */

  function buildMainPrompt(variation = 0, continuityNote = "") {
    const context = getActivityContext();
    const phase = getValue("cyclePhase");

    const phaseData = getCyclePhaseData();
    const phaseNote = phaseData
      ? `MENSTRUAL CYCLE CHARACTER CONTEXT: ${phase}. ${phaseData.description} ${phaseData.prompt}. This is a fictional narrative choice, not a medical prediction; do not assume every person experiences the same symptoms.`
      : "";

    const sections = [
      "Create one coherent AI-generated video clip.",

      "",

      "CHARACTER IDENTITY:",

      getCharacterDescription(),

      getIdentityLock(),

      "Use the same character identity and realistic anatomy in every frame.",

      "",

      "MAIN ACTIVITY:",

      `Activity category: ${state.selectedActivityCategory || "Everyday activity"}.`,

      `Main activity: ${state.selectedActivity || "Natural everyday activity"}.`,

      state.selectedActivityDetails.length
        ? "Additional selected actions: " + state.selectedActivityDetails.join(", ") + "."
        : "",
      getValue("activityCustomDetails")
        ? "Additional custom activity details: " + getValue("activityCustomDetails")
        : "",

      "",

      "CLOTHING:",

      buildFashionPrompt(),

      "ACCESSORIES:",

      buildAccessoryPrompt(),

      "Keep every selected garment and accessory unchanged throughout the clip.",

      "",

      "LOCATION AND ATMOSPHERE:",

      `Location: ${getValue("videoLocation", "A natural realistic environment")}.`,

      `Time and atmosphere: ${getValue("videoAtmosphere", "Natural ambient atmosphere")}.`,

      "",

      "SCENE SEQUENCE:",

      context.scene,

      buildScenePrompt(variation),

      "",

      "MOVEMENT QUALITY:",

      getValue("movementIntensity", "Gerakan santai dan natural"),

      "Use realistic human biomechanics, coordinated hands, natural posture, subtle head motion, natural blinking and continuous fluid movement. Avoid jitter and anatomical distortion.",

      "",

      "CAMERA:",

      context.camera,

      `Camera movement: ${getValue("cameraMovement", "Kamera statis")}.`,

      `Camera angle: ${getValue("videoCameraAngle", "Eye-level angle")}.`,

      `Movement speed: ${getValue("videoMotionSpeed", "Kecepatan natural dan realistis")}.`,

      "",

      "VISUAL STYLE:",

      `Style: ${getValue("videoVisualStyle", "Photorealistic")}.`,

      `Lighting: ${getValue("videoLighting", "Natural lighting")}.`,

      `Resolution target: ${getValue("videoResolution", "1080p")}.`,

      `Aspect ratio: ${getValue("videoAspect", "9:16 vertical")}.`,

      `Frame rate target: ${getValue("videoFPS", "30 FPS")}.`,

      `Visual detail: ${getValue("videoDetail", "High visual details")}.`,

      "",

      "AUDIO:",

      context.audio,

      `Audio mode: ${getValue("audioMode", "Tanpa audio")}.`,

      `Character voice: ${getValue("characterVoice", "Tanpa suara karakter")}.`,

      `Dialogue type: ${getValue("dialogueType", "Tidak ada dialog")}.`,

      `Voice language: ${getValue("voiceLanguage", "Bahasa Indonesia")}.`,

      `General dialogue: ${getValue("videoDialogue", "No dialogue specified")}.`,

      `Audio atmosphere: ${getValue("audioDetails", "No additional audio details")}.`,

      `Music selection: ${getValue("musicPreset", "Otomatis sesuai aktivitas")}.`,

      `Custom audio direction: ${getValue("audioCustomDetails", "Tidak ada")}.`,

      "",

      "CONTINUITY:",
      "Maintain the same character identity, facial features, body proportions and visual style. Preserve story facts from the previous clip. Do not restart the day or repeat completed actions unless explicitly selected.",
      continuityNote,

      `Scene transition: ${getValue("sceneTransition", "Transisi halus dan natural")}.`,

      `Clip duration: ${getValue("videoDuration", "5 seconds")}.`,
      `Activity context: ${context.category}; ${context.activity}. Keep clothing, scene, camera, audio and clip settings coherent with this activity.`,

      phaseNote,

      getValue("characterCondition"),

      [getValue("instructionPreset"), getValue("videoExtraInstructions")].filter(Boolean).join(". ")
    ];

    return sections.filter(Boolean).join("\n");
  }

  /* =====================================================
     NEGATIVE PROMPT
     ===================================================== */

  function buildNegativePrompt() {
    return [
      ...NEGATIVE_DEFAULT,
      getValue("negativePreset"),
      getValue("videoNegativeExtra")
    ].filter(Boolean).join(", ");
  }

  /* =====================================================
     GENERATE VARIASI
     ===================================================== */

  function generatePrompts() {
    if (!state.selectedActivity) {
      showNotice("Pilih aktivitas karakter terlebih dahulu.");
      showSection(1);
      return;
    }

    const count = Number(getValue("videoVariations", "1"));
    const previous = state.storySlides[state.storySlides.length - 1] || null;
    const slideNumber = state.storySlides.length + 1;
    const continuityNote = previous
      ? [
          "PREVIOUS CLIP CONTINUITY — THIS IS THE NEXT CLIP IN THE SAME STORY:",
          `Previous clip ${previous.number}: ${previous.category} — ${previous.activity}.`,
          `Previous clip ending state: ${previous.endingState || "Continue naturally from the final moment of the previous clip."}`,
          `New manually selected activity: ${state.selectedActivityCategory} — ${state.selectedActivity}.`,
          "Begin this clip from the previous clip's ending state. Carry forward the same character, day, timeline, relevant location and already-established objects. Make the transition physically and temporally plausible. Do not repeat the previous activity; show the newly selected activity. Only change clothes or location when the new activity reasonably requires it."
        ].join(" ")
      : "STORY START: This is the first clip in a new continuous daily-life story. Establish a believable starting time, location and character state.";

    const results = Array.from({ length: count }, (_, index) => ({
      number: index + 1,
      main: buildMainPrompt(index, continuityNote),
      negative: buildNegativePrompt()
    }));

    const slide = {
      number: slideNumber,
      category: state.selectedActivityCategory,
      activity: state.selectedActivity,
      details: [...state.selectedActivityDetails],
      endingState: `The clip ends after ${state.selectedActivity.toLowerCase()}. Preserve the character's resulting posture, objects and environment as the starting context for the next manually selected activity.`,
      main: results[0].main,
      negative: results[0].negative,
      createdAt: new Date().toISOString()
    };
    state.storySlides.push(slide);
    state.generatedResults = results;
    renderPromptResults();
    renderStoryTimeline();
    saveFlowState();
    showNotice(`Slide ${slideNumber} berhasil ditambahkan ke cerita.`);
  }

  function startNewStory() {
    if (!state.storySlides.length) {
      showNotice("Belum ada cerita yang perlu direset.");
      return;
    }
    if (!window.confirm("Mulai cerita baru? Riwayat slide saat ini akan dihapus.")) return;
    state.storySlides = [];
    state.generatedResults = [];
    renderPromptResults();
    renderStoryTimeline();
    saveFlowState();
    showNotice("Cerita baru dimulai. Pilih kegiatan pertama secara manual.");
  }

  function renderStoryTimeline() {
    const container = $("videoStoryTimeline");
    if (!container) return;
    if (!state.storySlides.length) {
      container.innerHTML = '<p class="empty-message">Belum ada slide. Pilih aktivitas secara manual, lalu buat prompt pertama.</p>';
      return;
    }
    container.innerHTML = state.storySlides.map((slide, index) => `
      <article class="prompt-result">
        <h3>Slide ${slide.number} · ${escapeHTML(slide.activity)}</h3>
        <p class="field-description">${escapeHTML(slide.category)} · ${new Date(slide.createdAt).toLocaleString("id-ID")}</p>
        <p class="field-description">${escapeHTML(slide.endingState || "Adegan selesai. Slide berikutnya akan melanjutkan dari konteks ini.")}</p>
        <button type="button" class="prompt-copy" data-story-copy="${index}">Salin prompt slide ini</button>
      </article>
    `).join("");
    container.querySelectorAll("[data-story-copy]").forEach(button => {
      button.addEventListener("click", () => copyText(state.storySlides[Number(button.dataset.storyCopy)].main));
    });
  }
  /* =====================================================
     TAMPILKAN HASIL
     ===================================================== */

  function renderPromptResults() {
    const container = $("videoPromptResults");

    if (!container) {
      return;
    }

    container.innerHTML = state.generatedResults.map(
      (result, index) => `
        <div class="prompt-result">

          <h3>Prompt Utama — Variasi ${result.number}</h3>

          <p>${escapeHTML(result.main)}</p>

          <button
            type="button"
            class="prompt-copy"
            data-main="${index}"
          >
            Salin Prompt Utama
          </button>

        </div>

        <div class="prompt-result negative">

          <h3>Negative Prompt — Variasi ${result.number}</h3>

          <p>${escapeHTML(result.negative)}</p>

          <button
            type="button"
            class="prompt-copy"
            data-negative="${index}"
          >
            Salin Negative Prompt
          </button>

        </div>
      `
    ).join("");

    container.querySelectorAll("[data-main]")
      .forEach(button => {
        button.addEventListener("click", () => {
          const result = state.generatedResults[
            Number(button.dataset.main)
          ];

          copyText(result.main);
        });
      });

    container.querySelectorAll("[data-negative]")
      .forEach(button => {
        button.addEventListener("click", () => {
          const result = state.generatedResults[
            Number(button.dataset.negative)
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
      if (
        navigator.clipboard &&
        window.isSecureContext
      ) {
        await navigator.clipboard.writeText(text);

      } else {
        const textarea =
          document.createElement("textarea");

        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";

        document.body.appendChild(textarea);

        textarea.select();

        const success =
          document.execCommand("copy");

        textarea.remove();

        if (!success) {
          throw new Error("Copy failed");
        }
      }

      showNotice("Teks berhasil disalin.");

    } catch (error) {
      console.error(error);

      showNotice(
        "Gagal menyalin. Silakan pilih teks secara manual."
      );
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

    const text = state.generatedResults.map(result => `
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
      "AI VIDEO STUDIO — PROMPT GENERATOR",
      "========================================",

      ...state.generatedResults.flatMap(result => [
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
      {
        type: "text/plain;charset=utf-8"
      }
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


  function buildWardrobeTransferPayload() {
    return {
      format: "ai-studio-wardrobe",
      version: 1,
      exportedAt: new Date().toISOString(),
      clothing: [],
      accessories: []
    };
  }

  function downloadWardrobeTransfer(clothing, accessories) {
    const payload = buildWardrobeTransferPayload();
    payload.clothing = clothing.map(item => ({
      name: item.name || item.type || "",
      color: item.color || "", colorCustom: item.colorCustom || "",
      material: item.material || "", materialCustom: item.materialCustom || "",
      pattern: item.pattern || "", patternCustom: item.patternCustom || "",
      cut: item.cut || "", cutCustom: item.cutCustom || "",
      custom: item.custom || ""
    }));
    payload.accessories = accessories.map(item => ({
      name: item.name || item.type || "",
      type: item.type || item.name || "",
      color: item.color || "", colorCustom: item.colorCustom || "",
      material: item.material || "", materialCustom: item.materialCustom || "",
      detail: item.detail || "", shape: item.shape || "", shapeCustom: item.shapeCustom || "",
      size: item.size || "", sizeCustom: item.sizeCustom || "",
      model: item.model || "", modelCustom: item.modelCustom || ""
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ai-studio-pengaturan-pakaian.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function readWardrobeTransfer(file, onImport) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || ""));
        if (data.format !== "ai-studio-wardrobe" || data.version !== 1 ||
            !Array.isArray(data.clothing) || !Array.isArray(data.accessories)) {
          throw new Error("Format file tidak dikenali atau versinya tidak didukung.");
        }
        onImport(data);
      } catch (error) {
        alert("Gagal mengimpor pengaturan: " + error.message);
      }
    };
    reader.onerror = () => alert("File tidak dapat dibaca.");
    reader.readAsText(file);
  }


  function initWardrobeTransfer() {
    $("export-wardrobe")?.addEventListener("click", () => {
      downloadWardrobeTransfer(state.selectedClothing, state.selectedAccessories);
    });
    $("import-wardrobe")?.addEventListener("change", event => {
      const file = event.target.files?.[0];
      readWardrobeTransfer(file, data => {
        state.selectedClothing = data.clothing.filter(x => x && x.name).map(x => ({...x}));
        state.selectedAccessories = data.accessories.filter(x => x && (x.type || x.name)).map(x => ({
          ...x, type: x.type || x.name
        }));
        renderFashionOptions();
        renderSelectedFashion();
        renderAccessories();
        saveFlowState();
        showNotice("Pengaturan pakaian dan aksesori berhasil diimpor.");
      });
      event.target.value = "";
    });
  }

  /* =====================================================
     INISIALISASI
     ===================================================== */

  function init() {
    restoreVideoFormFields();
    initNavigation();
    initContextSync();
    initWardrobeTransfer();

    initCharacter();

    renderActivityCategories();
    renderActivityOptions();
    renderActivityDetailOptions();

    renderFashionCategories();
    renderFashionOptions();
    renderSelectedFashion();

    ensureAccessoryUI();

    renderSceneEditor();
    syncActivityContext();

    $("videoReferenceUpload")?.addEventListener(
      "change",
      event => {
        const file = event.target.files?.[0];

        if (file) {
          uploadReference(file);
        }

        event.target.value = "";
      }
    );

    $("videoDuration")?.addEventListener("change", renderSceneEditor);
    const presetPairs = [
      ["dialoguePreset", "videoDialogue"],
      ["audioDetailsPreset", "audioDetails"],
      ["audioCustomPreset", "audioCustomDetails"]
    ];
    presetPairs.forEach(([presetId, fieldId]) => {
      $(presetId)?.addEventListener("change", () => {
        const preset = $(presetId), field = $(fieldId);
        if (preset?.value && field) field.value = preset.value;
      });
    });
    ["videoLocationPreset", "videoAtmospherePreset"].forEach((presetId) => {
      $(presetId)?.addEventListener("change", () => {
        const preset = $(presetId);
        const field = $(presetId === "videoLocationPreset" ? "videoLocation" : "videoAtmosphere");
        if (preset?.value && field) field.value = preset.value;
      });
    });
    $("cyclePhase")?.addEventListener("change", () => { renderCyclePhaseContext(); renderSceneEditor(); });
    renderCyclePhaseContext();
    renderPromptResults();
    renderStoryTimeline();

    $("generateVideoPrompt")?.addEventListener("click", generatePrompts);
    $("startNewVideoStory")?.addEventListener("click", startNewStory);

    $("copyAllVideoPrompts")?.addEventListener(
      "click",
      copyAllPrompts
    );

    $("downloadVideoPrompts")?.addEventListener(
      "click",
      downloadPrompts
    );

    // Simpan perubahan dari seluruh kontrol dan pilihan dinamis.
    document.addEventListener("input", saveFlowState);
    document.addEventListener("change", saveFlowState);
    document.addEventListener("click", saveFlowState);
    saveFlowState();

    showSection(state.currentSection || 0);

    console.log(
      "AI Video Studio siap digunakan."
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      init
    );
  } else {
    init();
  }

})();
