// =============================================
// EDAP ISP GOMBE - Application Dashboard COMPLET
// CRUD: Eleves, Parents, Enseignants, Classes, Cours
// =============================================

const API = '';
let currentUser = null;
let currentSection = 'dashboard';

// Cache data
let _classes = [], _sections = [], _enseignants = [], _parents = [], _domaines = [], _sousDomaines = [];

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
  nav.innerHTML = getMenus().map(m => `
    <button onclick="loadSection('${m.id}')" id="nav-${m.id}" 
      class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-300 hover:bg-gray-700 hover:text-white transition mb-1 text-sm">
      <i class="${m.icon} w-5 text-center"></i><span>${m.label}</span>
    </button>`).join('');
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
      { id: 'saisie-notes', icon: 'fas fa-edit', label: 'Saisie Notes' },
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
  const btn = document.getElementById(`nav-${section}`);
  if (btn) btn.classList.add('bg-yellow-500', 'bg-opacity-20', 'text-yellow-400');
  const main = document.getElementById('mainContent');
  switch(section) {
    case 'dashboard': loadDashboard(main); break;
    case 'eleves': loadEleves(main); break;
    case 'classes': loadClasses(main); break;
    case 'enseignants': loadUtilisateurs(main, 2, 'Enseignants'); break;
    case 'parents': loadUtilisateurs(main, 3, 'Parents'); break;
    case 'cours': loadCours(main); break;
    case 'saisie-notes': loadSaisieNotes(main); break;
    case 'paiements-admin': loadPaiementsAdmin(main); break;
    case 'bulletins': loadBulletins(main); break;
    case 'mes-classes': loadMesClasses(main); break;
    case 'mes-enfants': loadMesEnfants(main); break;
    case 'notes-parent': loadNotesParent(main); break;
    case 'paiements-parent': loadPaiementsParent(main); break;
    default: main.innerHTML = '<p class="text-gray-400">Section en developpement...</p>';
  }
}

function logout() { localStorage.removeItem('edap_token'); localStorage.removeItem('edap_user'); window.location.href = '/'; }

// === HELPERS ===
async function api(url, opts = {}) {
  try {
    const res = await fetch(API + url, { ...opts, headers: { 'Content-Type': 'application/json', ...opts.headers } });
    return await res.json();
  } catch(e) { return { success: false, message: 'Erreur reseau' }; }
}
function card(title, value, icon, color) {
  return `<div class="bg-gray-800 border border-gray-700 rounded-xl p-5"><div class="flex items-center justify-between"><div><p class="text-gray-400 text-sm">${title}</p><p class="text-2xl font-bold mt-1">${value}</p></div><div class="w-12 h-12 ${color} rounded-xl flex items-center justify-center"><i class="${icon} text-xl"></i></div></div></div>`;
}
function pageHeader(title, sub, actions = '') {
  return `<div class="flex items-center justify-between mb-6"><div><h1 class="text-2xl font-bold">${title}</h1><p class="text-gray-400 text-sm">${sub}</p></div><div class="flex gap-3">${actions}</div></div>`;
}
function showToast(msg, type = 'success') {
  const t = document.createElement('div');
  t.className = `fixed top-4 right-4 z-[100] px-6 py-3 rounded-lg text-white font-medium shadow-lg ${type === 'success' ? 'bg-green-600' : 'bg-red-600'} transition-opacity`;
  t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3000);
}
function spinner() { return '<div class="flex items-center justify-center py-20"><i class="fas fa-spinner fa-spin text-3xl text-yellow-400"></i></div>'; }
function modalWrap(id, title, content) {
  return `<div id="${id}" class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 overflow-y-auto py-4">
    <div class="bg-gray-800 rounded-xl p-6 w-full max-w-lg mx-4 border border-gray-700 my-auto">
      <div class="flex justify-between items-center mb-4"><h3 class="text-xl font-bold"><i class="fas fa-edit text-yellow-400 mr-2"></i>${title}</h3>
      <button onclick="document.getElementById('${id}').remove()" class="text-gray-400 hover:text-white"><i class="fas fa-times text-xl"></i></button></div>
      ${content}
    </div></div>`;
}
async function loadRefData() {
  const [c, s, e, p, d] = await Promise.all([
    api('/api/admin/classes'), api('/api/admin/sections'), api('/api/admin/utilisateurs?role_id=2'),
    api('/api/admin/utilisateurs?role_id=3'), api('/api/admin/domaines')
  ]);
  _classes = c.success ? c.classes : []; _sections = s.success ? s.sections : [];
  _enseignants = e.success ? e.utilisateurs : []; _parents = p.success ? p.utilisateurs : [];
  if (d.success) { _domaines = d.domaines; _sousDomaines = d.sous_domaines; }
}

