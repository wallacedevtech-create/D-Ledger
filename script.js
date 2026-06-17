/* ==========================================================================
   D'LEDGER ENGINE v3.0 — SISTEMA OPERACIONAL FINANCEIRO TOTALMENTE EDITÁVEL
   ========================================================================== */

'use strict';

// 1. DATABASE LOCAL STRUCTURE (INITIAL STATE)
const INITIAL_LEDGER_STATE = {
  transactions: [
    { id: 'tx_1', type: 'INFLOW', classification: 'Renda Fixa', desc: 'Salário Base Core', value: 5000.00, date: '2026-06-01' },
    { id: 'tx_2', type: 'OUTFLOW', classification: 'Despesas Fixas', desc: 'Aluguel Residencial', value: 1500.00, date: '2026-06-05' },
    { id: 'tx_3', type: 'OUTFLOW', classification: 'Despesas Variáveis', desc: 'Supermercado Mensal', value: 650.00, date: '2026-06-08' },
    { id: 'tx_4', type: 'OUTFLOW', classification: 'Parceladas', desc: 'Financiamento Computador', value: 300.00, date: '2026-06-10', installments: 8, currentInstallment: 1, interest: 1.2 }
  ],
  reservas: [
    { id: 'res_1', name: "Reserva de Emergência", balance: 3000.00, target: 18000.00, rent: "100% do CDI" },
    { id: 'res_2', name: "Viagem de Férias", balance: 1500.00, target: 10000.00, rent: "102% do CDI" },
    { id: 'res_3', name: "Reserva de Garantia", balance: 800.00, target: 5000.00, rent: "100% do CDI" }
  ],
  investments: [
    { id: 'inv_1', name: 'Tesouro Selic 2029', type: 'Renda Fixa', value: 4000.00, rent: 10.75 },
    { id: 'inv_2', name: 'FII HGLG11', type: 'Renda Variável', value: 2500.00, rent: 9.2 }
  ],
  assetsCustom: [
    { id: 'ast_1', name: 'Veículo / Moto', value: 18000.00 }
  ],
  goals: [
    { id: 'goal_1', name: 'Troca da Moto', target: 12000.00, balance: 3500.00, deadline: '2026-12-31' }
  ]
};

let ledgerState = JSON.parse(localStorage.getItem('dledger_state')) || INITIAL_LEDGER_STATE;

function saveState() {
  localStorage.setItem('dledger_state', JSON.stringify(ledgerState));
  renderAll();
}

// 2. LIFECYCLE & CHARTS SYSTEM
let chartFluxoInstance = null;
let chartReservasInstance = null;

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initFormsAndModals();
  initDiosaSimulation();
  initDynamicInjectors();
  renderAll();
});

function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const pages = document.querySelectorAll('.page');
  const menuToggle = document.getElementById('menuToggle');
  const sidebar = document.getElementById('sidebar');

  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const targetPage = item.getAttribute('data-page');

      navItems.forEach(i => i.classList.remove('active'));
      pages.forEach(p => p.classList.remove('active'));

      item.classList.add('active');
      document.getElementById(`page-${targetPage}`).classList.add('active');
      sidebar.classList.remove('mobile-open');
    });
  });

  menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('mobile-open');
  });
}

