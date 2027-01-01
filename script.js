const storageKey = "tracking-state";

function readState() {
    try {
        const savedState = JSON.parse(localStorage.getItem(storageKey));
        return savedState && typeof savedState === "object" ? savedState : {};
    } catch {
        return {};
    }
}

function saveState(state) {
    localStorage.setItem(storageKey, JSON.stringify(state));
}

const state = readState();
const navigationLinks = document.querySelectorAll(".sidebar nav a");
const currentPage = window.location.pathname.split("/").pop() || "index.html";

navigationLinks.forEach((link) => {
    const linkPage = new URL(link.href, window.location.href).pathname.split("/").pop();
    if (linkPage === currentPage) {
        link.setAttribute("aria-current", "page");
    }
});

const curriculum = [
    {
        id: "html",
        name: "HTML",
        description: "Bangun struktur halaman yang jelas, semantik, dan mudah diakses.",
        roadmap: "https://roadmap.sh/html",
        guide: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content",
        topics: [
            "Struktur dokumen: doctype, html, head, dan body",
            "Elemen, tag, atribut, dan nesting",
            "Heading, paragraf, dan elemen teks semantik",
            "Tautan, gambar, dan path file",
            "Daftar berurutan dan tidak berurutan",
            "Tabel dan struktur data tabular",
            "Form, label, input, dan validasi dasar",
            "Metadata, landmark, dan aksesibilitas dasar"
        ]
    },
    {
        id: "css",
        name: "CSS",
        description: "Atur tampilan, tata letak, dan responsivitas halaman.",
        roadmap: "https://roadmap.sh/css",
        guide: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics",
        topics: [
            "Sintaks CSS, deklarasi, dan menghubungkan stylesheet",
            "Selector elemen, class, ID, dan atribut",
            "Cascade, specificity, dan inheritance",
            "Warna, satuan, font, dan tipografi",
            "Box model: margin, border, padding, dan content",
            "Display, positioning, dan stacking context",
            "Flexbox untuk tata letak satu dimensi",
            "CSS Grid untuk tata letak dua dimensi",
            "Responsive design dan media queries",
            "Pseudo-class, focus state, dan transisi sederhana"
        ]
    },
    {
        id: "javascript",
        name: "JavaScript",
        description: "Tambahkan logika dan interaksi pada halaman web.",
        roadmap: "https://roadmap.sh/javascript",
        guide: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting",
        topics: [
            "Menjalankan JavaScript dan membaca error di DevTools",
            "Variabel let/const dan tipe data dasar",
            "Operator, ekspresi, dan template literal",
            "Percabangan if/else dan perbandingan",
            "Perulangan for dan while",
            "Fungsi, parameter, return, dan scope",
            "Array, object, dan metode dasarnya",
            "DOM: memilih dan mengubah elemen",
            "Event, form, dan validasi input",
            "Menyimpan data sederhana dengan localStorage"
        ]
    }
];

function getCourseTopics(course) {
    const savedTopics = state.curriculum && state.curriculum[course.id];
    if (Array.isArray(savedTopics)) {
        return course.topics.map((topic, index) => Boolean(savedTopics[index]));
    }

    if (course.id === "html" && Array.isArray(state.materials)) {
        const oldHtmlProgress = state.materials.find((material) => material.id === "html");
        if (oldHtmlProgress && Number.isFinite(oldHtmlProgress.progress)) {
            const completedCount = Math.round(course.topics.length * oldHtmlProgress.progress / 100);
            return course.topics.map((topic, index) => index < completedCount);
        }
    }

    return course.topics.map(() => false);
}

function getCourseProgress(course) {
    const completed = getCourseTopics(course).filter(Boolean).length;
    return Math.round(completed / course.topics.length * 100);
}

function getCheckedCount(key, defaultValues) {
    const values = Array.isArray(state[key]) ? state[key] : defaultValues;
    return values.filter(Boolean).length;
}

const legacyProjectNames = [
    "Website tracker belajar",
    "Landing page",
    "Aplikasi kalkulator"
];