// ========================= DASHBOARD =========================
async function loadDashboard(main) {
  main.innerHTML = spinner();
  if (currentUser.role === 'administrateur') {
    const data = await api('/api/admin/stats');
    if (!data.success) { main.innerHTML = '<p class="text-red-400">Erreur</p>'; return; }
    const s = data.stats;
    main.innerHTML = `${pageHeader('Tableau de Bord','Vue d\'ensemble EDAP ISP Gombe')}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        ${card('Eleves',s.eleves,'fas fa-user-graduate','bg-blue-600')}
        ${card('Enseignants',s.enseignants,'fas fa-chalkboard-teacher','bg-green-600')}
        ${card('Parents',s.parents,'fas fa-users','bg-purple-600')}
        ${card('Classes',s.classes,'fas fa-school','bg-orange-600')}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        ${card('Total Paiements',new Intl.NumberFormat('fr-CD').format(s.total_paiements||0)+' FC','fas fa-money-bill-wave','bg-yellow-600')}
        ${card('Annee Scolaire','2025-2026','fas fa-calendar','bg-indigo-600')}
      </div>
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-6">
        <h3 class="font-bold mb-4"><i class="fas fa-bolt text-yellow-400 mr-2"></i>Actions rapides</h3>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button onclick="loadSection('eleves')" class="bg-blue-600 hover:bg-blue-500 p-3 rounded-lg text-sm"><i class="fas fa-user-plus mr-1"></i>Eleves</button>
          <button onclick="loadSection('paiements-admin')" class="bg-green-600 hover:bg-green-500 p-3 rounded-lg text-sm"><i class="fas fa-money-bill mr-1"></i>Paiements</button>
          <button onclick="loadSection('bulletins')" class="bg-purple-600 hover:bg-purple-500 p-3 rounded-lg text-sm"><i class="fas fa-file-alt mr-1"></i>Bulletins</button>
          <button onclick="loadSection('cours')" class="bg-orange-600 hover:bg-orange-500 p-3 rounded-lg text-sm"><i class="fas fa-book mr-1"></i>Cours</button>
        </div>
      </div>`;
  } else if (currentUser.role === 'enseignant') {
    const d = await api(`/api/enseignant/mes-classes/${currentUser.id}`);
    main.innerHTML = `${pageHeader('Tableau de Bord Enseignant','Bienvenue, Prof. '+currentUser.nom)}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        ${card('Mes Classes',d.success?d.classes.length:0,'fas fa-school','bg-blue-600')}
        ${card('Role','Enseignant','fas fa-chalkboard-teacher','bg-green-600')}
        ${card('Annee','2025-2026','fas fa-calendar','bg-purple-600')}
      </div>
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-6"><h3 class="font-bold mb-4"><i class="fas fa-bolt text-yellow-400 mr-2"></i>Actions</h3>
        <div class="grid grid-cols-2 gap-3">
          <button onclick="loadSection('saisie-notes')" class="bg-blue-600 hover:bg-blue-500 p-4 rounded-lg"><i class="fas fa-edit mr-2"></i>Saisir Notes</button>
          <button onclick="loadSection('bulletins')" class="bg-purple-600 hover:bg-purple-500 p-4 rounded-lg"><i class="fas fa-file-alt mr-2"></i>Bulletins</button>
        </div>
      </div>`;
  } else {
    const d = await api(`/api/parent/mes-enfants/${currentUser.id}`);
    const enf = d.success ? d.enfants : [];
    main.innerHTML = `${pageHeader('Espace Parent','Bienvenue, '+currentUser.prenom+' '+currentUser.nom)}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        ${card('Mes Enfants',enf.length,'fas fa-child','bg-blue-600')}
        ${card('Role','Parent','fas fa-users','bg-green-600')}
        ${card('Annee','2025-2026','fas fa-calendar','bg-purple-600')}
      </div>
      ${enf.length ? `<div class="bg-gray-800 border border-gray-700 rounded-xl p-6"><h3 class="font-bold mb-4"><i class="fas fa-child text-yellow-400 mr-2"></i>Mes Enfants</h3>
        <div class="grid gap-3">${enf.map(e=>`<div class="bg-gray-700 rounded-lg p-4 flex items-center justify-between"><div><p class="font-bold">${e.nom} ${e.postnom||''} ${e.prenom}</p><p class="text-sm text-gray-400">${e.classe_nom} | ${e.matricule}</p></div><div class="flex gap-2"><button onclick="loadNotesEnfant(${e.id})" class="bg-blue-600 px-3 py-1 rounded text-sm hover:bg-blue-500"><i class="fas fa-chart-bar mr-1"></i>Notes</button><a href="/paiement?eleve=${e.id}" class="bg-green-600 px-3 py-1 rounded text-sm hover:bg-green-500"><i class="fas fa-credit-card mr-1"></i>Payer</a><a href="/bulletin?eleve=${e.id}" class="bg-purple-600 px-3 py-1 rounded text-sm hover:bg-purple-500"><i class="fas fa-file-alt mr-1"></i>Bulletin</a></div></div>`).join('')}</div></div>` : ''}`;
  }
}

// ========================= ELEVES CRUD =========================
async function loadEleves(main) {
  main.innerHTML = spinner();
  await loadRefData();
  const data = await api('/api/admin/eleves');
  const eleves = data.success ? data.eleves : [];
  main.innerHTML = `
    ${pageHeader('Gestion des Eleves',eleves.length+' eleves',
      `<button onclick="showEleveForm()" class="bg-yellow-500 hover:bg-yellow-400 text-gray-900 px-4 py-2 rounded-lg font-medium"><i class="fas fa-plus mr-2"></i>Ajouter</button>`)}
    <div class="mb-4 flex gap-3">
      <select id="filterClasse" onchange="filterRows('eleve-row','filterClasse','searchEleve')" class="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-sm">
        <option value="">Toutes les classes</option>${_classes.map(c=>`<option value="${c.id}">${c.nom}</option>`).join('')}
      </select>
      <input type="text" id="searchEleve" placeholder="Rechercher..." oninput="filterRows('eleve-row','filterClasse','searchEleve')" class="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-sm flex-1">
    </div>
    <div class="bg-gray-800 border border-gray-700 rounded-xl overflow-x-auto">
      <table class="w-full text-sm"><thead class="bg-gray-700"><tr>
        <th class="px-4 py-3 text-left">Matricule</th><th class="px-4 py-3 text-left">Nom Complet</th><th class="px-4 py-3 text-left">Sexe</th>
        <th class="px-4 py-3 text-left">Classe</th><th class="px-4 py-3 text-left">Parent</th><th class="px-4 py-3 text-center">Actions</th>
      </tr></thead><tbody>${eleves.map(e=>`
        <tr class="border-t border-gray-700 hover:bg-gray-750 eleve-row" data-classe="${e.classe_id}" data-search="${(e.nom+' '+e.prenom+' '+e.matricule).toLowerCase()}">
          <td class="px-4 py-3 font-mono text-xs text-yellow-400">${e.matricule}</td>
          <td class="px-4 py-3 font-medium">${e.nom} ${e.postnom||''} ${e.prenom}</td>
          <td class="px-4 py-3"><span class="px-2 py-0.5 rounded text-xs ${e.sexe==='M'?'bg-blue-600':'bg-pink-600'}">${e.sexe}</span></td>
          <td class="px-4 py-3 text-gray-400">${e.classe_nom||'-'}</td>
          <td class="px-4 py-3 text-gray-400">${e.parent_nom?e.parent_nom+' '+e.parent_prenom:'-'}</td>
          <td class="px-4 py-3 text-center whitespace-nowrap">
            <button onclick='showEleveForm(${JSON.stringify(e).replace(/'/g,"&#39;")})' class="text-blue-400 hover:text-blue-300 mr-2" title="Modifier"><i class="fas fa-edit"></i></button>
            <a href="/bulletin?eleve=${e.id}" class="text-purple-400 hover:text-purple-300 mr-2" title="Bulletin"><i class="fas fa-file-alt"></i></a>
            <a href="/paiement?eleve=${e.id}" class="text-green-400 hover:text-green-300 mr-2" title="Paiements"><i class="fas fa-money-bill"></i></a>
            <button onclick="deleteItem('/api/admin/eleves/${e.id}','eleves','cet eleve')" class="text-red-400 hover:text-red-300" title="Supprimer"><i class="fas fa-trash"></i></button>
          </td>
        </tr>`).join('')}</tbody></table>
    </div>`;
}