function initFormsAndModals() {
  const modal = document.getElementById('modalOverlay');
  const btnOpen = document.getElementById('btnOpenModal');
  const btnClose = document.getElementById('btnCloseModal');
  const btnCancel = document.getElementById('btnCancelModal');
  const formTx = document.getElementById('formTransaction');
  const txClassification = document.getElementById('txClassification');
  const boxParcelas = document.getElementById('boxParcelas');
  const formAporte = document.getElementById('formAporteReserva');
  const formCreateReserva = document.getElementById('formCreateReserva');
  const formInv = document.getElementById('formInvest');
  const formGoalForm = document.getElementById('formGoal');

  if (btnOpen) {
    btnOpen.addEventListener('click', () => {
      document.getElementById('txDate').value = new Date().toISOString().substring(0, 10);
      modal.style.display = 'flex';
    });
  }
  
  const closeModal = () => { if (modal) modal.style.display = 'none'; };
  if (btnClose) btnClose.addEventListener('click', closeModal);
  if (btnCancel) btnCancel.addEventListener('click', closeModal);

  if (txClassification && boxParcelas) {
    txClassification.addEventListener('change', () => {
      boxParcelas.style.display = txClassification.value === 'Parceladas' ? 'block' : 'none';
    });
  }

  // Criar Transação ou Dívida Estrutural
  if (formTx) {
    formTx.addEventListener('submit', (e) => {
      e.preventDefault();
      const isParcelada = txClassification.value === 'Parceladas';
      const val = parseFloat(document.getElementById('txValue').value);

      const newTx = {
        id: 'tx_' + Date.now(),
        type: document.getElementById('txType').value,
        classification: txClassification.value,
        desc: document.getElementById('txDesc').value,
        value: val,
        date: document.getElementById('txDate').value
      };

      if(isParcelada) {
        newTx.installments = parseInt(document.getElementById('txInstallments').value) || 12;
        newTx.currentInstallment = 1;
        newTx.interest = parseFloat(document.getElementById('txInterest').value) || 0;
        newTx.type = 'OUTFLOW'; 
      }

      ledgerState.transactions.unshift(newTx);
      showToast("Lançamento core efetuado!");
      closeModal();
      formTx.reset();
      if (boxParcelas) boxParcelas.style.display = 'none';
      saveState();
    });
  }

  // OUVINTE: Criar Nova Caixinha Customizada (Estilo Nubank)
  if (formCreateReserva) {
    formCreateReserva.addEventListener('submit', (e) => {
      e.preventDefault();
      const newRes = {
        id: 'res_' + Date.now(),
        name: document.getElementById('newReservaName').value,
        target: parseFloat(document.getElementById('newReservaTarget').value),
        balance: 0, 
        rent: document.getElementById('newReservaRent').value
      };
      
      if (!Array.isArray(ledgerState.reservas)) ledgerState.reservas = [];
      ledgerState.reservas.push(newRes);
      showToast(`Caixinha '${newRes.name}' criada com sucesso!`);
      formCreateReserva.reset();
      saveState();
    });
  }

  // OUVINTE: Guardar Dinheiro numa Caixinha Existente
  if (formAporte) {
    formAporte.addEventListener('submit', (e) => {
      e.preventDefault();
      const targetId = document.getElementById('aporteTarget').value;
      const value = parseFloat(document.getElementById('aporteValue').value);
      
      if (!Array.isArray(ledgerState.reservas)) ledgerState.reservas = [];
      const caixinha = ledgerState.reservas.find(r => r.id === targetId);
      
      if(caixinha) {
        caixinha.balance += value;
        showToast(`Aporte de ${formatCurrency(value)} na caixinha '${caixinha.name}' efetuado!`);
        formAporte.reset();
        saveState();
      }
    });
  }

  // Criar Ativo de Investimento
  if (formInv) {
    formInv.addEventListener('submit', (e) => {
      e.preventDefault();
      const newInv = {
        id: 'inv_' + Date.now(),
        name: document.getElementById('invName').value,
        type: document.getElementById('invType').value,
        value: parseFloat(document.getElementById('invValue').value),
        rent: parseFloat(document.getElementById('invRent').value)
      };
      if (!ledgerState.investments) ledgerState.investments = [];
      ledgerState.investments.push(newInv);
      showToast("Ativo alocado no D'Ledger Invest!");
      formInv.reset();
      saveState();
    });
  }

  // Criar Objetivos e Metas Estratégicas
  if (formGoalForm) {
    formGoalForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const newGoal = {
        id: 'goal_' + Date.now(),
        name: document.getElementById('goalName').value,
        target: parseFloat(document.getElementById('goalTarget').value),
        balance: 0, 
        deadline: document.getElementById('goalDate').value
      };
      if (!ledgerState.goals) ledgerState.goals = [];
      ledgerState.goals.push(newGoal);
      showToast("Objetivo estratégico configurado!");
      formGoalForm.reset();
      saveState();
    });
  }

  const btnClearData = document.getElementById('btnClearData');
  if (btnClearData) {
    btnClearData.addEventListener('click', () => {
      if(confirm("Deseja restaurar as configurações de fábrica apagando o LocalStorage?")) {
        localStorage.removeItem('dledger_state');
        ledgerState = INITIAL_LEDGER_STATE;
        saveState();
      }
    });
  }
}

