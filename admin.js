import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.0/+esm';

const SUPABASE_URL = (window.CAFE_CONFIG && window.CAFE_CONFIG.supabaseUrl) || localStorage.getItem('SUPABASE_URL') || 'YOUR_SUPABASE_URL';
const SUPABASE_KEY = (window.CAFE_CONFIG && window.CAFE_CONFIG.supabaseAnonKey) || localStorage.getItem('SUPABASE_KEY') || 'YOUR_SUPABASE_KEY';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

let isDarkMode = localStorage.getItem('darkMode') === 'true';
let charts = {};

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  applyTheme();
  setupEventListeners();
  await loadDashboardData();
});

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

function setupEventListeners() {
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
  document.getElementById('logoutBtn').addEventListener('click', logout);
  document.getElementById('mobileMenuBtn').addEventListener('click', toggleMobileMenu);

  // Menu items
  document.querySelectorAll('.menu-item').forEach(item => {
    item.addEventListener('click', (e) => {
      const page = e.currentTarget.dataset.page;
      navigateTo(page);
    });
  });

  // Transaction form
  document.getElementById('transactionForm').addEventListener('submit', handleNewTransaction);
}

function navigateTo(page) {
  // Hide all pages
  document.querySelectorAll('.page-content').forEach(p => p.classList.add('hidden'));

  // Show selected page
  const pageEl = document.getElementById(`${page}Page`);
  if (pageEl) {
    pageEl.classList.remove('hidden');

    // Load page data
    if (page === 'dashboard') loadDashboardData();
    else if (page === 'orders') loadOrders();
    else if (page === 'financial') loadFinancial();
    else if (page === 'stock') loadStock();
    else if (page === 'products') loadProducts();
    else if (page === 'users') loadUsers();
  }

  // Update sidebar
  document.querySelectorAll('.menu-item').forEach(item => {
    item.classList.remove('bg-amber-100', 'text-amber-900');
    item.classList.add('text-gray-700', 'hover:bg-gray-100');
  });

  const activeItem = document.querySelector(`[data-page="${page}"]`);
  if (activeItem) {
    activeItem.classList.remove('text-gray-700', 'hover:bg-gray-100');
    activeItem.classList.add('bg-amber-100', 'text-amber-900');
  }

  // Close mobile menu
  document.getElementById('sidebar').classList.add('hidden');
}

function toggleMobileMenu() {
  document.getElementById('sidebar').classList.toggle('hidden');
}

async function loadDashboardData() {
  try {
    // Get today's summary
    const today = new Date().toISOString().split('T')[0];

    const { data: dailySummary } = await supabase
      .from('daily_summary')
      .select('*')
      .eq('summary_date', today)
      .maybeSingle();

    if (dailySummary) {
      document.getElementById('totalVendas').textContent = formatCurrency(dailySummary.total_sales || 0);
      document.getElementById('lucroHoje').textContent = formatCurrency(dailySummary.net_profit || 0);
      document.getElementById('qtdPedidos').textContent = dailySummary.total_orders || 0;
      document.getElementById('ticketMedio').textContent = formatCurrency(dailySummary.average_ticket || 0);
    }

    // Load charts
    await loadCharts();
  } catch (error) {
    console.error('Erro ao carregar dashboard:', error);
  }
}

