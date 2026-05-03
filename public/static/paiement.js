// =============================================
// EDAP ISP GOMBE - Paiement M-Pesa
// Vodacom RDC - OpenAPI Portal
// Devise: Franc Congolais (CDF)
// =============================================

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
  html += '<div class="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center text-white font-bold text-2xl">';
  html += '<i class="fas fa-mobile-alt"></i></div>';
  html += '<div>';
  html += '<h2 class="text-xl font-bold">' + e.nom + ' ' + (e.prenom || '') + '</h2>';
  html += '<p class="text-gray-400">' + (e.classe_nom || '') + ' | Matricule: ' + e.matricule + '</p>';
  html += '<p class="text-sm text-red-400 mt-1"><i class="fas fa-shield-alt mr-1"></i>Paiement securise via M-Pesa Vodacom</p>';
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
      html += '<button onclick="showPaiementModal(' + f.id + ',' + f.solde_restant + ',\'' + f.nom.replace(/'/g, "\\'") + '\')" ';
      html += 'class="bg-red-600 hover:bg-red-500 px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap">';
      html += '<i class="fas fa-mobile-alt mr-1"></i>Payer via M-Pesa';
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
      var modeIcon = p.mode_paiement === 'mpesa' ? 'fas fa-mobile-alt' : 'fas fa-credit-card';
      html += '<div class="bg-gray-800 rounded-lg p-3 flex items-center justify-between text-sm">';
      html += '<div>';
      html += '<p class="font-medium"><i class="' + modeIcon + ' text-red-400 mr-1"></i>' + p.type_frais_nom + '</p>';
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
  
  // Modal M-Pesa (hidden by default)
  html += '<div id="mpesaModal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black bg-opacity-75 p-4">';
  html += '<div class="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md">';
  html += '<div class="text-center mb-6">';
  html += '<div class="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-3">';
  html += '<i class="fas fa-mobile-alt text-white text-2xl"></i></div>';
  html += '<h3 class="text-xl font-bold">Paiement M-Pesa</h3>';
  html += '<p class="text-gray-400 text-sm">Vodacom RDC</p>';
  html += '</div>';
  html += '<div id="mpesaModalBody"></div>';
  html += '<button onclick="closeMpesaModal()" class="w-full mt-4 bg-gray-700 hover:bg-gray-600 py-2 rounded-lg text-sm">Annuler</button>';
  html += '</div></div>';
  
  app.innerHTML = html;
}

// Variables pour le modal
var pendingTypeFraisId = null;
var pendingMontant = null;
var pendingDescription = null;

function showPaiementModal(typeFraisId, montant, description) {
  pendingTypeFraisId = typeFraisId;
  pendingMontant = montant;
  pendingDescription = description;
  
  var modal = document.getElementById('mpesaModal');
  var body = document.getElementById('mpesaModalBody');
  
  var html = '';
  html += '<div class="bg-gray-800 rounded-lg p-4 mb-4">';
  html += '<p class="text-sm text-gray-400">Frais a payer</p>';
  html += '<p class="font-bold text-lg">' + description + '</p>';
  html += '<p class="text-2xl font-bold text-red-400 mt-1">' + formatCDF(montant) + '</p>';
  html += '</div>';
  
  html += '<div class="space-y-4">';
  html += '<div>';
  html += '<label class="block text-sm text-gray-400 mb-1">Numero M-Pesa (Vodacom RDC)</label>';
  html += '<div class="flex">';
  html += '<span class="bg-gray-700 border border-gray-600 border-r-0 rounded-l-lg px-3 py-2 text-gray-400 text-sm">+243</span>';
  html += '<input type="tel" id="mpesaPhone" placeholder="8XXXXXXXX" maxlength="10" ';
  html += 'class="flex-1 bg-gray-800 border border-gray-600 rounded-r-lg px-3 py-2 text-white focus:border-red-500 focus:outline-none">';
  html += '</div>';
  html += '<p class="text-xs text-gray-500 mt-1">Entrez votre numero Vodacom sans le 0 initial</p>';
  html += '</div>';
  
  html += '<button onclick="executerPaiementMpesa()" id="btnPayMpesa" ';
  html += 'class="w-full bg-red-600 hover:bg-red-500 py-3 rounded-lg font-bold text-lg transition">';
  html += '<i class="fas fa-lock mr-2"></i>Confirmer le paiement';
  html += '</button>';
  html += '</div>';
  
  body.innerHTML = html;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  
  // Focus sur le champ telephone
  setTimeout(function() { document.getElementById('mpesaPhone').focus(); }, 100);
}