// 4. INJETORES DINÂMICOS PARA PATRIMÓNIO FÍSICO
function initDynamicInjectors() {
  const assetsPage = document.getElementById('page-assets');
  if (assetsPage && !document.getElementById('formAddAsset')) {
    const assetFormBox = document.createElement('div');
    assetFormBox.className = 'recent-box';
    assetFormBox.style.marginTop = '24px';
    assetFormBox.innerHTML = `
      <h2>Cadastrar Novo Ativo Físico ou Bem Corporativo</h2>
      <form id="formAddAsset" style="display:grid; grid-template-columns: 2fr 1fr auto; gap:12px; margin-top:16px;">
        <input type="text" id="astName" placeholder="Ex: Equipamento iMac, Imóvel Comercial" class="form-control" required>
        <input type="number" id="astValue" placeholder="Valor Comercial R$" class="form-control" step="0.01" required>
        <button type="submit" class="btn-primary">Registrar Bem</button>
      </form>
    `;
    assetsPage.appendChild(assetFormBox);

    document.getElementById('formAddAsset').addEventListener('submit', (e) => {
      e.preventDefault();
      const newAsset = {
        id: 'ast_' + Date.now(),
        name: document.getElementById('astName').value,
        value: parseFloat(document.getElementById('astValue').value)
      };
      if (!ledgerState.assetsCustom) ledgerState.assetsCustom = [];
      ledgerState.assetsCustom.push(newAsset);
      showToast("Bem patrimonial incorporado com sucesso!");
      document.getElementById('formAddAsset').reset();
      saveState();
    });
  }
}

// 5. ENGINE COMPUTATIONS & RENDERING
function renderAll() {
  if (!ledgerState.goals) ledgerState.goals = [];
  if (!ledgerState.assetsCustom) ledgerState.assetsCustom = [];
  if (!ledgerState.investments) ledgerState.investments = [];
  if (!Array.isArray(ledgerState.reservas)) ledgerState.reservas = [];

  let totalIn = 0;
  let totalOut = 0;
  
  ledgerState.transactions.forEach(t => {
    if(t.type === 'INFLOW') totalIn += t.value;
    else totalOut += t.value;
  });

  let investSum = ledgerState.investments.reduce((acc, curr) => acc + curr.value, 0);
  let reservesSum = ledgerState.reservas.reduce((acc, curr) => acc + curr.balance, 0);
  let goalsSum = ledgerState.goals.reduce((acc, curr) => acc + (curr.balance || 0), 0);
  let customAssetsSum = ledgerState.assetsCustom.reduce((acc, curr) => acc + curr.value, 0);
  
  let totalDívidas = ledgerState.transactions
    .filter(t => t.classification === 'Parceladas')
    .reduce((acc, curr) => acc + curr.value, 0);

  let saldoLivreCaixa = (totalIn - totalOut);
  let totalAtivos = saldoLivreCaixa + investSum + reservesSum + goalsSum + customAssetsSum;
  let patrimonioLíquido = totalAtivos - totalDívidas;

  // Atualização do DOM Dashboard principal
  const dashBalance = document.getElementById('dash-balance');
  const dashIncome = document.getElementById('dash-income');
  const dashExpense = document.getElementById('dash-expense');
  const dashNetworth = document.getElementById('dash-networth');

  if(dashBalance) dashBalance.textContent = formatCurrency(saldoLivreCaixa);
  if(dashIncome) dashIncome.textContent = formatCurrency(totalIn);
  if(dashExpense) dashExpense.textContent = formatCurrency(totalOut);
  if(dashNetworth) dashNetworth.textContent = formatCurrency(patrimonioLíquido);

  const subIncome = document.getElementById('dash-income-sub');
  const subExpense = document.getElementById('dash-expense-sub');
  if(subIncome) subIncome.textContent = `${ledgerState.transactions.filter(t=>t.type==='INFLOW').length} entradas registradas`;
  if(subExpense) subExpense.textContent = `${ledgerState.transactions.filter(t=>t.type==='OUTFLOW').length} saídas registradas`;

  // Renderização dos Módulos Modulares
  renderTransactionsTable();
  renderReservasModule();
  renderDebtModule(totalDívidas, totalIn);
  renderInvestModule(investSum);
  renderAssetsModule(saldoLivreCaixa, investSum, reservesSum, goalsSum, totalDívidas, patrimonioLíquido);
  renderGoalsModule();
  renderForecastModule(saldoLivreCaixa);
  renderDiosaInsights(saldoLivreCaixa, totalOut, totalDívidas, totalIn);

  // Renderização de Gráficos
  renderCharts(totalIn, totalOut, investSum, reservesSum);
}

