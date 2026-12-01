import { adminApi, escapeHtml } from "./api.js";

const TOKEN_KEY = "rajat_portfolio_admin_token";

const els = {
  loginView: document.getElementById("login-view"),
  dashboardView: document.getElementById("dashboard-view"),
  logoutBtn: document.getElementById("logout-btn"),
  loginForm: document.getElementById("login-form"),
  loginUsername: document.getElementById("login-username"),
  loginPassword: document.getElementById("login-password"),
  loginFeedback: document.getElementById("login-feedback"),
  adminWelcome: document.getElementById("admin-welcome"),
  statProjects: document.getElementById("adm-projects"),
  statSkills: document.getElementById("adm-skills"),
  statUnread: document.getElementById("adm-unread"),
  statViews: document.getElementById("adm-views"),
  addProjectForm: document.getElementById("add-project-form"),
  projectFeedback: document.getElementById("project-form-feedback"),
  addSkillForm: document.getElementById("add-skill-form"),
  skillFeedback: document.getElementById("skill-form-feedback"),
  skillsList: document.getElementById("admin-skills-list"),
  projectsList: document.getElementById("admin-projects-list"),
  messagesList: document.getElementById("admin-messages-list"),
};

function getToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function showLogin(message = "") {
  els.loginView.classList.remove("hidden");
  els.dashboardView.classList.add("hidden");
  els.logoutBtn.classList.add("hidden");
  els.loginFeedback.textContent = message;
  els.loginFeedback.className = message ? "form-feedback error" : "form-feedback";
}

function showDashboard() {
  els.loginView.classList.add("hidden");
  els.dashboardView.classList.remove("hidden");
  els.logoutBtn.classList.remove("hidden");
}

function renderDashboard(data) {
  els.adminWelcome.textContent = `Signed in as ${data.admin}`;
  els.statProjects.textContent = String(data.stats.projects_count ?? 0);
  els.statSkills.textContent = String(data.stats.skills_count ?? 0);
  els.statUnread.textContent = String(data.stats.unread_messages ?? 0);
  els.statViews.textContent = String(data.stats.total_views ?? 0);

  // Skills chips
  els.skillsList.innerHTML = (data.skills || [])
    .map(
      (skill) => `
      <span class="skill-chip">
        <span>${escapeHtml(skill.name)} (${escapeHtml(skill.category)})</span>
        <button type="button" data-delete-skill="${Number(skill.id)}" title="Delete skill">&times;</button>
      </span>`
    )
    .join("");

  // Projects list
  els.projectsList.innerHTML = (data.projects || []).length
    ? data.projects
        .map(
          (proj) => `
        <div class="admin-row">
          <div class="admin-row-main">
            <div class="admin-row-title">${escapeHtml(proj.title)}</div>
            <div class="admin-row-meta">
              ${escapeHtml(proj.category)} • ${(proj.tech_stack || []).map(escapeHtml).join(", ")}
            </div>
          </div>
          <div class="admin-row-actions">
            <button type="button" class="btn btn-danger btn-sm" data-delete-project="${Number(proj.id)}">
              Delete
            </button>
          </div>
        </div>`
        )
        .join("")
    : `<div class="empty-state">No projects created yet.</div>`;

  // Messages inbox
  els.messagesList.innerHTML = (data.messages || []).length
    ? data.messages
        .map(
          (msg) => `
        <div class="admin-row">
          <div class="admin-row-main">
            <div class="admin-row-title">
              ${escapeHtml(msg.subject)}
              <span class="status-badge status-${escapeHtml(msg.status)}">${escapeHtml(msg.status)}</span>
            </div>
            <div class="admin-row-meta">
              From <strong>${escapeHtml(msg.sender_name)}</strong> (${escapeHtml(msg.sender_email)}) • ${escapeHtml(msg.created_at)}
            </div>
            <p class="mt-1">${escapeHtml(msg.message)}</p>
          </div>
          <div class="admin-row-actions">
            ${
              msg.status !== "read"
                ? `<button type="button" class="btn btn-outline btn-sm" data-msg-status="read" data-msg-id="${Number(msg.id)}">Mark Read</button>`
                : ""
            }
            ${
              msg.status !== "archived"
                ? `<button type="button" class="btn btn-ghost btn-sm" data-msg-status="archived" data-msg-id="${Number(msg.id)}">Archive</button>`
                : ""
            }
            <button type="button" class="btn btn-danger btn-sm" data-delete-msg="${Number(msg.id)}">Delete</button>
          </div>
        </div>`
        )
        .join("")
    : `<div class="empty-state">Inbox is empty.</div>`;

  bindDynamicActions();
}