function getProjects() {
    if (Array.isArray(state.projectItems)) {
        return state.projectItems;
    }

    if (Array.isArray(state.projects)) {
        return state.projects.flatMap((isComplete, index) => (
            isComplete && legacyProjectNames[index]
                ? [{ id: `legacy-${index}`, name: legacyProjectNames[index], status: "done" }]
                : []
        ));
    }

    return [];
}

function updateStats() {
    const average = Math.round(
        curriculum.reduce((total, course) => total + getCourseProgress(course), 0) / curriculum.length
    );
    const stats = {
        progressStat: `${average}%`,
        roadmapStat: `${getCheckedCount("roadmap", [false, false, false, false])}/4`,
        completedStat: String(getCheckedCount("skills", [true, false, false, false])),
        projectStat: String(getProjects().filter((project) => project.status === "done").length)
    };

    Object.entries(stats).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    });
}

function escapeText(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function getSafeProjectUrl(value) {
    if (!value) {
        return "";
    }

    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
    } catch {
        return null;
    }
}

const materialList = document.querySelector("#materialList");

function updateCourseCard(card, course) {
    const topics = [...card.querySelectorAll("[data-course-topic]")];
    const completedCount = topics.filter((topic) => topic.checked).length;
    const progress = Math.round(completedCount / course.topics.length * 100);
    card.querySelector(".course-progress-label").textContent = `${progress}%`;
    card.querySelector(".progress-track").setAttribute("aria-valuenow", String(progress));
    card.querySelector(".progress-fill").style.width = `${progress}%`;
}

if (materialList) {
    materialList.innerHTML = curriculum.map((course) => {
        const completedTopics = getCourseTopics(course);
        const progress = getCourseProgress(course);
        const topicList = course.topics.map((topic, index) => `
            <li>
                <label class="check-row">
                    <input type="checkbox" data-course-topic="${course.id}" data-topic-index="${index}"${completedTopics[index] ? " checked" : ""} />
                    <span>${escapeText(topic)}</span>
                </label>
            </li>
        `).join("");

        return `
            <section class="course-card" data-course-card="${course.id}">
                <div class="course-heading">
                    <div>
                        <h3>${course.name}</h3>
                        <p>${escapeText(course.description)}</p>
                    </div>
                    <strong class="course-progress-label">${progress}%</strong>
                </div>
                <div class="progress-track" role="progressbar" aria-label="Progres ${course.name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}">
                    <div class="progress-fill" style="width: ${progress}%"></div>
                </div>
                <ul class="course-topic-list">${topicList}</ul>
                <div class="course-resources">
                    <a href="${course.roadmap}" target="_blank" rel="noopener noreferrer">Roadmap.sh</a>
                    <a href="${course.guide}" target="_blank" rel="noopener noreferrer">Panduan MDN</a>
                </div>
            </section>
        `;
    }).join("");

    materialList.addEventListener("change", (event) => {
        if (!event.target.matches("[data-course-topic]")) {
            return;
        }

        const courseId = event.target.dataset.courseTopic;
        const course = curriculum.find((item) => item.id === courseId);
        const card = event.target.closest("[data-course-card]");
        if (!course || !card) {
            return;
        }

        state.curriculum = state.curriculum || {};
        state.curriculum[courseId] = [...card.querySelectorAll("[data-course-topic]")].map((topic) => topic.checked);
        saveState(state);
        updateCourseCard(card, course);
        updateStats();
    });
}

function bindChecklist(containerId, stateKey) {
    const container = document.querySelector(containerId);
    if (!container) {
        return;
    }

    const checkboxes = [...container.querySelectorAll('input[type="checkbox"]')];
    const savedValues = state[stateKey];

    checkboxes.forEach((checkbox, index) => {
        checkbox.checked = Array.isArray(savedValues) ? Boolean(savedValues[index]) : checkbox.checked;
        checkbox.addEventListener("change", () => {
            state[stateKey] = checkboxes.map((item) => item.checked);
            saveState(state);
            updateStats();
        });
    });
}

bindChecklist("#skillList", "skills");