function renderTransactionsTable() {
  const tbody = document.getElementById('txTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  if(ledgerState.transactions.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted)">Nenhum lançamento contábil no Core.</td></tr>`;
    return;
  }

  ledgerState.transactions.forEach(t => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${t.date}</td>
      <td><strong>${t.desc}</strong></td>
      <td><span class="${t.type === 'INFLOW' ? 'badge-in' : 'badge-out'}">${t.type}</span></td>
      <td>${t.classification}</td>
      <td style="font-weight:700; color:${t.type === 'INFLOW' ? 'var(--accent-teal)' : 'var(--accent-rose)'}">${formatCurrency(t.value)}</td>
      <td><button class="btn-del-tx" onclick="deleteTx('${t.id}')" title="Excluir Lançamento">✕</button></td>
    `;
    tbody.appendChild(tr);
  });
}

window.deleteTx = function(id) {
  if(confirm("Deseja estornar permanentemente este registro contábil do Ledger Core?")) {
    ledgerState.transactions = ledgerState.transactions.filter(t => t.id !== id);
    saveState();
  }
};

// MÓDULO DE CAIXINHAS DINÂMICAS COM ÍCONES DE LIXEIRA SUBSTITUÍDOS
function renderReservasModule() {
  const grid = document.getElementById('reservasGrid');
  const select = document.getElementById('aporteTarget');
  if (!grid || !select) return;

  grid.innerHTML = '';
  select.innerHTML = '';

  // CORREÇÃO ANTI-CONFLITO: Se o LocalStorage antigo gravou um objeto {}, limpa e transforma em Array []
  if (!Array.isArray(ledgerState.reservas)) {
    ledgerState.reservas = [
      { id: 'res_1', name: "Reserva de Emergência", balance: 0.00, target: 18000.00, rent: "100% do CDI" }
    ];
    localStorage.setItem('dledger_state', JSON.stringify(ledgerState)); // Atualiza o storage imediatamente
  }

  if (ledgerState.reservas.length === 0) {
    grid.innerHTML = `<div style="grid-column: 1/-1; text-align:center; color:var(--text-muted); padding:20px;">Nenhuma caixinha de reserva configurada. Crie uma no formulário abaixo!</div>`;
    return;
  }

  ledgerState.reservas.forEach(r => {
    const pct = Math.min(100, ((r.balance / r.target) * 100)).toFixed(0);
    
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <div class="card-label" style="margin-bottom:2px;">${r.name}</div>
          <span style="font-size:10px; background:rgba(210,248,58,0.1); color:var(--accent-lime); padding:2px 6px; border-radius:4px; font-weight:600;">⚡ ${r.rent || '100% do CDI'}</span>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <button onclick="zerarReserva('${r.id}')" style="background:none; border:none; color:var(--text-secondary); font-size:11px; cursor:pointer;" title="Retirar todo o capital desta caixinha">Zerar</button>
          <button onclick="deletarCaixinha('${r.id}')" style="background:none; border:none; color:var(--accent-rose); font-size:14px; cursor:pointer; padding: 2px 6px; transition: transform 0.2s;" title="Excluir caixinha permanentemente" onmouseover="this.style.transform='scale(1.15)'" onmouseout="this.style.transform='scale(1)'">🗑️</button>
        </div>
      </div>
      <div class="card-value" style="color:var(--accent-teal); margin-top:8px;">${formatCurrency(r.balance)}</div>
      <div class="card-sub">Meta de Objetivo: ${formatCurrency(r.target)} (${pct}% alcançado)</div>
      <div class="progress-container" style="margin-top:8px;"><div class="progress-bar" style="width: ${pct}%; background:var(--accent-teal)"></div></div>
    `;
    grid.appendChild(card);

    select.innerHTML += `<option value="${r.id}">${r.name} (${r.rent || '100% do CDI'})</option>`;
  });
}

window.zerarReserva = function(id) {
  const caixinha = ledgerState.reservas.find(r => r.id === id);
  if(caixinha && confirm(`Deseja retirar todo o dinheiro da caixinha '${caixinha.name}'? O saldo voltará para R$ 0,00.`)) {
    caixinha.balance = 0;
    showToast(`Caixinha '${caixinha.name}' foi zerada.`);
    saveState();
  }
};

window.deletarCaixinha = function(id) {
  const caixinha = ledgerState.reservas.find(r => r.id === id);
  if(caixinha && confirm(`ATENÇÃO: Deseja apagar permanentemente a caixinha '${caixinha.name}'? Todo o histórico dela será removido do painel.`)) {
    ledgerState.reservas = ledgerState.reservas.filter(r => r.id !== id);
    showToast(`Caixinha removida do ecossistema.`);
    saveState();
  }
};

