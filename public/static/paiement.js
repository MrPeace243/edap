// =============================================
// EDAP ISP GOMBE - Paiement CinetPay
// =============================================

// Configuration CinetPay (a remplacer par vos vrais identifiants)
const CINETPAY_API_KEY = '12912847765bcaborBx49';
const CINETPAY_SITE_ID = '445160';

let currentEleve = null;
let fraisData = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = JSON.parse(localStorage.getItem('edap_user') || '{}');
  const urlParams = new URLSearchParams(window.location.search);
  const eleveId = urlParams.get('eleve');
  
  if (eleveId) {
    await loadEleve(eleveId);
  } else {
    showSelectEleve();
  }
});

async function showSelectEleve() {
  const user = JSON.parse(localStorage.getItem('edap_user') || '{}');
  const app = document.getElementById('paiementApp');
  
  let eleves = [];
  if (user.role === 'parent') {
    const res = await fetch(`/api/parent/mes-enfants/${user.id}`);
    const data = await res.json();
    eleves = data.success ? data.enfants : [];
  } else {
    const res = await fetch('/api/bulletin/eleves');
    const data = await res.json();
    eleves = data.success ? data.eleves : [];
  }
  
  app.innerHTML = `
    <div class="glass rounded-xl p-8 max-w-lg mx-auto mt-8">
      <h2 class="text-xl font-bold mb-4"><i class="fas fa-child text-yellow-400 mr-2"></i>Selectionnez un eleve</h2>
      <div class="space-y-3">
        ${eleves.map(e => `
          <button onclick="loadEleve(${e.id})" class="w-full bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg p-4 text-left transition">
            <p class="font-bold">${e.nom} ${e.postnom || ''} ${e.prenom}</p>
            <p class="text-sm text-gray-400">${e.classe_nom || ''} | ${e.matricule}</p>
          </button>
        `).join('')}
      </div>
    </div>`;
}

async function loadEleve(eleveId) {
  const app = document.getElementById('paiementApp');
  app.innerHTML = '<div class="text-center py-20"><i class="fas fa-spinner fa-spin text-3xl text-yellow-400"></i></div>';
  
  try {
    const res = await fetch(`/api/paiement/eleve/${eleveId}`);
    const data = await res.json();
    
    if (!data.success) {
      app.innerHTML = '<p class="text-red-400 text-center">Erreur de chargement</p>';
      return;
    }
    
    currentEleve = data.eleve;
    fraisData = data;
    renderPaiement(data);
  } catch (err) {
    app.innerHTML = '<p class="text-red-400 text-center">Erreur de connexion</p>';
  }
}