async function loadCharts() {
  try {
    // Sales by hour chart
    const ctx = document.getElementById('salesChart');
    if (ctx && !charts.sales) {
      charts.sales = new Chart(ctx, {
        type: 'line',
        data: {
          labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
          datasets: [{
            label: 'Vendas (R$)',
            data: [100, 150, 200, 300, 250, 180],
            borderColor: '#cc802f',
            backgroundColor: 'rgba(204, 128, 47, 0.1)',
            borderWidth: 2,
            tension: 0.4,
            fill: true,
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { display: false }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: (value) => 'R$ ' + value.toFixed(0)
              }
            }
          }
        }
      });
    }

    // Top products chart
    const ctx2 = document.getElementById('topProductsChart');
    if (ctx2 && !charts.products) {
      charts.products = new Chart(ctx2, {
        type: 'doughnut',
        data: {
          labels: ['Cappuccino', 'Café Preto', 'Latte', 'Espresso', 'Mocha'],
          datasets: [{
            data: [25, 20, 18, 15, 12],
            backgroundColor: [
              '#cc802f',
              '#8b4513',
              '#d4a574',
              '#5d3a1a',
              '#f4e4c1'
            ]
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: 'bottom' }
          }
        }
      });
    }

    // Weekly profit chart
    const ctx3 = document.getElementById('weeklyProfitChart');
    if (ctx3 && !charts.profit) {
      charts.profit = new Chart(ctx3, {
        type: 'bar',
        data: {
          labels: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom'],
          datasets: [{
            label: 'Lucro',
            data: [320, 410, 350, 430, 380, 450, 320],
            backgroundColor: '#cc802f',
            borderRadius: 8,
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { display: false }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: (value) => 'R$ ' + value.toFixed(0)
              }
            }
          }
        }
      });
    }

    // Payment methods chart
    const ctx4 = document.getElementById('paymentMethodsChart');
    if (ctx4 && !charts.payment) {
      charts.payment = new Chart(ctx4, {
        type: 'pie',
        data: {
          labels: ['PIX', 'Cartão', 'Dinheiro'],
          datasets: [{
            data: [45, 35, 20],
            backgroundColor: ['#3b82f6', '#10b981', '#f59e0b']
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: 'bottom' }
          }
        }
      });
    }
  } catch (error) {
    console.error('Erro ao carregar gráficos:', error);
  }
}

async function loadOrders() {
  try {
    const { data: orders } = await supabase
      .from('orders')
      .select(`
        id,
        customer_name,
        total_amount,
        status,
        payment_method,
        created_at
      `)
      .order('created_at', { ascending: false })
      .limit(50);

    const tbody = document.getElementById('ordersTableBody');
    tbody.innerHTML = '';

    if (orders) {
      orders.forEach(order => {
        const row = document.createElement('tr');
        const statusColor = getStatusColor(order.status);

        row.innerHTML = `
          <td class="px-6 py-4 text-sm text-gray-800">${order.id.substring(0, 8)}</td>
          <td class="px-6 py-4 text-sm text-gray-800">${order.customer_name}</td>
          <td class="px-6 py-4 text-sm font-semibold text-gray-800">${formatCurrency(order.total_amount)}</td>
          <td class="px-6 py-4 text-sm">
            <span class="bg-${statusColor}-100 text-${statusColor}-900 px-3 py-1 rounded-full text-xs font-semibold">
              ${order.status}
            </span>
          </td>
          <td class="px-6 py-4 text-sm text-gray-800">${order.payment_method}</td>
          <td class="px-6 py-4 text-sm text-gray-600">${formatDate(order.created_at)}</td>
          <td class="px-6 py-4 text-sm space-x-2">
            <button class="text-blue-600 hover:text-blue-700" onclick="editOrder('${order.id}')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="text-red-600 hover:text-red-700" onclick="deleteOrder('${order.id}')">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        `;
        tbody.appendChild(row);
      });
    }
  } catch (error) {
    console.error('Erro ao carregar pedidos:', error);
  }
}