// MÓDULO DE DÍVIDAS ATUALIZADO (DETALHES E CONCLUSÃO MANUAL)
function renderDebtModule(totalDívidas, totalIn) {
  const dTotal = document.getElementById('debt-total');
  const dRatio = document.getElementById('debt-ratio');
  if (dTotal) dTotal.textContent = formatCurrency(totalDívidas);
  if (dRatio) {
    let ratio = totalIn > 0 ? ((totalDívidas / totalIn) * 100).toFixed(0) : 0;
    dRatio.textContent = `${ratio}%`;
  }

  const strategyBox = document.getElementById('debtStrategyList');
  if (!strategyBox) return;
  strategyBox.innerHTML = '';

  const dividas = ledgerState.transactions.filter(t => t.classification === 'Parceladas');
  if(dividas.length === 0) {
    strategyBox.innerHTML = `<p style="color:var(--accent-teal); font-size:13px;">Nenhuma obrigação de passivo ativa no Core.</p>`;
    return;
  }

  dividas.forEach(d => {
    const valorParcela = d.value / (d.installments || 12);
    strategyBox.innerHTML += `
      <div style="background:var(--bg-input); padding:16px; border-radius:12px; margin-bottom:12px; border: 1px solid var(--border);">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h4 style="font-size:14px; color:#fff;">${d.desc}</h4>
          <div>
            <button onclick="liquidarDivida('${d.id}')" style="background:rgba(45,226,205,0.1); border:1px solid var(--accent-teal); color:var(--accent-teal); font-size:11px; padding:4px 8px; border-radius:4px; cursor:pointer; margin-right:6px;">Marcar Concluída</button>
            <button onclick="deleteTx('${d.id}')" style="background:none; border:none; color:var(--text-muted); font-size:12px; cursor:pointer;">✕</button>
          </div>
        </div>
        <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px; margin-top:10px; font-size:12px; color:var(--text-secondary);">
          <div>Saldo Devedor: <strong style="color:var(--accent-rose)">${formatCurrency(d.value)}</strong></div>
          <div>Parcela Estimada: <strong>${formatCurrency(valorParcela)}</strong></div>
          <div>Juros: <strong>${d.interest || 0}% a.m.</strong></div>
        </div>
      </div>
    `;
  });

  const btnSimulate = document.getElementById('btnSimulateDebt');
  if (btnSimulate) {
    btnSimulate.onclick = () => {
      let extra = parseFloat(document.getElementById('debtExtraInput').value) || 0;
      if(extra <= 0) return;
      let mesesEconomizados = Math.round(totalDívidas / (extra * 1.5));
      document.getElementById('debtSimResult').innerHTML = `⚡ Injetando ${formatCurrency(extra)} extra/mês, você antecipará a quitação geral em aproximadamente <strong>${mesesEconomizados || 1} meses</strong>, reduzindo juros compostos.`;
    };
  }
}

window.liquidarDivida = function(id) {
  if(confirm("Confirmar a liquidação desta obrigação financeira? Ela sairá do registro de passivos acumulados.")) {
    ledgerState.transactions = ledgerState.transactions.filter(t => t.id !== id);
    showToast("Parabéns! Dívida marcada como quitada.");
    saveState();
  }
};

