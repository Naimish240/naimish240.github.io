'use strict';



// element toggle function
const elementToggleFunc = function (elem) { elem.classList.toggle("active"); }



// sidebar variables
const sidebar = document.querySelector("[data-sidebar]");
const sidebarBtn = document.querySelector("[data-sidebar-btn]");

// sidebar toggle functionality for mobile
sidebarBtn.addEventListener("click", function () { elementToggleFunc(sidebar); });



// light / dark theme toggles (dark is the default; the choice is remembered in this browser)
const themeToggles = document.querySelectorAll("[data-theme-toggle]");

const applyTheme = function (theme) {
  if (theme === "light") document.documentElement.dataset.theme = "light";
  else delete document.documentElement.dataset.theme;
  const label = theme === "light" ? "Switch to dark mode" : "Switch to light mode";
  themeToggles.forEach(btn => btn.setAttribute("aria-label", label));
}

applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");

themeToggles.forEach(btn => btn.addEventListener("click", function () {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  applyTheme(next);
  try { localStorage.setItem("theme", next); } catch (e) { /* storage unavailable */ }
}));



/*
  PORTFOLIO CARDS
  Reads the GitHub URLs listed in <ul data-repos> (index.html) and shows one card per URL, in that
  order. Each card's details come from the GitHub API, cached in the browser for 12 hours so repeat
  visits don't hit GitHub's rate limit.
*/
const repoSource = document.querySelector("[data-repos]");
const projectList = document.querySelector("[data-project-list]");

const REPO_CACHE_KEY = "repo-cache-v1";
const REPO_CACHE_TTL = 12 * 60 * 60 * 1000;

const readRepoCache = function () {
  try { return JSON.parse(localStorage.getItem(REPO_CACHE_KEY)) || {}; } catch (e) { return {}; }
}
const writeRepoCache = function (cache) {
  try { localStorage.setItem(REPO_CACHE_KEY, JSON.stringify(cache)); } catch (e) { /* storage unavailable */ }
}

// "TC-SINDy-NIO" -> "TC SINDy NIO"; names with no separators are split at capitals:
// "ExoplanetSearch" -> "Exoplanet Search" (but "OpenFOAM_Wind_Tunnel" keeps "OpenFOAM")
const prettyRepoName = function (name) {
  if (/[-_]/.test(name)) return name.replace(/[-_]+/g, " ").trim();
  return name.replace(/([a-z])([A-Z])/g, "$1 $2").trim();
}

const makeEl = function (tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

if (repoSource && projectList) {

  const repoCache = readRepoCache();

  for (const li of repoSource.querySelectorAll("li")) {
    const match = li.textContent.trim().match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
    if (!match) continue;

    const owner = match[1];
    const repo = match[2].replace(/\.git$/, "");

    // card, in the template's own markup
    const item = makeEl("li", "project-item  active");

    const link = makeEl("a");
    link.href = `https://github.com/${owner}/${repo}`;
    link.target = "_blank";
    link.rel = "noopener";

    const figure = makeEl("figure", "project-img");
    const iconBox = makeEl("div", "project-item-icon-box");
    iconBox.appendChild(document.createElement("ion-icon")).setAttribute("name", "logo-github");
    const img = makeEl("img");
    img.src = `https://opengraph.githubassets.com/1/${owner}/${repo}`;
    img.alt = prettyRepoName(repo);
    img.loading = "lazy";
    figure.append(iconBox, img);

    const title = makeEl("h3", "project-title", prettyRepoName(repo));
    const desc = makeEl("p", "project-desc");
    const meta = makeEl("p", "project-category", "GitHub");

    link.append(figure, title, desc, meta);
    item.appendChild(link);
    projectList.appendChild(item);

    const fill = function (data) {
      title.textContent = prettyRepoName(data.name || repo);
      desc.textContent = data.description || "";
      meta.textContent = data.language || "GitHub";
    }

    const key = `${owner}/${repo}`.toLowerCase();
    const hit = repoCache[key];
    if (hit && Date.now() - hit.t < REPO_CACHE_TTL) {
      fill(hit.d);
    } else {
      fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers: { Accept: "application/vnd.github+json" } })
        .then(r => r.ok ? r.json() : Promise.reject(r.status))
        .then(d => {
          const slim = { name: d.name, description: d.description, language: d.language };
          repoCache[key] = { t: Date.now(), d: slim };
          writeRepoCache(repoCache);
          fill(slim);
        })
        .catch(() => { /* private repo, typo or rate-limited: keep the plain card */ });
    }
  }
}



// page navigation variables
const navigationLinks = document.querySelectorAll("[data-nav-link]");
const pages = document.querySelectorAll("[data-page]");

// add event to all nav link
for (let i = 0; i < navigationLinks.length; i++) {
  navigationLinks[i].addEventListener("click", function () {

    for (let i = 0; i < pages.length; i++) {
      if (this.innerHTML.toLowerCase() === pages[i].dataset.page) {
        pages[i].classList.add("active");
        navigationLinks[i].classList.add("active");
        window.scrollTo(0, 0);
      } else {
        pages[i].classList.remove("active");
        navigationLinks[i].classList.remove("active");
      }
    }

  });
}
