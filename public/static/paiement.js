// =============================================
// EDAP ISP GOMBE - Paiement MaishaPay
// Mode: Sandbox (Test)
// Devises: CDF, USD
// =============================================

var currentEleve = null;
var fraisData = null;

document.addEventListener('DOMContentLoaded', async function() {
  var user = JSON.parse(localStorage.getItem('edap_user') || '{}');
  var urlParams = new URLSearchParams(window.location.search);
  var eleveId = urlParams.get('eleve');
  
  // Vérifier si on revient d'un paiement MaishaPay
  if (urlParams.get('success') === '1') {
    showPaymentResult('success', urlParams.get('ref'));
  } else if (urlParams.get('error')) {
    showPaymentResult('error', urlParams.get('ref'), urlParams.get('error'));
  } else if (eleveId) {
    await loadEleve(eleveId);
  } else {
    showSelectEleve();
  }
});

function showPaymentResult(type, ref, errorMsg) {
  var app = document.getElementById('paiementApp');
  var html = '<div class="glass rounded-xl p-8 max-w-lg mx-auto mt-8 text-center">';
  
  if (type === 'success') {
    html += '<div class="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">';
    html += '<i class="fas fa-check text-white text-3xl"></i></div>';
    html += '<h3 class="text-2xl font-bold text-green-400 mb-2">Paiement reussi !</h3>';
    html += '<p class="text-gray-400">Votre paiement a ete confirme avec succes via MaishaPay.</p>';
    if (ref) html += '<p class="text-xs text-gray-500 mt-2">Ref: ' + ref + '</p>';
  } else {
    html += '<div class="w-20 h-20 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-4">';
    html += '<i class="fas fa-times text-white text-3xl"></i></div>';
    html += '<h3 class="text-2xl font-bold text-red-400 mb-2">Paiement echoue</h3>';
    html += '<p class="text-gray-400">Le paiement n\'a pas pu etre traite.</p>';
    if (errorMsg) html += '<p class="text-sm text-red-300 mt-2">' + errorMsg.replace(/_/g, ' ') + '</p>';
    if (ref) html += '<p class="text-xs text-gray-500 mt-2">Ref: ' + ref + '</p>';
  }
  
  html += '<button onclick="window.location.href=\'/paiement\'" class="mt-6 bg-yellow-500 hover:bg-yellow-400 text-gray-900 px-6 py-3 rounded-lg font-bold transition">';
  html += '<i class="fas fa-arrow-left mr-2"></i>Retour aux paiements</button>';
  html += '</div>';
  app.innerHTML = html;
}

