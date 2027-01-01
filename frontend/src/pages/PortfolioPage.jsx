import { useCallback, useEffect, useState } from 'react';
import { publicApi } from '../api/client';
import SeoHead from '../components/SeoHead';
import Navbar from '../components/Navbar';
import HeroCanvas from '../components/HeroCanvas';
import ProjectCard from '../components/ProjectCard';
import ProjectModal from '../components/ProjectModal';
import ContactForm from '../components/ContactForm';

const CURRENT_YEAR = new Date().getFullYear();

export default function PortfolioPage() {
  const [portfolio, setPortfolio] = useState(null);
  const [projects, setProjects] = useState([]);
  const [allCategories, setAllCategories] = useState(['all']);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [apiError, setApiError] = useState('');

  // 1. Record page visit & fetch initial portfolio metadata
  useEffect(() => {
    publicApi.trackEvent({
      event_type: 'page_view',
      path: '/',
      referrer: document.referrer || 'direct',
    });

    publicApi
      .getPortfolio()
      .then((data) => {
        setPortfolio(data);
        setApiError('');
      })
      .catch((err) => {
        console.error('Failed to load portfolio:', err);
        setApiError(
          'Unable to reach backend API. Check VITE_API_BASE_URL and backend CORS_ORIGINS.'
        );
      });
  }, []);

  // 2. Debounced (220ms) project search & category filter
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoadingProjects(true);
      const params = {};
      if (activeCategory !== 'all') params.category = activeCategory;
      if (searchQuery.trim()) params.q = searchQuery.trim();

      publicApi
        .getProjects(params)
        .then((data) => {
          const list = data.projects || [];
          setProjects(list);
          if (activeCategory === 'all' && !searchQuery.trim()) {
            setAllCategories([
              'all',
              ...new Set(list.map((p) => p.category).filter(Boolean)),
            ]);
          }
        })
        .catch((err) => console.error('Project fetch failed:', err))
        .finally(() => setLoadingProjects(false));
    }, 220);

    return () => clearTimeout(timer);
  }, [activeCategory, searchQuery]);

  // 3. Increment view count & log analytics when opening a project modal
  const handleOpenProject = useCallback(async (project) => {
    setSelectedProject(project);
    publicApi.trackEvent({
      event_type: 'project_click',
      path: `/projects/${project.slug}`,
      project_id: project._id,
    });
    try {
      const updated = await publicApi.getProjectBySlug(project.slug);
      setSelectedProject(updated.project);
      setProjects((prev) =>
        prev.map((p) => (p._id === project._id ? updated.project : p))
      );
    } catch {
      // Fallback to already-loaded project data
    }
  }, []);

  const skillEntries = portfolio?.skills_by_category
    ? Object.entries(portfolio.skills_by_category)
    : [];

  return (
    <div id="top" className="portfolio-root">
      <div className="bg-grid" aria-hidden="true" />
      <SeoHead profile={portfolio?.profile} />
      <Navbar profile={portfolio?.profile} />

      <HeroCanvas profile={portfolio?.profile} stats={portfolio?.stats} />

      <main>
        {/* Skills Section */}
        <section id="skills" className="section">
          <div className="container">
            <div className="section-header">
              <span className="section-eyebrow">• Capabilities</span>
              <h2>Technical Arsenal</h2>
            </div>

            {skillEntries.length > 0 ? (
              <div className="skills-grid">
                {skillEntries.map(([category, items]) => (
                  <article key={category} className="card">
                    <h3>{category}</h3>
                    <div className="skill-bar-list">
                      {items.map((skill) => (
                        <div key={skill._id}>
                          <div className="skill-row-head">
                            <span>{skill.name}</span>
                            <span>{skill.proficiency}%</span>
                          </div>
                          <div className="skill-track">
                            <div
                              className="skill-fill"
                              style={{
                                width: `${Math.min(100, Math.max(0, Number(skill.proficiency)))}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                {apiError || 'No skills loaded yet.'}
              </div>
            )}
          </div>
        </section>

        {/* Projects Section */}
        <section id="projects" className="section">
          <div className="container">
            <div className="section-header projects-header">
              <div>
                <span className="section-eyebrow">• Engineering Work</span>
                <h2>Featured Systems &amp; Projects</h2>
              </div>
              <input
                type="search"
                className="search-input"
                placeholder="Search by title, tech stack..."
                aria-label="Search projects"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div
              className="filter-bar"
              role="tablist"
              aria-label="Filter projects by category"
            >
              {allCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-btn ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat.toUpperCase()}
                </button>
              ))}
            </div>

            {loadingProjects ? (
              <div className="loading-state">Loading projects...</div>
            ) : projects.length === 0 ? (
              <div className="empty-state">
                {apiError || 'No projects match your filter criteria.'}
              </div>
            ) : (
              <div className="projects-grid">
                {projects.map((proj) => (
                  <ProjectCard
                    key={proj._id}
                    project={proj}
                    onOpen={handleOpenProject}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Contact Section */}
        <section id="contact" className="section">
          <div className="container">
            <div className="section-header">
              <span className="section-eyebrow">• Get In Touch</span>
              <h2>Initiate Contact</h2>
            </div>

            <div className="contact-layout">
              <div className="card contact-info">
                <h3>Let&apos;s Collaborate</h3>
                <p>
                  {portfolio?.profile?.bio ||
                    'Open to full-stack engineering opportunities, project collaborations, and technical discussions.'}
                </p>
                <div className="contact-details">
                  {portfolio?.profile?.email && (
                    <div>
                      <span className="detail-label">Email</span>
                      <a href={`mailto:${portfolio.profile.email}`}>
                        {portfolio.profile.email}
                      </a>
                    </div>
                  )}
                  <div>
                    <span className="detail-label">Location</span>
                    <span>{portfolio?.profile?.location || 'India'}</span>
                  </div>
                  {portfolio?.profile?.github_url && (
                    <div>
                      <span className="detail-label">GitHub</span>
                      <a
                        href={portfolio.profile.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {portfolio.profile.github_url.replace(/^https?:\/\//, '')}
                      </a>
                    </div>
                  )}
                  {portfolio?.profile?.linkedin_url && (
                    <div>
                      <span className="detail-label">LinkedIn</span>
                      <a
                        href={portfolio.profile.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {portfolio.profile.linkedin_url.replace(/^https?:\/\//, '')}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <p>
            © {CURRENT_YEAR} {portfolio?.profile?.name || 'Rajat'}.
            Built with MERN + GSAP.
          </p>
          <div className="footer-links">
            <a href="#top">Back to Top</a>
            {portfolio?.profile?.github_url && (
              <a
                href={portfolio.profile.github_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
            )}
            {portfolio?.profile?.linkedin_url && (
              <a
                href={portfolio.profile.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn
              </a>
            )}
          </div>
        </div>
      </footer>

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