// MÓDULO DE INVESTIMENTOS EDITÁVEL E EXCLUÍVEL
function renderInvestModule(investSum) {
  const investTotal = document.getElementById('invest-total');
  if (investTotal) investTotal.textContent = formatCurrency(investSum);

  const tbody = document.getElementById('investTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if(ledgerState.investments.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted)">Nenhum ativo alocado.</td></tr>`;
    return;
  }

  ledgerState.investments.forEach(inv => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${inv.name}</strong></td>
      <td>${inv.type}</td>
      <td style="color:var(--accent-lime); font-weight:700;">${formatCurrency(inv.value)}</td>
      <td>${inv.rent.toFixed(2)}% a.a.</td>
      <td><button onclick="excluirInvestimento('${inv.id}')" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:13px;">✕</button></td>
    `;
    tbody.appendChild(tr);
  });
}

window.excluirInvestimento = function(id) {
  if(confirm("Remover permanentemente esta alocação de ativos do D'Ledger Invest?")) {
    ledgerState.investments = ledgerState.investments.filter(i => i.id !== id);
    saveState();
  }
};

// MÓDULO DE BALANÇO DE PATRIMÓNIO DINÂMICO
function renderAssetsModule(saldoLivreCaixa, investSum, reservesSum, goalsSum, totalDívidas, patrimonioLíquido) {
  const assetsBox = document.getElementById('assetsList');
  const passivesBox = document.getElementById('passivesList');
  if (!assetsBox || !passivesBox) return;
  
  assetsBox.innerHTML = `
    <p style="font-size:14px; margin-bottom:8px;">• Líquido Disponível em Caixa: <strong style="color:var(--accent-teal)">${formatCurrency(saldoLivreCaixa)}</strong></p>
    <p style="font-size:14px; margin-bottom:8px;">• Carteira de Investimentos Alocada: <strong style="color:var(--accent-teal)">${formatCurrency(investSum)}</strong></p>
    <p style="font-size:14px; margin-bottom:8px;">• Total Alocado nas Caixinhas: <strong style="color:var(--accent-teal)">${formatCurrency(reservesSum)}</strong></p>
    <p style="font-size:14px; margin-bottom:8px;">• Capital Retido em Objetivos: <strong style="color:var(--accent-teal)">${formatCurrency(goalsSum)}</strong></p>
    <div style="border-top:1px solid var(--border); margin-top:12px; padding-top:12px;"><span style="font-size:11px; color:var(--text-muted)">Ativos Físicos / Bens:</span></div>
  `;

  ledgerState.assetsCustom.forEach(a => {
    assetsBox.innerHTML += `
      <div style="display:flex; justify-content:space-between; align-items:center; font-size:14px; margin-bottom:6px;">
        <span style="flex:1;">• ${a.name}: <strong style="color:var(--accent-teal)">${formatCurrency(a.value)}</strong></span>
        <button onclick="excluirPatrimonio('${a.id}')" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:11px; margin-left:8px;">✕</button>
      </div>
    `;
  });

  passivesBox.innerHTML = `
    <p style="font-size:14px; margin-bottom:8px;">• Obrigações / Cartões / Financiamentos: <strong style="color:var(--accent-rose)">${formatCurrency(totalDívidas)}</strong></p>
    <div style="border-top:1px solid var(--border); margin-top:16px; padding-top:12px;">
      <span style="font-size:12px; color:var(--text-secondary);">Patrimônio Líquido Real Apurado:</span>
      <h3 style="font-family:'Syne', sans-serif; font-size:24px; color:var(--accent-lime); margin-top:4px;">${formatCurrency(patrimonioLíquido)}</h3>
    </div>
  `;
}

window.excluirPatrimonio = function(id) {
  if(confirm("Remover este bem/patrimônio físico do balanço de ativos?")) {
    ledgerState.assetsCustom = ledgerState.assetsCustom.filter(a => a.id !== id);
    saveState();
  }
};

// MÓDULO DE METAS E OBJETIVOS COMPLETAMENTE OPERACIONAL
function renderGoalsModule() {
  const container = document.getElementById('goalsContainer');
  if (!container) return;
  container.innerHTML = '';

  if (ledgerState.goals.length === 0) {
    container.innerHTML = `<p style="color:var(--text-muted); font-size:14px; text-align:center;">Nenhuma meta estratégica criada até o momento.</p>`;
    return;
  }

  ledgerState.goals.forEach(g => {
    const pct = Math.min(100, (((g.balance || 0) / g.target) * 100)).toFixed(0);
    const div = document.createElement('div');
    div.className = 'recent-box';
    div.style.marginBottom = '16px';
    div.style.border = '1px solid var(--border)';
    
    div.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <div>
          <h3 style="font-size:16px; font-weight:700;">${g.name}</h3>
          <span style="font-size:12px; color:var(--text-muted);">Alvo: ${formatCurrency(g.target)} | Prazo Final: ${g.deadline}</span>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <button onclick="aportarNaMeta('${g.id}')" style="background:var(--bg-input); border:1px solid var(--border); color:var(--accent-lime); font-size:11px; padding:5px 10px; border-radius:4px; cursor:pointer;">+ Injetar Capital</button>
          <button onclick="concluirMeta('${g.id}')" style="background:rgba(45,226,205,0.1); border:none; color:var(--accent-teal); font-size:11px; padding:5px 10px; border-radius:4px; cursor:pointer;">Concluir</button>
          <button onclick="excluirMeta('${g.id}')" style="background:none; border:none; color:var(--text-muted); font-size:14px; cursor:pointer; margin-left:8px;">✕</button>
        </div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:4px;">
        <span>Acumulado Manualmente: <strong style="color:var(--accent-teal)">${formatCurrency(g.balance || 0)}</strong></span>
        <span>${pct}%</span>
      </div>
      <div class="progress-container"><div class="progress-bar" style="width: ${pct}%; background:var(--accent-lime)"></div></div>
    `;
    container.appendChild(div);
  });
}

window.aportarNaMeta = function(id) {
  const quantiaStr = prompt("Qual valor você deseja transferir para esta meta específica (R$)?");
  const val = parseFloat(quantiaStr);
  if (!isNaN(val) && val > 0) {
    const targetGoal = ledgerState.goals.find(g => g.id === id);
    if(targetGoal) {
      targetGoal.balance = (targetGoal.balance || 0) + val;
      showToast(`Aporte na meta '${targetGoal.name}' contabilizado!`);
      saveState();
    }
  }
};