const projectForm = document.querySelector("#projectForm");
const projectList = document.querySelector("#projectList");

if (projectForm && projectList) {
    const projectIdInput = document.querySelector("#projectId");
    const projectNameInput = document.querySelector("#projectName");
    const projectDescriptionInput = document.querySelector("#projectDescription");
    const projectDueDateInput = document.querySelector("#projectDueDate");
    const projectStatusInput = document.querySelector("#projectStatus");
    const projectUrlInput = document.querySelector("#projectUrl");
    const projectFormTitle = document.querySelector("#projectFormTitle");
    const projectSubmit = document.querySelector("#projectSubmit");
    const cancelProjectEdit = document.querySelector("#cancelProjectEdit");
    const projectSummary = document.querySelector("#projectSummary");
    const projectStatuses = {
        planned: "Belum dimulai",
        "in-progress": "Sedang dikerjakan",
        done: "Selesai"
    };

    function renderProjects() {
        const projects = getProjects();
        const completedCount = projects.filter((project) => project.status === "done").length;
        projectSummary.textContent = `${completedCount} selesai dari ${projects.length}`;

        if (!projects.length) {
            projectList.innerHTML = '<p class="empty-projects">Belum ada projek. Tambahkan projek pertamamu melalui formulir.</p>';
            updateStats();
            return;
        }

        projectList.innerHTML = projects.map((project) => {
            const status = projectStatuses[project.status] ? project.status : "planned";
            const date = project.dueDate ? new Date(`${project.dueDate}T00:00:00Z`) : null;
            const dueDate = date && !Number.isNaN(date.getTime())
                ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" }).format(date)
                : "Belum ditentukan";
            const description = project.description
                ? `<p class="project-description">${escapeText(project.description)}</p>`
                : "";
            const safeUrl = getSafeProjectUrl(project.url);
            const resultLink = safeUrl
                ? `<a href="${escapeText(safeUrl)}" target="_blank" rel="noopener noreferrer">Lihat demo / repositori</a>`
                : "";

            return `
                <article class="project-card" data-project-id="${escapeText(project.id)}">
                    <div class="project-card-heading">
                        <h4>${escapeText(project.name)}</h4>
                        <span class="project-status status-${status}">${projectStatuses[status]}</span>
                    </div>
                    ${description}
                    <p class="project-due-date">Target selesai: ${escapeText(dueDate)}</p>
                    ${resultLink}
                    <div class="project-actions">
                        <button type="button" data-project-action="edit">Edit</button>
                        <button type="button" data-project-action="delete">Hapus</button>
                    </div>
                </article>
            `;
        }).join("");
        updateStats();
    }

    function resetProjectForm() {
        projectForm.reset();
        projectIdInput.value = "";
        projectStatusInput.value = "planned";
        projectFormTitle.textContent = "Tambah projek";
        projectSubmit.textContent = "Tambah projek";
        cancelProjectEdit.hidden = true;
    }

    function editProject(project) {
        projectIdInput.value = project.id;
        projectNameInput.value = project.name;
        projectDescriptionInput.value = project.description || "";
        projectDueDateInput.value = project.dueDate || "";
        projectStatusInput.value = projectStatuses[project.status] ? project.status : "planned";
        projectUrlInput.value = project.url || "";
        projectFormTitle.textContent = "Ubah projek";
        projectSubmit.textContent = "Simpan perubahan";
        cancelProjectEdit.hidden = false;
        projectNameInput.focus();
    }

    projectUrlInput.addEventListener("input", () => {
        projectUrlInput.setCustomValidity("");
    });

    projectForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const url = getSafeProjectUrl(projectUrlInput.value.trim());
        if (projectUrlInput.value.trim() && !url) {
            projectUrlInput.setCustomValidity("Tautan harus menggunakan http:// atau https://.");
            projectUrlInput.reportValidity();
            return;
        }

        const projects = getProjects();
        const project = {
            id: projectIdInput.value || `project-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: projectNameInput.value.trim(),
            description: projectDescriptionInput.value.trim(),
            dueDate: projectDueDateInput.value,
            status: projectStatusInput.value,
            url
        };
        const existingIndex = projects.findIndex((item) => item.id === project.id);

        if (existingIndex >= 0) {
            projects[existingIndex] = project;
        } else {
            projects.push(project);
        }

        state.projectItems = projects;
        saveState(state);
        resetProjectForm();
        renderProjects();
    });

    projectList.addEventListener("click", (event) => {
        const button = event.target.closest("[data-project-action]");
        if (!button) {
            return;
        }

        const card = button.closest("[data-project-id]");
        const projects = getProjects();
        const project = projects.find((item) => item.id === card.dataset.projectId);
        if (!project) {
            return;
        }

        if (button.dataset.projectAction === "edit") {
            editProject(project);
            return;
        }

        if (button.dataset.projectAction === "delete"
            && window.confirm(`Hapus projek "${project.name}"?`)) {
            state.projectItems = projects.filter((item) => item.id !== project.id);
            saveState(state);
            if (projectIdInput.value === project.id) {
                resetProjectForm();
            }
            renderProjects();
        }
    });

    cancelProjectEdit.addEventListener("click", resetProjectForm);
    renderProjects();
}

const roadmapSteps = [...document.querySelectorAll("[data-roadmap-step]")];
if (roadmapSteps.length) {
    roadmapSteps.forEach((step, index) => {
        step.checked = Array.isArray(state.roadmap) ? Boolean(state.roadmap[index]) : false;
        step.addEventListener("change", () => {
            state.roadmap = roadmapSteps.map((item) => item.checked);
            saveState(state);
            updateStats();
        });
    });
}

updateStats();

const journeyNote = document.querySelector("#journeyNote");
const journeyForm = document.querySelector("#journeyForm");

if (journeyNote && journeyForm) {
    const journeyLink = document.querySelector("#journeyLink");
    const journeyFiles = document.querySelector("#journeyFiles");
    const journeySubmit = document.querySelector("#journeySubmit");
    const journeyMessage = document.querySelector("#journeyMessage");
    const journeyCount = document.querySelector("#journeyCount");
    const journeyHistory = document.querySelector("#journeyHistory");
    let mediaDatabasePromise;
    let journeyObjectUrls = [];
    let journeyRenderVersion = 0;

    function showJourneyMessage(message, isError = false) {
        journeyMessage.textContent = message;
        journeyMessage.classList.toggle("error", isError);
    }

    function getJourneyEntries() {
        if (!Array.isArray(state.journeyEntries)) {
            state.journeyEntries = [];
        }
        return state.journeyEntries;
    }

    function openMediaDatabase() {
        if (!window.indexedDB) {
            return Promise.reject(new Error("Browser ini tidak mendukung penyimpanan lampiran."));
        }

        if (!mediaDatabasePromise) {
            mediaDatabasePromise = new Promise((resolve, reject) => {
                const request = window.indexedDB.open("tracking-media", 1);
                request.onupgradeneeded = () => {
                    const database = request.result;
                    if (!database.objectStoreNames.contains("attachments")) {
                        database.createObjectStore("attachments", { keyPath: "id" });
                    }
                };
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error || new Error("Gagal membuka penyimpanan lampiran."));
            });
        }

        return mediaDatabasePromise;
    }

    async function saveJourneyFile(file) {
        const database = await openMediaDatabase();
        const id = `attachment-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

        await new Promise((resolve, reject) => {
            const transaction = database.transaction("attachments", "readwrite");
            transaction.objectStore("attachments").put({ id, blob: file });
            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error || new Error(`Gagal menyimpan ${file.name}.`));
            transaction.onabort = () => reject(transaction.error || new Error(`Penyimpanan ${file.name} dibatalkan.`));
        });

        return { id, name: file.name, type: file.type };
    }

    async function getJourneyFile(id) {
        const database = await openMediaDatabase();
        return new Promise((resolve, reject) => {
            const transaction = database.transaction("attachments", "readonly");
            const request = transaction.objectStore("attachments").get(id);
            request.onsuccess = () => resolve(request.result || null);
            request.onerror = () => reject(request.error || new Error("Gagal membaca lampiran."));
        });
    }

    async function deleteJourneyFiles(attachments) {
        if (!attachments.length) {
            return;
        }

        const database = await openMediaDatabase();
        await new Promise((resolve, reject) => {
            const transaction = database.transaction("attachments", "readwrite");
            attachments.forEach((attachment) => transaction.objectStore("attachments").delete(attachment.id));
            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error || new Error("Gagal menghapus lampiran."));
            transaction.onabort = () => reject(transaction.error || new Error("Penghapusan lampiran dibatalkan."));
        });
    }

    function revokeJourneyObjectUrls() {
        journeyObjectUrls.forEach((url) => URL.revokeObjectURL(url));
        journeyObjectUrls = [];
    }

    async function renderJourneyHistory() {
        const renderVersion = ++journeyRenderVersion;
        revokeJourneyObjectUrls();
        const entries = [...getJourneyEntries()].sort((first, second) => (
            (Date.parse(second.createdAt) || 0) - (Date.parse(first.createdAt) || 0)
        ));

        journeyCount.textContent = `${entries.length} catatan`;
        if (!entries.length) {
            journeyHistory.innerHTML = '<p class="empty-projects">Belum ada catatan. Tambahkan catatan pertamamu di atas.</p>';
            return;
        }

        journeyHistory.innerHTML = entries.map((entry) => {
            const date = entry.createdAt ? new Date(entry.createdAt) : null;
            const dateLabel = date && !Number.isNaN(date.getTime())
                ? new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeStyle: "short" }).format(date)
                : "Catatan lama (tanggal tidak tercatat)";
            const safeUrl = getSafeProjectUrl(entry.url);
            const note = entry.text
                ? `<p class="journey-entry-note">${escapeText(entry.text)}</p>`
                : "";
            const link = safeUrl
                ? `<a class="journey-entry-link" href="${escapeText(safeUrl)}" target="_blank" rel="noopener noreferrer">Buka tautan bukti</a>`
                : "";

            return `
                <article class="journey-entry" data-journey-entry="${escapeText(entry.id)}">
                    <div class="journey-entry-header">
                        <time${date && !Number.isNaN(date.getTime()) ? ` datetime="${escapeText(date.toISOString())}"` : ""}>${escapeText(dateLabel)}</time>
                        <div class="journey-entry-actions">
                            <button type="button" data-journey-delete>Hapus</button>
                        </div>
                    </div>
                    ${note}
                    ${link}
                    <div class="journey-attachments"></div>
                </article>
            `;
        }).join("");

        const cards = [...journeyHistory.querySelectorAll("[data-journey-entry]")];
        for (let index = 0; index < entries.length; index += 1) {
            const entry = entries[index];
            const attachmentContainer = cards[index].querySelector(".journey-attachments");
            const attachments = Array.isArray(entry.attachments) ? entry.attachments : [];

            for (const attachment of attachments) {
                try {
                    const storedFile = await getJourneyFile(attachment.id);
                    if (renderVersion !== journeyRenderVersion) {
                        return;
                    }
                    if (!storedFile || !storedFile.blob) {
                        const missingFile = document.createElement("p");
                        missingFile.className = "empty-projects";
                        missingFile.textContent = `Lampiran tidak ditemukan: ${attachment.name}`;
                        attachmentContainer.append(missingFile);
                        continue;
                    }

                    const objectUrl = URL.createObjectURL(storedFile.blob);
                    journeyObjectUrls.push(objectUrl);
                    const media = attachment.type.startsWith("image/")
                        ? document.createElement("img")
                        : document.createElement("video");
                    media.src = objectUrl;
                    media.setAttribute("aria-label", attachment.name);

                    if (media instanceof HTMLVideoElement) {
                        media.controls = true;
                        media.preload = "metadata";
                    } else {
                        media.alt = attachment.name;
                        media.loading = "lazy";
                    }
                    attachmentContainer.append(media);
                } catch (error) {
                    if (renderVersion === journeyRenderVersion) {
                        showJourneyMessage(`Gagal memuat lampiran: ${error.message}`, true);
                    }
                }
            }
        }
    }

    if (!state.journeyHistoryMigrated) {
        const oldNote = typeof state.journeyNote === "string" ? state.journeyNote.trim() : "";
        const entries = getJourneyEntries();
        if (oldNote) {
            entries.push({
                id: "legacy-journey-note",
                text: oldNote,
                url: "",
                attachments: [],
                createdAt: null
            });
        }
        state.journeyHistoryMigrated = true;
        delete state.journeyNote;
        try {
            saveState(state);
        } catch (error) {
            showJourneyMessage(`Catatan lama belum bisa dipindahkan: ${error.message}`, true);
        }
    }

    journeyForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const text = journeyNote.value.trim();
        const urlValue = journeyLink.value.trim();
        const safeUrl = getSafeProjectUrl(urlValue);
        const files = [...journeyFiles.files];

        if (urlValue && !safeUrl) {
            journeyLink.setCustomValidity("Tautan harus menggunakan http:// atau https://.");
            journeyLink.reportValidity();
            return;
        }
        journeyLink.setCustomValidity("");

        if (!text && !safeUrl && !files.length) {
            showJourneyMessage("Isi catatan atau tambahkan tautan maupun foto/video terlebih dahulu.", true);
            return;
        }
        if (files.some((file) => !file.type.startsWith("image/") && !file.type.startsWith("video/"))) {
            showJourneyMessage("Lampiran hanya boleh berupa foto atau video.", true);
            return;
        }

        journeySubmit.disabled = true;
        showJourneyMessage("");
        const savedAttachments = [];
        const previousEntries = [...getJourneyEntries()];
        let entrySaved = false;

        try {
            for (const file of files) {
                savedAttachments.push(await saveJourneyFile(file));
            }

            const entry = {
                id: `journey-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                text,
                url: safeUrl || "",
                attachments: savedAttachments,
                createdAt: new Date().toISOString()
            };
            state.journeyEntries = [entry, ...previousEntries];

            try {
                saveState(state);
                entrySaved = true;
            } catch (error) {
                state.journeyEntries = previousEntries;
                throw error;
            }

            journeyForm.reset();
            showJourneyMessage("Catatan berhasil disimpan.");
            await renderJourneyHistory();
        } catch (error) {
            if (entrySaved) {
                showJourneyMessage(`Catatan tersimpan, tetapi riwayat gagal diperbarui: ${error.message}`, true);
            } else {
                let message = `Gagal menyimpan catatan: ${error.message}`;
                try {
                    await deleteJourneyFiles(savedAttachments);
                } catch (cleanupError) {
                    message += ` Lampiran sementara gagal dibersihkan: ${cleanupError.message}`;
                }
                showJourneyMessage(message, true);
            }
        } finally {
            journeySubmit.disabled = false;
        }
    });

    journeyLink.addEventListener("input", () => journeyLink.setCustomValidity(""));

    journeyHistory.addEventListener("click", async (event) => {
        const button = event.target.closest("[data-journey-delete]");
        if (!button) {
            return;
        }

        const card = button.closest("[data-journey-entry]");
        const entries = getJourneyEntries();
        const entry = entries.find((item) => item.id === card.dataset.journeyEntry);
        if (!entry || !window.confirm("Hapus catatan ini beserta lampirannya?")) {
            return;
        }

        const remainingEntries = entries.filter((item) => item.id !== entry.id);
        state.journeyEntries = remainingEntries;
        try {
            saveState(state);
        } catch (error) {
            state.journeyEntries = entries;
            showJourneyMessage(`Gagal menghapus catatan: ${error.message}`, true);
            return;
        }

        try {
            await deleteJourneyFiles(Array.isArray(entry.attachments) ? entry.attachments : []);
            showJourneyMessage("Catatan berhasil dihapus.");
        } catch (error) {
            showJourneyMessage(`Catatan terhapus, tetapi lampiran gagal dibersihkan: ${error.message}`, true);
        }
        await renderJourneyHistory();
    });

    renderJourneyHistory();
}
