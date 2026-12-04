import { escapeHtml, portfolioApi } from "./api.js";

const state = {
  selectedCategory: "All",
  searchQuery: "",
  projects: [],
};

const els = {
  navToggle: document.getElementById("nav-toggle"),
  navLinks: document.getElementById("nav-links"),
  heroBadge: document.getElementById("hero-badge"),
  heroName: document.getElementById("hero-name"),
  heroHeadline: document.getElementById("hero-headline"),
  heroGithub: document.getElementById("hero-github"),
  statProjects: document.getElementById("stat-projects"),
  statSkills: document.getElementById("stat-skills"),
  statViews: document.getElementById("stat-views"),
  statHealth: document.getElementById("stat-health"),
  aboutBioPrimary: document.getElementById("about-bio-primary"),
  aboutBioSecondary: document.getElementById("about-bio-secondary"),
  eduDegree: document.getElementById("edu-degree"),
  eduMeta: document.getElementById("edu-meta"),
  courseworkList: document.getElementById("coursework-list"),
  skillsGrid: document.getElementById("skills-grid"),
  projectFilters: document.getElementById("project-filters"),
  projectSearch: document.getElementById("project-search"),
  projectsGrid: document.getElementById("projects-grid"),
  contactEmail: document.getElementById("contact-email"),
  contactLocation: document.getElementById("contact-location"),
  contactGithub: document.getElementById("contact-github"),
  contactForm: document.getElementById("contact-form"),
  contactSubmitBtn: document.getElementById("contact-submit-btn"),
  contactFeedback: document.getElementById("contact-feedback"),
  modal: document.getElementById("project-modal"),
  modalClose: document.getElementById("modal-close"),
  modalCategory: document.getElementById("modal-category"),
  modalTitle: document.getElementById("modal-title"),
  modalSummary: document.getElementById("modal-summary"),
  modalDescription: document.getElementById("modal-description"),
  modalHighlights: document.getElementById("modal-highlights"),
  modalHighlightsWrap: document.getElementById("modal-highlights-wrap"),
  modalTech: document.getElementById("modal-tech"),
  modalLinks: document.getElementById("modal-links"),
};

function setupMobileNav() {
  if (!els.navToggle || !els.navLinks) return;
  els.navToggle.addEventListener("click", () => {
    const isOpen = els.navLinks.classList.toggle("open");
    els.navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  els.navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      els.navLinks.classList.remove("open");
      els.navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

function renderProfile(profile, stats) {
  if (profile) {
    if (els.heroBadge) els.heroBadge.textContent = profile.badge_text;
    if (els.heroName) els.heroName.textContent = profile.full_name;
    if (els.heroHeadline) els.heroHeadline.textContent = profile.headline;
    if (els.heroGithub) els.heroGithub.href = profile.github_url;

    els.aboutBioPrimary.textContent = profile.bio_primary;
    els.aboutBioSecondary.textContent = profile.bio_secondary;
    els.eduDegree.textContent = profile.degree;
    els.eduMeta.textContent = `${profile.year_status} • ${profile.location}`;

    els.courseworkList.innerHTML = (profile.coursework || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");

    els.contactEmail.textContent = profile.email;
    els.contactEmail.href = `mailto:${profile.email}`;
    els.contactLocation.textContent = profile.location;
    els.contactGithub.href = profile.github_url;
    els.contactGithub.textContent = profile.github_url.replace(/^https?:\/\//, "");
  }

  if (stats) {
    els.statProjects.textContent = String(stats.projects_count ?? 0);
    els.statSkills.textContent = String(stats.skills_count ?? 0);
    els.statViews.textContent = String(stats.total_views ?? 0);
  }
}

function renderSkills(skillsByCategory) {
  const entries = Object.entries(skillsByCategory || {});
  if (!entries.length) {
    els.skillsGrid.innerHTML = `<div class="empty-state">No skills found in database.</div>`;
    return;
  }

  els.skillsGrid.innerHTML = entries
    .map(([category, items]) => {
      const barsHtml = items
        .map(
          (skill) => `
          <div>
            <div class="skill-row-head">
              <span>${escapeHtml(skill.name)}</span>
              <span>${Number(skill.proficiency)}%</span>
            </div>
            <div class="skill-track">
              <div class="skill-fill" style="width: ${Math.min(100, Math.max(0, Number(skill.proficiency)))}%"></div>
            </div>
          </div>`
        )
        .join("");

      return `
        <article class="card">
          <h3>${escapeHtml(category)}</h3>
          <div class="skill-bar-list">${barsHtml}</div>
        </article>`;
    })
    .join("");
}

function renderFilterPills(categories) {
  const allCats = ["All", ...(categories || [])];
  els.projectFilters.innerHTML = allCats
    .map(
      (cat) => `
      <button
        type="button"
        class="filter-btn ${state.selectedCategory === cat ? "active" : ""}"
        data-category="${escapeHtml(cat)}"
      >${escapeHtml(cat)}</button>`
    )
    .join("");

  els.projectFilters.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      state.selectedCategory = btn.dataset.category || "All";
      renderFilterPills(categories);
      await loadProjects();
    });
  });
}

function renderProjects(projects) {
  state.projects = projects || [];
  if (!state.projects.length) {
    els.projectsGrid.innerHTML = `
      <div class="empty-state">
        No projects matched your current filter. Try clearing the search or choosing "All".
      </div>`;
    return;
  }

  els.projectsGrid.innerHTML = state.projects
    .map((proj) => {
      const tags = (proj.tech_stack || [])
        .map((tech) => `<span class="tag">${escapeHtml(tech)}</span>`)
        .join("");

      const githubLink = proj.github_url
        ? `<a href="${escapeHtml(proj.github_url)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`
        : "";
      const liveLink = proj.live_url
        ? `<a href="${escapeHtml(proj.live_url)}" target="_blank" rel="noopener noreferrer">Live ↗</a>`
        : "";

      return `
        <article class="card project-card">
          <div>
            <div class="project-meta">
              <span class="project-cat">${escapeHtml(proj.category)}</span>
              ${proj.is_featured ? '<span class="featured-pill">Featured</span>' : ""}
            </div>
            <h3>${escapeHtml(proj.title)}</h3>
            <p>${escapeHtml(proj.summary)}</p>
            <div class="skill-tags">${tags}</div>
          </div>
          <div class="project-actions">
            <button type="button" class="detail-btn" data-project-id="${Number(proj.id)}">
              Architecture &amp; Details →
            </button>
            <div class="project-links">
              ${githubLink}
              ${liveLink}
            </div>
          </div>
        </article>`;
    })
    .join("");

  els.projectsGrid.querySelectorAll(".detail-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.projectId);
      const found = state.projects.find((item) => Number(item.id) === id);
      if (found) openProjectModal(found);
    });
  });
}

