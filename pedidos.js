import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.0/+esm';

const SUPABASE_URL = (window.CAFE_CONFIG && window.CAFE_CONFIG.supabaseUrl) || localStorage.getItem('SUPABASE_URL') || 'YOUR_SUPABASE_URL';
const SUPABASE_KEY = (window.CAFE_CONFIG && window.CAFE_CONFIG.supabaseAnonKey) || localStorage.getItem('SUPABASE_KEY') || 'YOUR_SUPABASE_KEY';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

let isDarkMode = localStorage.getItem('darkMode') === 'true';
let allOrders = [];
let currentOrderId = null;
let productCounter = 0;

document.addEventListener('DOMContentLoaded', async () => {
  applyTheme();
  setupEventListeners();
  await loadOrders();
});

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
  document.getElementById('themeToggle').addEventListener('click', () => {
    isDarkMode = !isDarkMode;
    localStorage.setItem('darkMode', isDarkMode);
    applyTheme();
  });

  document.getElementById('filterBtn').addEventListener('click', filterOrders);
  document.getElementById('statusFilter').addEventListener('change', filterOrders);
  document.getElementById('filterDate').addEventListener('change', filterOrders);
  document.getElementById('toggleViewBtn').addEventListener('click', toggleView);
  document.getElementById('newOrderForm').addEventListener('submit', handleNewOrder);
  document.getElementById('addProductBtn').addEventListener('click', addProductField);
  document.getElementById('updateStatusBtn').addEventListener('click', updateOrderStatus);
  document.getElementById('sendWhatsappBtn').addEventListener('click', sendWhatsapp);
  document.getElementById('deleteOrderBtn').addEventListener('click', deleteOrder);
}

async function loadOrders() {
  try {
    const { data: orders } = await supabase
      .from('orders')
      .select(`
        id,
        customer_name,
        customer_phone,
        customer_address,
        total_amount,
        status,
        payment_method,
        notes,
        created_at
      `)
      .order('created_at', { ascending: false });

    allOrders = orders || [];
    renderOrders(allOrders);
    updateStats();
  } catch (error) {
    console.error('Erro ao carregar pedidos:', error);
  }
}