function showEleveForm(eleve = null) {
  const isEdit = !!eleve;
  const e = eleve || {};
  const html = modalWrap('eleveModal', isEdit ? 'Modifier l\'Eleve' : 'Ajouter un Eleve', `
    <form onsubmit="submitEleve(event, ${isEdit ? e.id : 'null'})" class="grid grid-cols-2 gap-3">
      <input name="nom" value="${e.nom||''}" required placeholder="Nom *" class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <input name="postnom" value="${e.postnom||''}" placeholder="Post-nom" class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <input name="prenom" value="${e.prenom||''}" required placeholder="Prenom *" class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <select name="sexe" required class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
        <option value="">Sexe *</option><option value="M" ${e.sexe==='M'?'selected':''}>Masculin</option><option value="F" ${e.sexe==='F'?'selected':''}>Feminin</option>
      </select>
      <input name="date_naissance" type="date" value="${e.date_naissance||''}" required class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <input name="lieu_naissance" value="${e.lieu_naissance||''}" placeholder="Lieu naissance" class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <select name="classe_id" required class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm col-span-2">
        <option value="">Classe *</option>${_classes.map(c=>`<option value="${c.id}" ${e.classe_id==c.id?'selected':''}>${c.nom}</option>`).join('')}
      </select>
      <select name="parent_id" class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm col-span-2">
        <option value="">Parent (optionnel)</option>${_parents.map(p=>`<option value="${p.id}" ${e.parent_id==p.id?'selected':''}>${p.nom} ${p.prenom} (${p.email})</option>`).join('')}
      </select>
      <input name="adresse" value="${e.adresse||''}" placeholder="Adresse" class="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm col-span-2">
      <div class="col-span-2 flex gap-3 mt-2">
        <button type="button" onclick="document.getElementById('eleveModal').remove()" class="flex-1 bg-gray-600 py-2 rounded-lg">Annuler</button>
        <button type="submit" class="flex-1 bg-yellow-500 text-gray-900 py-2 rounded-lg font-bold">${isEdit?'Modifier':'Ajouter'}</button>
      </div>
    </form>`);
  document.body.insertAdjacentHTML('beforeend', html);
}

async function submitEleve(ev, id) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const body = Object.fromEntries(fd);
  if (!body.parent_id) body.parent_id = null;
  const url = id ? `/api/admin/eleves/${id}` : '/api/admin/eleves';
  const method = id ? 'PUT' : 'POST';
  const res = await api(url, { method, body: JSON.stringify(body) });
  if (res.success) { showToast(id ? 'Eleve modifie' : 'Eleve inscrit: ' + (res.matricule || '')); document.getElementById('eleveModal')?.remove(); loadSection('eleves'); }
  else showToast(res.message || 'Erreur', 'error');
}

// ========================= UTILISATEURS CRUD (Enseignants/Parents) =========================
async function loadUtilisateurs(main, roleId, title) {
  main.innerHTML = spinner();
  const data = await api(`/api/admin/utilisateurs?role_id=${roleId}`);
  const users = data.success ? data.utilisateurs : [];
  main.innerHTML = `
    ${pageHeader('Gestion des '+title, users.length+' '+title.toLowerCase(),
      `<button onclick="showUserForm(${roleId})" class="bg-yellow-500 hover:bg-yellow-400 text-gray-900 px-4 py-2 rounded-lg font-medium"><i class="fas fa-plus mr-2"></i>Ajouter</button>`)}
    <div class="bg-gray-800 border border-gray-700 rounded-xl overflow-x-auto">
      <table class="w-full text-sm"><thead class="bg-gray-700"><tr>
        <th class="px-4 py-3 text-left">Nom</th><th class="px-4 py-3 text-left">Email</th>
        <th class="px-4 py-3 text-left">Telephone</th><th class="px-4 py-3 text-center">Statut</th><th class="px-4 py-3 text-center">Actions</th>
      </tr></thead><tbody>${users.map(u=>`
        <tr class="border-t border-gray-700">
          <td class="px-4 py-3 font-medium">${u.nom} ${u.prenom}</td>
          <td class="px-4 py-3 text-gray-400">${u.email}</td>
          <td class="px-4 py-3 text-gray-400">${u.telephone||'-'}</td>
          <td class="px-4 py-3 text-center"><span class="px-2 py-0.5 rounded text-xs ${u.actif?'bg-green-600':'bg-red-600'}">${u.actif?'Actif':'Inactif'}</span></td>
          <td class="px-4 py-3 text-center whitespace-nowrap">
            <button onclick='showUserForm(${roleId},${JSON.stringify(u).replace(/'/g,"&#39;")})' class="text-blue-400 hover:text-blue-300 mr-2" title="Modifier"><i class="fas fa-edit"></i></button>
            ${u.actif ? `<button onclick="deleteItem('/api/admin/utilisateurs/${u.id}','${roleId===2?'enseignants':'parents'}','cet utilisateur')" class="text-red-400 hover:text-red-300 mr-2" title="Desactiver"><i class="fas fa-trash"></i></button>` : `<button onclick="reactiverUser(${u.id},${roleId})" class="text-green-400 hover:text-green-300" title="Reactiver"><i class="fas fa-check-circle"></i></button>`}
          </td>
        </tr>`).join('')}</tbody></table>
    </div>`;
}