function openProjectModal(project) {
  els.modalCategory.textContent = project.category;
  els.modalTitle.textContent = project.title;
  els.modalSummary.textContent = project.summary;
  els.modalDescription.textContent = project.description;

  const highlights = project.highlights || [];
  if (highlights.length) {
    els.modalHighlightsWrap.classList.remove("hidden");
    els.modalHighlights.innerHTML = highlights
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");
  } else {
    els.modalHighlightsWrap.classList.add("hidden");
  }

  els.modalTech.innerHTML = (project.tech_stack || [])
    .map((tech) => `<span class="tag">${escapeHtml(tech)}</span>`)
    .join("");

  const links = [];
  if (project.github_url) {
    links.push(
      `<a class="btn btn-primary btn-sm" href="${escapeHtml(project.github_url)}" target="_blank" rel="noopener noreferrer">View Source on GitHub ↗</a>`
    );
  }
  if (project.live_url) {
    links.push(
      `<a class="btn btn-outline btn-sm" href="${escapeHtml(project.live_url)}" target="_blank" rel="noopener noreferrer">Open Live Demo ↗</a>`
    );
  }
  els.modalLinks.innerHTML = links.join("");

  els.modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeProjectModal() {
  els.modal.classList.add("hidden");
  document.body.style.overflow = "";
}

async function loadProjects() {
  try {
    const res = await portfolioApi.getProjects(
      state.selectedCategory,
      state.searchQuery
    );
    renderProjects(res.projects);
  } catch (err) {
    els.projectsGrid.innerHTML = `<div class="empty-state">Failed to load projects: ${escapeHtml(err.message)}</div>`;
  }
}

function setupSearch() {
  let debounceTimer = null;
  els.projectSearch.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.searchQuery = els.projectSearch.value;
      loadProjects();
    }, 220);
  });
}

function setupModal() {
  els.modalClose.addEventListener("click", closeProjectModal);
  els.modal.addEventListener("click", (event) => {
    if (event.target === els.modal) closeProjectModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !els.modal.classList.contains("hidden")) {
      closeProjectModal();
    }
  });
}

function setupContactForm() {
  els.contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    els.contactFeedback.textContent = "";
    els.contactFeedback.className = "form-feedback";

    const formData = new FormData(els.contactForm);
    const payload = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      subject: String(formData.get("subject") || "").trim(),
      message: String(formData.get("message") || "").trim(),
    };

    els.contactSubmitBtn.disabled = true;
    els.contactSubmitBtn.textContent = "Sending...";

    try {
      const res = await portfolioApi.submitContact(payload);
      els.contactFeedback.textContent = res.message;
      els.contactFeedback.classList.add("success");
      els.contactForm.reset();
    } catch (err) {
      els.contactFeedback.textContent = err.message;
      els.contactFeedback.classList.add("error");
    } finally {
      els.contactSubmitBtn.disabled = false;
      els.contactSubmitBtn.textContent = "Send Message";
    }
  });
}

async function initPortfolio() {
  setupMobileNav();
  setupSearch();
  setupModal();
  setupContactForm();

  try {
    await portfolioApi.recordView(window.location.pathname).catch(() => {});
    const [overview, health] = await Promise.all([
      portfolioApi.getOverview(),
      portfolioApi.getHealth(),
    ]);

    renderProfile(overview.profile, overview.stats);
    renderSkills(overview.skills_by_category);
    renderFilterPills(overview.categories);
    els.statHealth.textContent = health.ok ? "Online • SQLite" : "Degraded";
    await loadProjects();
  } catch (err) {
    els.statHealth.textContent = "Offline";
    els.statHealth.style.color = "var(--danger)";
    els.skillsGrid.innerHTML = `<div class="empty-state">Unable to reach API: ${escapeHtml(err.message)}</div>`;
    els.projectsGrid.innerHTML = `<div class="empty-state">Unable to reach API: ${escapeHtml(err.message)}</div>`;
  }
}

initPortfolio();