function renderOrders(orders) {
  const container = document.getElementById('ordersContainer');
  const tbody = document.getElementById('ordersTableBody');

  container.innerHTML = '';
  tbody.innerHTML = '';

  orders.forEach(order => {
    const statusColors = {
      'novo': 'yellow',
      'preparando': 'blue',
      'entrega': 'purple',
      'entregue': 'green',
      'cancelado': 'red'
    };

    const statusColor = statusColors[order.status] || 'gray';
    const statusIcons = {
      'novo': 'fa-clock',
      'preparando': 'fa-hourglass-start',
      'entrega': 'fa-truck',
      'entregue': 'fa-check-circle',
      'cancelado': 'fa-times-circle'
    };

    // Card view
    const card = document.createElement('div');
    card.className = 'bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow p-6 cursor-pointer';
    card.onclick = () => openOrderDetails(order.id);

    card.innerHTML = `
      <div class="flex justify-between items-start mb-4">
        <div>
          <h3 class="font-bold text-gray-800 text-lg">${order.customer_name}</h3>
          <p class="text-sm text-gray-600">ID: ${order.id.substring(0, 8)}</p>
        </div>
        <span class="bg-${statusColor}-100 text-${statusColor}-900 px-3 py-1 rounded-full text-xs font-semibold flex items-center">
          <i class="fas ${statusIcons[order.status]} mr-1"></i>${order.status}
        </span>
      </div>

      <div class="space-y-2 mb-4">
        <p class="text-sm text-gray-600"><strong>Telefone:</strong> ${order.customer_phone}</p>
        <p class="text-sm text-gray-600"><strong>Endereço:</strong> ${order.customer_address || '-'}</p>
        <p class="text-sm text-gray-600"><strong>Pagamento:</strong> ${order.payment_method}</p>
      </div>

      <div class="flex justify-between items-center pt-4 border-t">
        <span class="text-lg font-bold text-green-600">${formatCurrency(order.total_amount)}</span>
        <span class="text-xs text-gray-500">${formatTime(order.created_at)}</span>
      </div>
    `;

    container.appendChild(card);

    // Table view
    const row = document.createElement('tr');
    row.innerHTML = `
      <td class="px-6 py-4 text-sm text-gray-800">${order.id.substring(0, 8)}</td>
      <td class="px-6 py-4 text-sm text-gray-800">${order.customer_name}</td>
      <td class="px-6 py-4 text-sm font-semibold text-green-600">${formatCurrency(order.total_amount)}</td>
      <td class="px-6 py-4 text-sm">
        <span class="bg-${statusColor}-100 text-${statusColor}-900 px-3 py-1 rounded-full text-xs font-semibold">
          ${order.status}
        </span>
      </td>
      <td class="px-6 py-4 text-sm text-gray-800">${order.payment_method}</td>
      <td class="px-6 py-4 text-sm text-gray-600">${formatTime(order.created_at)}</td>
      <td class="px-6 py-4 text-sm space-x-2">
        <button class="text-blue-600 hover:text-blue-700" onclick="openOrderDetails('${order.id}')">
          <i class="fas fa-eye"></i>
        </button>
        <button class="text-red-600 hover:text-red-700" onclick="deleteOrder('${order.id}')">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

function updateStats() {
  const today = new Date().toISOString().split('T')[0];
  const todayOrders = allOrders.filter(o => o.created_at.startsWith(today));

  document.getElementById('totalOrders').textContent = todayOrders.length;
  document.getElementById('ordersInProgress').textContent = todayOrders.filter(o =>
    ['novo', 'preparando', 'entrega'].includes(o.status)
  ).length;
  document.getElementById('deliveredOrders').textContent = todayOrders.filter(o => o.status === 'entregue').length;
}

function filterOrders() {
  const status = document.getElementById('statusFilter').value;
  const date = document.getElementById('filterDate').value;

  let filtered = allOrders;

  if (status) {
    filtered = filtered.filter(o => o.status === status);
  }

  if (date) {
    filtered = filtered.filter(o => o.created_at.startsWith(date));
  }

  renderOrders(filtered);
}

function toggleView() {
  const cardsView = document.getElementById('ordersContainer').parentElement;
  const tableView = document.getElementById('tableView');
  const btn = document.getElementById('toggleViewBtn');

  if (tableView.classList.contains('hidden')) {
    tableView.classList.remove('hidden');
    cardsView.classList.add('hidden');
    btn.innerHTML = '<i class="fas fa-th mr-2"></i>Visualização em Cards';
  } else {
    tableView.classList.add('hidden');
    cardsView.classList.remove('hidden');
    btn.innerHTML = '<i class="fas fa-bars mr-2"></i>Visualização em Tabela';
  }
}

function openNewOrderModal() {
  document.getElementById('newOrderModal').classList.remove('hidden');
  productCounter = 0;
  addProductField();
}

function closeNewOrderModal() {
  document.getElementById('newOrderModal').classList.add('hidden');
  document.getElementById('newOrderForm').reset();
  document.getElementById('productsContainer').innerHTML = '';
}

function addProductField() {
  const container = document.getElementById('productsContainer');

  const productDiv = document.createElement('div');
  productDiv.className = 'flex gap-2 items-end';
  productDiv.innerHTML = `
    <input type="text" placeholder="Produto" class="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500">
    <input type="number" placeholder="Qtd" min="1" value="1" class="w-20 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500">
    <input type="number" placeholder="Preço" step="0.01" class="w-24 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500">
    <button type="button" class="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg transition-colors" onclick="this.parentElement.remove(); calculateTotal()">
      <i class="fas fa-trash"></i>
    </button>
  `;

  // Add event listeners for price calculation
  productDiv.querySelectorAll('input').forEach(input => {
    input.addEventListener('change', calculateTotal);
    input.addEventListener('input', calculateTotal);
  });

  container.appendChild(productDiv);
}

function calculateTotal() {
  let total = 0;

  document.querySelectorAll('#productsContainer > div').forEach(productDiv => {
    const inputs = productDiv.querySelectorAll('input');
    const qty = parseFloat(inputs[1].value) || 0;
    const price = parseFloat(inputs[2].value) || 0;
    total += qty * price;
  });

  document.getElementById('totalAmount').value = total.toFixed(2);
}

async function handleNewOrder(e) {
  e.preventDefault();

  const customerName = document.getElementById('customerName').value;
  const customerPhone = document.getElementById('customerPhone').value;
  const customerAddress = document.getElementById('customerAddress').value;
  const paymentMethod = document.getElementById('paymentMethod').value;
  const totalAmount = parseFloat(document.getElementById('totalAmount').value);
  const notes = document.getElementById('orderNotes').value;

  if (!customerName || !customerPhone || !paymentMethod || totalAmount <= 0) {
    alert('Preencha todos os campos obrigatórios');
    return;
  }

  try {
    const { data: order, error } = await supabase
      .from('orders')
      .insert([{
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_address: customerAddress,
        payment_method: paymentMethod,
        total_amount: totalAmount,
        notes: notes,
        status: 'novo'
      }])
      .select()
      .single();

    if (error) throw error;

    // Send WhatsApp notification
    if (order) {
      await sendWhatsappNotification(order);
    }

    alert('Pedido criado com sucesso!');
    closeNewOrderModal();
    await loadOrders();
  } catch (error) {
    console.error('Erro ao criar pedido:', error);
    alert('Erro ao criar pedido');
  }
}

async function openOrderDetails(orderId) {
  currentOrderId = orderId;

  try {
    const { data: order } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (!order) return;

    const detailsDiv = document.getElementById('orderDetails');
    const statusSelect = document.getElementById('statusSelect');

    detailsDiv.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p class="text-sm text-gray-600">ID do Pedido</p>
          <p class="font-bold text-gray-800">${order.id}</p>
        </div>
        <div>
          <p class="text-sm text-gray-600">Cliente</p>
          <p class="font-bold text-gray-800">${order.customer_name}</p>
        </div>
        <div>
          <p class="text-sm text-gray-600">Telefone</p>
          <p class="font-bold text-gray-800">${order.customer_phone}</p>
        </div>
        <div>
          <p class="text-sm text-gray-600">Endereço</p>
          <p class="font-bold text-gray-800">${order.customer_address || '-'}</p>
        </div>
        <div>
          <p class="text-sm text-gray-600">Valor Total</p>
          <p class="font-bold text-green-600 text-lg">${formatCurrency(order.total_amount)}</p>
        </div>
        <div>
          <p class="text-sm text-gray-600">Método de Pagamento</p>
          <p class="font-bold text-gray-800">${order.payment_method}</p>
        </div>
      </div>
      ${order.notes ? `<div><p class="text-sm text-gray-600">Observações</p><p class="text-gray-800">${order.notes}</p></div>` : ''}
    `;

    statusSelect.value = order.status;
    document.getElementById('orderDetailsModal').classList.remove('hidden');
  } catch (error) {
    console.error('Erro ao abrir detalhes:', error);
  }
}

function closeOrderDetailsModal() {
  document.getElementById('orderDetailsModal').classList.add('hidden');
  currentOrderId = null;
}

async function updateOrderStatus() {
  if (!currentOrderId) return;

  const newStatus = document.getElementById('statusSelect').value;

  try {
    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', currentOrderId);

    if (error) throw error;

    alert('Status atualizado com sucesso!');
    closeOrderDetailsModal();
    await loadOrders();
  } catch (error) {
    console.error('Erro ao atualizar status:', error);
    alert('Erro ao atualizar status');
  }
}

async function sendWhatsappNotification(order) {
  try {
    const apiUrl = `${SUPABASE_URL}/functions/v1/send-order-whatsapp`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('SUPABASE_KEY')}`
      },
      body: JSON.stringify({
        orderId: order.id,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        items: [],
        totalAmount: order.total_amount,
        paymentMethod: order.payment_method
      })
    });

    const result = await response.json();
    console.log('WhatsApp enviado:', result);
  } catch (error) {
    console.error('Erro ao enviar WhatsApp:', error);
  }
}

async function sendWhatsapp() {
  if (!currentOrderId) return;

  const order = allOrders.find(o => o.id === currentOrderId);
  if (order) {
    await sendWhatsappNotification(order);
    alert('Mensagem enviada para WhatsApp!');
  }
}

async function deleteOrder(orderId) {
  if (!confirm('Tem certeza que deseja deletar este pedido?')) return;

  try {
    const { error } = await supabase
      .from('orders')
      .delete()
      .eq('id', orderId);

    if (error) throw error;

    alert('Pedido deletado com sucesso!');
    closeOrderDetailsModal();
    await loadOrders();
  } catch (error) {
    console.error('Erro ao deletar pedido:', error);
    alert('Erro ao deletar pedido');
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
}

function formatTime(dateString) {
  return new Date(dateString).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });
}