function showUserForm(roleId, user = null) {
  const isEdit = !!user;
  const u = user || {};
  const roleLabel = roleId === 2 ? 'Enseignant' : 'Parent';
  const html = modalWrap('userModal', isEdit ? 'Modifier '+roleLabel : 'Ajouter un '+roleLabel, `
    <form onsubmit="submitUser(event, ${roleId}, ${isEdit ? u.id : 'null'})" class="space-y-3">
      <input name="nom" value="${u.nom||''}" required placeholder="Nom *" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <input name="prenom" value="${u.prenom||''}" required placeholder="Prenom *" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <input name="email" type="email" value="${u.email||''}" required placeholder="Email *" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <input name="telephone" value="${u.telephone||''}" placeholder="Telephone" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <input name="mot_de_passe" placeholder="${isEdit?'Nouveau mot de passe (laisser vide = inchange)':'Mot de passe (defaut: edap2025)'}" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <div class="flex gap-3 mt-2">
        <button type="button" onclick="document.getElementById('userModal').remove()" class="flex-1 bg-gray-600 py-2 rounded-lg">Annuler</button>
        <button type="submit" class="flex-1 bg-yellow-500 text-gray-900 py-2 rounded-lg font-bold">${isEdit?'Modifier':'Ajouter'}</button>
      </div>
    </form>`);
  document.body.insertAdjacentHTML('beforeend', html);
}

async function submitUser(ev, roleId, id) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const body = { ...Object.fromEntries(fd), role_id: roleId };
  if (!body.mot_de_passe) delete body.mot_de_passe;
  const url = id ? `/api/admin/utilisateurs/${id}` : '/api/admin/utilisateurs';
  const method = id ? 'PUT' : 'POST';
  const res = await api(url, { method, body: JSON.stringify(body) });
  if (res.success) { showToast(id ? 'Utilisateur modifie' : 'Utilisateur ajoute'); document.getElementById('userModal')?.remove(); loadSection(roleId===2?'enseignants':'parents'); }
  else showToast(res.message || 'Erreur', 'error');
}

async function reactiverUser(id, roleId) {
  const res = await api(`/api/admin/utilisateurs/${id}/reactiver`, { method: 'PUT' });
  if (res.success) { showToast('Utilisateur reactive'); loadSection(roleId===2?'enseignants':'parents'); }
  else showToast('Erreur', 'error');
}

// ========================= CLASSES CRUD =========================
async function loadClasses(main) {
  main.innerHTML = spinner();
  await loadRefData();
  const data = await api('/api/admin/classes');
  const classes = data.success ? data.classes : [];
  main.innerHTML = `
    ${pageHeader('Gestion des Classes',classes.length+' classes',
      `<button onclick="showClasseForm()" class="bg-yellow-500 hover:bg-yellow-400 text-gray-900 px-4 py-2 rounded-lg font-medium"><i class="fas fa-plus mr-2"></i>Ajouter</button>`)}
    <div class="grid gap-4">${classes.map(c=>`
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-5 flex items-center justify-between">
        <div>
          <h4 class="font-bold text-lg">${c.nom}</h4>
          <p class="text-gray-400 text-sm">${c.section_nom||'Aucune section'} | ${c.annee||''}</p>
          <p class="text-gray-500 text-xs mt-1">Titulaire: ${c.titulaire_nom?c.titulaire_nom+' '+c.titulaire_prenom:'Non assigne'} | Capacite: ${c.capacite}</p>
        </div>
        <div class="flex items-center gap-4">
          <div class="text-center"><p class="text-3xl font-bold text-yellow-400">${c.nb_eleves}</p><p class="text-xs text-gray-400">eleves</p></div>
          <div class="flex flex-col gap-1">
            <button onclick='showClasseForm(${JSON.stringify(c).replace(/'/g,"&#39;")})' class="text-blue-400 hover:text-blue-300" title="Modifier"><i class="fas fa-edit"></i></button>
            <button onclick="deleteItem('/api/admin/classes/${c.id}','classes','cette classe')" class="text-red-400 hover:text-red-300" title="Supprimer"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      </div>`).join('')}
    </div>`;
}

function showClasseForm(classe = null) {
  const isEdit = !!classe;
  const c = classe || {};
  const html = modalWrap('classeModal', isEdit ? 'Modifier la Classe' : 'Ajouter une Classe', `
    <form onsubmit="submitClasse(event, ${isEdit ? c.id : 'null'})" class="space-y-3">
      <input name="nom" value="${c.nom||''}" required placeholder="Nom de la classe *" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <input name="niveau" value="${c.niveau||''}" required placeholder="Niveau (ex: 1ere, 2eme, 7eme) *" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <select name="section_id" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
        <option value="">Section (optionnel)</option>${_sections.map(s=>`<option value="${s.id}" ${c.section_id==s.id?'selected':''}>${s.nom}</option>`).join('')}
      </select>
      <select name="titulaire_id" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
        <option value="">Titulaire (optionnel)</option>${_enseignants.map(e=>`<option value="${e.id}" ${c.titulaire_id==e.id?'selected':''}>${e.nom} ${e.prenom}</option>`).join('')}
      </select>
      <input name="capacite" type="number" value="${c.capacite||50}" placeholder="Capacite" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <div class="flex gap-3 mt-2">
        <button type="button" onclick="document.getElementById('classeModal').remove()" class="flex-1 bg-gray-600 py-2 rounded-lg">Annuler</button>
        <button type="submit" class="flex-1 bg-yellow-500 text-gray-900 py-2 rounded-lg font-bold">${isEdit?'Modifier':'Ajouter'}</button>
      </div>
    </form>`);
  document.body.insertAdjacentHTML('beforeend', html);
}