window.concluirMeta = function(id) {
  const targetGoal = ledgerState.goals.find(g => g.id === id);
  if(targetGoal && confirm(`Confirmar a realização da meta '${targetGoal.name}'?`)) {
    ledgerState.goals = ledgerState.goals.filter(g => g.id !== id);
    showToast(`Parabéns por atingir o objetivo: ${targetGoal.name}! ✨`);
    saveState();
  }
};

window.excluirMeta = function(id) {
  if(confirm("Remover esta meta do seu plano estratégico?")) {
    ledgerState.goals = ledgerState.goals.filter(g => g.id !== id);
    saveState();
  }
};

// 6. FORECAST ENGINE
function renderForecastModule(saldoLivreCaixa) {
  const cons = document.getElementById('fore-cons');
  const real = document.getElementById('fore-real');
  const otim = document.getElementById('fore-otim');

  if (cons && real && otim) {
    let baseRealista = saldoLivreCaixa * 6;
    let baseConservadora = (saldoLivreCaixa * 0.75) * 6 - 500;
    let baseOtimista = (saldoLivreCaixa * 1.3) * 6 + 1000;

    cons.textContent = formatCurrency(baseConservadora);
    real.textContent = formatCurrency(baseRealista);
    otim.textContent = formatCurrency(baseOtimista);
  }
}

// 7. INSIGHTS AUTOMÁTICOS
function renderDiosaInsights(saldoLivreCaixa, totalOut, totalDívidas, totalIn) {
  const container = document.getElementById('insightsContainer');
  if (!container) return;
  container.innerHTML = '';
  let insights = [];

  if(totalDívidas > (totalIn * 0.3)) {
    insights.push({
      type: "PERIGO",
      title: "Comprometimento de Renda Crítico",
      text: `Seu endividamento parcelado representa ${( (totalDívidas/totalIn)*100 ).toFixed(0)}% da sua receita core. Recomendo usar o D'Ledger Debt para liquidar via Avalanche.`,
      color: "var(--accent-rose)"
    });
  }

  let emergencyBox = ledgerState.reservas.find(r => r.name.includes("Emergência"));
  let emergencyBal = emergencyBox ? emergencyBox.balance : 0;

  if(emergencyBal < totalOut * 3) {
    insights.push({
      type: "ALERTA",
      title: "Reserva de Emergência Baixa",
      text: `Sua principal caixinha de liquidez cobre menos de 3 meses do seu custo de saída atual. Recomendo priorizar aportes nela.`,
      color: "var(--accent-amber)"
    });
  } else {
    insights.push({
      type: "OTIMIZAÇÃO",
      title: "Índice de Margem Segura Atendido",
      text: `Parabéns. Suas caixinhas de reserva conferem blindagem operacional robusta contra variações súbitas de mercado.`,
      color: "var(--accent-teal)"
    });
  }

  if(saldoLivreCaixa > 0) {
    insights.push({
      type: "SUCESSO",
      title: "Capacidade de Poupança Ativa",
      text: `Seu fluxo de caixa está operando no verde. Você pode direcionar o excedente diretamente para as Caixinhas ou D'Ledger Invest.`,
      color: "var(--accent-lime)"
    });
  }

  insights.forEach(ins => {
    container.innerHTML += `
      <div style="background:var(--bg-surface); border:1px solid var(--border); border-left:4px solid ${ins.color}; padding:18px; border-radius:4px">
        <span style="font-size:11px; font-weight:700; color:${ins.color}; letter-spacing:1px;">[${ins.type}]</span>
        <h3 style="font-size:15px; margin:4px 0 6px 0">${ins.title}</h3>
        <p style="font-size:13px; color:var(--text-secondary); line-height:1.4;">${ins.text}</p>
      </div>
    `;
  });
}

// 8. INTERFACE DE COMANDO DA DIOSA
function initDiosaSimulation() {
  const panel = document.getElementById('diosaPanel');
  const btnVoice = document.getElementById('btnVoice');
  const btnClose = document.getElementById('diosaPanelClose');
  const chips = document.querySelectorAll('.hint-chip');

  if (btnVoice && panel) {
    btnVoice.addEventListener('click', () => { panel.style.display = 'block'; });
  }
  if (btnClose && panel) {
    btnClose.addEventListener('click', () => { panel.style.display = 'none'; });
  }

  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      const cmd = chip.getAttribute('data-cmd');
      executeDiosaCommand(cmd);
    });
  });
}

