let cart = [];
let isDarkMode = localStorage.getItem('darkMode') === 'true';

function toggleTheme() {
  isDarkMode = !isDarkMode;
  localStorage.setItem('darkMode', isDarkMode);
  applyTheme();
}

function applyTheme() {
  const html = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');

  if (isDarkMode) {
    html.classList.add('dark-mode');
    themeToggle.innerHTML = '<i class="fas fa-sun text-xl"></i>';
  } else {
    html.classList.remove('dark-mode');
    themeToggle.innerHTML = '<i class="fas fa-moon text-xl"></i>';
  }
}

function updateCart() {
  const cartItemsContainer = document.getElementById('cartItems');
  const cartCount = document.getElementById('cartCount');
  const cartSubtotal = document.getElementById('cartSubtotal');
  const cartTotal = document.getElementById('cartTotal');

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `
      <div class="text-center py-12 text-gray-500">
        <i class="fas fa-shopping-cart text-5xl mb-4"></i>
        <p class="text-lg">Seu carrinho está vazio</p>
      </div>
    `;
    cartCount.classList.add('hidden');
    cartSubtotal.textContent = 'R$ 0,00';
    cartTotal.textContent = 'R$ 5,00';
    return;
  }

  cartCount.classList.remove('hidden');
  cartCount.textContent = cart.length;

  let subtotal = 0;
  cartItemsContainer.innerHTML = '';

  cart.forEach((item, index) => {
    subtotal += item.price;

    const itemElement = document.createElement('div');
    itemElement.className = 'flex items-center justify-between bg-gray-50 p-4 rounded-lg';
    itemElement.innerHTML = `
      <div class="flex-1">
        <h4 class="font-semibold text-gray-800">${item.name}</h4>
        <p class="text-amber-600 font-bold">R$ ${item.price.toFixed(2).replace('.', ',')}</p>
      </div>
      <button class="remove-item text-red-500 hover:text-red-700 ml-4" data-index="${index}">
        <i class="fas fa-trash"></i>
      </button>
    `;

    cartItemsContainer.appendChild(itemElement);
  });

  const total = subtotal + 5.00;

  cartSubtotal.textContent = `R$ ${subtotal.toFixed(2).replace('.', ',')}`;
  cartTotal.textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;

  document.querySelectorAll('.remove-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.currentTarget.getAttribute('data-index'));
      cart.splice(index, 1);
      updateCart();
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  applyTheme();
  updateCart();

  const themeToggle = document.getElementById('themeToggle');
  const cartBtn = document.getElementById('cartBtn');
  const cartModal = document.getElementById('cartModal');
  const closeCart = document.getElementById('closeCart');
  const checkoutBtn = document.getElementById('checkoutBtn');
  const loginBtn = document.getElementById('loginBtn');
  const loginModal = document.getElementById('loginModal');
  const closeLogin = document.getElementById('closeLogin');
  const loginForm = document.getElementById('loginForm');

  themeToggle.addEventListener('click', toggleTheme);

  cartBtn.addEventListener('click', () => {
    cartModal.classList.remove('hidden');
  });

  closeCart.addEventListener('click', () => {
    cartModal.classList.add('hidden');
  });

  cartModal.addEventListener('click', (e) => {
    if (e.target === cartModal) {
      cartModal.classList.add('hidden');
    }
  });

  checkoutBtn.addEventListener('click', () => {
    if (cart.length === 0) {
      alert('Adicione itens ao carrinho antes de finalizar o pedido!');
      return;
    }

    alert('Pedido realizado com sucesso! Em breve você receberá seu café.');
    cart = [];
    updateCart();
    cartModal.classList.add('hidden');
  });

  loginBtn.addEventListener('click', () => {
    loginModal.classList.remove('hidden');
  });

  closeLogin.addEventListener('click', () => {
    loginModal.classList.add('hidden');
  });

  loginModal.addEventListener('click', (e) => {
    if (e.target === loginModal) {
      loginModal.classList.add('hidden');
    }
  });

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('emailInput').value;
    const password = document.getElementById('passwordInput').value;

    if (email && password) {
      alert('Login realizado com sucesso! Bem-vindo ao Café Delivery.');
      loginModal.classList.add('hidden');
      loginForm.reset();
    }
  });

  document.querySelectorAll('.add-to-cart').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const button = e.currentTarget;
      const id = button.getAttribute('data-id');
      const name = button.getAttribute('data-name');
      const price = parseFloat(button.getAttribute('data-price'));

      cart.push({ id, name, price });
      updateCart();

      button.innerHTML = '<i class="fas fa-check"></i> Adicionado';
      button.classList.add('bg-green-600', 'hover:bg-green-700');
      button.classList.remove('bg-amber-600', 'hover:bg-amber-700');

      setTimeout(() => {
        button.innerHTML = 'Adicionar';
        button.classList.remove('bg-green-600', 'hover:bg-green-700');
        button.classList.add('bg-amber-600', 'hover:bg-amber-700');
      }, 1000);

      cartModal.classList.remove('hidden');
    });
  });

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    });
  });

  document.querySelectorAll('img').forEach(img => {
    img.addEventListener('load', function() {
      this.style.background = 'none';
    });

    img.addEventListener('error', function() {
      this.style.background = 'linear-gradient(135deg, #F3F4F6 0%, #E5E7EB 100%)';
      this.alt = 'Imagem não carregada: ' + this.alt;
    });
  });
});