// =============================================
// EDAP ISP GOMBE - Paiement CinetPay
// Devise: Franc Congolais (CDF)
// =============================================

// Configuration CinetPay
var CINETPAY_API_KEY = '2045772198688bc186b155c6.42152770';
var CINETPAY_SITE_ID = '105907692';

var currentEleve = null;
var fraisData = null;

document.addEventListener('DOMContentLoaded', async function() {
  var user = JSON.parse(localStorage.getItem('edap_user') || '{}');
  var urlParams = new URLSearchParams(window.location.search);
  var eleveId = urlParams.get('eleve');
  
  if (eleveId) {
    await loadEleve(eleveId);
  } else {
    showSelectEleve();
  }
});

function formatCDF(montant) {
  return new Intl.NumberFormat('fr-CD', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(montant) + ' FC';
}

async function showSelectEleve() {
  var user = JSON.parse(localStorage.getItem('edap_user') || '{}');
  var app = document.getElementById('paiementApp');
  
  var eleves = [];
  try {
    if (user.role === 'parent') {
      var res = await fetch('/api/parent/mes-enfants/' + user.id);
      var data = await res.json();
      eleves = data.success ? data.enfants : [];
    } else {
      var res = await fetch('/api/bulletin/eleves');
      var data = await res.json();
      eleves = data.success ? data.eleves : [];
    }
  } catch(err) {
    console.error(err);
  }
  
  var html = '<div class="glass rounded-xl p-8 max-w-lg mx-auto mt-8">';
  html += '<h2 class="text-xl font-bold mb-4"><i class="fas fa-child text-yellow-400 mr-2"></i>Selectionnez un eleve</h2>';
  html += '<div class="space-y-3">';
  eleves.forEach(function(e) {
    html += '<button onclick="loadEleve(' + e.id + ')" class="w-full bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg p-4 text-left transition">';
    html += '<p class="font-bold">' + e.nom + ' ' + (e.postnom || '') + ' ' + e.prenom + '</p>';
    html += '<p class="text-sm text-gray-400">' + (e.classe_nom || '') + ' | ' + e.matricule + '</p>';
    html += '</button>';
  });
  html += '</div></div>';
  app.innerHTML = html;
}

async function loadEleve(eleveId) {
  var app = document.getElementById('paiementApp');
  app.innerHTML = '<div class="text-center py-20"><i class="fas fa-spinner fa-spin text-3xl text-yellow-400"></i></div>';
  
  try {
    var res = await fetch('/api/paiement/eleve/' + eleveId);
    var data = await res.json();
    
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
  var app = document.getElementById('paiementApp');
  var e = data.eleve;
  var frais = data.frais;
  var paiements = data.paiements;
  
  var totalDu = frais.reduce(function(s, f) { return s + f.montant; }, 0);
  var totalPaye = frais.reduce(function(s, f) { return s + f.montant_paye; }, 0);
  var totalRestant = totalDu - totalPaye;
  
  var html = '';
  
  // Info Eleve
  html += '<div class="glass rounded-xl p-6 mb-6">';
  html += '<div class="flex items-center gap-4">';
  html += '<div class="w-16 h-16 bg-yellow-500 rounded-full flex items-center justify-center text-gray-900 font-bold text-2xl">' + (e.prenom ? e.prenom[0] : '?') + '</div>';
  html += '<div>';
  html += '<h2 class="text-xl font-bold">' + e.nom + ' ' + (e.prenom || '') + '</h2>';
  html += '<p class="text-gray-400">' + (e.classe_nom || '') + ' | Matricule: ' + e.matricule + '</p>';
  html += '</div>';
  html += '</div></div>';
  
  // Resume Financier
  html += '<div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">';
  html += '<div class="bg-gray-800 border border-gray-700 rounded-xl p-5 text-center">';
  html += '<p class="text-gray-400 text-sm">Total Frais</p>';
  html += '<p class="text-2xl font-bold text-white">' + formatCDF(totalDu) + '</p>';
  html += '</div>';
  html += '<div class="bg-gray-800 border border-green-700 rounded-xl p-5 text-center">';
  html += '<p class="text-green-400 text-sm">Total Paye</p>';
  html += '<p class="text-2xl font-bold text-green-400">' + formatCDF(totalPaye) + '</p>';
  html += '</div>';
  html += '<div class="bg-gray-800 border ' + (totalRestant > 0 ? 'border-red-700' : 'border-green-700') + ' rounded-xl p-5 text-center">';
  html += '<p class="' + (totalRestant > 0 ? 'text-red-400' : 'text-green-400') + ' text-sm">Reste a Payer</p>';
  html += '<p class="text-2xl font-bold ' + (totalRestant > 0 ? 'text-red-400' : 'text-green-400') + '">' + formatCDF(totalRestant) + '</p>';
  html += '</div></div>';
  
  // Frais Detailles
  html += '<div class="glass rounded-xl p-6 mb-6">';
  html += '<h3 class="font-bold mb-4"><i class="fas fa-list text-yellow-400 mr-2"></i>Detail des Frais Scolaires (en Francs Congolais)</h3>';
  html += '<div class="space-y-3">';
  frais.forEach(function(f) {
    var pct = Math.min(100, (f.montant_paye / f.montant) * 100);
    var statusColor = f.statut === 'solde' ? 'green' : (f.statut === 'partiel' ? 'yellow' : 'red');
    
    html += '<div class="bg-gray-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">';
    html += '<div class="flex-1">';
    html += '<div class="flex items-center gap-2">';
    html += '<span class="w-3 h-3 rounded-full bg-' + statusColor + '-500"></span>';
    html += '<p class="font-medium">' + f.nom + '</p>';
    html += '</div>';
    if (f.description) html += '<p class="text-gray-400 text-sm mt-1">' + f.description + '</p>';
    html += '<div class="w-full bg-gray-700 rounded-full h-2 mt-2">';
    html += '<div class="h-2 rounded-full bg-' + statusColor + '-500" style="width:' + pct + '%"></div>';
    html += '</div>';
    html += '<p class="text-xs text-gray-500 mt-1">' + formatCDF(f.montant_paye) + ' / ' + formatCDF(f.montant) + '</p>';
    html += '</div>';
    html += '<div class="text-right">';
    if (f.solde_restant > 0) {
      html += '<button onclick="initierPaiement(' + f.id + ',' + f.solde_restant + ',\'CDF\',\'' + f.nom.replace(/'/g, "\\'") + '\')" ';
      html += 'class="bg-green-600 hover:bg-green-500 px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap">';
      html += '<i class="fas fa-credit-card mr-1"></i>Payer ' + formatCDF(f.solde_restant);
      html += '</button>';
    } else {
      html += '<span class="text-green-400 text-sm font-bold"><i class="fas fa-check-circle mr-1"></i>Solde</span>';
    }
    html += '</div></div>';
  });
  html += '</div></div>';
  
  // Historique Paiements
  html += '<div class="glass rounded-xl p-6">';
  html += '<h3 class="font-bold mb-4"><i class="fas fa-history text-yellow-400 mr-2"></i>Historique des Paiements</h3>';
  if (paiements.length > 0) {
    html += '<div class="space-y-2">';
    paiements.forEach(function(p) {
      var statusClass = p.statut === 'paye' ? 'bg-green-600' : (p.statut === 'en_attente' ? 'bg-yellow-600' : 'bg-red-600');
      var statusLabel = p.statut === 'paye' ? 'Paye' : (p.statut === 'en_attente' ? 'En attente' : 'Echoue');
      html += '<div class="bg-gray-800 rounded-lg p-3 flex items-center justify-between text-sm">';
      html += '<div>';
      html += '<p class="font-medium">' + p.type_frais_nom + '</p>';
      html += '<p class="text-gray-500 text-xs">' + (p.reference_transaction || '') + ' | ' + (p.date_paiement || 'En attente') + '</p>';
      html += '</div>';
      html += '<div class="text-right">';
      html += '<p class="font-bold">' + formatCDF(p.montant) + '</p>';
      html += '<span class="px-2 py-0.5 rounded text-xs ' + statusClass + '">' + statusLabel + '</span>';
      html += '</div></div>';
    });
    html += '</div>';
  } else {
    html += '<p class="text-gray-400 text-center">Aucun paiement enregistre</p>';
  }
  html += '</div>';
  
  app.innerHTML = html;
}

async function initierPaiement(typeFraisId, montant, devise, description) {
  if (!currentEleve) { alert('Erreur: eleve non charge'); return; }
  
  try {
    var res = await fetch('/api/paiement/initier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eleve_id: currentEleve.id,
        type_frais_id: typeFraisId,
        montant: montant,
        devise: 'CDF'
      })
    });
    var data = await res.json();
    
    if (!data.success) {
      alert('Erreur: ' + (data.message || 'Impossible d\'initier le paiement'));
      return;
    }
    
    lancerCinetPay(data.transaction_id, montant, description);
    
  } catch (err) {
    alert('Erreur de connexion au serveur');
  }
}