function bindDynamicActions() {
  const token = getToken();

  els.skillsList.querySelectorAll("[data-delete-skill]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await adminApi.deleteSkill(token, Number(btn.dataset.deleteSkill));
      await refreshDashboard();
    });
  });

  els.projectsList.querySelectorAll("[data-delete-project]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await adminApi.deleteProject(token, Number(btn.dataset.deleteProject));
      await refreshDashboard();
    });
  });

  els.messagesList.querySelectorAll("[data-msg-status]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await adminApi.updateMessageStatus(
        token,
        Number(btn.dataset.msgId),
        btn.dataset.msgStatus
      );
      await refreshDashboard();
    });
  });

  els.messagesList.querySelectorAll("[data-delete-msg]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await adminApi.deleteMessage(token, Number(btn.dataset.deleteMsg));
      await refreshDashboard();
    });
  });
}

async function refreshDashboard() {
  const token = getToken();
  if (!token) {
    showLogin();
    return;
  }

  try {
    const data = await adminApi.getDashboard(token);
    showDashboard();
    renderDashboard(data);
  } catch (err) {
    setToken("");
    showLogin("Session expired. Please sign in again.");
  }
}

els.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  els.loginFeedback.textContent = "";

  try {
    const res = await adminApi.login(
      els.loginUsername.value.trim(),
      els.loginPassword.value
    );
    setToken(res.token);
    els.loginPassword.value = "";
    await refreshDashboard();
  } catch (err) {
    els.loginFeedback.textContent = err.message;
    els.loginFeedback.className = "form-feedback error";
  }
});

els.logoutBtn.addEventListener("click", () => {
  setToken("");
  showLogin();
});

els.addProjectForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  els.projectFeedback.textContent = "";
  const token = getToken();

  try {
    await adminApi.createProject(token, {
      title: document.getElementById("proj-title").value.trim(),
      category: document.getElementById("proj-category").value.trim(),
      github_url: document.getElementById("proj-github").value.trim(),
      summary: document.getElementById("proj-summary").value.trim(),
      description: document.getElementById("proj-description").value.trim(),
      tech_stack: document.getElementById("proj-tech").value.trim(),
      highlights: document.getElementById("proj-highlights").value.trim(),
      is_featured: true,
    });
    els.addProjectForm.reset();
    els.projectFeedback.textContent = "Project created in database.";
    els.projectFeedback.className = "form-feedback success";
    await refreshDashboard();
  } catch (err) {
    els.projectFeedback.textContent = err.message;
    els.projectFeedback.className = "form-feedback error";
  }
});

els.addSkillForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  els.skillFeedback.textContent = "";
  const token = getToken();

  try {
    await adminApi.createSkill(token, {
      category: document.getElementById("skill-category").value.trim(),
      name: document.getElementById("skill-name").value.trim(),
      proficiency: Number(document.getElementById("skill-proficiency").value),
    });
    els.addSkillForm.reset();
    document.getElementById("skill-proficiency").value = "85";
    els.skillFeedback.textContent = "Skill added to database.";
    els.skillFeedback.className = "form-feedback success";
    await refreshDashboard();
  } catch (err) {
    els.skillFeedback.textContent = err.message;
    els.skillFeedback.className = "form-feedback error";
  }
});

refreshDashboard();