function executeDiosaCommand(cmd) {
  const trans = document.getElementById('diosaTranscript');
  const res = document.getElementById('diosaResult');
  if (!trans || !res) return;

  if(cmd.startsWith('flow_sync')) {
    const val = parseFloat(cmd.split(' ')[1]);
    trans.textContent = `[Sincronização Recebida do D'Ledger Flow] -> Valor operacional bruto apurado: R$ ${val},00`;
    
    let p_manutencao = val * 0.10;
    let p_garantia = val * 0.20;
    let p_livre = val * 0.70;

    if (ledgerState.reservas.length >= 2) {
      ledgerState.reservas[0].balance += p_manutencao;
      ledgerState.reservas[1].balance += p_garantia;
    }

    ledgerState.transactions.unshift({
      id: 'tx_' + Date.now(),
      type: 'INFLOW',
      classification: 'Renda Variável',
      desc: "Sincronização D'Ledger Flow Operacional",
      value: p_livre,
      date: new Date().toISOString().substring(0, 10)
    });

    res.textContent = `✨ DIOSA: Dados integrados com sucesso no Core Ledger!`;
    saveState();
  } else {
    trans.textContent = `"${cmd}"`;
    if(cmd.includes('recebi')) {
      res.textContent = `✨ DIOSA: Detectei entrada contábil. Lançamento adicionado à Renda Fixa com sucesso.`;
      ledgerState.transactions.unshift({
        id: 'tx_' + Date.now(),
        type: 'INFLOW',
        classification: 'Renda Fixa',
        desc: "Lançamento via NLU DIOSA",
        value: 4500,
        date: new Date().toISOString().substring(0, 10)
      });
      saveState();
    } else if(cmd.includes('gastei')) {
      res.textContent = `✨ DIOSA: Saída processada e categorizada sob Despesas Fixas estruturais.`;
      ledgerState.transactions.unshift({
        id: 'tx_' + Date.now(),
        type: 'OUTFLOW',
        classification: 'Despesas Fixas',
        desc: "Aluguel via NLU DIOSA",
        value: 1200,
        date: new Date().toISOString().substring(0, 10)
      });
      saveState();
    }
  }
}

// 9. CHARTJS ENGINE RE-INITIALIZATION
function renderCharts(totalIn, totalOut, investSum, reservesSum) {
  const ctxFluxo = document.getElementById('chartFluxo');
  const ctxReservas = document.getElementById('chartReservas');
  if (!ctxFluxo || !ctxReservas) return;

  if (chartFluxoInstance) chartFluxoInstance.destroy();
  if (chartReservasInstance) chartReservasInstance.destroy();

  // 1. Gráfico de Barras (Fluxo de Caixa)
  chartFluxoInstance = new Chart(ctxFluxo.getContext('2d'), {
    type: 'bar',
    data: {
      labels: ['Entradas Contábeis', 'Saídas Totais'],
      datasets: [{
        data: [totalIn, totalOut],
        backgroundColor: ['#2de2cd', '#ff5983'],
        borderWidth: 0,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { x: { grid: { display: false } }, y: { grid: { color: 'rgba(255,255,255,0.03)' } } }
    }
  });

  // ==========================================
  // CORREÇÃO DO GRÁFICO PIZZA (ROSETA DINÂMICA)
  // ==========================================
  // Agora lemos TODAS as caixinhas sem o limitador .slice(0,3)
  const labelCaixinhas = ledgerState.reservas.map(r => r.name);
  const dataCaixinhas = ledgerState.reservas.map(r => r.balance);

  // Gerador automático de paleta de cores para aceitar infinitas caixinhas sem quebrar
  const baseColors = ['#d2f83a', '#2de2cd', '#ff5983', '#3a86ff', '#8338ec', '#ff006e', '#fb5607', '#ffbe0b'];
  const backgroundColors = dataCaixinhas.map((_, index) => {
    return baseColors[index % baseColors.length]; // Rotaciona as cores se houver mais caixinhas que cores na lista
  });

  chartReservasInstance = new Chart(ctxReservas.getContext('2d'), {
    type: 'doughnut',
    data: {
      labels: labelCaixinhas.length ? labelCaixinhas : ['Sem Caixinhas'],
      datasets: [{
        data: dataCaixinhas.length ? dataCaixinhas : [1],
        backgroundColor: labelCaixinhas.length ? backgroundColors : ['#333'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      plugins: { 
        legend: { 
          position: 'bottom', 
          labels: { color: '#929cb9', font: { size: 11 } } 
        } 
      }
    }
  });
}

function formatCurrency(val) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.style.display = 'block';
  setTimeout(() => { toast.style.display = 'none'; }, 2500);
}