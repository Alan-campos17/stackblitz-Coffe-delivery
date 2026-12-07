import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.0/+esm';

const SUPABASE_URL = (window.CAFE_CONFIG && window.CAFE_CONFIG.supabaseUrl) || localStorage.getItem('SUPABASE_URL') || 'YOUR_SUPABASE_URL';
const SUPABASE_KEY = (window.CAFE_CONFIG && window.CAFE_CONFIG.supabaseAnonKey) || localStorage.getItem('SUPABASE_KEY') || 'YOUR_SUPABASE_KEY';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

let isDarkMode = localStorage.getItem('darkMode') === 'true';
let charts = {};
let allTransactions = [];

document.addEventListener('DOMContentLoaded', async () => {
  applyTheme();
  setupEventListeners();
  await loadFinancialData();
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

  document.getElementById('filterBtn').addEventListener('click', filterTransactions);
  document.getElementById('periodFilter').addEventListener('change', handlePeriodChange);
  document.getElementById('newTransactionForm').addEventListener('submit', handleNewTransaction);
}

async function loadFinancialData() {
  try {
    const { data: transactions } = await supabase
      .from('financial_transactions')
      .select('*')
      .order('created_at', { ascending: false });

    allTransactions = transactions || [];

    // Calculate totals
    const today = new Date().toISOString().split('T')[0];
    const todayTrans = allTransactions.filter(t => t.created_at.startsWith(today));

    const totalEntradas = todayTrans
      .filter(t => t.type === 'entrada')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const totalSaidas = todayTrans
      .filter(t => t.type === 'saida')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const saldo = totalEntradas - totalSaidas;

    document.getElementById('totalEntradas').textContent = formatCurrency(totalEntradas);
    document.getElementById('totalSaidas').textContent = formatCurrency(totalSaidas);
    document.getElementById('saldoAtual').textContent = formatCurrency(saldo);
    document.getElementById('lucroLiquido').textContent = formatCurrency(saldo);

    // Load tables and charts
    loadTransactionsTable(allTransactions);
    loadCharts();
  } catch (error) {
    console.error('Erro ao carregar dados financeiros:', error);
  }
}

function loadTransactionsTable(transactions) {
  const tbody = document.getElementById('transactionsTableBody');
  tbody.innerHTML = '';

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
      <td class="px-6 py-4 text-sm space-x-2">
        <button class="text-red-600 hover:text-red-700" onclick="deleteTransaction('${trans.id}')">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

async function loadCharts() {
  // Cash flow by week
  const cashflowCtx = document.getElementById('cashflowChart');
  if (cashflowCtx && !charts.cashflow) {
    const weekData = getWeeklyData();
    charts.cashflow = new Chart(cashflowCtx, {
      type: 'bar',
      data: {
        labels: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom'],
        datasets: [
          {
            label: 'Entradas',
            data: weekData.entradas,
            backgroundColor: '#10b981',
            borderRadius: 8,
          },
          {
            label: 'Saídas',
            data: weekData.saidas,
            backgroundColor: '#ef4444',
            borderRadius: 8,
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'bottom' }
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

  // Expense categories
  const expenseCtx = document.getElementById('expenseCategoryChart');
  if (expenseCtx && !charts.expense) {
    const expenseData = getCategoryData('saida');
    charts.expense = new Chart(expenseCtx, {
      type: 'doughnut',
      data: {
        labels: Object.keys(expenseData),
        datasets: [{
          data: Object.values(expenseData),
          backgroundColor: [
            '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#10b981'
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

  // Income methods
  const incomeCtx = document.getElementById('incomeMethodChart');
  if (incomeCtx && !charts.income) {
    const incomeData = getCategoryData('entrada');
    charts.income = new Chart(incomeCtx, {
      type: 'pie',
      data: {
        labels: Object.keys(incomeData),
        datasets: [{
          data: Object.values(incomeData),
          backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6']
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
}

function getWeeklyData() {
  const data = {
    entradas: [0, 0, 0, 0, 0, 0, 0],
    saidas: [0, 0, 0, 0, 0, 0, 0]
  };

  const today = new Date();
  allTransactions.forEach(trans => {
    const transDate = new Date(trans.created_at);
    const dayDiff = (today.getTime() - transDate.getTime()) / (1000 * 60 * 60 * 24);

    if (dayDiff >= 0 && dayDiff < 7) {
      const dayIndex = Math.floor(dayDiff);
      if (trans.type === 'entrada') {
        data.entradas[6 - dayIndex] = (data.entradas[6 - dayIndex] || 0) + trans.amount;
      } else {
        data.saidas[6 - dayIndex] = (data.saidas[6 - dayIndex] || 0) + trans.amount;
      }
    }
  });

  return data;
}

function getCategoryData(type) {
  const data = {};

  allTransactions
    .filter(t => t.type === type)
    .forEach(trans => {
      data[trans.category] = (data[trans.category] || 0) + trans.amount;
    });

  return data;
}

function filterTransactions() {
  const startDate = document.getElementById('startDate').value;
  const endDate = document.getElementById('endDate').value;

  if (!startDate || !endDate) {
    alert('Selecione ambas as datas');
    return;
  }

  const filtered = allTransactions.filter(t => {
    const transDate = t.created_at.split('T')[0];
    return transDate >= startDate && transDate <= endDate;
  });

  loadTransactionsTable(filtered);
}

function handlePeriodChange(e) {
  const period = e.target.value;
  const today = new Date();

  if (period === 'today') {
    const dateStr = today.toISOString().split('T')[0];
    document.getElementById('startDate').value = dateStr;
    document.getElementById('endDate').value = dateStr;
  } else if (period === 'week') {
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    document.getElementById('startDate').value = start.toISOString().split('T')[0];
    document.getElementById('endDate').value = end.toISOString().split('T')[0];
  } else if (period === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    document.getElementById('startDate').value = start.toISOString().split('T')[0];
    document.getElementById('endDate').value = end.toISOString().split('T')[0];
  }
}

function openNewTransactionModal() {
  document.getElementById('newTransactionModal').classList.remove('hidden');
}

function closeNewTransactionModal() {
  document.getElementById('newTransactionModal').classList.add('hidden');
  document.getElementById('newTransactionForm').reset();
}

async function handleNewTransaction(e) {
  e.preventDefault();

  const type = document.getElementById('newTransType').value;
  const category = document.getElementById('newTransCategory').value;
  const amount = parseFloat(document.getElementById('newTransAmount').value);
  const description = document.getElementById('newTransDescription').value;

  if (!type || !category || !amount) {
    alert('Preencha todos os campos obrigatórios');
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
    closeNewTransactionModal();
    await loadFinancialData();
  } catch (error) {
    console.error('Erro ao registrar transação:', error);
    alert('Erro ao registrar transação');
  }
}

async function deleteTransaction(id) {
  if (!confirm('Tem certeza que deseja deletar esta transação?')) return;

  try {
    const { error } = await supabase
      .from('financial_transactions')
      .delete()
      .eq('id', id);

    if (error) throw error;

    alert('Transação deletada com sucesso!');
    await loadFinancialData();
  } catch (error) {
    console.error('Erro ao deletar transação:', error);
    alert('Erro ao deletar transação');
  }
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