async function submitClasse(ev, id) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const body = Object.fromEntries(fd);
  if (!body.section_id) body.section_id = null;
  if (!body.titulaire_id) body.titulaire_id = null;
  const url = id ? `/api/admin/classes/${id}` : '/api/admin/classes';
  const method = id ? 'PUT' : 'POST';
  const res = await api(url, { method, body: JSON.stringify(body) });
  if (res.success) { showToast(id?'Classe modifiee':'Classe ajoutee'); document.getElementById('classeModal')?.remove(); loadSection('classes'); }
  else showToast(res.message||'Erreur','error');
}

// ========================= COURS CRUD =========================
async function loadCours(main) {
  main.innerHTML = spinner();
  await loadRefData();
  const data = await api('/api/admin/cours');
  const cours = data.success ? data.cours : [];
  const grouped = {};
  cours.forEach(c => { const k=c.domaine_nom||'Autre'; if(!grouped[k])grouped[k]=[]; grouped[k].push(c); });
  main.innerHTML = `
    ${pageHeader('Gestion des Cours',cours.length+' cours',
      `<button onclick="showCoursForm()" class="bg-yellow-500 hover:bg-yellow-400 text-gray-900 px-4 py-2 rounded-lg font-medium"><i class="fas fa-plus mr-2"></i>Ajouter</button>`)}
    ${Object.entries(grouped).map(([dom,list])=>`
      <div class="mb-6"><h3 class="text-lg font-bold text-yellow-400 mb-3"><i class="fas fa-layer-group mr-2"></i>${dom}</h3>
        <div class="bg-gray-800 border border-gray-700 rounded-xl overflow-x-auto"><table class="w-full text-sm">
          <thead class="bg-gray-700"><tr>
            <th class="px-4 py-2 text-left">Cours</th><th class="px-4 py-2 text-left">Sous-domaine</th>
            <th class="px-4 py-2 text-center">Max</th><th class="px-4 py-2 text-left">Classe</th>
            <th class="px-4 py-2 text-left">Enseignant</th><th class="px-4 py-2 text-center">Actions</th>
          </tr></thead><tbody>${list.map(c=>`
            <tr class="border-t border-gray-700">
              <td class="px-4 py-2 font-medium">${c.nom}</td>
              <td class="px-4 py-2 text-gray-400 text-xs">${c.sous_domaine_nom||''}</td>
              <td class="px-4 py-2 text-center text-yellow-400 font-bold">${c.max_points}</td>
              <td class="px-4 py-2 text-gray-400">${c.classe_nom||''}</td>
              <td class="px-4 py-2 text-gray-400">${c.enseignant_nom?c.enseignant_nom+' '+c.enseignant_prenom:'-'}</td>
              <td class="px-4 py-2 text-center whitespace-nowrap">
                <button onclick='showCoursForm(${JSON.stringify(c).replace(/'/g,"&#39;")})' class="text-blue-400 hover:text-blue-300 mr-2"><i class="fas fa-edit"></i></button>
                <button onclick="deleteItem('/api/admin/cours/${c.id}','cours','ce cours')" class="text-red-400 hover:text-red-300"><i class="fas fa-trash"></i></button>
              </td>
            </tr>`).join('')}</tbody></table></div></div>`).join('')}`;
}

function showCoursForm(cours = null) {
  const isEdit = !!cours;
  const c = cours || {};
  const html = modalWrap('coursModal', isEdit ? 'Modifier le Cours' : 'Ajouter un Cours', `
    <form onsubmit="submitCours(event, ${isEdit ? c.id : 'null'})" class="space-y-3">
      <input name="nom" value="${c.nom||''}" required placeholder="Nom du cours *" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <input name="code" value="${c.code||''}" placeholder="Code (ex: ALG, FRA)" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <input name="max_points" type="number" value="${c.max_points||10}" required placeholder="Points max *" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
      <select name="sous_domaine_id" required class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
        <option value="">Sous-domaine *</option>${_sousDomaines.map(sd=>{
          const dom = _domaines.find(d=>d.id===sd.domaine_id);
          return `<option value="${sd.id}" ${c.sous_domaine_id==sd.id?'selected':''}>${dom?dom.nom+' > ':''}${sd.nom}</option>`;
        }).join('')}
      </select>
      <select name="classe_id" required class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
        <option value="">Classe *</option>${_classes.map(cl=>`<option value="${cl.id}" ${c.classe_id==cl.id?'selected':''}>${cl.nom}</option>`).join('')}
      </select>
      <select name="enseignant_id" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm">
        <option value="">Enseignant (optionnel)</option>${_enseignants.map(e=>`<option value="${e.id}" ${c.enseignant_id==e.id?'selected':''}>${e.nom} ${e.prenom}</option>`).join('')}
      </select>
      <div class="flex gap-3 mt-2">
        <button type="button" onclick="document.getElementById('coursModal').remove()" class="flex-1 bg-gray-600 py-2 rounded-lg">Annuler</button>
        <button type="submit" class="flex-1 bg-yellow-500 text-gray-900 py-2 rounded-lg font-bold">${isEdit?'Modifier':'Ajouter'}</button>
      </div>
    </form>`);
  document.body.insertAdjacentHTML('beforeend', html);
}