function lancerCinetPay(transactionId, montant, description) {
  // CinetPay supporte CDF directement
  var montantPaiement = Math.round(montant);
  var devisePaiement = 'CDF';
  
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
      amount: montantPaiement,
      currency: devisePaiement,
      channels: 'ALL',
      description: description + ' - EDAP ISP Gombe',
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
      if (data.status === 'REFUSED') {
        alert('Paiement refuse. Veuillez reessayer.');
      } else if (data.status === 'ACCEPTED') {
        alert('Paiement accepte ! Merci.');
        fetch('/api/paiement/confirmer/' + transactionId, { method: 'POST' })
          .then(function() { loadEleve(currentEleve.id); });
      }
    });
    
    CinetPay.onError(function(data) {
      console.error('CinetPay Error:', data);
    });
  } else {
    // Fallback : simulation pour demo
    if (confirm('MODE DEMO\n\nPaiement de ' + formatCDF(montantPaiement) + '\nPour: ' + description + '\nTransaction: ' + transactionId + '\n\nSimuler un paiement reussi ?')) {
      fetch('/api/paiement/confirmer/' + transactionId, { method: 'POST' })
        .then(function(res) { return res.json(); })
        .then(function(data) {
          if (data.success) {
            alert('Paiement simule avec succes !');
            loadEleve(currentEleve.id);
          }
        });
    }
  }
}
