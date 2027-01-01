const menu = document.querySelector<HTMLButtonElement>('.menu')!;
const nav = document.querySelector('header nav')!;
function setMenu(open: boolean) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.onclick = () => setMenu(!nav.classList.contains('open'));
nav.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

const theme = document.querySelector<HTMLButtonElement>('.theme')!;
function reflectTheme() {
  const night = document.documentElement.hasAttribute('data-night');
  theme.setAttribute('aria-pressed', String(night));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#04101e' : '#ffffff');
  return night;
}
reflectTheme();
theme.hidden = false;
theme.onclick = () => {
  document.documentElement.toggleAttribute('data-night');
  const night = reflectTheme();
  try {
    localStorage.setItem('starlight-theme', night ? 'dark' : 'light');
  } catch {
    /* Storage is optional. */
  }
};

const language = document.querySelector<HTMLAnchorElement>('.language')!;
language.addEventListener('click', () => {
  try {
    localStorage.setItem(language.dataset.key!, language.hreflang);
  } catch {
    /* Storage is optional. */
  }
});

const tabs = document.querySelectorAll<HTMLButtonElement>('.tabs button');
function selectExample(selected: HTMLButtonElement) {
  for (const tab of tabs) {
    tab.setAttribute('aria-pressed', String(tab === selected));
    document.getElementById(tab.getAttribute('aria-controls')!)!.hidden = tab !== selected;
  }
}
tabs.forEach((tab) => (tab.onclick = () => selectExample(tab)));

document.querySelectorAll<HTMLElement>('.snippet').forEach((panel) => {
  const button = panel.querySelector('button')!;
  const code = panel.querySelector('code')!;
  const status = panel.querySelector('[role=status]')!;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent ?? '');
      status.textContent = document.body.dataset.copied!;
    } catch {
      window.getSelection()?.selectAllChildren(code);
      status.textContent = document.body.dataset.copySelected!;
    }
    window.setTimeout(() => {
      status.textContent = '';
    }, 2000);
  };
});
