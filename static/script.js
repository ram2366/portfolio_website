const body = document.body;
const themeToggle = document.querySelector(".theme-toggle");

let profileEmail = "";
let focusTimer = null;
let profileExperience = [];

const byField = (name) => document.querySelector(`[data-field="${name}"]`);
const byList = (name) => document.querySelector(`[data-list="${name}"]`);

function text(value, fallback = "") {
  return value || fallback;
}

function initials(name) {
  return (name || "AI")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

const SKILL_LOGOS = {
  python: { label: "Py", tone: "python" },
  sql: { label: "SQL", tone: "data" },
  r: { label: "R", tone: "data" },
  "c++": { label: "C++", tone: "code" },
  matlab: { label: "MAT", tone: "math" },
  langchain: { label: "LC", tone: "agent" },
  langgraph: { label: "LG", tone: "agent" },
  mcp: { label: "MCP", tone: "agent" },
  rag: { label: "RAG", tone: "agent" },
  chromadb: { label: "DB", tone: "data" },
  faiss: { label: "FS", tone: "data" },
  "react prompting": { label: "Re", tone: "prompt" },
  "fine-tuning": { label: "FT", tone: "prompt" },
  "prompt engineering": { label: "PE", tone: "prompt" },
  pytorch: { label: "PT", tone: "torch" },
  tensorflow: { label: "TF", tone: "tf" },
  "scikit-learn": { label: "SK", tone: "ml" },
  opencv: { label: "CV", tone: "vision" },
  yolo: { label: "YOLO", tone: "vision" },
  spacy: { label: "SP", tone: "nlp" },
  nltk: { label: "NLTK", tone: "nlp" },
  transformers: { label: "HF", tone: "nlp" },
  lstm: { label: "LS", tone: "ml" },
  aws: { label: "AWS", tone: "cloud" },
  fastapi: { label: "API", tone: "api" },
  pyspark: { label: "PS", tone: "data" },
  git: { label: "Git", tone: "git" },
  docker: { label: "DK", tone: "docker" },
  airflow: { label: "AF", tone: "ops" },
  mlflow: { label: "MLf", tone: "ops" },
  "weights & biases": { label: "W&B", tone: "ops" },
  numpy: { label: "NP", tone: "data" },
  pandas: { label: "PD", tone: "data" },
  matplotlib: { label: "MPL", tone: "chart" },
  tableau: { label: "TB", tone: "chart" },
  "power bi": { label: "BI", tone: "chart" },
};

function skillLogoMeta(skill) {
  const key = String(skill || "").toLowerCase();
  return SKILL_LOGOS[key] || { label: initials(skill).slice(0, 3), tone: "default" };
}

function renderTags(items, options = {}) {
  const wrap = element("div", "tags");
  (items || []).forEach((item) => {
    const tag = element("span", options.skillLogos ? "tag skill-tag" : "tag");
    if (options.skillLogos) {
      const logo = skillLogoMeta(item);
      const badge = element("span", `skill-logo skill-logo-${logo.tone}`, logo.label);
      badge.setAttribute("aria-hidden", "true");
      tag.append(badge);
    }
    tag.append(element("span", "", item));
    wrap.append(tag);
  });
  return wrap;
}

function allSkills(skills) {
  return (skills || []).flatMap((group) => group.items || []);
}

function titleCapabilities(profile) {
  const fromTitle = (profile.title || "")
    .split("|")
    .map((item) => item.trim())
    .filter((item) => item && !/engineer|iit/i.test(item));
  const fallback = (profile.skills || []).map((group) => group.category).slice(0, 4);
  return [...new Set(fromTitle.length ? fromTitle : fallback)].slice(0, 4);
}

function renderCapabilities(profile) {
  const container = byList("capabilities");
  container.replaceChildren();
  titleCapabilities(profile).forEach((item) => {
    container.append(element("span", "capability", item));
  });
}

function renderHeroSignal(profile) {
  const metrics = [
    { value: String((profile.projects || []).length), label: "projects" },
    { value: String((profile.experience || []).length), label: "roles" },
    { value: String(allSkills(profile.skills).length), label: "skills" },
  ];
  const metricsWrap = byList("hero_metrics");
  metricsWrap.replaceChildren();
  metrics.forEach((metric) => {
    const item = element("div", "signal-metric");
    item.append(element("strong", "", metric.value));
    item.append(element("span", "", metric.label));
    metricsWrap.append(item);
  });

  const stackWrap = byList("hero_stack");
  stackWrap.replaceChildren();
  allSkills(profile.skills)
    .filter((skill) => /langchain|rag|fastapi|pytorch|tensorflow|opencv|mlflow|aws/i.test(skill))
    .slice(0, 8)
    .forEach((skill) => stackWrap.append(element("span", "tag", skill)));

  const focusItems = titleCapabilities(profile);
  const focusLabel = byField("focus_label");
  if (focusItems.length) focusLabel.textContent = focusItems[0];
  if (focusTimer) window.clearInterval(focusTimer);
  if (focusItems.length > 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let index = 0;
    focusTimer = window.setInterval(() => {
      index = (index + 1) % focusItems.length;
      focusLabel.textContent = focusItems[index];
    }, 2200);
  }
}

function renderFeaturedProject(projects) {
  const container = byList("featured_project");
  container.replaceChildren();
  const project = (projects || [])[0];
  if (!project) {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  const { lead } = splitDescription(project.description);
  container.append(element("span", "", "Featured project"));
  container.append(element("strong", "", project.title));
  container.append(element("p", "", `${project.metric || "Selected build"} - ${lead || "Project details available in Projects."}`));
}

function renderLinks(links) {
  if (!links || !links.length) return null;
  const wrap = element("div", "project-links");
  links.forEach((link) => {
    const anchor = element("a", "", link.label || "Link");
    anchor.href = link.url;
    anchor.target = "_blank";
    anchor.rel = "noreferrer";
    wrap.append(anchor);
  });
  return wrap;
}

const ICONS = {
  email:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/></svg>',
  linkedin:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9v10"/><path d="M6 5.5v.1"/><path d="M10 19v-6a4 4 0 0 1 8 0v6"/><path d="M10 9v10"/></svg>',
  github:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19c-5 1.5-5-2.5-7-3"/><path d="M15 22v-3.9a3.4 3.4 0 0 0-1-2.6c3.3-.4 6.8-1.6 6.8-7.3A5.7 5.7 0 0 0 19.3 4c.1-.4.7-1.9-.2-4 0 0-1.3-.4-4.2 1.6a14.6 14.6 0 0 0-7.8 0C4.2-.4 2.9 0 2.9 0c-.9 2.1-.3 3.6-.2 4A5.7 5.7 0 0 0 1.2 8.2c0 5.7 3.5 6.9 6.8 7.3a3.4 3.4 0 0 0-1 2.6V22"/></svg>',
  phone:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z"/></svg>',
  resume:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v5h5"/><path d="M9.5 13h5"/><path d="M9.5 17h5"/></svg>',
  copy:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8h11v11H8z"/><path d="M5 16H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
};

function phoneHref(phone) {
  return `tel:${(phone || "").replace(/[^\d+]/g, "")}`;
}

function iconNode(name) {
  const wrap = element("span", "contact-icon");
  wrap.innerHTML = ICONS[name] || ICONS.email;
  return wrap;
}

function contactAction(kind, label, value, href, isButton = false) {
  const node = element(isButton ? "button" : "a", "contact-card");
  if (isButton) {
    node.type = "button";
    node.dataset.action = "copy-email-secondary";
  } else {
    node.href = href;
    if (/^https?:/.test(href)) {
      node.target = "_blank";
      node.rel = "noreferrer";
    }
  }
  node.append(iconNode(kind));
  const copy = element("span", "contact-card-copy");
  copy.append(element("strong", "", label));
  copy.append(element("span", "", value));
  node.append(copy);
  return node;
}

function renderContactActions(profile) {
  const container = byList("contact_actions");
  container.replaceChildren();

  const email = profile.contact?.email || "hello@example.com";
  container.append(contactAction("email", "Email", email, `mailto:${email}`));
  if (profile.contact?.phone) {
    container.append(contactAction("phone", "Phone", profile.contact.phone, phoneHref(profile.contact.phone)));
  }
  container.append(contactAction("copy", "Copy email", "Save address", "#", true));
  if (profile.contact?.linkedin) {
    container.append(contactAction("linkedin", "LinkedIn", "Professional profile", profile.contact.linkedin));
  }
  if (profile.contact?.github) {
    container.append(contactAction("github", "GitHub", "Code and projects", profile.contact.github));
  }
  container.append(contactAction("resume", "Resume", "Download PDF", text(profile.resume_path, "./resume.pdf")));
}

function heroIconLink(kind, label, href, isButton = false) {
  const node = element(isButton ? "button" : "a", "hero-icon-link");
  node.setAttribute("aria-label", label);
  node.title = label;
  if (isButton) {
    node.type = "button";
    node.dataset.action = "copy-email";
  } else {
    node.href = href;
    if (/^https?:/.test(href)) {
      node.target = "_blank";
      node.rel = "noreferrer";
    }
  }
  node.append(iconNode(kind));
  return node;
}

function renderHeroLinks(profile) {
  const container = byList("hero_links");
  container.replaceChildren();
  if (profile.contact?.linkedin) {
    container.append(heroIconLink("linkedin", "LinkedIn", profile.contact.linkedin));
  }
  if (profile.contact?.github) {
    container.append(heroIconLink("github", "GitHub", profile.contact.github));
  }
  if (profile.contact?.phone) {
    container.append(heroIconLink("phone", "Phone", phoneHref(profile.contact.phone)));
  }
  container.append(heroIconLink("email", "Email", `mailto:${profile.contact?.email || "hello@example.com"}`));
  container.append(heroIconLink("copy", "Copy email", "#", true));
}

function splitDescription(description) {
  const sentences = (description || "")
    .split(/(?<=\.)\s+/)
    .map((line) => line.trim())
    .filter(Boolean);
  return {
    lead: sentences.slice(0, 1).join(" "),
    details: sentences.slice(1),
  };
}

function renderProjects(projects) {
  const container = byList("projects");
  container.replaceChildren();
  if (!projects || !projects.length) {
    container.append(element("p", "empty-state", "Projects will appear after the resume parser finds them."));
    return;
  }

  byField("project_count").textContent = `${projects.length} selected builds`;

  projects.forEach((project, index) => {
    const { lead, details } = splitDescription(project.description);
    const item = element("article", "project");
    item.append(element("span", "project-index", String(index + 1).padStart(2, "0")));
    const content = element("div", "project-content");
    const header = element("div", "project-header");
    header.append(element("h3", "", text(project.title, "Untitled project")));
    header.append(element("span", "metric", text(project.metric, "[Add metric here]")));
    content.append(header);
    content.append(element("p", "", text(lead, "[Add project description here]")));
    content.append(renderTags(project.tech_stack));

    const actions = element("div", "project-actions");
    if (details.length) {
      const toggle = element("button", "project-toggle", "Details");
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-controls", `project-detail-${index}`);
      actions.append(toggle);

      const detail = element("div", "project-detail");
      detail.id = `project-detail-${index}`;
      const detailInner = element("div", "");
      const list = element("ul", "");
      details.forEach((line) => list.append(element("li", "", line)));
      detailInner.append(list);
      detail.append(detailInner);
      content.append(detail);

      toggle.addEventListener("click", () => {
        const isOpen = item.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.textContent = isOpen ? "Less" : "Details";
      });
    }

    const links = renderLinks(project.links);
    if (links) actions.append(links);
    if (actions.children.length) content.append(actions);
    item.append(content);
    container.append(item);
  });
}

function renderSkillFilters(skills) {
  const container = byList("skill_filters");
  container.replaceChildren();
  if (!skills || skills.length < 2) return;

  const select = element("select", "filter-select");
  select.setAttribute("aria-label", "Filter skills");
  const all = element("option", "", "All skills");
  all.value = "all";
  select.append(all);

  skills.forEach((group) => {
    const option = element("option", "", group.category);
    option.value = group.category;
    select.append(option);
  });

  container.append(select);
}

function renderSkills(skills) {
  const container = byList("skills");
  container.replaceChildren();
  if (!skills || !skills.length) {
    container.append(element("p", "empty-state", "Skills will appear after parsing the resume."));
    return;
  }

  renderSkillFilters(skills);

  skills.forEach((group) => {
    const item = element("section", "skill-group");
    item.dataset.category = group.category;
    item.append(element("h3", "", text(group.category, "Skills")));
    item.append(renderTags(group.items, { skillLogos: true }));
    container.append(item);
  });
}

function orgInitials(name) {
  return (name || "ORG")
    .replace(/[,|].*$/, "")
    .split(/\s+/)
    .filter((part) => !/and|of|the|in/i.test(part))
    .slice(0, 3)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function dateRank(dates) {
  if (/present/i.test(dates || "")) return 999999;
  const months = {
    jan: 1,
    feb: 2,
    mar: 3,
    apr: 4,
    may: 5,
    jun: 6,
    jul: 7,
    aug: 8,
    sep: 9,
    sept: 9,
    oct: 10,
    nov: 11,
    dec: 12,
  };
  const matches = [...(dates || "").matchAll(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+(\d{4})/gi)];
  const last = matches[matches.length - 1] || matches[0];
  if (!last) return 0;
  return Number(last[2]) * 100 + (months[last[1].toLowerCase()] || 0);
}

function sortedExperience(entries) {
  return [...(entries || [])].sort((a, b) => dateRank(b.dates) - dateRank(a.dates));
}

function experienceCategory(entry) {
  const value = `${entry.role || ""} ${entry.company || ""}`.toLowerCase();
  if (/volunteer|e-cell|operational coordinator|nss/.test(value)) return "campus";
  if (/research|mitacs|alberta|uncg|north carolina|greensboro|sjmsom/.test(value)) return "research";
  if (/intern|internship/.test(value)) return "internship";
  return "professional";
}

function renderExperienceFilter(entries) {
  const container = byList("experience_filter");
  container.replaceChildren();
  const options = [
    ["all", "All experience"],
    ["professional", "Professional"],
    ["research", "Research"],
    ["internship", "Internships"],
    ["campus", "Campus & Volunteer"],
  ].filter(([value]) => value === "all" || (entries || []).some((entry) => experienceCategory(entry) === value));

  const select = element("select", "filter-select");
  select.setAttribute("aria-label", "Filter experience");
  options.forEach(([value, label]) => {
    const option = element("option", "", label);
    option.value = value;
    select.append(option);
  });
  container.append(select);
}

function renderOrgLogo(entry) {
  const logo = element("span", "org-logo");
  if (entry.logo) {
    const image = element("img", "");
    image.src = entry.logo;
    image.alt = "";
    logo.append(image);
  } else {
    logo.textContent = orgInitials(entry.company || entry.institution);
  }
  return logo;
}

function renderExperienceRoadmap(entries, emptyMessage) {
  const container = byList("experience");
  container.replaceChildren();
  container.classList.add("experience-roadmap");
  if (!entries || !entries.length) {
    container.append(element("p", "empty-state", emptyMessage));
    return;
  }

  const rail = element("div", "experience-rail");
  rail.setAttribute("aria-label", "Experience roadmap");
  const roadmapEntries = sortedExperience(entries);

  roadmapEntries.forEach((entry, index) => {
    const step = element("div", "experience-step");
    const node = element("article", "experience-node", "");
    node.dataset.index = String(index);

    const summary = element("div", "experience-summary");
    summary.append(renderOrgLogo(entry));
    const textWrap = element("span", "experience-node-text");
    textWrap.append(element("strong", "", text(entry.role, "Experience")));
    textWrap.append(element("span", "", text(entry.dates)));
    summary.append(textWrap);
    node.append(summary);

    const metaRow = element("div", "experience-meta-row");
    const metaText = element("div", "experience-meta-text");
    metaText.append(element("p", "org", text(entry.company)));
    if (entry.location) metaText.append(element("p", "location", entry.location));
    metaRow.append(metaText);

    const detail = element("div", "experience-detail");
    detail.id = `experience-detail-${index}`;
    if (entry.description && entry.description.length) {
      const list = element("ul", "");
      entry.description.forEach((line) => list.append(element("li", "", line)));
      detail.append(list);
    }
    const toggle = element("button", "experience-toggle", "Show more");
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", detail.id);
    toggle.addEventListener("click", () => {
      const isOpen = node.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.textContent = isOpen ? "Show less" : "Show more";
    });
    metaRow.append(toggle);
    node.append(metaRow);
    node.append(detail);

    step.append(node);
    rail.append(step);
  });

  container.append(rail);
}

function renderTimeline(entries, listName, emptyMessage) {
  if (listName === "experience") {
    renderExperienceRoadmap(entries, emptyMessage);
    return;
  }

  const container = byList(listName);
  container.replaceChildren();
  container.classList.remove("experience-roadmap");
  if (!entries || !entries.length) {
    container.append(element("p", "empty-state", emptyMessage));
    return;
  }

  entries.forEach((entry) => {
    const item = element("article", "timeline");
    let content = item;
    if (entry.logo) {
      item.classList.add("timeline-with-logo");
      item.append(renderOrgLogo(entry));
      content = element("div", "timeline-content");
    }
    const header = element("div", "timeline-header");
    header.append(element("h3", "", text(entry.role || entry.degree, "Entry")));
    header.append(element("span", "date", text(entry.dates)));
    content.append(header);
    content.append(element("p", "org", text(entry.company || entry.institution)));

    if (entry.description && entry.description.length) {
      const list = element("ul", "");
      entry.description.forEach((line) => list.append(element("li", "", line)));
      content.append(list);
    }

    if (content !== item) item.append(content);
    container.append(item);
  });
}

function renderCertificationLogo(certification) {
  const logo = element("span", "cert-logo");
  if (certification.logo) {
    const image = element("img", "");
    image.src = certification.logo;
    image.alt = "";
    logo.append(image);
  } else {
    logo.textContent = certification.logoText || initials(certification.issuer || certification.name).slice(0, 3);
  }
  return logo;
}

function renderCertifications(certifications) {
  const container = byList("certifications");
  container.replaceChildren();
  if (!certifications || !certifications.length) {
    container.append(element("p", "empty-state", "Certifications will appear here."));
    return;
  }

  certifications.forEach((certification) => {
    const item = element("article", "simple-card certification-card");
    item.append(renderCertificationLogo(certification));
    const content = element("div", "certification-content");
    content.append(element("h3", "", text(certification.name, "Certification")));
    content.append(element("p", "certification-issuer", text(certification.issuer)));
    content.append(element("p", "certification-date", text(certification.dates)));
    item.append(content);
    container.append(item);
  });
}

function renderHackathons(hackathons) {
  const container = byList("hackathons");
  container.replaceChildren();
  if (!hackathons || !hackathons.length) {
    container.append(element("p", "empty-state", "Hackathon work will appear here."));
    return;
  }

  hackathons.forEach((hackathon, index) => {
    const item = element("article", "hackathon-card");
    const marker = element("span", "hackathon-index", String(index + 1).padStart(2, "0"));
    item.append(marker);

    const content = element("div", "hackathon-content");
    const header = element("div", "hackathon-header");
    const titleWrap = element("div", "");
    titleWrap.append(element("span", "hackathon-event", text(hackathon.event, "Hackathon")));
    titleWrap.append(element("h3", "", text(hackathon.title, "Hackathon project")));
    header.append(titleWrap);
    const themeWrap = element("div", "hackathon-theme-wrap");
    themeWrap.append(element("span", "hackathon-theme", text(hackathon.theme, "AI build")));
    themeWrap.append(element("span", "hackathon-metric", text(hackathon.metric, "Selected build")));
    header.append(themeWrap);
    content.append(header);

    content.append(element("p", "", text(hackathon.description)));
    content.append(renderTags(hackathon.tech_stack));

    const links = renderLinks(hackathon.links);
    if (links) content.append(links);

    item.append(content);
    container.append(item);
  });
}

function renderProfile(profile) {
  const initialsField = byField("initials");
  if (initialsField) initialsField.textContent = initials(profile.name);
  byField("name").textContent = text(profile.name, "AI/ML Engineer");
  byField("title").textContent = text(profile.title);
  byField("summary").textContent = text(profile.summary);
  byField("resume_path").href = text(profile.resume_path, "./resume.pdf");

  profileEmail = profile.contact?.email || "hello@example.com";
  const emailLink = byField("email_link");
  if (emailLink) {
    emailLink.href = `mailto:${profileEmail}`;
    emailLink.textContent = profileEmail;
  }
  byField("footer").textContent = `Copyright ${new Date().getFullYear()} ${text(profile.name, "Portfolio")}`;

  renderCapabilities(profile);
  renderHeroSignal(profile);
  renderFeaturedProject(profile.projects);
  renderHeroLinks(profile);
  renderContactActions(profile);
  renderProjects(profile.projects);
  renderSkills(profile.skills);
  profileExperience = profile.experience || [];
  renderExperienceFilter(profileExperience);
  renderTimeline(profile.experience, "experience", "Experience will appear after parsing the resume.");
  renderTimeline(profile.education, "education", "Education will appear after parsing the resume.");
  renderHackathons(profile.hackathons);
  renderCertifications(profile.certifications || profile.certification || profile.certificates);
}

function setActiveView(view, updateHash = true) {
  const target = document.querySelector(`[data-view="${view}"]`) || document.querySelector('[data-view="profile"]');
  const targetView = target.dataset.view;

  document.querySelectorAll(".view-section").forEach((section) => {
    const isActive = section === target;
    section.hidden = !isActive;
    section.classList.toggle("is-active-view", isActive);
    if (isActive) section.classList.add("is-visible");
  });

  document.querySelectorAll("[data-nav-link]").forEach((link) => {
    const isActive = link.dataset.viewTarget === targetView;
    link.classList.toggle("is-active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  body.dataset.activeView = targetView;
  if (updateHash && window.location.hash !== `#${targetView}`) {
    history.pushState(null, "", `#${targetView}`);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setAllProjects(open) {
  document.querySelectorAll(".project").forEach((project) => {
    project.classList.toggle("is-open", open);
    const toggle = project.querySelector(".project-toggle");
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Less" : "Details";
    }
  });
}

function setupSkillFilters() {
  const filterWrap = byList("skill_filters");
  filterWrap.addEventListener("change", (event) => {
    const select = event.target.closest(".filter-select");
    if (!select) return;
    const filter = select.value;
    byList("skills").querySelectorAll(".skill-group").forEach((group) => {
      group.classList.toggle("is-hidden", filter !== "all" && group.dataset.category !== filter);
    });
  });
}

function setupExperienceFilter() {
  const filterWrap = byList("experience_filter");
  filterWrap.addEventListener("change", (event) => {
    const select = event.target.closest(".filter-select");
    if (!select) return;
    const filter = select.value;
    const entries = filter === "all" ? profileExperience : profileExperience.filter((entry) => experienceCategory(entry) === filter);
    renderExperienceRoadmap(entries, "No experience found for this filter.");
  });
}

function setupReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  items.forEach((item) => observer.observe(item));
}

function setupViewNavigation() {
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-view-target]");
    if (!trigger) return;
    const view = trigger.dataset.viewTarget;
    if (!view) return;
    event.preventDefault();
    setActiveView(view);
  });

  window.addEventListener("popstate", () => {
    setActiveView((window.location.hash || "#profile").slice(1), false);
  });

  setActiveView((window.location.hash || "#profile").slice(1), false);
}

async function copyEmail(button) {
  if (!profileEmail) return;
  try {
    await navigator.clipboard.writeText(profileEmail);
    const status = button.querySelector(".contact-card-copy span");
    const previous = status ? status.textContent : button.textContent;
    if (status) {
      status.textContent = "Copied";
    } else {
      button.textContent = "Copied";
    }
    window.setTimeout(() => {
      if (status) {
        status.textContent = previous;
      } else {
        button.textContent = previous;
      }
    }, 1300);
  } catch {
    window.location.href = `mailto:${profileEmail}`;
  }
}

async function loadProfile() {
  try {
    let response = await fetch("/api/profile", { headers: { Accept: "application/json" } });
    if (!response.ok) {
      response = await fetch("./data/profile.json", { headers: { Accept: "application/json" } });
    }
    if (!response.ok) throw new Error(`Profile request failed: ${response.status}`);
    renderProfile(await response.json());
  } catch (error) {
    byField("name").textContent = "Profile unavailable";
    byField("summary").textContent = "Run the resume parser and refresh the page.";
    console.error(error);
  }
}

themeToggle.addEventListener("click", () => {
  const isDark = body.dataset.theme === "dark";
  body.dataset.theme = isDark ? "" : "dark";
  themeToggle.setAttribute("aria-label", isDark ? "Switch to dark theme" : "Switch to light theme");
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action='copy-email'], [data-action='copy-email-secondary']");
  if (button) copyEmail(button);

  const toggleProjects = event.target.closest("[data-action='toggle-projects']");
  if (toggleProjects) {
    const shouldOpen = document.querySelectorAll(".project.is-open").length === 0;
    setAllProjects(shouldOpen);
    toggleProjects.textContent = shouldOpen ? "Collapse all" : "Expand all";
  }
});

setupSkillFilters();
setupExperienceFilter();
setupReveal();
setupViewNavigation();
loadProfile();