async function loadFinancial() {
  try {
    const { data: transactions } = await supabase
      .from('financial_transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    // Calculate totals
    const totalEntradas = transactions
      ?.filter(t => t.type === 'entrada')
      .reduce((sum, t) => sum + (t.amount || 0), 0) || 0;

    const totalSaidas = transactions
      ?.filter(t => t.type === 'saida')
      .reduce((sum, t) => sum + (t.amount || 0), 0) || 0;

    document.getElementById('saldoAtual').textContent = formatCurrency(totalEntradas - totalSaidas);
    document.getElementById('totalEntradas').textContent = formatCurrency(totalEntradas);
    document.getElementById('totalSaidas').textContent = formatCurrency(totalSaidas);

    // Load transactions table
    const tbody = document.getElementById('transactionsTableBody');
    tbody.innerHTML = '';

    if (transactions) {
      transactions.forEach(trans => {
        const row = document.createElement('tr');
        const color = trans.type === 'entrada' ? 'green' : 'red';
        const signal = trans.type === 'entrada' ? '+' : '-';

        row.innerHTML = `
          <td class="px-6 py-4 text-sm text-gray-800">${formatDate(trans.created_at)}</td>
          <td class="px-6 py-4 text-sm">
            <span class="bg-${color}-100 text-${color}-900 px-3 py-1 rounded-full text-xs font-semibold">
              ${trans.type}
            </span>
          </td>
          <td class="px-6 py-4 text-sm text-gray-800">${trans.category}</td>
          <td class="px-6 py-4 text-sm font-semibold text-${color}-600">${signal} ${formatCurrency(trans.amount)}</td>
          <td class="px-6 py-4 text-sm text-gray-600">${trans.description || '-'}</td>
          <td class="px-6 py-4 text-sm">
            <button class="text-red-600 hover:text-red-700" onclick="deleteTransaction('${trans.id}')">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        `;
        tbody.appendChild(row);
      });
    }
  } catch (error) {
    console.error('Erro ao carregar financeiro:', error);
  }
}

async function loadStock() {
  try {
    const { data: stockItems } = await supabase
      .from('stock_items')
      .select('*')
      .order('name');

    // Load alerts
    const alerts = document.getElementById('stockAlerts');
    alerts.innerHTML = '';

    const lowStock = stockItems?.filter(item => item.quantity <= item.min_quantity) || [];

    if (lowStock.length > 0) {
      lowStock.forEach(item => {
        const alert = document.createElement('div');
        alert.className = 'bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg flex items-center justify-between';
        alert.innerHTML = `
          <div>
            <i class="fas fa-exclamation-triangle mr-2"></i>
            <strong>${item.name}</strong> está acabando - Apenas ${item.quantity} ${item.unit}
          </div>
          <button class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition-colors"
                  onclick="openRestockModal('${item.id}')">
            Repor
          </button>
        `;
        alerts.appendChild(alert);
      });
    }

    // Load table
    const tbody = document.getElementById('stockTableBody');
    tbody.innerHTML = '';

    if (stockItems) {
      stockItems.forEach(item => {
        const row = document.createElement('tr');
        const isLow = item.quantity <= item.min_quantity;
        const statusColor = isLow ? 'red' : 'green';
        const statusText = isLow ? 'Baixo' : 'Normal';

        row.innerHTML = `
          <td class="px-6 py-4 text-sm text-gray-800">${item.name}</td>
          <td class="px-6 py-4 text-sm font-semibold text-gray-800">${item.quantity}</td>
          <td class="px-6 py-4 text-sm text-gray-600">${item.unit}</td>
          <td class="px-6 py-4 text-sm text-gray-600">${item.min_quantity}</td>
          <td class="px-6 py-4 text-sm">
            <span class="bg-${statusColor}-100 text-${statusColor}-900 px-3 py-1 rounded-full text-xs font-semibold">
              ${statusText}
            </span>
          </td>
          <td class="px-6 py-4 text-sm space-x-2">
            <button class="text-blue-600 hover:text-blue-700" onclick="openAddStockModal('${item.id}')">
              <i class="fas fa-plus"></i>
            </button>
            <button class="text-red-600 hover:text-red-700" onclick="deleteStockItem('${item.id}')">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        `;
        tbody.appendChild(row);
      });
    }
  } catch (error) {
    console.error('Erro ao carregar estoque:', error);
  }
}

async function loadProducts() {
  try {
    const { data: products } = await supabase
      .from('products')
      .select('*')
      .order('name');

    const grid = document.getElementById('productsGrid');
    grid.innerHTML = '';

    if (products) {
      products.forEach(product => {
        const card = document.createElement('div');
        card.className = 'bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow';
        card.innerHTML = `
          <div class="bg-gradient-to-r from-amber-400 to-orange-500 h-40 flex items-center justify-center">
            <i class="fas fa-coffee text-6xl text-white opacity-50"></i>
          </div>
          <div class="p-4">
            <h3 class="font-bold text-gray-800 mb-2">${product.name}</h3>
            <p class="text-sm text-gray-600 mb-4">${product.description || 'Sem descrição'}</p>
            <div class="flex justify-between items-center mb-4">
              <div>
                <p class="text-xs text-gray-600">Preço</p>
                <p class="text-lg font-bold text-green-600">${formatCurrency(product.price)}</p>
              </div>
              <div>
                <p class="text-xs text-gray-600">Custo</p>
                <p class="text-lg font-bold text-red-600">${formatCurrency(product.cost)}</p>
              </div>
            </div>
            <div class="flex gap-2">
              <button class="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors text-sm"
                      onclick="editProduct('${product.id}')">
                <i class="fas fa-edit mr-1"></i>Editar
              </button>
              <button class="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors text-sm"
                      onclick="deleteProduct('${product.id}')">
                <i class="fas fa-trash mr-1"></i>Deletar
              </button>
            </div>
          </div>
        `;
        grid.appendChild(card);
      });
    }
  } catch (error) {
    console.error('Erro ao carregar produtos:', error);
  }
}

async function loadUsers() {
  try {
    const { data: users } = await supabase
      .from('user_roles')
      .select('user_id, role')
      .order('user_id');

    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';

    if (users) {
      users.forEach(user => {
        const row = document.createElement('tr');
        const roleColor = user.role === 'admin' ? 'purple' : user.role === 'funcionario' ? 'blue' : 'green';

        row.innerHTML = `
          <td class="px-6 py-4 text-sm text-gray-800">${user.user_id.substring(0, 8)}...</td>
          <td class="px-6 py-4 text-sm">
            <span class="bg-${roleColor}-100 text-${roleColor}-900 px-3 py-1 rounded-full text-xs font-semibold">
              ${user.role}
            </span>
          </td>
          <td class="px-6 py-4 text-sm">
            <span class="bg-green-100 text-green-900 px-3 py-1 rounded-full text-xs font-semibold">
              Ativo
            </span>
          </td>
          <td class="px-6 py-4 text-sm space-x-2">
            <button class="text-blue-600 hover:text-blue-700" onclick="editUserRole('${user.user_id}')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="text-red-600 hover:text-red-700" onclick="removeUser('${user.user_id}')">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        `;
        tbody.appendChild(row);
      });
    }
  } catch (error) {
    console.error('Erro ao carregar usuários:', error);
  }
}

async function handleNewTransaction(e) {
  e.preventDefault();

  const type = document.getElementById('transType').value;
  const category = document.getElementById('transCategory').value;
  const amount = parseFloat(document.getElementById('transAmount').value);
  const description = document.getElementById('transDescription').value;

  if (!type || !category || !amount) {
    alert('Preencha todos os campos');
    return;
  }

  try {
    const { error } = await supabase
      .from('financial_transactions')
      .insert([{
        type,
        category,
        amount,
        description
      }]);

    if (error) throw error;

    alert('Transação registrada com sucesso!');
    e.target.reset();
    await loadFinancial();
  } catch (error) {
    console.error('Erro ao registrar transação:', error);
    alert('Erro ao registrar transação');
  }
}

function openNewOrderModal() {
  alert('Abrir modal de novo pedido - Implementar modal HTML');
}

function openNewStockModal() {
  alert('Abrir modal de novo item de estoque - Implementar modal HTML');
}

function openNewProductModal() {
  alert('Abrir modal de novo produto - Implementar modal HTML');
}

function openNewUserModal() {
  alert('Abrir modal de novo usuário - Implementar modal HTML');
}

function openAddStockModal(id) {
  alert(`Adicionar estoque ao item ${id}`);
}

function openRestockModal(id) {
  alert(`Repor estoque do item ${id}`);
}

function editOrder(id) {
  alert(`Editar pedido ${id}`);
}

function deleteOrder(id) {
  if (confirm('Tem certeza?')) {
    alert(`Deletar pedido ${id}`);
  }
}

function deleteTransaction(id) {
  if (confirm('Tem certeza?')) {
    alert(`Deletar transação ${id}`);
  }
}

function deleteStockItem(id) {
  if (confirm('Tem certeza?')) {
    alert(`Deletar item de estoque ${id}`);
  }
}

function editProduct(id) {
  alert(`Editar produto ${id}`);
}

function deleteProduct(id) {
  if (confirm('Tem certeza?')) {
    alert(`Deletar produto ${id}`);
  }
}

function editUserRole(id) {
  alert(`Editar papel do usuário ${id}`);
}

function removeUser(id) {
  if (confirm('Tem certeza?')) {
    alert(`Remover usuário ${id}`);
  }
}

function getStatusColor(status) {
  const colors = {
    'novo': 'yellow',
    'preparando': 'blue',
    'entrega': 'purple',
    'entregue': 'green',
    'cancelado': 'red'
  };
  return colors[status] || 'gray';
}

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleString('pt-BR');
}

async function logout() {
  await supabase.auth.signOut();
  window.location.href = '/';
}