async function submitCours(ev, id) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const body = Object.fromEntries(fd);
  if (!body.enseignant_id) body.enseignant_id = null;
  const url = id ? `/api/admin/cours/${id}` : '/api/admin/cours';
  const method = id ? 'PUT' : 'POST';
  const res = await api(url, { method, body: JSON.stringify(body) });
  if (res.success) { showToast(id?'Cours modifie':'Cours ajoute'); document.getElementById('coursModal')?.remove(); loadSection('cours'); }
  else showToast(res.message||'Erreur','error');
}

// ========================= GENERIC DELETE =========================
async function deleteItem(url, section, label) {
  if (!confirm(`Supprimer ${label} ?`)) return;
  const res = await api(url, { method: 'DELETE' });
  if (res.success) { showToast('Supprime avec succes'); loadSection(section); }
  else showToast(res.message || 'Erreur de suppression', 'error');
}

// ========================= GENERIC FILTER =========================
function filterRows(cls, selectId, inputId) {
  const classe = document.getElementById(selectId)?.value || '';
  const search = document.getElementById(inputId)?.value.toLowerCase() || '';
  document.querySelectorAll('.' + cls).forEach(r => {
    const mc = !classe || r.dataset.classe === classe;
    const ms = !search || r.dataset.search.includes(search);
    r.style.display = mc && ms ? '' : 'none';
  });
}

// ========================= PAIEMENTS ADMIN =========================
async function loadPaiementsAdmin(main) {
  main.innerHTML = spinner();
  const data = await api('/api/admin/paiements');
  const paies = data.success ? data.paiements : [];
  const totalP = paies.filter(p=>p.statut==='paye').reduce((s,p)=>s+p.montant,0);
  const totalA = paies.filter(p=>p.statut==='en_attente').reduce((s,p)=>s+p.montant,0);
  main.innerHTML = `
    ${pageHeader('Gestion des Paiements',paies.length+' transactions')}
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      ${card('Total Encaisse',new Intl.NumberFormat('fr-CD').format(totalP)+' FC','fas fa-check-circle','bg-green-600')}
      ${card('En Attente',new Intl.NumberFormat('fr-CD').format(totalA)+' FC','fas fa-clock','bg-yellow-600')}
      ${card('Transactions',paies.length,'fas fa-exchange-alt','bg-blue-600')}
    </div>
    <div class="bg-gray-800 border border-gray-700 rounded-xl overflow-x-auto">
      <table class="w-full text-sm"><thead class="bg-gray-700"><tr>
        <th class="px-4 py-3 text-left">Ref</th><th class="px-4 py-3 text-left">Eleve</th><th class="px-4 py-3 text-left">Type</th>
        <th class="px-4 py-3 text-right">Montant</th><th class="px-4 py-3 text-center">Statut</th><th class="px-4 py-3 text-left">Date</th>
      </tr></thead><tbody>${paies.map(p=>`
        <tr class="border-t border-gray-700">
          <td class="px-4 py-2 font-mono text-xs text-yellow-400">${p.reference_transaction||'-'}</td>
          <td class="px-4 py-2">${p.eleve_nom} ${p.eleve_prenom}</td>
          <td class="px-4 py-2 text-gray-400">${p.type_frais_nom}</td>
          <td class="px-4 py-2 text-right font-bold">${new Intl.NumberFormat('fr-CD').format(p.montant)} ${p.devise==='CDF'?'FC':p.devise}</td>
          <td class="px-4 py-2 text-center"><span class="px-2 py-0.5 rounded text-xs ${p.statut==='paye'?'bg-green-600':p.statut==='en_attente'?'bg-yellow-600':'bg-red-600'}">${p.statut}</span></td>
          <td class="px-4 py-2 text-gray-400 text-xs">${p.date_paiement||'-'}</td>
        </tr>`).join('')}</tbody></table>
    </div>`;
}

// ========================= BULLETINS =========================
async function loadBulletins(main) {
  if (currentUser.role === 'parent') {
    // Parent: afficher uniquement les bulletins de ses enfants
    const d = await api(`/api/parent/mes-enfants/${currentUser.id}`);
    const enf = d.success ? d.enfants : [];
    main.innerHTML = `${pageHeader('Bulletins de mes enfants', enf.length+' enfant(s)')}
      <div class="grid gap-4">${enf.length > 0 ? enf.map(e=>`
        <div class="bg-gray-800 border border-gray-700 rounded-xl p-5 flex items-center justify-between">
          <div>
            <h4 class="font-bold text-lg">${e.nom} ${e.postnom||''} ${e.prenom}</h4>
            <p class="text-gray-400 text-sm">${e.classe_nom||''} | ${e.matricule}</p>
          </div>
          <div class="flex gap-2">
            <a href="/bulletin?eleve=${e.id}" class="bg-purple-600 hover:bg-purple-500 px-4 py-2 rounded-lg text-sm font-medium"><i class="fas fa-file-alt mr-2"></i>Voir le bulletin</a>
            <a href="/bulletin?eleve=${e.id}" target="_blank" class="bg-gray-600 hover:bg-gray-500 px-3 py-2 rounded-lg text-sm" title="Ouvrir dans un nouvel onglet"><i class="fas fa-external-link-alt"></i></a>
          </div>
        </div>`).join('') : '<p class="text-gray-400 text-center py-8">Aucun enfant enregistre</p>'}</div>`;
  } else {
    // Admin/Enseignant: generateur complet
    main.innerHTML = `${pageHeader('Generation des Bulletins','Selectionnez un eleve')}
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-6">
        <a href="/bulletin" target="_blank" class="bg-yellow-500 text-gray-900 px-6 py-3 rounded-lg font-bold inline-block hover:bg-yellow-400"><i class="fas fa-external-link-alt mr-2"></i>Ouvrir le generateur de bulletins</a>
      </div>`;
  }
}

