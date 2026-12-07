import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.0/+esm';

const SUPABASE_URL = (window.CAFE_CONFIG && window.CAFE_CONFIG.supabaseUrl) || localStorage.getItem('SUPABASE_URL') || 'YOUR_SUPABASE_URL';
const SUPABASE_KEY = (window.CAFE_CONFIG && window.CAFE_CONFIG.supabaseAnonKey) || localStorage.getItem('SUPABASE_KEY') || 'YOUR_SUPABASE_KEY';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

let isDarkMode = localStorage.getItem('darkMode') === 'true';
let allStockItems = [];
let currentStockId = null;

document.addEventListener('DOMContentLoaded', async () => {
  applyTheme();
  setupEventListeners();
  await loadStockData();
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

  document.getElementById('newStockForm').addEventListener('submit', handleNewStock);
  document.getElementById('updateStockForm').addEventListener('submit', handleUpdateStock);
}

async function loadStockData() {
  try {
    const { data: stockItems } = await supabase
      .from('stock_items')
      .select('*')
      .order('name');

    allStockItems = stockItems || [];
    renderStockTable();
    loadAlerts();
    await loadStockHistory();
  } catch (error) {
    console.error('Erro ao carregar estoque:', error);
  }
}

function renderStockTable() {
  const tbody = document.getElementById('stockTableBody');
  tbody.innerHTML = '';

  allStockItems.forEach(item => {
    const isLow = item.quantity <= item.min_quantity;
    const statusColor = isLow ? 'red' : 'green';
    const statusText = isLow ? 'Baixo' : 'Normal';
    const totalValue = (item.quantity * item.cost_per_unit).toFixed(2);

    const row = document.createElement('tr');
    row.innerHTML = `
      <td class="px-6 py-4 text-sm font-semibold text-gray-800">${item.name}</td>
      <td class="px-6 py-4 text-sm text-gray-800">${parseFloat(item.quantity).toFixed(2)}</td>
      <td class="px-6 py-4 text-sm text-gray-800">${item.unit}</td>
      <td class="px-6 py-4 text-sm text-gray-800">${parseFloat(item.min_quantity).toFixed(2)}</td>
      <td class="px-6 py-4 text-sm text-gray-800">R$ ${parseFloat(item.cost_per_unit).toFixed(2)}</td>
      <td class="px-6 py-4 text-sm text-gray-600">${item.supplier || '-'}</td>
      <td class="px-6 py-4 text-sm">
        <span class="bg-${statusColor}-100 text-${statusColor}-900 px-3 py-1 rounded-full text-xs font-semibold">
          ${statusText}
        </span>
      </td>
      <td class="px-6 py-4 text-sm space-x-2">
        <button class="text-blue-600 hover:text-blue-700" onclick="openUpdateStockModal('${item.id}', '${item.name}', '${item.quantity}')">
          <i class="fas fa-plus"></i>
        </button>
        <button class="text-orange-600 hover:text-orange-700" onclick="editStockItem('${item.id}')">
          <i class="fas fa-edit"></i>
        </button>
        <button class="text-red-600 hover:text-red-700" onclick="deleteStockItem('${item.id}')">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

function loadAlerts() {
  const container = document.getElementById('alertsContainer');
  container.innerHTML = '';

  const lowStockItems = allStockItems.filter(item => item.quantity <= item.min_quantity);

  if (lowStockItems.length === 0) {
    const noAlerts = document.createElement('div');
    noAlerts.className = 'bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg flex items-center';
    noAlerts.innerHTML = `
      <i class="fas fa-check-circle mr-3"></i>
      <span>Nenhum item com estoque baixo</span>
    `;
    container.appendChild(noAlerts);
    return;
  }

  lowStockItems.forEach(item => {
    const alert = document.createElement('div');
    alert.className = 'bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg flex items-center justify-between';
    alert.innerHTML = `
      <div>
        <i class="fas fa-exclamation-triangle mr-2"></i>
        <strong>${item.name}</strong> - Apenas ${parseFloat(item.quantity).toFixed(2)} ${item.unit} (mínimo: ${parseFloat(item.min_quantity).toFixed(2)})
      </div>
      <button class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition-colors"
              onclick="openUpdateStockModal('${item.id}', '${item.name}', '${item.quantity}')">
        Repor Estoque
      </button>
    `;
    container.appendChild(alert);
  });
}

async function loadStockHistory() {
  try {
    const { data: history } = await supabase
      .from('stock_history')
      .select(`
        id,
        stock_item_id,
        quantity_change,
        reason,
        created_at,
        stock_items(name)
      `)
      .order('created_at', { ascending: false })
      .limit(50);

    const tbody = document.getElementById('historyTableBody');
    tbody.innerHTML = '';

    if (history) {
      history.forEach(entry => {
        const row = document.createElement('tr');
        const isPositive = entry.quantity_change > 0;
        const signal = isPositive ? '+' : '';
        const color = isPositive ? 'green' : 'orange';

        row.innerHTML = `
          <td class="px-6 py-4 text-sm text-gray-800">${formatDate(entry.created_at)}</td>
          <td class="px-6 py-4 text-sm text-gray-800">${entry.stock_items?.name || '-'}</td>
          <td class="px-6 py-4 text-sm font-semibold text-${color}-600">${signal} ${parseFloat(entry.quantity_change).toFixed(2)}</td>
          <td class="px-6 py-4 text-sm text-gray-600">${entry.reason || '-'}</td>
        `;
        tbody.appendChild(row);
      });
    }
  } catch (error) {
    console.error('Erro ao carregar histórico:', error);
  }
}

function openNewStockModal() {
  document.getElementById('newStockModal').classList.remove('hidden');
}

function closeNewStockModal() {
  document.getElementById('newStockModal').classList.add('hidden');
  document.getElementById('newStockForm').reset();
}

async function handleNewStock(e) {
  e.preventDefault();

  const name = document.getElementById('stockName').value;
  const unit = document.getElementById('stockUnit').value;
  const quantity = parseFloat(document.getElementById('stockQuantity').value);
  const minQuantity = parseFloat(document.getElementById('stockMinimum').value);
  const costPerUnit = parseFloat(document.getElementById('stockCost').value);
  const supplier = document.getElementById('stockSupplier').value;

  if (!name || !unit || !quantity || !minQuantity || !costPerUnit) {
    alert('Preencha todos os campos obrigatórios');
    return;
  }

  try {
    const { error } = await supabase
      .from('stock_items')
      .insert([{
        name,
        unit,
        quantity,
        min_quantity: minQuantity,
        cost_per_unit: costPerUnit,
        supplier: supplier || null
      }]);

    if (error) throw error;

    alert('Item de estoque criado com sucesso!');
    closeNewStockModal();
    await loadStockData();
  } catch (error) {
    console.error('Erro ao criar item:', error);
    alert('Erro ao criar item');
  }
}

function openUpdateStockModal(stockId, name, quantity) {
  currentStockId = stockId;
  const info = document.getElementById('updateStockInfo');
  info.innerHTML = `
    <p class="font-semibold text-gray-800">${name}</p>
    <p class="text-sm text-gray-600">Quantidade Atual: ${parseFloat(quantity).toFixed(2)}</p>
  `;
  document.getElementById('updateStockModal').classList.remove('hidden');
}

function closeUpdateStockModal() {
  document.getElementById('updateStockModal').classList.add('hidden');
  document.getElementById('updateStockForm').reset();
  currentStockId = null;
}

async function handleUpdateStock(e) {
  e.preventDefault();

  if (!currentStockId) return;

  const movementType = document.getElementById('movementType').value;
  const quantity = parseFloat(document.getElementById('movementQuantity').value);
  const reason = document.getElementById('movementReason').value;

  if (!movementType || !quantity) {
    alert('Preencha todos os campos obrigatórios');
    return;
  }

  try {
    const quantityChange = movementType === 'entrada' ? quantity : -quantity;

    // Insert history
    const { error: historyError } = await supabase
      .from('stock_history')
      .insert([{
        stock_item_id: currentStockId,
        quantity_change: quantityChange,
        reason: reason || (movementType === 'entrada' ? 'Compra' : 'Uso')
      }]);

    if (historyError) throw historyError;

    // Update stock
    const currentItem = allStockItems.find(item => item.id === currentStockId);
    const newQuantity = currentItem.quantity + quantityChange;

    const { error: updateError } = await supabase
      .from('stock_items')
      .update({ quantity: newQuantity })
      .eq('id', currentStockId);

    if (updateError) throw updateError;

    alert('Estoque atualizado com sucesso!');
    closeUpdateStockModal();
    await loadStockData();
  } catch (error) {
    console.error('Erro ao atualizar estoque:', error);
    alert('Erro ao atualizar estoque');
  }
}

function editStockItem(id) {
  alert(`Editar item ${id} - Implementar funcionalidade`);
}

async function deleteStockItem(id) {
  if (!confirm('Tem certeza que deseja deletar este item de estoque?')) return;

  try {
    const { error } = await supabase
      .from('stock_items')
      .delete()
      .eq('id', id);

    if (error) throw error;

    alert('Item deletado com sucesso!');
    await loadStockData();
  } catch (error) {
    console.error('Erro ao deletar item:', error);
    alert('Erro ao deletar item');
  }
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleString('pt-BR');
}