function closeMpesaModal() {
  var modal = document.getElementById('mpesaModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

async function executerPaiementMpesa() {
  var phoneInput = document.getElementById('mpesaPhone');
  var phone = phoneInput.value.trim();
  
  // Validation numero
  if (!phone || phone.length < 9) {
    alert('Veuillez entrer un numero M-Pesa valide (minimum 9 chiffres)');
    phoneInput.focus();
    return;
  }
  
  // Formater le numero
  var fullPhone = '+243' + phone.replace(/^0/, '');
  
  // Desactiver le bouton
  var btn = document.getElementById('btnPayMpesa');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Traitement en cours...';
  
  try {
    var res = await fetch('/api/paiement/initier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eleve_id: currentEleve.id,
        type_frais_id: pendingTypeFraisId,
        montant: pendingMontant,
        devise: 'CDF',
        telephone: fullPhone
      })
    });
    var data = await res.json();
    
    if (data.success) {
      var body = document.getElementById('mpesaModalBody');
      
      if (data.mpesa_status === 'completed') {
        // Paiement reussi
        body.innerHTML = '<div class="text-center py-4">' +
          '<div class="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">' +
          '<i class="fas fa-check text-white text-3xl"></i></div>' +
          '<h4 class="text-xl font-bold text-green-400">Paiement reussi !</h4>' +
          '<p class="text-gray-400 mt-2">' + formatCDF(pendingMontant) + ' debite de votre compte M-Pesa</p>' +
          '<p class="text-xs text-gray-500 mt-2">Ref: ' + data.transaction_id + '</p>' +
          '<button onclick="closeMpesaModal(); loadEleve(currentEleve.id);" class="mt-4 bg-green-600 hover:bg-green-500 px-6 py-2 rounded-lg font-bold">Fermer</button>' +
          '</div>';
      } else if (data.mpesa_status === 'demo') {
        // Mode demo
        body.innerHTML = '<div class="text-center py-4">' +
          '<div class="w-20 h-20 bg-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4">' +
          '<i class="fas fa-flask text-white text-3xl"></i></div>' +
          '<h4 class="text-lg font-bold text-yellow-400">Mode Demonstration</h4>' +
          '<p class="text-gray-400 mt-2 text-sm">Les credentials M-Pesa ne sont pas encore configurees en production.</p>' +
          '<p class="text-gray-400 mt-1 text-sm">Transaction enregistree: <span class="text-white">' + data.transaction_id + '</span></p>' +
          '<div class="mt-4 flex gap-2">' +
          '<button onclick="simulerPaiement(\'' + data.transaction_id + '\')" class="flex-1 bg-green-600 hover:bg-green-500 px-4 py-2 rounded-lg text-sm font-bold"><i class="fas fa-check mr-1"></i>Simuler succes</button>' +
          '<button onclick="closeMpesaModal()" class="flex-1 bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg text-sm">Fermer</button>' +
          '</div></div>';
      } else {
        // Pending
        body.innerHTML = '<div class="text-center py-4">' +
          '<div class="w-20 h-20 bg-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4">' +
          '<i class="fas fa-clock text-white text-3xl"></i></div>' +
          '<h4 class="text-lg font-bold text-yellow-400">En attente</h4>' +
          '<p class="text-gray-400 mt-2 text-sm">' + (data.message || 'Paiement en cours de traitement') + '</p>' +
          '<button onclick="closeMpesaModal(); loadEleve(currentEleve.id);" class="mt-4 bg-gray-600 hover:bg-gray-500 px-6 py-2 rounded-lg">Fermer</button>' +
          '</div>';
      }
    } else {
      // Echec
      alert('Erreur: ' + (data.message || 'Impossible de traiter le paiement'));
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-lock mr-2"></i>Confirmer le paiement';
    }
  } catch (err) {
    alert('Erreur de connexion au serveur');
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-lock mr-2"></i>Confirmer le paiement';
  }
}

async function simulerPaiement(transactionId) {
  try {
    var res = await fetch('/api/paiement/confirmer/' + transactionId, { method: 'POST' });
    var data = await res.json();
    if (data.success) {
      var body = document.getElementById('mpesaModalBody');
      body.innerHTML = '<div class="text-center py-4">' +
        '<div class="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">' +
        '<i class="fas fa-check text-white text-3xl"></i></div>' +
        '<h4 class="text-xl font-bold text-green-400">Paiement confirme !</h4>' +
        '<p class="text-gray-400 mt-2">' + formatCDF(pendingMontant) + '</p>' +
        '<button onclick="closeMpesaModal(); loadEleve(currentEleve.id);" class="mt-4 bg-green-600 hover:bg-green-500 px-6 py-2 rounded-lg font-bold">Fermer</button>' +
        '</div>';
    }
  } catch (err) {
    alert('Erreur lors de la simulation');
  }
}