// ========================= ENSEIGNANT: MES CLASSES =========================
async function loadMesClasses(main) {
  const d = await api(`/api/enseignant/mes-classes/${currentUser.id}`);
  const cls = d.success ? d.classes : [];
  main.innerHTML = `${pageHeader('Mes Classes',cls.length+' classes')}
    <div class="grid gap-4">${cls.map(c=>`
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-5 flex items-center justify-between">
        <div><h4 class="font-bold text-lg">${c.nom}</h4><p class="text-gray-400 text-sm">${c.section_nom||''}</p></div>
        <div class="flex items-center gap-4">
          <div class="text-center"><p class="text-2xl font-bold text-yellow-400">${c.nb_eleves}</p><p class="text-xs text-gray-400">eleves</p></div>
          <button onclick="loadSaisieNotesClasse(${c.id})" class="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-sm"><i class="fas fa-edit mr-2"></i>Saisir notes</button>
        </div>
      </div>`).join('')}</div>`;
}

// ========================= SAISIE NOTES =========================
async function loadSaisieNotes(main) {
  const uid = currentUser.role === 'administrateur' ? currentUser.id : currentUser.id;
  const [cd, pd] = await Promise.all([
    currentUser.role === 'administrateur' ? api('/api/admin/classes') : api(`/api/enseignant/mes-classes/${uid}`),
    api('/api/enseignant/periodes')
  ]);
  const cls = cd.success ? (cd.classes || []) : [];
  const periodes = pd.success ? pd.periodes : [];
  main.innerHTML = `${pageHeader('Saisie des Notes','Selectionnez classe, cours et periode')}
    <div class="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-6">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div><label class="block text-sm text-gray-400 mb-1">Classe</label>
          <select id="noteClasseSelect" onchange="onNoteClasseChange()" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">
            <option value="">Choisir</option>${cls.map(c=>`<option value="${c.id}">${c.nom}</option>`).join('')}
          </select></div>
        <div><label class="block text-sm text-gray-400 mb-1">Cours</label>
          <select id="noteCoursSelect" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"><option value="">Choisir la classe d'abord</option></select></div>
        <div><label class="block text-sm text-gray-400 mb-1">Periode</label>
          <select id="notePeriodeSelect" class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">
            ${periodes.map(p=>`<option value="${p.id}">${p.nom}</option>`).join('')}
          </select></div>
      </div>
      <button onclick="chargerNotesForm()" class="mt-4 bg-yellow-500 text-gray-900 px-6 py-2 rounded-lg font-bold"><i class="fas fa-search mr-2"></i>Charger</button>
    </div><div id="notesFormContainer"></div>`;
}

async function onNoteClasseChange() {
  const cid = document.getElementById('noteClasseSelect').value;
  const sel = document.getElementById('noteCoursSelect');
  if (!cid) { sel.innerHTML = '<option>Choisir la classe</option>'; return; }
  const url = currentUser.role === 'administrateur' ? `/api/admin/cours?classe_id=${cid}` : `/api/enseignant/mes-cours/${currentUser.id}?classe_id=${cid}`;
  const d = await api(url);
  const cours = d.success ? (d.cours || []) : [];
  sel.innerHTML = cours.map(c=>`<option value="${c.id}" data-max="${c.max_points}">${c.nom} (max: ${c.max_points})</option>`).join('');
}

async function chargerNotesForm() {
  const cid = document.getElementById('noteClasseSelect').value;
  const coursId = document.getElementById('noteCoursSelect').value;
  const periodeId = document.getElementById('notePeriodeSelect').value;
  if (!cid||!coursId) { showToast('Selectionnez classe et cours','error'); return; }
  const cs = document.getElementById('noteCoursSelect');
  const maxP = cs.options[cs.selectedIndex]?.dataset.max || 10;
  const [ed, nd] = await Promise.all([api(`/api/enseignant/eleves-classe/${cid}`), api(`/api/enseignant/notes/${coursId}/${periodeId}`)]);
  const eleves = ed.success ? ed.eleves : [];
  const notesMap = {};
  (nd.success ? nd.notes : []).forEach(n => notesMap[n.eleve_id] = n);
  document.getElementById('notesFormContainer').innerHTML = `
    <div class="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
      <div class="bg-gray-700 px-4 py-3 flex justify-between items-center">
        <h3 class="font-bold"><i class="fas fa-edit text-yellow-400 mr-2"></i>Notes (Max: ${maxP})</h3>
        <button onclick="sauvegarderNotes(${coursId},${periodeId})" class="bg-green-600 hover:bg-green-500 px-4 py-2 rounded-lg text-sm font-bold"><i class="fas fa-save mr-2"></i>Sauvegarder</button>
      </div>
      <table class="w-full text-sm"><thead><tr><th class="px-4 py-2 text-left">#</th><th class="px-4 py-2 text-left">Nom</th><th class="px-4 py-2 text-center">Note/${maxP}</th><th class="px-4 py-2 text-left">Observation</th></tr></thead>
        <tbody>${eleves.map((e,i)=>{const ex=notesMap[e.id]; return `<tr class="border-t border-gray-700" data-eleve-id="${e.id}"><td class="px-4 py-2 text-gray-400">${i+1}</td><td class="px-4 py-2 font-medium">${e.nom} ${e.postnom||''} ${e.prenom}</td><td class="px-4 py-2 text-center"><input type="number" min="0" max="${maxP}" step="0.5" value="${ex?ex.note:''}" class="note-input bg-gray-700 border border-gray-600 rounded px-2 py-1 w-20 text-center"></td><td class="px-4 py-2"><input type="text" value="${ex?ex.observation||'':''}" class="obs-input bg-gray-700 border border-gray-600 rounded px-2 py-1 w-full" placeholder="Obs."></td></tr>`}).join('')}
      </tbody></table></div>`;
}

async function sauvegarderNotes(coursId, periodeId) {
  const rows = document.querySelectorAll('#notesFormContainer tbody tr');
  const notes = [];
  rows.forEach(r => { const n = r.querySelector('.note-input').value; if(n!=='') notes.push({ eleve_id: parseInt(r.dataset.eleveId), note: parseFloat(n), observation: r.querySelector('.obs-input').value }); });
  if(!notes.length) { showToast('Aucune note','error'); return; }
  const res = await api('/api/enseignant/notes', { method:'POST', body:JSON.stringify({ notes, cours_id:coursId, periode_id:periodeId, saisie_par:currentUser.id }) });
  if(res.success) showToast(res.message||'Notes sauvegardees'); else showToast(res.message||'Erreur','error');
}

