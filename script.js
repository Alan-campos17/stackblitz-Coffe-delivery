// Tema, login (real com Supabase configurado; demonstrativo sem) e rolagem suave.
let isDarkMode = localStorage.getItem('darkMode') === 'true';
function applyTheme() {
  document.documentElement.classList.toggle('dark-mode', isDarkMode);
  document.getElementById('themeToggle').innerHTML = `<i class="fas fa-${isDarkMode ? 'sun' : 'moon'} text-xl"></i>`;
}
document.addEventListener('DOMContentLoaded', () => {
  applyTheme();
  document.getElementById('themeToggle').addEventListener('click', () => {
    isDarkMode = !isDarkMode; localStorage.setItem('darkMode', isDarkMode); applyTheme();
  });
  const loginModal = document.getElementById('loginModal');
  document.getElementById('loginBtn').addEventListener('click', () => {
    if (window.CD_BACKEND && CD_BACKEND.user()) return CD_BACKEND.openAccount();
    loginModal.classList.remove('hidden');
  });
  document.getElementById('closeLogin').addEventListener('click', () => loginModal.classList.add('hidden'));
  loginModal.addEventListener('click', (e) => { if (e.target === loginModal) loginModal.classList.add('hidden'); });
  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (window.CD_BACKEND && CD_BACKEND.ready()) { CD_BACKEND.signIn(e.target).then((ok) => { if (ok) { loginModal.classList.add('hidden'); e.target.reset(); } }); return; }
    alert('Login demonstrativo: preencha supabaseUrl e supabaseAnonKey em config.js para ativar o login real.');
    loginModal.classList.add('hidden'); e.target.reset();
  });
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const t = a.getAttribute('href').length > 1 && document.querySelector(a.getAttribute('href'));
    if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }));
});