function formatCDF(montant) {
  return new Intl.NumberFormat('fr-CD', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(montant) + ' FC';
}

function formatMontant(montant, devise) {
  if (devise === 'USD') {
    return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(montant) + ' $';
  }
  return formatCDF(montant);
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
  html += '<div class="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-2xl">';
  html += '<i class="fas fa-wallet"></i></div>';
  html += '<div>';
  html += '<h2 class="text-xl font-bold">' + e.nom + ' ' + (e.prenom || '') + '</h2>';
  html += '<p class="text-gray-400">' + (e.classe_nom || '') + ' | Matricule: ' + e.matricule + '</p>';
  html += '<p class="text-sm text-blue-400 mt-1"><i class="fas fa-shield-alt mr-1"></i>Paiement securise via MaishaPay</p>';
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
      html += 'class="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap">';
      html += '<i class="fas fa-wallet mr-1"></i>Payer via MaishaPay';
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
      var modeIcon = 'fas fa-wallet';
      html += '<div class="bg-gray-800 rounded-lg p-3 flex items-center justify-between text-sm">';
      html += '<div>';
      html += '<p class="font-medium"><i class="' + modeIcon + ' text-blue-400 mr-1"></i>' + p.type_frais_nom + '</p>';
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
  
  // Modal MaishaPay (hidden by default)
  html += '<div id="maishapayModal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black bg-opacity-75 p-4">';
  html += '<div class="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md">';
  html += '<div class="text-center mb-6">';
  html += '<div class="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">';
  html += '<i class="fas fa-wallet text-white text-2xl"></i></div>';
  html += '<h3 class="text-xl font-bold">Paiement MaishaPay</h3>';
  html += '<p class="text-gray-400 text-sm">Mobile Money / Carte bancaire</p>';
  html += '</div>';
  html += '<div id="maishapayModalBody"></div>';
  html += '<button onclick="closeMaishapayModal()" class="w-full mt-4 bg-gray-700 hover:bg-gray-600 py-2 rounded-lg text-sm">Annuler</button>';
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
  
  var modal = document.getElementById('maishapayModal');
  var body = document.getElementById('maishapayModalBody');
  
  var html = '';
  html += '<div class="bg-gray-800 rounded-lg p-4 mb-4">';
  html += '<p class="text-sm text-gray-400">Frais a payer</p>';
  html += '<p class="font-bold text-lg">' + description + '</p>';
  html += '<p class="text-2xl font-bold text-blue-400 mt-1">' + formatCDF(montant) + '</p>';
  html += '</div>';
  
  html += '<div class="space-y-4">';
  
  // Choix de devise
  html += '<div>';
  html += '<label class="block text-sm text-gray-400 mb-2">Devise de paiement</label>';
  html += '<div class="grid grid-cols-2 gap-2">';
  html += '<button type="button" onclick="selectDevise(\'CDF\')" id="btn-CDF" class="border-2 border-blue-500 bg-blue-900 bg-opacity-30 text-white px-3 py-2 rounded-lg text-sm font-medium transition text-center">';
  html += '<i class="fas fa-money-bill-wave mr-1"></i>CDF (Franc Congolais)</button>';
  html += '<button type="button" onclick="selectDevise(\'USD\')" id="btn-USD" class="border-2 border-gray-600 bg-gray-800 text-gray-300 px-3 py-2 rounded-lg text-sm font-medium transition text-center">';
  html += '<i class="fas fa-dollar-sign mr-1"></i>USD (Dollar)</button>';
  html += '</div>';
  html += '</div>';
  
  html += '<div class="bg-gray-800 rounded-lg p-3 text-sm">';
  html += '<p class="text-gray-400"><i class="fas fa-info-circle text-blue-400 mr-1"></i>Vous serez redirige vers la page securisee MaishaPay pour completer le paiement via Mobile Money (Airtel, Vodacom, Orange) ou carte bancaire.</p>';
  html += '</div>';
  
  html += '<button onclick="executerPaiementMaishaPay()" id="btnPayMaishaPay" ';
  html += 'class="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-lg font-bold text-lg transition">';
  html += '<i class="fas fa-lock mr-2"></i>Payer maintenant';
  html += '</button>';
  html += '</div>';
  
  body.innerHTML = html;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

var selectedDevise = 'CDF';

function selectDevise(devise) {
  selectedDevise = devise;
  var btnCDF = document.getElementById('btn-CDF');
  var btnUSD = document.getElementById('btn-USD');
  
  if (devise === 'CDF') {
    btnCDF.className = 'border-2 border-blue-500 bg-blue-900 bg-opacity-30 text-white px-3 py-2 rounded-lg text-sm font-medium transition text-center';
    btnUSD.className = 'border-2 border-gray-600 bg-gray-800 text-gray-300 px-3 py-2 rounded-lg text-sm font-medium transition text-center';
  } else {
    btnUSD.className = 'border-2 border-blue-500 bg-blue-900 bg-opacity-30 text-white px-3 py-2 rounded-lg text-sm font-medium transition text-center';
    btnCDF.className = 'border-2 border-gray-600 bg-gray-800 text-gray-300 px-3 py-2 rounded-lg text-sm font-medium transition text-center';
  }
}

function closeMaishapayModal() {
  var modal = document.getElementById('maishapayModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

async function executerPaiementMaishaPay() {
  // Désactiver le bouton
  var btn = document.getElementById('btnPayMaishaPay');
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
        devise: selectedDevise
      })
    });
    var data = await res.json();
    
    if (data.success) {
      // Créer un formulaire invisible et le soumettre pour rediriger vers MaishaPay
      var form = document.createElement('form');
      form.method = 'POST';
      form.action = data.checkout_url;
      form.style.display = 'none';
      
      // Ajouter les champs du formulaire
      var formData = data.form_data;
      for (var key in formData) {
        if (formData.hasOwnProperty(key)) {
          var input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = formData[key];
          form.appendChild(input);
        }
      }
      
      document.body.appendChild(form);
      
      // Afficher un message avant la redirection
      var body = document.getElementById('maishapayModalBody');
      body.innerHTML = '<div class="text-center py-4">' +
        '<div class="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">' +
        '<i class="fas fa-spinner fa-spin text-white text-2xl"></i></div>' +
        '<h4 class="text-lg font-bold text-blue-400">Redirection vers MaishaPay...</h4>' +
        '<p class="text-gray-400 mt-2 text-sm">Vous allez etre redirige vers la page de paiement securisee MaishaPay.</p>' +
        '<p class="text-gray-500 mt-1 text-xs">Ref: ' + data.transaction_id + '</p>' +
        '</div>';
      
      // Soumettre le formulaire après un court délai
      setTimeout(function() {
        form.submit();
      }, 1500);
    } else {
      alert('Erreur: ' + (data.message || 'Impossible de traiter le paiement'));
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-lock mr-2"></i>Payer maintenant';
    }
  } catch (err) {
    alert('Erreur de connexion au serveur');
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-lock mr-2"></i>Payer maintenant';
  }
}

async function simulerPaiement(transactionId) {
  try {
    var res = await fetch('/api/paiement/confirmer/' + transactionId, { method: 'POST' });
    var data = await res.json();
    if (data.success) {
      var body = document.getElementById('maishapayModalBody');
      body.innerHTML = '<div class="text-center py-4">' +
        '<div class="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">' +
        '<i class="fas fa-check text-white text-3xl"></i></div>' +
        '<h4 class="text-xl font-bold text-green-400">Paiement confirme !</h4>' +
        '<p class="text-gray-400 mt-2">' + formatCDF(pendingMontant) + '</p>' +
        '<button onclick="closeMaishapayModal(); loadEleve(currentEleve.id);" class="mt-4 bg-green-600 hover:bg-green-500 px-6 py-2 rounded-lg font-bold">Fermer</button>' +
        '</div>';
    }
  } catch (err) {
    alert('Erreur lors de la simulation');
  }
}
