// =============================================
// EDAP ISP GOMBE - Application Dashboard
// =============================================

const API = '';
let currentUser = null;
let currentSection = 'dashboard';

// === INITIALISATION ===
document.addEventListener('DOMContentLoaded', () => {
  const user = localStorage.getItem('edap_user');
  const token = localStorage.getItem('edap_token');
  if (!user || !token) { window.location.href = '/'; return; }
  currentUser = JSON.parse(user);
  setupUI();
  loadSection('dashboard');
});

function setupUI() {
  document.getElementById('userName').textContent = `${currentUser.prenom} ${currentUser.nom}`;
  document.getElementById('userEmail').textContent = currentUser.email;
  document.getElementById('userAvatar').textContent = currentUser.prenom[0];
  document.getElementById('userRole').textContent = currentUser.role === 'administrateur' ? 'Administrateur' : currentUser.role === 'enseignant' ? 'Enseignant' : 'Parent';
  
  const nav = document.getElementById('sidebarNav');
  const menus = getMenus();
  nav.innerHTML = menus.map(m => `
    <button onclick="loadSection('${m.id}')" id="nav-${m.id}" 
      class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-300 hover:bg-gray-700 hover:text-white transition mb-1 text-sm">
      <i class="${m.icon} w-5 text-center"></i><span>${m.label}</span>
    </button>
  `).join('');
}

function getMenus() {
  const base = [{ id: 'dashboard', icon: 'fas fa-tachometer-alt', label: 'Tableau de Bord' }];
  if (currentUser.role === 'administrateur') {
    return [...base,
      { id: 'eleves', icon: 'fas fa-user-graduate', label: 'Eleves' },
      { id: 'classes', icon: 'fas fa-school', label: 'Classes' },
      { id: 'enseignants', icon: 'fas fa-chalkboard-teacher', label: 'Enseignants' },
      { id: 'parents', icon: 'fas fa-users', label: 'Parents' },
      { id: 'cours', icon: 'fas fa-book', label: 'Cours' },
      { id: 'notes-admin', icon: 'fas fa-edit', label: 'Notes' },
      { id: 'paiements-admin', icon: 'fas fa-money-bill-wave', label: 'Paiements' },
      { id: 'bulletins', icon: 'fas fa-file-alt', label: 'Bulletins' },
    ];
  } else if (currentUser.role === 'enseignant') {
    return [...base,
      { id: 'mes-classes', icon: 'fas fa-school', label: 'Mes Classes' },
      { id: 'saisie-notes', icon: 'fas fa-edit', label: 'Saisie des Notes' },
      { id: 'bulletins', icon: 'fas fa-file-alt', label: 'Bulletins' },
    ];
  } else {
    return [...base,
      { id: 'mes-enfants', icon: 'fas fa-child', label: 'Mes Enfants' },
      { id: 'notes-parent', icon: 'fas fa-chart-bar', label: 'Notes' },
      { id: 'paiements-parent', icon: 'fas fa-credit-card', label: 'Paiements' },
      { id: 'bulletins', icon: 'fas fa-file-alt', label: 'Bulletins' },
    ];
  }
}

function loadSection(section) {
  currentSection = section;
  document.querySelectorAll('#sidebarNav button').forEach(b => b.classList.remove('bg-yellow-500', 'bg-opacity-20', 'text-yellow-400'));
  const activeBtn = document.getElementById(`nav-${section}`);
  if (activeBtn) activeBtn.classList.add('bg-yellow-500', 'bg-opacity-20', 'text-yellow-400');
  
  const main = document.getElementById('mainContent');
  switch(section) {
    case 'dashboard': loadDashboard(main); break;
    case 'eleves': loadEleves(main); break;
    case 'classes': loadClasses(main); break;
    case 'enseignants': loadUtilisateurs(main, 2, 'Enseignants'); break;
    case 'parents': loadUtilisateurs(main, 3, 'Parents'); break;
    case 'cours': loadCours(main); break;
    case 'notes-admin': loadNotesAdmin(main); break;
    case 'paiements-admin': loadPaiementsAdmin(main); break;
    case 'bulletins': loadBulletins(main); break;
    case 'mes-classes': loadMesClasses(main); break;
    case 'saisie-notes': loadSaisieNotes(main); break;
    case 'mes-enfants': loadMesEnfants(main); break;
    case 'notes-parent': loadNotesParent(main); break;
    case 'paiements-parent': loadPaiementsParent(main); break;
    default: main.innerHTML = '<p class="text-gray-400">Section en cours de developpement...</p>';
  }
}

function logout() {
  localStorage.removeItem('edap_token');
  localStorage.removeItem('edap_user');
  window.location.href = '/';
}

// === HELPERS ===
async function api(url, options = {}) {
  try {
    const res = await fetch(API + url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers }
    });
    return await res.json();
  } catch(e) { return { success: false, message: 'Erreur reseau' }; }
}