function renderPaiement(data) {
  const app = document.getElementById('paiementApp');
  const e = data.eleve;
  const frais = data.frais;
  const paiements = data.paiements;
  
  const totalDu = frais.reduce((s, f) => s + f.montant, 0);
  const totalPaye = frais.reduce((s, f) => s + f.montant_paye, 0);
  const totalRestant = totalDu - totalPaye;
  
  app.innerHTML = `
    <!-- Info Eleve -->
    <div class="glass rounded-xl p-6 mb-6">
      <div class="flex items-center gap-4">
        <div class="w-16 h-16 bg-yellow-500 rounded-full flex items-center justify-center text-gray-900 font-bold text-2xl">${e.prenom ? e.prenom[0] : '?'}</div>
        <div>
          <h2 class="text-xl font-bold">${e.nom} ${e.prenom || ''}</h2>
          <p class="text-gray-400">${e.classe_nom || ''} | Matricule: ${e.matricule}</p>
        </div>
      </div>
    </div>
    
    <!-- Resume Financier -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-5 text-center">
        <p class="text-gray-400 text-sm">Total Frais</p>
        <p class="text-2xl font-bold text-white">${totalDu} USD</p>
      </div>
      <div class="bg-gray-800 border border-green-700 rounded-xl p-5 text-center">
        <p class="text-green-400 text-sm">Total Paye</p>
        <p class="text-2xl font-bold text-green-400">${totalPaye} USD</p>
      </div>
      <div class="bg-gray-800 border ${totalRestant > 0 ? 'border-red-700' : 'border-green-700'} rounded-xl p-5 text-center">
        <p class="${totalRestant > 0 ? 'text-red-400' : 'text-green-400'} text-sm">Reste a Payer</p>
        <p class="text-2xl font-bold ${totalRestant > 0 ? 'text-red-400' : 'text-green-400'}">${totalRestant} USD</p>
      </div>
    </div>
    
    <!-- Frais Detailles -->
    <div class="glass rounded-xl p-6 mb-6">
      <h3 class="font-bold mb-4"><i class="fas fa-list text-yellow-400 mr-2"></i>Detail des Frais Scolaires</h3>
      <div class="space-y-3">
        ${frais.map(f => `
          <div class="bg-gray-800 rounded-lg p-4 flex items-center justify-between">
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <span class="w-3 h-3 rounded-full ${f.statut === 'solde' ? 'bg-green-500' : f.statut === 'partiel' ? 'bg-yellow-500' : 'bg-red-500'}"></span>
                <p class="font-medium">${f.nom}</p>
              </div>
              <p class="text-gray-400 text-sm mt-1">${f.description || ''}</p>
              <div class="w-full bg-gray-700 rounded-full h-2 mt-2">
                <div class="h-2 rounded-full ${f.statut === 'solde' ? 'bg-green-500' : f.statut === 'partiel' ? 'bg-yellow-500' : 'bg-red-500'}" 
                  style="width: ${Math.min(100, (f.montant_paye / f.montant) * 100)}%"></div>
              </div>
              <p class="text-xs text-gray-500 mt-1">${f.montant_paye}/${f.montant} ${f.devise}</p>
            </div>
            <div class="ml-4 text-right">
              ${f.solde_restant > 0 ? `
                <button onclick="initierPaiement(${f.id}, ${f.solde_restant}, '${f.devise}', '${f.nom}')" 
                  class="bg-green-600 hover:bg-green-500 px-4 py-2 rounded-lg text-sm font-medium transition">
                  <i class="fas fa-credit-card mr-1"></i>Payer ${f.solde_restant} ${f.devise}
                </button>
              ` : `<span class="text-green-400 text-sm font-bold"><i class="fas fa-check-circle mr-1"></i>Solde</span>`}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
    
    <!-- Historique Paiements -->
    <div class="glass rounded-xl p-6">
      <h3 class="font-bold mb-4"><i class="fas fa-history text-yellow-400 mr-2"></i>Historique des Paiements</h3>
      ${paiements.length > 0 ? `
        <div class="space-y-2">
          ${paiements.map(p => `
            <div class="bg-gray-800 rounded-lg p-3 flex items-center justify-between text-sm">
              <div>
                <p class="font-medium">${p.type_frais_nom}</p>
                <p class="text-gray-500 text-xs">${p.reference_transaction || ''} | ${p.date_paiement || ''}</p>
              </div>
              <div class="text-right">
                <p class="font-bold">${p.montant} ${p.devise}</p>
                <span class="px-2 py-0.5 rounded text-xs ${p.statut === 'paye' ? 'bg-green-600' : p.statut === 'en_attente' ? 'bg-yellow-600' : 'bg-red-600'}">${p.statut}</span>
              </div>
            </div>
          `).join('')}
        </div>
      ` : '<p class="text-gray-400 text-center">Aucun paiement enregistre</p>'}
    </div>`;
}

async function initierPaiement(typeFraisId, montant, devise, description) {
  if (!currentEleve) { alert('Erreur: eleve non charge'); return; }
  
  try {
    // 1. Initier le paiement en backend
    const res = await fetch('/api/paiement/initier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eleve_id: currentEleve.id,
        type_frais_id: typeFraisId,
        montant: montant,
        devise: devise
      })
    });
    const data = await res.json();
    
    if (!data.success) {
      alert('Erreur: ' + (data.message || 'Impossible d\'initier le paiement'));
      return;
    }
    
    // 2. Ouvrir CinetPay Seamless
    lancerCinetPay(data.transaction_id, montant, devise, description);
    
  } catch (err) {
    alert('Erreur de connexion au serveur');
  }
}

function lancerCinetPay(transactionId, montant, devise, description) {
  // Convertir en XOF si USD (CinetPay prefere XOF)
  let montantCFA = montant;
  let deviseCP = devise;
  if (devise === 'USD') {
    montantCFA = Math.round(montant * 600); // Taux approximatif
    deviseCP = 'XOF';
  }
  
  if (typeof CinetPay !== 'undefined') {
    CinetPay.setConfig({
      apikey: CINETPAY_API_KEY,
      site_id: CINETPAY_SITE_ID,
      notify_url: window.location.origin + '/api/paiement/callback',
      return_url: window.location.href,
      mode: 'PRODUCTION'
    });
    
    CinetPay.getCheckout({
      transaction_id: transactionId,
      amount: montantCFA,
      currency: deviseCP,
      channels: 'ALL',
      description: `${description} - EDAP ISP Gombe`,
      customer_name: currentEleve.nom || '',
      customer_surname: currentEleve.prenom || '',
      customer_email: '',
      customer_phone_number: '',
      customer_address: 'Kinshasa',
      customer_city: 'Kinshasa',
      customer_country: 'CD',
      customer_state: 'CD',
      customer_zip_code: ''
    });
    
    CinetPay.waitResponse(function(data) {
      if (data.status === "REFUSED") {
        alert('Paiement refuse. Veuillez reessayer.');
      } else if (data.status === "ACCEPTED") {
        alert('Paiement accepte ! Merci.');
        // Confirmer cote serveur
        fetch(`/api/paiement/confirmer/${transactionId}`, { method: 'POST' })
          .then(() => loadEleve(currentEleve.id));
      }
    });
    
    CinetPay.onError(function(data) {
      console.error('CinetPay Error:', data);
    });
  } else {
    // Fallback : simulation pour demo
    if (confirm(`DEMO MODE\n\nPaiement de ${montant} ${devise} (${montantCFA} XOF)\nPour: ${description}\nTransaction: ${transactionId}\n\nSimuler un paiement reussi ?`)) {
      fetch(`/api/paiement/confirmer/${transactionId}`, { method: 'POST' })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            alert('Paiement simule avec succes !');
            loadEleve(currentEleve.id);
          }
        });
    }
  }
}
