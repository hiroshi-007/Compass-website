const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('show');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

const menu = document.querySelector('.menu-toggle');
const links = document.querySelector('.links');
if (menu) {
  menu.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.textContent = open ? '✕' : '☰';
  });
}

document.querySelectorAll('.links a').forEach((link) => {
  link.addEventListener('click', () => {
    links.classList.remove('open');
    if (menu) {
      menu.setAttribute('aria-expanded', 'false');
      menu.textContent = '☰';
    }
  });
});

const sections = [...document.querySelectorAll('main section[id]')];
const navLinks = [...document.querySelectorAll('.links a[href^="#"]')];
const setActive = () => {
  const y = window.scrollY + 140;
  let current = 'home';
  sections.forEach((section) => {
    if (y >= section.offsetTop) current = section.id;
  });
  navLinks.forEach((link) => link.classList.toggle('active', link.getAttribute('href') === `#${current}`));
};
let scrollQueued = false;
window.addEventListener('scroll', () => {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(() => {
    setActive();
    scrollQueued = false;
  });
}, { passive: true });
setActive();