function card(title, value, icon, color) {
  return `<div class="bg-gray-800 border border-gray-700 rounded-xl p-5">
    <div class="flex items-center justify-between">
      <div><p class="text-gray-400 text-sm">${title}</p><p class="text-2xl font-bold mt-1">${value}</p></div>
      <div class="w-12 h-12 ${color} rounded-xl flex items-center justify-center"><i class="${icon} text-xl"></i></div>
    </div>
  </div>`;
}

function pageHeader(title, subtitle, actions = '') {
  return `<div class="flex items-center justify-between mb-6">
    <div><h1 class="text-2xl font-bold">${title}</h1><p class="text-gray-400 text-sm">${subtitle}</p></div>
    <div class="flex gap-3">${actions}</div>
  </div>`;
}

function showToast(msg, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-lg text-white font-medium shadow-lg ${type === 'success' ? 'bg-green-600' : 'bg-red-600'}`;
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// === DASHBOARD ===
async function loadDashboard(main) {
  main.innerHTML = '<div class="flex items-center justify-center py-20"><i class="fas fa-spinner fa-spin text-3xl text-yellow-400"></i></div>';
  
  if (currentUser.role === 'administrateur') {
    const data = await api('/api/admin/stats');
    if (!data.success) { main.innerHTML = '<p class="text-red-400">Erreur chargement</p>'; return; }
    const s = data.stats;
    main.innerHTML = `
      ${pageHeader('Tableau de Bord', 'Vue d\'ensemble du systeme EDAP ISP Gombe')}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        ${card('Eleves inscrits', s.eleves, 'fas fa-user-graduate', 'bg-blue-600')}
        ${card('Enseignants', s.enseignants, 'fas fa-chalkboard-teacher', 'bg-green-600')}
        ${card('Parents', s.parents, 'fas fa-users', 'bg-purple-600')}
        ${card('Classes', s.classes, 'fas fa-school', 'bg-orange-600')}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        ${card('Total Paiements', (s.total_paiements || 0) + ' USD', 'fas fa-dollar-sign', 'bg-yellow-600')}
        ${card('Annee Scolaire', '2025-2026', 'fas fa-calendar', 'bg-indigo-600')}
      </div>
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-6">
        <h3 class="font-bold mb-4"><i class="fas fa-bolt text-yellow-400 mr-2"></i>Actions rapides</h3>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button onclick="loadSection('eleves')" class="bg-blue-600 hover:bg-blue-500 p-3 rounded-lg text-sm transition"><i class="fas fa-user-plus mr-2"></i>Inscrire un eleve</button>
          <button onclick="loadSection('paiements-admin')" class="bg-green-600 hover:bg-green-500 p-3 rounded-lg text-sm transition"><i class="fas fa-money-bill mr-2"></i>Paiements</button>
          <button onclick="loadSection('bulletins')" class="bg-purple-600 hover:bg-purple-500 p-3 rounded-lg text-sm transition"><i class="fas fa-file-alt mr-2"></i>Bulletins</button>
          <button onclick="loadSection('cours')" class="bg-orange-600 hover:bg-orange-500 p-3 rounded-lg text-sm transition"><i class="fas fa-book mr-2"></i>Cours</button>
        </div>
      </div>`;
  } else if (currentUser.role === 'enseignant') {
    const data = await api(`/api/enseignant/mes-classes/${currentUser.id}`);
    main.innerHTML = `
      ${pageHeader('Tableau de Bord Enseignant', 'Bienvenue, Prof. ' + currentUser.nom)}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        ${card('Mes Classes', data.success ? data.classes.length : 0, 'fas fa-school', 'bg-blue-600')}
        ${card('Role', 'Enseignant', 'fas fa-chalkboard-teacher', 'bg-green-600')}
        ${card('Annee', '2025-2026', 'fas fa-calendar', 'bg-purple-600')}
      </div>
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-6">
        <h3 class="font-bold mb-4"><i class="fas fa-bolt text-yellow-400 mr-2"></i>Actions rapides</h3>
        <div class="grid grid-cols-2 gap-3">
          <button onclick="loadSection('saisie-notes')" class="bg-blue-600 hover:bg-blue-500 p-4 rounded-lg transition"><i class="fas fa-edit mr-2"></i>Saisir des Notes</button>
          <button onclick="loadSection('bulletins')" class="bg-purple-600 hover:bg-purple-500 p-4 rounded-lg transition"><i class="fas fa-file-alt mr-2"></i>Voir les Bulletins</button>
        </div>
      </div>`;
  } else {
    const data = await api(`/api/parent/mes-enfants/${currentUser.id}`);
    const enfants = data.success ? data.enfants : [];
    main.innerHTML = `
      ${pageHeader('Espace Parent', 'Bienvenue, ' + currentUser.prenom + ' ' + currentUser.nom)}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        ${card('Mes Enfants', enfants.length, 'fas fa-child', 'bg-blue-600')}
        ${card('Role', 'Parent', 'fas fa-users', 'bg-green-600')}
        ${card('Annee', '2025-2026', 'fas fa-calendar', 'bg-purple-600')}
      </div>
      ${enfants.length ? `<div class="bg-gray-800 border border-gray-700 rounded-xl p-6">
        <h3 class="font-bold mb-4"><i class="fas fa-child text-yellow-400 mr-2"></i>Mes Enfants</h3>
        <div class="grid gap-3">${enfants.map(e => `
          <div class="bg-gray-700 rounded-lg p-4 flex items-center justify-between">
            <div><p class="font-bold">${e.nom} ${e.postnom || ''} ${e.prenom}</p><p class="text-sm text-gray-400">${e.classe_nom} | ${e.matricule}</p></div>
            <div class="flex gap-2">
              <button onclick="loadNotesEnfant(${e.id})" class="bg-blue-600 px-3 py-1 rounded text-sm hover:bg-blue-500"><i class="fas fa-chart-bar mr-1"></i>Notes</button>
              <a href="/paiement?eleve=${e.id}" class="bg-green-600 px-3 py-1 rounded text-sm hover:bg-green-500"><i class="fas fa-credit-card mr-1"></i>Payer</a>
              <a href="/bulletin?eleve=${e.id}" class="bg-purple-600 px-3 py-1 rounded text-sm hover:bg-purple-500"><i class="fas fa-file-alt mr-1"></i>Bulletin</a>
            </div>
          </div>`).join('')}
        </div>
      </div>` : '<p class="text-gray-400">Aucun enfant enregistre.</p>'}`;
  }
}

// === ELEVES (ADMIN) ===
async function loadEleves(main) {
  main.innerHTML = '<div class="flex items-center justify-center py-20"><i class="fas fa-spinner fa-spin text-3xl text-yellow-400"></i></div>';
  const [elevesData, classesData] = await Promise.all([
    api('/api/admin/eleves'), api('/api/admin/classes')
  ]);
  
  const eleves = elevesData.success ? elevesData.eleves : [];
  const classes = classesData.success ? classesData.classes : [];
  
  main.innerHTML = `
    ${pageHeader('Gestion des Eleves', `${eleves.length} eleves inscrits`,
      `<button onclick="showAddEleveModal()" class="bg-yellow-500 hover:bg-yellow-400 text-gray-900 px-4 py-2 rounded-lg font-medium"><i class="fas fa-plus mr-2"></i>Inscrire un eleve</button>`
    )}
    <div class="mb-4 flex gap-3">
      <select id="filterClasse" onchange="filterEleves()" class="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-sm">
        <option value="">Toutes les classes</option>
        ${classes.map(c => `<option value="${c.id}">${c.nom}</option>`).join('')}
      </select>
      <input type="text" id="searchEleve" placeholder="Rechercher..." oninput="filterEleves()" class="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-sm flex-1">
    </div>
    <div class="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-700"><tr>
          <th class="px-4 py-3 text-left">Matricule</th>
          <th class="px-4 py-3 text-left">Nom Complet</th>
          <th class="px-4 py-3 text-left">Sexe</th>
          <th class="px-4 py-3 text-left">Classe</th>
          <th class="px-4 py-3 text-left">Parent</th>
          <th class="px-4 py-3 text-center">Actions</th>
        </tr></thead>
        <tbody id="elevesTableBody">${eleves.map(e => `
          <tr class="border-t border-gray-700 hover:bg-gray-750 eleve-row" data-classe="${e.classe_id}" data-search="${(e.nom+' '+e.prenom+' '+e.matricule).toLowerCase()}">
            <td class="px-4 py-3 font-mono text-xs text-yellow-400">${e.matricule}</td>
            <td class="px-4 py-3 font-medium">${e.nom} ${e.postnom || ''} ${e.prenom}</td>
            <td class="px-4 py-3"><span class="px-2 py-0.5 rounded text-xs ${e.sexe === 'M' ? 'bg-blue-600' : 'bg-pink-600'}">${e.sexe}</span></td>
            <td class="px-4 py-3 text-gray-400">${e.classe_nom || '-'}</td>
            <td class="px-4 py-3 text-gray-400">${e.parent_nom ? e.parent_nom + ' ' + e.parent_prenom : '-'}</td>
            <td class="px-4 py-3 text-center">
              <a href="/bulletin?eleve=${e.id}" class="text-purple-400 hover:text-purple-300 mr-3" title="Bulletin"><i class="fas fa-file-alt"></i></a>
              <a href="/paiement?eleve=${e.id}" class="text-green-400 hover:text-green-300 mr-3" title="Paiements"><i class="fas fa-money-bill"></i></a>
              <button onclick="deleteEleve(${e.id})" class="text-red-400 hover:text-red-300" title="Supprimer"><i class="fas fa-trash"></i></button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <!-- Modal Ajout Eleve -->
    <div id="addEleveModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70">
      <div class="bg-gray-800 rounded-xl p-6 w-full max-w-lg mx-4 border border-gray-700">
        <h3 class="text-xl font-bold mb-4"><i class="fas fa-user-plus text-yellow-400 mr-2"></i>Inscrire un Eleve</h3>
        <form onsubmit="submitEleve(event)" class="grid grid-cols-2 gap-3">
          <input name="nom" required placeholder="Nom *" class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
          <input name="postnom" placeholder="Post-nom" class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
          <input name="prenom" required placeholder="Prenom *" class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
          <select name="sexe" required class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
            <option value="">Sexe *</option><option value="M">Masculin</option><option value="F">Feminin</option>
          </select>
          <input name="date_naissance" type="date" required class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
          <input name="lieu_naissance" placeholder="Lieu naissance" class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
          <select name="classe_id" required class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm col-span-2">
            <option value="">Classe *</option>
            ${classes.map(c => `<option value="${c.id}">${c.nom}</option>`).join('')}
          </select>
          <input name="adresse" placeholder="Adresse" class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm col-span-2">
          <div class="col-span-2 flex gap-3 mt-2">
            <button type="button" onclick="document.getElementById('addEleveModal').classList.add('hidden')" class="flex-1 bg-gray-600 py-2 rounded-lg">Annuler</button>
            <button type="submit" class="flex-1 bg-yellow-500 text-gray-900 py-2 rounded-lg font-bold">Inscrire</button>
          </div>
        </form>
      </div>
    </div>`;
}

function showAddEleveModal() { document.getElementById('addEleveModal').classList.remove('hidden'); }

async function submitEleve(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = Object.fromEntries(fd);
  const res = await api('/api/admin/eleves', { method: 'POST', body: JSON.stringify(body) });
  if (res.success) { showToast('Eleve inscrit: ' + res.matricule); loadSection('eleves'); }
  else showToast(res.message || 'Erreur', 'error');
}

async function deleteEleve(id) {
  if (!confirm('Supprimer cet eleve ?')) return;
  const res = await api(`/api/admin/eleves/${id}`, { method: 'DELETE' });
  if (res.success) { showToast('Eleve supprime'); loadSection('eleves'); }
  else showToast('Erreur', 'error');
}

function filterEleves() {
  const classe = document.getElementById('filterClasse').value;
  const search = document.getElementById('searchEleve').value.toLowerCase();
  document.querySelectorAll('.eleve-row').forEach(row => {
    const matchClasse = !classe || row.dataset.classe === classe;
    const matchSearch = !search || row.dataset.search.includes(search);
    row.style.display = matchClasse && matchSearch ? '' : 'none';
  });
}

// === CLASSES (ADMIN) ===
async function loadClasses(main) {
  main.innerHTML = '<div class="flex items-center justify-center py-20"><i class="fas fa-spinner fa-spin text-3xl text-yellow-400"></i></div>';
  const data = await api('/api/admin/classes');
  const classes = data.success ? data.classes : [];
  
  main.innerHTML = `
    ${pageHeader('Gestion des Classes', `${classes.length} classes`)}
    <div class="grid gap-4">${classes.map(c => `
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-5 flex items-center justify-between">
        <div>
          <h4 class="font-bold text-lg">${c.nom}</h4>
          <p class="text-gray-400 text-sm">${c.section_nom || ''} | ${c.annee || ''}</p>
          <p class="text-gray-500 text-xs mt-1">Titulaire: ${c.titulaire_nom ? c.titulaire_nom + ' ' + c.titulaire_prenom : 'Non assigne'}</p>
        </div>
        <div class="text-center">
          <p class="text-3xl font-bold text-yellow-400">${c.nb_eleves}</p>
          <p class="text-xs text-gray-400">eleves</p>
        </div>
      </div>`).join('')}
    </div>`;
}

// === UTILISATEURS (ADMIN) ===
async function loadUtilisateurs(main, roleId, title) {
  main.innerHTML = '<div class="flex items-center justify-center py-20"><i class="fas fa-spinner fa-spin text-3xl text-yellow-400"></i></div>';
  const data = await api(`/api/admin/utilisateurs?role_id=${roleId}`);
  const users = data.success ? data.utilisateurs : [];
  
  main.innerHTML = `
    ${pageHeader('Gestion des ' + title, `${users.length} ${title.toLowerCase()}`,
      `<button onclick="showAddUserModal(${roleId})" class="bg-yellow-500 hover:bg-yellow-400 text-gray-900 px-4 py-2 rounded-lg font-medium"><i class="fas fa-plus mr-2"></i>Ajouter</button>`
    )}
    <div class="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-700"><tr>
          <th class="px-4 py-3 text-left">Nom</th><th class="px-4 py-3 text-left">Email</th>
          <th class="px-4 py-3 text-left">Telephone</th><th class="px-4 py-3 text-center">Statut</th>
        </tr></thead>
        <tbody>${users.map(u => `
          <tr class="border-t border-gray-700">
            <td class="px-4 py-3 font-medium">${u.nom} ${u.prenom}</td>
            <td class="px-4 py-3 text-gray-400">${u.email}</td>
            <td class="px-4 py-3 text-gray-400">${u.telephone || '-'}</td>
            <td class="px-4 py-3 text-center"><span class="px-2 py-0.5 rounded text-xs ${u.actif ? 'bg-green-600' : 'bg-red-600'}">${u.actif ? 'Actif' : 'Inactif'}</span></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div id="addUserModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70">
      <div class="bg-gray-800 rounded-xl p-6 w-full max-w-md mx-4 border border-gray-700">
        <h3 class="text-xl font-bold mb-4"><i class="fas fa-user-plus text-yellow-400 mr-2"></i>Ajouter un ${roleId === 2 ? 'Enseignant' : 'Parent'}</h3>
        <form onsubmit="submitUser(event, ${roleId})" class="space-y-3">
          <input name="nom" required placeholder="Nom *" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
          <input name="prenom" required placeholder="Prenom *" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
          <input name="email" type="email" required placeholder="Email *" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
          <input name="telephone" placeholder="Telephone" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
          <input name="mot_de_passe" placeholder="Mot de passe (defaut: edap2025)" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
          <div class="flex gap-3 mt-2">
            <button type="button" onclick="document.getElementById('addUserModal').classList.add('hidden')" class="flex-1 bg-gray-600 py-2 rounded-lg">Annuler</button>
            <button type="submit" class="flex-1 bg-yellow-500 text-gray-900 py-2 rounded-lg font-bold">Ajouter</button>
          </div>
        </form>
      </div>
    </div>`;
}

function showAddUserModal(roleId) { document.getElementById('addUserModal').classList.remove('hidden'); }

async function submitUser(e, roleId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = { ...Object.fromEntries(fd), role_id: roleId };
  const res = await api('/api/admin/utilisateurs', { method: 'POST', body: JSON.stringify(body) });
  if (res.success) { showToast('Utilisateur ajoute'); loadSection(roleId === 2 ? 'enseignants' : 'parents'); }
  else showToast(res.message || 'Erreur', 'error');
}

// === COURS (ADMIN) ===
async function loadCours(main) {
  const data = await api('/api/admin/cours');
  const cours = data.success ? data.cours : [];
  
  // Grouper par domaine
  const grouped = {};
  cours.forEach(c => {
    const key = c.domaine_nom || 'Autre';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(c);
  });
  
  main.innerHTML = `
    ${pageHeader('Gestion des Cours', `${cours.length} cours`)}
    ${Object.entries(grouped).map(([dom, list]) => `
      <div class="mb-6">
        <h3 class="text-lg font-bold text-yellow-400 mb-3"><i class="fas fa-layer-group mr-2"></i>${dom}</h3>
        <div class="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
          <table class="w-full text-sm">
            <thead class="bg-gray-700"><tr>
              <th class="px-4 py-2 text-left">Cours</th>
              <th class="px-4 py-2 text-left">Sous-domaine</th>
              <th class="px-4 py-2 text-center">Max</th>
              <th class="px-4 py-2 text-left">Classe</th>
              <th class="px-4 py-2 text-left">Enseignant</th>
            </tr></thead>
            <tbody>${list.map(c => `
              <tr class="border-t border-gray-700">
                <td class="px-4 py-2 font-medium">${c.nom}</td>
                <td class="px-4 py-2 text-gray-400 text-xs">${c.sous_domaine_nom || ''}</td>
                <td class="px-4 py-2 text-center text-yellow-400 font-bold">${c.max_points}</td>
                <td class="px-4 py-2 text-gray-400">${c.classe_nom || ''}</td>
                <td class="px-4 py-2 text-gray-400">${c.enseignant_nom ? c.enseignant_nom + ' ' + c.enseignant_prenom : '-'}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`).join('')}`;
}

// === NOTES ADMIN ===
async function loadNotesAdmin(main) {
  main.innerHTML = `
    ${pageHeader('Gestion des Notes', 'Vue d\'ensemble des notes par classe')}
    <p class="text-gray-400">Pour saisir les notes, utilisez le module Enseignant. Ici vous pouvez consulter les notes saisies.</p>
    <div class="mt-4">
      <button onclick="loadSection('saisie-notes')" class="bg-yellow-500 text-gray-900 px-6 py-3 rounded-lg font-bold"><i class="fas fa-edit mr-2"></i>Acceder a la saisie des notes</button>
    </div>`;
}

// === PAIEMENTS ADMIN ===
async function loadPaiementsAdmin(main) {
  main.innerHTML = '<div class="flex items-center justify-center py-20"><i class="fas fa-spinner fa-spin text-3xl text-yellow-400"></i></div>';
  const data = await api('/api/admin/paiements');
  const paies = data.success ? data.paiements : [];
  
  const totalPaye = paies.filter(p => p.statut === 'paye').reduce((s, p) => s + p.montant, 0);
  const totalAttente = paies.filter(p => p.statut === 'en_attente').reduce((s, p) => s + p.montant, 0);
  
  main.innerHTML = `
    ${pageHeader('Gestion des Paiements', `${paies.length} transactions`)}
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      ${card('Total Encaisse', totalPaye + ' USD', 'fas fa-check-circle', 'bg-green-600')}
      ${card('En Attente', totalAttente + ' USD', 'fas fa-clock', 'bg-yellow-600')}
      ${card('Transactions', paies.length, 'fas fa-exchange-alt', 'bg-blue-600')}
    </div>
    <div class="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-700"><tr>
          <th class="px-4 py-3 text-left">Reference</th>
          <th class="px-4 py-3 text-left">Eleve</th>
          <th class="px-4 py-3 text-left">Type</th>
          <th class="px-4 py-3 text-right">Montant</th>
          <th class="px-4 py-3 text-center">Statut</th>
          <th class="px-4 py-3 text-left">Date</th>
        </tr></thead>
        <tbody>${paies.map(p => `
          <tr class="border-t border-gray-700">
            <td class="px-4 py-2 font-mono text-xs text-yellow-400">${p.reference_transaction || '-'}</td>
            <td class="px-4 py-2">${p.eleve_nom} ${p.eleve_prenom}</td>
            <td class="px-4 py-2 text-gray-400">${p.type_frais_nom}</td>
            <td class="px-4 py-2 text-right font-bold">${p.montant} ${p.devise}</td>
            <td class="px-4 py-2 text-center"><span class="px-2 py-0.5 rounded text-xs ${p.statut === 'paye' ? 'bg-green-600' : p.statut === 'en_attente' ? 'bg-yellow-600' : 'bg-red-600'}">${p.statut}</span></td>
            <td class="px-4 py-2 text-gray-400 text-xs">${p.date_paiement || '-'}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

// === BULLETINS ===
async function loadBulletins(main) {
  main.innerHTML = `
    ${pageHeader('Generation des Bulletins', 'Selectionnez un eleve pour generer son bulletin')}
    <div class="bg-gray-800 border border-gray-700 rounded-xl p-6">
      <a href="/bulletin" target="_blank" class="bg-yellow-500 text-gray-900 px-6 py-3 rounded-lg font-bold inline-block hover:bg-yellow-400 transition">
        <i class="fas fa-external-link-alt mr-2"></i>Ouvrir le generateur de bulletins
      </a>
    </div>`;
}

// === ENSEIGNANT: MES CLASSES ===
async function loadMesClasses(main) {
  const data = await api(`/api/enseignant/mes-classes/${currentUser.id}`);
  const classes = data.success ? data.classes : [];
  
  main.innerHTML = `
    ${pageHeader('Mes Classes', `${classes.length} classes`)}
    <div class="grid gap-4">${classes.map(c => `
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-5 flex items-center justify-between">
        <div>
          <h4 class="font-bold text-lg">${c.nom}</h4>
          <p class="text-gray-400 text-sm">${c.section_nom || ''}</p>
        </div>
        <div class="flex items-center gap-4">
          <div class="text-center"><p class="text-2xl font-bold text-yellow-400">${c.nb_eleves}</p><p class="text-xs text-gray-400">eleves</p></div>
          <button onclick="loadSaisieNotesClasse(${c.id})" class="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-sm"><i class="fas fa-edit mr-2"></i>Saisir notes</button>
        </div>
      </div>`).join('')}
    </div>`;
}

// === ENSEIGNANT: SAISIE NOTES ===
async function loadSaisieNotes(main) {
  const [classesData, periodesData] = await Promise.all([
    api(`/api/enseignant/mes-classes/${currentUser.id}`),
    api('/api/enseignant/periodes')
  ]);
  const classes = classesData.success ? classesData.classes : [];
  const periodes = periodesData.success ? periodesData.periodes : [];
  
  main.innerHTML = `
    ${pageHeader('Saisie des Notes', 'Selectionnez une classe, un cours et une periode')}
    <div class="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-6">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label class="block text-sm text-gray-400 mb-1">Classe</label>
          <select id="noteClasseSelect" onchange="onNoteClasseChange()" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">
            <option value="">Choisir une classe</option>
            ${classes.map(c => `<option value="${c.id}">${c.nom}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-sm text-gray-400 mb-1">Cours</label>
          <select id="noteCoursSelect" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">
            <option value="">Choisir d'abord une classe</option>
          </select>
        </div>
        <div>
          <label class="block text-sm text-gray-400 mb-1">Periode</label>
          <select id="notePeriodeSelect" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">
            ${periodes.map(p => `<option value="${p.id}">${p.nom}</option>`).join('')}
          </select>
        </div>
      </div>
      <button onclick="chargerNotesForm()" class="mt-4 bg-yellow-500 text-gray-900 px-6 py-2 rounded-lg font-bold"><i class="fas fa-search mr-2"></i>Charger</button>
    </div>
    <div id="notesFormContainer"></div>`;
}

async function onNoteClasseChange() {
  const classeId = document.getElementById('noteClasseSelect').value;
  const coursSelect = document.getElementById('noteCoursSelect');
  if (!classeId) { coursSelect.innerHTML = '<option value="">Choisir d\'abord une classe</option>'; return; }
  
  const data = await api(`/api/enseignant/mes-cours/${currentUser.id}?classe_id=${classeId}`);
  const cours = data.success ? data.cours : [];
  coursSelect.innerHTML = cours.map(c => `<option value="${c.id}" data-max="${c.max_points}">${c.nom} (max: ${c.max_points})</option>`).join('');
}

async function chargerNotesForm() {
  const classeId = document.getElementById('noteClasseSelect').value;
  const coursId = document.getElementById('noteCoursSelect').value;
  const periodeId = document.getElementById('notePeriodeSelect').value;
  if (!classeId || !coursId) { showToast('Selectionnez une classe et un cours', 'error'); return; }
  
  const coursSelect = document.getElementById('noteCoursSelect');
  const maxPoints = coursSelect.options[coursSelect.selectedIndex].dataset.max;
  
  const [elevesData, notesData] = await Promise.all([
    api(`/api/enseignant/eleves-classe/${classeId}`),
    api(`/api/enseignant/notes/${coursId}/${periodeId}`)
  ]);
  
  const eleves = elevesData.success ? elevesData.eleves : [];
  const notesExistantes = notesData.success ? notesData.notes : [];
  const notesMap = {};
  notesExistantes.forEach(n => { notesMap[n.eleve_id] = n; });
  
  const container = document.getElementById('notesFormContainer');
  container.innerHTML = `
    <div class="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
      <div class="bg-gray-700 px-4 py-3 flex justify-between items-center">
        <h3 class="font-bold"><i class="fas fa-edit text-yellow-400 mr-2"></i>Notes (Max: ${maxPoints})</h3>
        <button onclick="sauvegarderNotes(${coursId}, ${periodeId})" class="bg-green-600 hover:bg-green-500 px-4 py-2 rounded-lg text-sm font-bold"><i class="fas fa-save mr-2"></i>Sauvegarder</button>
      </div>
      <table class="w-full text-sm">
        <thead class="bg-gray-750"><tr>
          <th class="px-4 py-2 text-left">#</th>
          <th class="px-4 py-2 text-left">Nom Complet</th>
          <th class="px-4 py-2 text-center">Note / ${maxPoints}</th>
          <th class="px-4 py-2 text-left">Observation</th>
        </tr></thead>
        <tbody>${eleves.map((e, i) => {
          const existing = notesMap[e.id];
          return `<tr class="border-t border-gray-700" data-eleve-id="${e.id}">
            <td class="px-4 py-2 text-gray-400">${i + 1}</td>
            <td class="px-4 py-2 font-medium">${e.nom} ${e.postnom || ''} ${e.prenom}</td>
            <td class="px-4 py-2 text-center"><input type="number" min="0" max="${maxPoints}" step="0.5" value="${existing ? existing.note : ''}" class="note-input bg-gray-700 border border-gray-600 rounded px-2 py-1 w-20 text-center"></td>
            <td class="px-4 py-2"><input type="text" value="${existing ? existing.observation || '' : ''}" class="obs-input bg-gray-700 border border-gray-600 rounded px-2 py-1 w-full" placeholder="Observation"></td>
          </tr>`;
        }).join('')}
        </tbody>
      </table>
    </div>`;
}

async function sauvegarderNotes(coursId, periodeId) {
  const rows = document.querySelectorAll('#notesFormContainer tbody tr');
  const notes = [];
  rows.forEach(row => {
    const eleveId = row.dataset.eleveId;
    const note = row.querySelector('.note-input').value;
    const obs = row.querySelector('.obs-input').value;
    if (note !== '') notes.push({ eleve_id: parseInt(eleveId), note: parseFloat(note), observation: obs });
  });
  
  if (notes.length === 0) { showToast('Aucune note a sauvegarder', 'error'); return; }
  
  const res = await api('/api/enseignant/notes', {
    method: 'POST',
    body: JSON.stringify({ notes, cours_id: coursId, periode_id: periodeId, saisie_par: currentUser.id })
  });
  
  if (res.success) showToast(res.message || 'Notes sauvegardees');
  else showToast(res.message || 'Erreur', 'error');
}

function loadSaisieNotesClasse(classeId) {
  loadSection('saisie-notes');
  setTimeout(() => {
    const sel = document.getElementById('noteClasseSelect');
    if (sel) { sel.value = classeId; onNoteClasseChange(); }
  }, 500);
}

// === PARENT: MES ENFANTS ===
async function loadMesEnfants(main) {
  const data = await api(`/api/parent/mes-enfants/${currentUser.id}`);
  const enfants = data.success ? data.enfants : [];
  
  main.innerHTML = `
    ${pageHeader('Mes Enfants', `${enfants.length} enfant(s)`)}
    <div class="grid gap-4">${enfants.map(e => `
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-5">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h4 class="font-bold text-lg">${e.nom} ${e.postnom || ''} ${e.prenom}</h4>
            <p class="text-gray-400 text-sm">${e.classe_nom} | Matricule: ${e.matricule} | Sexe: ${e.sexe}</p>
          </div>
          <div class="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center text-gray-900 font-bold text-xl">${e.prenom[0]}</div>
        </div>
        <div class="flex gap-3">
          <button onclick="loadNotesEnfant(${e.id})" class="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-sm"><i class="fas fa-chart-bar mr-2"></i>Voir les Notes</button>
          <a href="/paiement?eleve=${e.id}" class="bg-green-600 hover:bg-green-500 px-4 py-2 rounded-lg text-sm"><i class="fas fa-credit-card mr-2"></i>Payer les Frais</a>
          <a href="/bulletin?eleve=${e.id}" class="bg-purple-600 hover:bg-purple-500 px-4 py-2 rounded-lg text-sm"><i class="fas fa-file-alt mr-2"></i>Bulletin</a>
        </div>
      </div>`).join('')}
    </div>`;
}

// === PARENT: NOTES ===
async function loadNotesParent(main) {
  const data = await api(`/api/parent/mes-enfants/${currentUser.id}`);
  const enfants = data.success ? data.enfants : [];
  
  main.innerHTML = `
    ${pageHeader('Notes de mes Enfants', 'Selectionnez un enfant')}
    <div class="mb-4">
      <select id="parentEnfantSelect" onchange="loadNotesEnfant(this.value)" class="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2">
        <option value="">Choisir un enfant</option>
        ${enfants.map(e => `<option value="${e.id}">${e.nom} ${e.prenom} - ${e.classe_nom}</option>`).join('')}
      </select>
    </div>
    <div id="notesEnfantContainer"></div>`;
}

async function loadNotesEnfant(eleveId) {
  if (!eleveId) return;
  const data = await api(`/api/parent/notes-enfant/${eleveId}`);
  const notes = data.success ? data.notes : [];
  
  const container = document.getElementById('notesEnfantContainer') || document.getElementById('mainContent');
  
  // Grouper par domaine
  const grouped = {};
  notes.forEach(n => {
    const key = n.domaine_nom || 'Autre';
    if (!grouped[key]) grouped[key] = {};
    if (!grouped[key][n.cours_nom]) grouped[key][n.cours_nom] = { max: n.max_points, notes: {} };
    grouped[key][n.cours_nom].notes[n.periode_nom] = n.note;
  });
  
  let html = '';
  for (const [dom, cours] of Object.entries(grouped)) {
    html += `<div class="mb-6"><h3 class="text-lg font-bold text-yellow-400 mb-3">${dom}</h3>
      <div class="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden"><table class="w-full text-sm">
        <thead class="bg-gray-700"><tr><th class="px-4 py-2 text-left">Cours</th><th class="px-4 py-2 text-center">Max</th>
          <th class="px-4 py-2 text-center">1ere P.</th><th class="px-4 py-2 text-center">2eme P.</th>
          <th class="px-4 py-2 text-center">Exam S1</th><th class="px-4 py-2 text-center">3eme P.</th>
          <th class="px-4 py-2 text-center">4eme P.</th><th class="px-4 py-2 text-center">Exam S2</th>
        </tr></thead><tbody>`;
    for (const [coursNom, info] of Object.entries(cours)) {
      html += `<tr class="border-t border-gray-700">
        <td class="px-4 py-2">${coursNom}</td><td class="px-4 py-2 text-center text-yellow-400">${info.max}</td>
        <td class="px-4 py-2 text-center">${info.notes['1ere Periode'] ?? '-'}</td>
        <td class="px-4 py-2 text-center">${info.notes['2eme Periode'] ?? '-'}</td>
        <td class="px-4 py-2 text-center">${info.notes['Examen 1er Semestre'] ?? '-'}</td>
        <td class="px-4 py-2 text-center">${info.notes['3eme Periode'] ?? '-'}</td>
        <td class="px-4 py-2 text-center">${info.notes['4eme Periode'] ?? '-'}</td>
        <td class="px-4 py-2 text-center">${info.notes['Examen 2nd Semestre'] ?? '-'}</td>
      </tr>`;
    }
    html += '</tbody></table></div></div>';
  }
  
  if (container.id === 'notesEnfantContainer') container.innerHTML = html || '<p class="text-gray-400">Aucune note disponible.</p>';
  else container.innerHTML = pageHeader('Notes', '') + html;
}

// === PARENT: PAIEMENTS ===
async function loadPaiementsParent(main) {
  const data = await api(`/api/parent/mes-enfants/${currentUser.id}`);
  const enfants = data.success ? data.enfants : [];
  
  main.innerHTML = `
    ${pageHeader('Paiement des Frais', 'Selectionnez un enfant')}
    <div class="grid gap-4">${enfants.map(e => `
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-5 flex items-center justify-between">
        <div>
          <h4 class="font-bold">${e.nom} ${e.prenom}</h4>
          <p class="text-gray-400 text-sm">${e.classe_nom}</p>
        </div>
        <a href="/paiement?eleve=${e.id}" class="bg-green-600 hover:bg-green-500 px-6 py-2 rounded-lg font-medium"><i class="fas fa-credit-card mr-2"></i>Payer</a>
      </div>`).join('')}
    </div>`;
}