function loadSaisieNotesClasse(cid) {
  loadSection('saisie-notes');
  setTimeout(()=>{ const s=document.getElementById('noteClasseSelect'); if(s){s.value=cid;onNoteClasseChange();} },500);
}

// ========================= PARENT: MES ENFANTS =========================
async function loadMesEnfants(main) {
  const d = await api(`/api/parent/mes-enfants/${currentUser.id}`);
  const enf = d.success ? d.enfants : [];
  main.innerHTML = `${pageHeader('Mes Enfants',enf.length+' enfant(s)')}
    <div class="grid gap-4">${enf.map(e=>`
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-5">
        <div class="flex items-center justify-between mb-3">
          <div><h4 class="font-bold text-lg">${e.nom} ${e.postnom||''} ${e.prenom}</h4><p class="text-gray-400 text-sm">${e.classe_nom} | ${e.matricule} | ${e.sexe}</p></div>
          <div class="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center text-gray-900 font-bold text-xl">${e.prenom[0]}</div>
        </div>
        <div class="flex gap-3">
          <button onclick="loadNotesEnfant(${e.id})" class="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-sm"><i class="fas fa-chart-bar mr-2"></i>Notes</button>
          <a href="/paiement?eleve=${e.id}" class="bg-green-600 hover:bg-green-500 px-4 py-2 rounded-lg text-sm"><i class="fas fa-credit-card mr-2"></i>Payer</a>
          <a href="/bulletin?eleve=${e.id}" class="bg-purple-600 hover:bg-purple-500 px-4 py-2 rounded-lg text-sm"><i class="fas fa-file-alt mr-2"></i>Bulletin</a>
        </div>
      </div>`).join('')}</div>`;
}

// ========================= PARENT: NOTES =========================
async function loadNotesParent(main) {
  const d = await api(`/api/parent/mes-enfants/${currentUser.id}`);
  const enf = d.success ? d.enfants : [];
  main.innerHTML = `${pageHeader('Notes','Selectionnez un enfant')}
    <select id="parentEnfantSelect" onchange="loadNotesEnfant(this.value)" class="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 mb-4">
      <option value="">Choisir un enfant</option>${enf.map(e=>`<option value="${e.id}">${e.nom} ${e.prenom} - ${e.classe_nom}</option>`).join('')}
    </select><div id="notesEnfantContainer"></div>`;
}

async function loadNotesEnfant(eid) {
  if(!eid)return;
  const d = await api(`/api/parent/notes-enfant/${eid}`);
  const notes = d.success ? d.notes : [];
  const grouped = {};
  notes.forEach(n=>{ const k=n.domaine_nom||'Autre'; if(!grouped[k])grouped[k]={}; if(!grouped[k][n.cours_nom])grouped[k][n.cours_nom]={max:n.max_points,notes:{}}; grouped[k][n.cours_nom].notes[n.periode_nom]=n.note; });
  let html='';
  for(const[dom,cours]of Object.entries(grouped)){
    html+=`<div class="mb-6"><h3 class="text-lg font-bold text-yellow-400 mb-3">${dom}</h3><div class="bg-gray-800 border border-gray-700 rounded-xl overflow-x-auto"><table class="w-full text-sm"><thead class="bg-gray-700"><tr><th class="px-4 py-2 text-left">Cours</th><th class="px-4 py-2 text-center">Max</th><th class="px-4 py-2 text-center">1ere P.</th><th class="px-4 py-2 text-center">2eme P.</th><th class="px-4 py-2 text-center">Exam S1</th><th class="px-4 py-2 text-center">3eme P.</th><th class="px-4 py-2 text-center">4eme P.</th><th class="px-4 py-2 text-center">Exam S2</th></tr></thead><tbody>`;
    for(const[cn,info]of Object.entries(cours)){
      html+=`<tr class="border-t border-gray-700"><td class="px-4 py-2">${cn}</td><td class="px-4 py-2 text-center text-yellow-400">${info.max}</td><td class="px-4 py-2 text-center">${info.notes['1ere Periode']??'-'}</td><td class="px-4 py-2 text-center">${info.notes['2eme Periode']??'-'}</td><td class="px-4 py-2 text-center">${info.notes['Examen 1er Semestre']??'-'}</td><td class="px-4 py-2 text-center">${info.notes['3eme Periode']??'-'}</td><td class="px-4 py-2 text-center">${info.notes['4eme Periode']??'-'}</td><td class="px-4 py-2 text-center">${info.notes['Examen 2nd Semestre']??'-'}</td></tr>`;
    }
    html+='</tbody></table></div></div>';
  }
  const ct = document.getElementById('notesEnfantContainer') || document.getElementById('mainContent');
  ct.innerHTML = html || '<p class="text-gray-400">Aucune note</p>';
}

// ========================= PARENT: PAIEMENTS =========================
async function loadPaiementsParent(main) {
  const d = await api(`/api/parent/mes-enfants/${currentUser.id}`);
  const enf = d.success ? d.enfants : [];
  main.innerHTML = `${pageHeader('Paiement des Frais','')}
    <div class="grid gap-4">${enf.map(e=>`
      <div class="bg-gray-800 border border-gray-700 rounded-xl p-5 flex items-center justify-between">
        <div><h4 class="font-bold">${e.nom} ${e.prenom}</h4><p class="text-gray-400 text-sm">${e.classe_nom}</p></div>
        <a href="/paiement?eleve=${e.id}" class="bg-green-600 hover:bg-green-500 px-6 py-2 rounded-lg font-medium"><i class="fas fa-credit-card mr-2"></i>Payer</a>
      </div>`).join('')}</div>`;
}
