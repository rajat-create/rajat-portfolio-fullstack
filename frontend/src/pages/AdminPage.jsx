import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { adminApi, clearToken, getToken, setToken } from '../api/client';
import SortableProjectItem from '../components/SortableProjectItem';
import '../styles/admin.css';

const EMPTY_PROJECT = {
  title: '',
  category: 'Full-Stack',
  summary: '',
  description: '',
  tech_stack: '',
  image_url: '',
  live_url: '',
  repo_url: '',
  featured: false,
  display_order: 0,
};

const EMPTY_SKILL = {
  name: '',
  category: 'Frontend',
  proficiency: 85,
};

const TABS = ['projects', 'skills', 'inbox', 'profile'];

export default function AdminPage() {
  const [authed, setAuthed] = useState(() => Boolean(getToken()));
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('projects');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ type: 'info', text: '' });
  const toastTimerRef = useRef(null);

  const [projectForm, setProjectForm] = useState(EMPTY_PROJECT);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [skillForm, setSkillForm] = useState(EMPTY_SKILL);
  const [profileForm, setProfileForm] = useState({
    name: '',
    headline: '',
    bio: '',
    location: '',
    email: '',
    github_url: '',
    linkedin_url: '',
    resume_url: '',
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const showToast = useCallback((text, type = 'success') => {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast({ type: 'info', text: '' });
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const syncProfileForm = useCallback((profile) => {
    if (!profile) return;
    setProfileForm({
      name: profile.name || '',
      headline: profile.headline || '',
      bio: profile.bio || '',
      location: profile.location || '',
      email: profile.email || '',
      github_url: profile.github_url || '',
      linkedin_url: profile.linkedin_url || '',
      resume_url: profile.resume_url || '',
    });
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getDashboard();
      setDashboard(data);
      syncProfileForm(data.profile);
    } catch (err) {
      if (err.message.includes('401') || err.message.includes('Unauthorized')) {
        setAuthed(false);
      } else {
        showToast(err.message || 'Failed to load dashboard', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast, syncProfileForm]);

  useEffect(() => {
    const handleUnauth = () => {
      setAuthed(false);
      setDashboard(null);
      setAuthError('Session expired. Please sign in again.');
    };
    window.addEventListener('admin:unauthorized', handleUnauth);
    return () => window.removeEventListener('admin:unauthorized', handleUnauth);
  }, []);

  useEffect(() => {
    if (!authed) return;
    let cancelled = false;

    adminApi
      .getDashboard()
      .then((data) => {
        if (cancelled) return;
        setDashboard(data);
        syncProfileForm(data.profile);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.message.includes('401') || err.message.includes('Unauthorized')) {
          setAuthed(false);
        } else {
          showToast(err.message || 'Failed to load dashboard', 'error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authed, showToast, syncProfileForm]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await adminApi.login(loginForm);
      setToken(res.token);
      setLoginForm({ username: '', password: '' });
      setAuthed(true);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleLogout = () => {
    clearToken();
    setAuthed(false);
    setDashboard(null);
    setEditingId(null);
    setProjectForm(EMPTY_PROJECT);
  };

  const handleFileUpload = async (e, target = 'project') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadFile(file);
      if (target === 'project') {
        setProjectForm((prev) => ({ ...prev, image_url: res.url }));
        showToast('Project image uploaded to Cloudinary.');
      } else {
        setProfileForm((prev) => ({ ...prev, resume_url: res.url }));
        showToast('Resume PDF updated.');
        await loadDashboard();
      }
    } catch (err) {
      showToast(`Upload failed: ${err.message}`, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    const techList =
      typeof projectForm.tech_stack === 'string'
        ? projectForm.tech_stack
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : projectForm.tech_stack;

    const payload = {
      title: projectForm.title,
      category: projectForm.category,
      summary: projectForm.summary,
      description: projectForm.description,
      tech_stack: techList,
      image_url: projectForm.image_url || '',
      live_url: projectForm.live_url || '',
      repo_url: projectForm.repo_url || '',
      featured: Boolean(projectForm.featured),
      display_order: Number(projectForm.display_order) || 0,
    };

    try {
      if (editingId) {
        await adminApi.updateProject(editingId, payload);
        showToast('Project updated.');
      } else {
        await adminApi.createProject(payload);
        showToast('Project created.');
      }
      setProjectForm(EMPTY_PROJECT);
      setEditingId(null);
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleEditProject = (proj) => {
    setEditingId(proj._id);
    setProjectForm({
      title: proj.title || '',
      category: proj.category || 'Full-Stack',
      summary: proj.summary || '',
      description: proj.description || '',
      tech_stack: Array.isArray(proj.tech_stack) ? proj.tech_stack.join(', ') : '',
      image_url: proj.image_url || '',
      live_url: proj.live_url || '',
      repo_url: proj.repo_url || '',
      featured: Boolean(proj.featured),
      display_order: Number(proj.display_order) || 0,
    });
  };

  const handleDeleteProject = async (id) => {
    try {
      await adminApi.deleteProject(id);
      if (editingId === id) {
        setEditingId(null);
        setProjectForm(EMPTY_PROJECT);
      }
      showToast('Project deleted.');
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !dashboard?.projects) return;

    const previousProjects = dashboard.projects;
    const oldIndex = previousProjects.findIndex((p) => p._id === active.id);
    const newIndex = previousProjects.findIndex((p) => p._id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(previousProjects, oldIndex, newIndex);
    setDashboard((prev) => ({ ...prev, projects: reordered }));
    try {
      await adminApi.reorderProjects(reordered.map((p) => p._id));
      showToast('Project display order saved.');
    } catch (err) {
      setDashboard((prev) => ({ ...prev, projects: previousProjects }));
      showToast(`Reorder failed: ${err.message}`, 'error');
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createSkill({
        name: skillForm.name,
        category: skillForm.category,
        proficiency: Number(skillForm.proficiency),
      });
      setSkillForm(EMPTY_SKILL);
      showToast('Skill added.');
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteSkill = async (id) => {
    try {
      await adminApi.deleteSkill(id);
      showToast('Skill deleted.');
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateMessageStatus = async (id, status) => {
    try {
      await adminApi.updateMessageStatus(id, status);
      showToast(`Message marked ${status}.`);
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteMessage = async (id) => {
    try {
      await adminApi.deleteMessage(id);
      showToast('Message deleted.');
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await adminApi.updateProfile({
        name: profileForm.name,
        headline: profileForm.headline,
        bio: profileForm.bio,
        location: profileForm.location,
        email: profileForm.email,
        github_url: profileForm.github_url,
        linkedin_url: profileForm.linkedin_url,
        resume_url: profileForm.resume_url,
      });
      showToast('Profile & Resume settings saved.');
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const unreadCount =
    dashboard?.messages?.filter((m) => m.status === 'unread').length || 0;

  if (!authed) {
    return (
      <>
        <div className="bg-grid" aria-hidden="true" />
        <header className="site-header">
          <div className="container nav-container">
            <Link to="/" className="logo">
              Rajat<span>.dev</span> <small className="admin-pill">Admin</small>
            </Link>
            <nav className="nav-links">
              <Link to="/">← Back to Portfolio</Link>
            </nav>
          </div>
        </header>

        <main className="container admin-main">
          <section className="auth-wrapper">
            <form className="card auth-card" onSubmit={handleLogin}>
              <span className="badge">Protected Endpoint • Bearer JWT Auth</span>
              <h1 className="mt-1">Admin CMS Portal</h1>
              <p className="muted-text">
                Sign in to manage projects, skills, resume, and inbox inquiries.
              </p>

              {authError && (
                <p className="form-feedback error mt-1" role="alert">
                  {authError}
                </p>
              )}

              <div className="form-group mt-1">
                <label htmlFor="admin-username">Username</label>
                <input
                  id="admin-username"
                  type="text"
                  placeholder="Admin username"
                  autoComplete="username"
                  required
                  value={loginForm.username}
                  onChange={(e) =>
                    setLoginForm({ ...loginForm, username: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="admin-password">Password</label>
                <input
                  id="admin-password"
                  type="password"
                  placeholder="Admin password"
                  autoComplete="current-password"
                  required
                  value={loginForm.password}
                  onChange={(e) =>
                    setLoginForm({ ...loginForm, password: e.target.value })
                  }
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full">
                Unlock CMS
              </button>
            </form>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <div className="bg-grid" aria-hidden="true" />
      <header className="site-header">
        <div className="container nav-container">
          <Link to="/" className="logo">
            RAJAT<span> // CMS</span> <small className="admin-pill">Admin</small>
          </Link>
          <nav className="nav-links">
            <Link to="/">← View Live Portfolio</Link>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-outline btn-sm"
            >
              Logout
            </button>
          </nav>
        </div>
      </header>

      <main className="container admin-main">
        {toast.text && (
          <div className={`admin-toast toast-${toast.type}`} role="status">
            {toast.text}
          </div>
        )}

        <div className="dashboard-header">
          <div>
            <span className="section-eyebrow">• Management Console</span>
            <h1>Portfolio Dashboard</h1>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={loadDashboard}
            disabled={loading}
          >
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>

        {/* Analytics Strip */}
        {dashboard?.analytics && (
          <section className="admin-stats-grid" aria-label="Portfolio analytics">
            <div className="stat-item">
              <span className="stat-value">
                {dashboard.analytics.uniqueVisitors}
              </span>
              <span className="stat-label">Unique Visitors</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">
                {dashboard.analytics.totalViews}
              </span>
              <span className="stat-label">Total Page Views</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">
                {dashboard.analytics.resumeDownloads}
              </span>
              <span className="stat-label">Resume Downloads</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{unreadCount}</span>
              <span className="stat-label">Unread Inquiries</span>
            </div>
          </section>
        )}

        {/* Navigation Tabs */}
        <div className="admin-tabs" role="tablist" aria-label="Admin sections">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              className={`filter-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'inbox' && unreadCount > 0
                ? `${tab.toUpperCase()} (${unreadCount})`
                : tab.toUpperCase()}
            </button>
          ))}
        </div>

        {loading && !dashboard ? (
          <div className="loading-state">Loading CMS data...</div>
        ) : (
          <section className="admin-panel">
            {/* TAB 1: PROJECTS + DRAG-AND-DROP */}
            {activeTab === 'projects' && (
              <div className="admin-grid">
                <form className="card" onSubmit={handleSaveProject}>
                  <h3>{editingId ? 'Edit Project' : 'Add New Project'}</h3>

                  <div className="form-group">
                    <label htmlFor="proj-title">Project Title *</label>
                    <input
                      id="proj-title"
                      type="text"
                      required
                      value={projectForm.title}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, title: e.target.value })
                      }
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="proj-category">Category *</label>
                      <input
                        id="proj-category"
                        type="text"
                        placeholder="Full-Stack, AI, Systems"
                        required
                        value={projectForm.category}
                        onChange={(e) =>
                          setProjectForm({
                            ...projectForm,
                            category: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="proj-order">Display Order</label>
                      <input
                        id="proj-order"
                        type="number"
                        value={projectForm.display_order}
                        onChange={(e) =>
                          setProjectForm({
                            ...projectForm,
                            display_order: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="proj-summary">Short Summary *</label>
                    <input
                      id="proj-summary"
                      type="text"
                      required
                      value={projectForm.summary}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          summary: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="proj-desc">
                      Detailed Description (Markdown) *
                    </label>
                    <textarea
                      id="proj-desc"
                      rows={5}
                      required
                      value={projectForm.description}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="proj-tech">
                      Tech Stack (comma-separated)
                    </label>
                    <input
                      id="proj-tech"
                      type="text"
                      placeholder="React, Node.js, MongoDB"
                      value={projectForm.tech_stack}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          tech_stack: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="file-upload-label">
                      {uploading
                        ? 'Uploading to Cloudinary...'
                        : 'Upload Thumbnail Image (JPG/PNG/WEBP)'}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploading}
                        onChange={(e) => handleFileUpload(e, 'project')}
                      />
                    </label>
                    <input
                      type="url"
                      className="mt-1"
                      placeholder="Or paste Thumbnail URL"
                      value={projectForm.image_url}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          image_url: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="proj-live">Live Demo URL</label>
                      <input
                        id="proj-live"
                        type="url"
                        placeholder="https://..."
                        value={projectForm.live_url}
                        onChange={(e) =>
                          setProjectForm({
                            ...projectForm,
                            live_url: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="proj-repo">GitHub Repo URL</label>
                      <input
                        id="proj-repo"
                        type="url"
                        placeholder="https://github.com/..."
                        value={projectForm.repo_url}
                        onChange={(e) =>
                          setProjectForm({
                            ...projectForm,
                            repo_url: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={Boolean(projectForm.featured)}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          featured: e.target.checked,
                        })
                      }
                    />
                    <span>Feature this project</span>
                  </label>

                  <div className="form-footer mt-1">
                    <button type="submit" className="btn btn-primary btn-sm">
                      {editingId ? 'Update Project' : 'Create Project'}
                    </button>
                    {editingId && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setEditingId(null);
                          setProjectForm(EMPTY_PROJECT);
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="card">
                  <h3>Projects (Drag ⠿ to Reorder)</h3>
                  {dashboard?.projects?.length ? (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleDragEnd}
                    >
                      <SortableContext
                        items={dashboard.projects.map((p) => p._id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="admin-list">
                          {dashboard.projects.map((proj) => (
                            <SortableProjectItem
                              key={proj._id}
                              project={proj}
                              onEdit={handleEditProject}
                              onDelete={handleDeleteProject}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>
                  ) : (
                    <div className="empty-state">No projects created yet.</div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: SKILLS */}
            {activeTab === 'skills' && (
              <div className="admin-grid">
                <form className="card" onSubmit={handleAddSkill}>
                  <h3>Add Skill</h3>
                  <div className="form-group">
                    <label htmlFor="skill-name">Skill Name *</label>
                    <input
                      id="skill-name"
                      type="text"
                      placeholder="e.g., Express.js"
                      required
                      value={skillForm.name}
                      onChange={(e) =>
                        setSkillForm({ ...skillForm, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="skill-category">Category *</label>
                    <input
                      id="skill-category"
                      type="text"
                      placeholder="Frontend, Backend, Database, DevOps"
                      required
                      value={skillForm.category}
                      onChange={(e) =>
                        setSkillForm({ ...skillForm, category: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="skill-prof">Proficiency (1–100)</label>
                    <input
                      id="skill-prof"
                      type="number"
                      min={1}
                      max={100}
                      value={skillForm.proficiency}
                      onChange={(e) =>
                        setSkillForm({
                          ...skillForm,
                          proficiency: e.target.value,
                        })
                      }
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Add Skill
                  </button>
                </form>

                <div className="card">
                  <h3>Current Skills ({dashboard?.skills?.length || 0})</h3>
                  {dashboard?.skills?.length ? (
                    <div className="admin-chip-list">
                      {dashboard.skills.map((s) => (
                        <span key={s._id} className="skill-chip">
                          <span>
                            {s.name} ({s.category}) — {s.proficiency}%
                          </span>
                          <button
                            type="button"
                            title="Delete skill"
                            aria-label={`Delete ${s.name}`}
                            onClick={() => handleDeleteSkill(s._id)}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">No skills added yet.</div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: CONTACT INBOX TRIAGE */}
            {activeTab === 'inbox' && (
              <div className="card">
                <h3>Visitor Inquiries</h3>
                {dashboard?.messages?.length ? (
                  <div className="admin-list">
                    {dashboard.messages.map((msg) => (
                      <div key={msg._id} className="admin-row">
                        <div className="admin-row-main">
                          <div className="admin-row-title">
                            {msg.subject}
                            <span
                              className={`status-badge status-${msg.status}`}
                            >
                              {msg.status}
                            </span>
                          </div>
                          <div className="admin-row-meta">
                            From <strong>{msg.name}</strong> ({msg.email})
                            {msg.createdAt &&
                              ` • ${new Date(msg.createdAt).toLocaleString()}`}
                          </div>
                          <p className="inbox-message-body mt-1">
                            {msg.message}
                          </p>
                        </div>
                        <div className="admin-row-actions">
                          {['unread', 'read', 'archived']
                            .filter((st) => st !== msg.status)
                            .map((st) => (
                              <button
                                key={st}
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() =>
                                  handleUpdateMessageStatus(msg._id, st)
                                }
                              >
                                Mark {st}
                              </button>
                            ))}
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteMessage(msg._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">Inbox is empty.</div>
                )}
              </div>
            )}

            {/* TAB 4: PROFILE & RESUME PDF UPLOAD */}
            {activeTab === 'profile' && (
              <form className="card" onSubmit={handleSaveProfile}>
                <h3>Profile &amp; Resume Settings</h3>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="prof-name">Name *</label>
                    <input
                      id="prof-name"
                      type="text"
                      required
                      value={profileForm.name}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="prof-email">Contact Email *</label>
                    <input
                      id="prof-email"
                      type="email"
                      required
                      value={profileForm.email}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          email: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="prof-headline">Headline *</label>
                    <input
                      id="prof-headline"
                      type="text"
                      required
                      value={profileForm.headline}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          headline: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="prof-location">Location</label>
                    <input
                      id="prof-location"
                      type="text"
                      value={profileForm.location}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          location: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="prof-bio">Bio *</label>
                  <textarea
                    id="prof-bio"
                    rows={4}
                    required
                    value={profileForm.bio}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, bio: e.target.value })
                    }
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="prof-github">GitHub URL</label>
                    <input
                      id="prof-github"
                      type="url"
                      placeholder="https://github.com/..."
                      value={profileForm.github_url}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          github_url: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="prof-linkedin">LinkedIn URL</label>
                    <input
                      id="prof-linkedin"
                      type="url"
                      placeholder="https://linkedin.com/in/..."
                      value={profileForm.linkedin_url}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          linkedin_url: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="file-upload-label">
                    {uploading
                      ? 'Uploading Resume PDF...'
                      : 'Upload New Resume (PDF)'}
                    <input
                      type="file"
                      accept="application/pdf"
                      disabled={uploading}
                      onChange={(e) => handleFileUpload(e, 'resume')}
                    />
                  </label>
                  {profileForm.resume_url && (
                    <p className="muted-text mt-1">
                      Active Resume:{' '}
                      <a
                        href={profileForm.resume_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="resume-preview-link"
                      >
                        View PDF ↗
                      </a>
                    </p>
                  )}
                </div>

                <button type="submit" className="btn btn-primary btn-sm">
                  Save Profile
                </button>
              </form>
            )}
          </section>
        )}
      </main>
    </>
  );
}
