import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { authRoutes } from './routes/auth'
import { adminRoutes } from './routes/admin'
import { enseignantRoutes } from './routes/enseignant'
import { parentRoutes } from './routes/parent'
import { bulletinRoutes } from './routes/bulletin'
import { paiementRoutes } from './routes/paiement'

type Bindings = {
  DB: D1Database
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('/api/*', cors())

// Routes API
app.route('/api/auth', authRoutes)
app.route('/api/admin', adminRoutes)
app.route('/api/enseignant', enseignantRoutes)
app.route('/api/parent', parentRoutes)
app.route('/api/bulletin', bulletinRoutes)
app.route('/api/paiement', paiementRoutes)

// Favicon
app.get('/favicon.ico', (c) => {
  return c.redirect('/static/favicon.ico', 301)
})

// Page d'accueil
app.get('/', (c) => {
  return c.html(getHomePage())
})

// Dashboard
app.get('/dashboard', (c) => {
  return c.html(getDashboardPage())
})

// Bulletin view
app.get('/bulletin', (c) => {
  return c.html(getBulletinPage())
})

// Paiement page
app.get('/paiement', (c) => {
  return c.html(getPaiementPage())
})

function getHomePage() {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>EDAP ISP Gombe - Systeme de Gestion Scolaire</title>
  <link rel="icon" href="/static/logo-edap.png" type="image/png">
  <script src="https://cdn.tailwindcss.com"><\/script>
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            edap: { blue: '#1e3a5f', gold: '#f5c518', red: '#c0392b', purple: '#4a1a6b', dark: '#1a1a2e' }
          }
        }
      }
    }
  <\/script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap');
    * { font-family: 'Poppins', sans-serif; box-sizing: border-box; }
    .hero-bg { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); }
    .glass { background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.2); }
    .card-hover { transition: all 0.3s; }
    .card-hover:hover { transform: translateY(-5px); box-shadow: 0 20px 40px rgba(0,0,0,0.3); }
    .animate-float { animation: float 3s ease-in-out infinite; }
    @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
    .modal-overlay { display: none; position: fixed; inset: 0; z-index: 60; align-items: flex-start; justify-content: center; background: rgba(0,0,0,0.75); overflow-y: auto; padding: 16px; }
    .modal-overlay.active { display: flex; }
    @media (min-height: 600px) { .modal-overlay { align-items: center; } }
    .mobile-menu { display: none; }
    .mobile-menu.active { display: flex; }
  </style>
</head>
<body class="bg-gray-900 text-white min-h-screen">

  <!-- Navbar -->
  <nav class="fixed top-0 w-full z-50 glass">
    <div class="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
      <div class="flex items-center gap-2 sm:gap-3 min-w-0">
        <img src="/static/logo-edap.png" alt="EDAP Logo" class="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex-shrink-0">
        <div class="min-w-0">
          <h1 class="text-sm sm:text-lg font-bold text-yellow-400 truncate">EDAP ISP GOMBE</h1>
          <p class="text-[10px] sm:text-xs text-gray-300 hidden sm:block">Institut Superieur Pedagogique</p>
        </div>
      </div>
      <!-- Desktop buttons -->
      <div class="hidden md:flex items-center gap-3">
        <button onclick="showInscription()" class="border border-yellow-500 text-yellow-400 px-4 lg:px-5 py-2 rounded-full font-semibold hover:bg-yellow-500 hover:text-gray-900 transition text-sm">
          <i class="fas fa-user-plus mr-1.5"></i>Inscription
        </button>
        <button onclick="showLogin()" class="bg-yellow-500 hover:bg-yellow-400 text-gray-900 px-4 lg:px-6 py-2 rounded-full font-semibold transition text-sm">
          <i class="fas fa-sign-in-alt mr-1.5"></i>Connexion
        </button>
      </div>
      <!-- Mobile hamburger -->
      <button onclick="toggleMobileMenu()" class="md:hidden text-yellow-400 text-2xl p-2" aria-label="Menu">
        <i class="fas fa-bars" id="menuIcon"></i>
      </button>
    </div>
    <!-- Mobile menu -->
    <div id="mobileMenu" class="mobile-menu flex-col gap-2 px-4 pb-4 md:hidden">
      <button onclick="showInscription();toggleMobileMenu()" class="w-full border border-yellow-500 text-yellow-400 py-2.5 rounded-lg font-semibold text-sm hover:bg-yellow-500 hover:text-gray-900 transition">
        <i class="fas fa-user-plus mr-2"></i>Inscription
      </button>
      <button onclick="showLogin();toggleMobileMenu()" class="w-full bg-yellow-500 text-gray-900 py-2.5 rounded-lg font-bold text-sm hover:bg-yellow-400 transition">
        <i class="fas fa-sign-in-alt mr-2"></i>Connexion
      </button>
    </div>
  </nav>

  <!-- Hero -->
  <section class="hero-bg min-h-screen flex items-center pt-24 sm:pt-20 pb-12">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center w-full">
      <div class="text-center md:text-left order-2 md:order-1">
        <h2 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold mb-4 leading-tight">
          Systeme de Gestion<br>
          <span class="text-yellow-400">Scolaire Numerique</span>
        </h2>
        <p class="text-gray-300 text-base sm:text-lg mb-6 sm:mb-8 max-w-lg mx-auto md:mx-0">
          Plateforme complete pour la gestion des inscriptions, paiements, notes et bulletins - EDAP ISP Gombe.
        </p>
        <div class="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center md:justify-start">
          <button onclick="showInscription()" class="bg-yellow-500 hover:bg-yellow-400 text-gray-900 px-6 sm:px-8 py-3 rounded-full font-bold text-base sm:text-lg transition">
            <i class="fas fa-user-plus mr-2"></i>Inscrire un Eleve
          </button>
          <button onclick="showLogin()" class="border-2 border-yellow-500 text-yellow-400 px-6 sm:px-8 py-3 rounded-full font-bold text-base sm:text-lg hover:bg-yellow-500 hover:text-gray-900 transition">
            <i class="fas fa-sign-in-alt mr-2"></i>Se Connecter
          </button>
        </div>
      </div>
      <div class="text-center animate-float order-1 md:order-2">
        <img src="/static/logo-edap.png" alt="EDAP Logo" class="w-40 h-40 sm:w-52 sm:h-52 lg:w-64 lg:h-64 mx-auto drop-shadow-2xl">
      </div>
    </div>
  </section>

  <!-- Features -->
  <section id="features" class="py-12 sm:py-20 bg-gray-800">
    <div class="max-w-7xl mx-auto px-4 sm:px-6">
      <h3 class="text-2xl sm:text-3xl font-bold text-center mb-3 sm:mb-4">Fonctionnalites <span class="text-yellow-400">Principales</span></h3>
      <p class="text-gray-400 text-center mb-8 sm:mb-12 max-w-2xl mx-auto text-sm sm:text-base">Une solution complete pour moderniser la gestion de votre etablissement scolaire</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
        <div class="glass rounded-xl p-5 sm:p-6 card-hover">
          <div class="w-12 h-12 sm:w-14 sm:h-14 bg-blue-600 rounded-xl flex items-center justify-center mb-3 sm:mb-4"><i class="fas fa-user-graduate text-xl sm:text-2xl"></i></div>
          <h4 class="text-lg sm:text-xl font-bold mb-2">Gestion des Eleves</h4>
          <p class="text-gray-400 text-sm">Inscriptions, suivi des dossiers, affectation aux classes et gestion complete des profils.</p>
        </div>
        <div class="glass rounded-xl p-5 sm:p-6 card-hover">
          <div class="w-12 h-12 sm:w-14 sm:h-14 bg-green-600 rounded-xl flex items-center justify-center mb-3 sm:mb-4"><i class="fas fa-calculator text-xl sm:text-2xl"></i></div>
          <h4 class="text-lg sm:text-xl font-bold mb-2">Notes & Bulletins</h4>
          <p class="text-gray-400 text-sm">Saisie des notes par periode, calcul automatique des moyennes et generation des bulletins.</p>
        </div>
        <div class="glass rounded-xl p-5 sm:p-6 card-hover">
          <div class="w-12 h-12 sm:w-14 sm:h-14 bg-yellow-600 rounded-xl flex items-center justify-center mb-3 sm:mb-4"><i class="fas fa-credit-card text-xl sm:text-2xl"></i></div>
          <h4 class="text-lg sm:text-xl font-bold mb-2">Paiements MaishaPay</h4>
          <p class="text-gray-400 text-sm">Paiement securise des frais scolaires via MaishaPay (Mobile Money & Carte). Suivi en temps reel.</p>
        </div>
        <div class="glass rounded-xl p-5 sm:p-6 card-hover">
          <div class="w-12 h-12 sm:w-14 sm:h-14 bg-purple-600 rounded-xl flex items-center justify-center mb-3 sm:mb-4"><i class="fas fa-chalkboard-teacher text-xl sm:text-2xl"></i></div>
          <h4 class="text-lg sm:text-xl font-bold mb-2">Espace Enseignant</h4>
          <p class="text-gray-400 text-sm">Interface dediee pour la saisie des notes, consultation des classes et suivi.</p>
        </div>
        <div class="glass rounded-xl p-5 sm:p-6 card-hover">
          <div class="w-12 h-12 sm:w-14 sm:h-14 bg-red-600 rounded-xl flex items-center justify-center mb-3 sm:mb-4"><i class="fas fa-users text-xl sm:text-2xl"></i></div>
          <h4 class="text-lg sm:text-xl font-bold mb-2">Espace Parent</h4>
          <p class="text-gray-400 text-sm">Consultation des notes, telechargement des bulletins et paiement des frais en ligne.</p>
        </div>
        <div class="glass rounded-xl p-5 sm:p-6 card-hover">
          <div class="w-12 h-12 sm:w-14 sm:h-14 bg-indigo-600 rounded-xl flex items-center justify-center mb-3 sm:mb-4"><i class="fas fa-shield-alt text-xl sm:text-2xl"></i></div>
          <h4 class="text-lg sm:text-xl font-bold mb-2">Securise</h4>
          <p class="text-gray-400 text-sm">Authentification par roles, protection des donnees et acces controle pour chaque utilisateur.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- Stats -->
  <section class="py-10 sm:py-16 hero-bg">
    <div class="max-w-5xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8 text-center">
      <div><div class="text-2xl sm:text-4xl font-extrabold text-yellow-400">3</div><div class="text-gray-400 mt-1 text-xs sm:text-base">Roles d&#x27;acces</div></div>
      <div><div class="text-2xl sm:text-4xl font-extrabold text-yellow-400">4</div><div class="text-gray-400 mt-1 text-xs sm:text-base">Modeles de bulletins</div></div>
      <div><div class="text-2xl sm:text-4xl font-extrabold text-yellow-400">7</div><div class="text-gray-400 mt-1 text-xs sm:text-base">Periodes de notation</div></div>
      <div><div class="text-2xl sm:text-4xl font-extrabold text-yellow-400">100%</div><div class="text-gray-400 mt-1 text-xs sm:text-base">Automatise</div></div>
    </div>
  </section>

  <!-- Footer -->
  <footer class="bg-gray-900 border-t border-gray-800 py-6 sm:py-8">
    <div class="max-w-7xl mx-auto px-4 text-center">
      <img src="/static/logo-edap.png" alt="Logo" class="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 rounded-full">
      <p class="text-gray-400 text-sm sm:text-base">EDAP - ISP Gombe | Republique Democratique du Congo</p>
      <p class="text-gray-600 text-xs sm:text-sm mt-2">Ministere de l&#x27;Enseignement Primaire, Secondaire et Technique</p>
    </div>
  </footer>

  <!-- Login Modal -->
  <div id="loginModal" class="modal-overlay" onclick="if(event.target===this)closeLogin()">
    <div class="glass rounded-2xl p-6 sm:p-8 w-full max-w-md mx-auto relative my-auto">
      <button onclick="closeLogin()" class="absolute top-3 right-3 sm:top-4 sm:right-4 text-gray-400 hover:text-white text-xl"><i class="fas fa-times"></i></button>
      <div class="text-center mb-5 sm:mb-6">
        <img src="/static/logo-edap.png" alt="Logo" class="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-2 sm:mb-3 rounded-full">
        <h3 class="text-xl sm:text-2xl font-bold">Connexion</h3>
        <p class="text-gray-400 text-sm">Accedez a votre espace</p>
      </div>
      <div id="loginError" class="hidden bg-red-600 bg-opacity-20 border border-red-500 text-red-300 p-3 rounded-lg mb-4 text-sm"></div>
      <form id="loginForm" onsubmit="handleLogin(event)">
        <div class="mb-4">
          <label class="block text-sm text-gray-300 mb-1">Email</label>
          <div class="relative">
            <i class="fas fa-envelope absolute left-3 top-3 text-gray-500"></i>
            <input type="email" id="loginEmail" required class="w-full bg-gray-800 border border-gray-600 rounded-lg pl-10 pr-4 py-2.5 text-white focus:border-yellow-400 focus:outline-none text-sm" placeholder="votre@email.com">
          </div>
        </div>
        <div class="mb-5 sm:mb-6">
          <label class="block text-sm text-gray-300 mb-1">Mot de passe</label>
          <div class="relative">
            <i class="fas fa-lock absolute left-3 top-3 text-gray-500"></i>
            <input type="password" id="loginPassword" required class="w-full bg-gray-800 border border-gray-600 rounded-lg pl-10 pr-4 py-2.5 text-white focus:border-yellow-400 focus:outline-none text-sm" placeholder="Mot de passe">
          </div>
        </div>
        <button type="submit" id="loginBtn" class="w-full bg-yellow-500 hover:bg-yellow-400 text-gray-900 py-3 rounded-lg font-bold text-base sm:text-lg transition">
          <i class="fas fa-sign-in-alt mr-2"></i>Se connecter
        </button>
      </form>
      <div class="mt-4 p-3 bg-gray-800 bg-opacity-60 rounded-lg text-xs text-gray-400">
        <p class="font-semibold text-yellow-400 mb-1">Comptes demo :</p>
        <p>Admin: admin@edap-isp.cd / admin123</p>
        <p>Prof: prof.mukendi@edap-isp.cd / prof123</p>
        <p>Parent: parent.mbuyi@gmail.com / parent123</p>
      </div>
    </div>
  </div>

  <!-- Inscription Modal -->
  <div id="inscriptionModal" class="modal-overlay" onclick="if(event.target===this)closeInscription()">
    <div class="glass rounded-2xl p-4 sm:p-6 w-full max-w-2xl mx-auto relative my-auto">
      <button onclick="closeInscription()" class="absolute top-3 right-3 sm:top-4 sm:right-4 text-gray-400 hover:text-white text-xl z-10"><i class="fas fa-times"></i></button>
      <div class="text-center mb-3 sm:mb-4">
        <img src="/static/logo-edap.png" alt="Logo" class="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-2 rounded-full">
        <h3 class="text-lg sm:text-xl font-bold">Inscription d&#x27;un Eleve</h3>
        <p class="text-gray-400 text-xs sm:text-sm">Remplissez le formulaire pour inscrire votre enfant</p>
      </div>
      <div id="inscriptionError" class="hidden bg-red-600 bg-opacity-20 border border-red-500 text-red-300 p-3 rounded-lg mb-3 text-sm"></div>
      <div id="inscriptionSuccess" class="hidden bg-green-600 bg-opacity-20 border border-green-500 text-green-300 p-3 sm:p-4 rounded-lg mb-3 text-sm"></div>
      <form id="inscriptionForm" onsubmit="handleInscription(event)">
        <h4 class="text-yellow-400 font-semibold mb-2 text-xs sm:text-sm"><i class="fas fa-child mr-2"></i>Informations de l&#x27;Eleve</h4>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 mb-3 sm:mb-4">
          <input name="eleve_nom" required placeholder="Nom de l&#x27;eleve *" class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-yellow-400 focus:outline-none">
          <input name="eleve_postnom" placeholder="Post-nom" class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-yellow-400 focus:outline-none">
          <input name="eleve_prenom" required placeholder="Prenom de l&#x27;eleve *" class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-yellow-400 focus:outline-none">
          <select name="eleve_sexe" required class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-yellow-400 focus:outline-none">
            <option value="">Sexe *</option><option value="M">Masculin</option><option value="F">Feminin</option>
          </select>
          <div class="relative">
            <label class="absolute -top-2 left-2 bg-gray-800 px-1 text-[10px] sm:text-xs text-gray-400">Date naissance *</label>
            <input name="eleve_date_naissance" type="date" required class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm w-full focus:border-yellow-400 focus:outline-none">
          </div>
          <input name="eleve_lieu_naissance" placeholder="Lieu de naissance" class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-yellow-400 focus:outline-none">
          <select name="classe_id" id="inscriptionClasseSelect" required class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm sm:col-span-2 focus:border-yellow-400 focus:outline-none">
            <option value="">Classe souhaitee *</option>
          </select>
          <input name="eleve_adresse" placeholder="Adresse" class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm sm:col-span-2 focus:border-yellow-400 focus:outline-none">
        </div>
        <h4 class="text-yellow-400 font-semibold mb-2 text-xs sm:text-sm"><i class="fas fa-user-friends mr-2"></i>Parent / Tuteur Legal</h4>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 mb-3 sm:mb-4">
          <input name="parent_nom" required placeholder="Nom du parent/tuteur *" class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-yellow-400 focus:outline-none">
          <input name="parent_prenom" required placeholder="Prenom du parent/tuteur *" class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-yellow-400 focus:outline-none">
          <input name="parent_email" type="email" required placeholder="Email du parent *" class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-yellow-400 focus:outline-none">
          <input name="parent_telephone" placeholder="Telephone du parent" class="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-yellow-400 focus:outline-none">
        </div>
        <p class="text-gray-500 text-[10px] sm:text-xs mb-3"><i class="fas fa-info-circle mr-1"></i>Un compte parent sera cree automatiquement avec un mot de passe par defaut.</p>
        <div class="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
          <button type="button" onclick="closeInscription()" class="sm:flex-1 bg-gray-600 py-2.5 rounded-lg font-medium text-sm order-2 sm:order-1">Annuler</button>
          <button type="submit" id="inscriptionBtn" class="sm:flex-1 bg-yellow-500 text-gray-900 py-2.5 rounded-lg font-bold text-sm order-1 sm:order-2"><i class="fas fa-check mr-2"></i>Inscrire</button>
        </div>
      </form>
    </div>
  </div>

  <script>
    function toggleMobileMenu() {
      var menu = document.getElementById('mobileMenu');
      var icon = document.getElementById('menuIcon');
      menu.classList.toggle('active');
      if (menu.classList.contains('active')) {
        icon.className = 'fas fa-times';
      } else {
        icon.className = 'fas fa-bars';
      }
    }

    function showLogin() {
      document.getElementById('loginModal').classList.add('active');
      document.getElementById('loginError').classList.add('hidden');
      document.getElementById('loginForm').reset();
    }
    function closeLogin() { document.getElementById('loginModal').classList.remove('active'); }

    function showInscription() {
      document.getElementById('inscriptionModal').classList.add('active');
      document.getElementById('inscriptionSuccess').classList.add('hidden');
      document.getElementById('inscriptionError').classList.add('hidden');
      document.getElementById('inscriptionForm').reset();
      document.getElementById('inscriptionForm').style.display = '';
      loadClassesInscription();
    }
    function closeInscription() { document.getElementById('inscriptionModal').classList.remove('active'); }

    async function loadClassesInscription() {
      try {
        var res = await fetch('/api/auth/classes-disponibles');
        var data = await res.json();
        if (data.success) {
          var select = document.getElementById('inscriptionClasseSelect');
          select.innerHTML = '<option value="">Classe souhaitee *<\\/option>' +
            data.classes.map(function(c) { return '<option value="' + c.id + '">' + c.nom + (c.section_nom ? ' (' + c.section_nom + ')' : '') + '<\\/option>'; }).join('');
        }
      } catch(e) { console.error(e); }
    }

    async function handleInscription(ev) {
      ev.preventDefault();
      var btn = document.getElementById('inscriptionBtn');
      var errDiv = document.getElementById('inscriptionError');
      var succDiv = document.getElementById('inscriptionSuccess');
      btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"><\\/i>En cours...';
      btn.disabled = true;
      errDiv.classList.add('hidden');
      succDiv.classList.add('hidden');

      try {
        var fd = new FormData(ev.target);
        var body = Object.fromEntries(fd);
        var res = await fetch('/api/auth/inscription', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        var data = await res.json();
        if (data.success) {
          var html = '<div class="text-center">';
          html += '<i class="fas fa-check-circle text-green-400 text-3xl mb-2"><\\/i>';
          html += '<h4 class="font-bold text-lg text-green-300">' + data.message + '<\\/h4>';
          html += '<p class="mt-2">Matricule: <span class="font-mono font-bold text-yellow-400">' + data.matricule + '<\\/span><\\/p>';
          if (data.parent_compte.nouveau_compte) {
            html += '<div class="mt-3 bg-gray-800 rounded-lg p-3 text-left">';
            html += '<p class="font-semibold text-yellow-400 text-xs mb-1"><i class="fas fa-key mr-1"><\\/i>Compte Parent cree :<\\/p>';
            html += '<p class="text-xs">Email: <span class="font-mono text-white">' + data.parent_compte.email + '<\\/span><\\/p>';
            html += '<p class="text-xs">Mot de passe: <span class="font-mono text-white font-bold">' + data.parent_compte.mot_de_passe + '<\\/span><\\/p>';
            html += '<p class="text-xs text-red-400 mt-1"><i class="fas fa-exclamation-triangle mr-1"><\\/i>Notez bien ces identifiants !<\\/p>';
            html += '<\\/div>';
          } else {
            html += '<p class="text-xs text-gray-400 mt-2">Le compte parent existant a ete associe.<\\/p>';
          }
          html += '<button onclick="closeInscription()" class="mt-4 bg-yellow-500 text-gray-900 px-6 py-2 rounded-lg font-bold text-sm">Fermer<\\/button>';
          html += '<\\/div>';
          succDiv.innerHTML = html;
          succDiv.classList.remove('hidden');
          document.getElementById('inscriptionForm').style.display = 'none';
        } else {
          errDiv.textContent = data.message || "Erreur lors de l\\x27inscription";
          errDiv.classList.remove('hidden');
        }
      } catch(err) {
        errDiv.textContent = 'Erreur de connexion au serveur';
        errDiv.classList.remove('hidden');
      }
      btn.innerHTML = '<i class="fas fa-check mr-2"><\\/i>Inscrire';
      btn.disabled = false;
    }

    async function handleLogin(e) {
      e.preventDefault();
      var btn = document.getElementById('loginBtn');
      var errDiv = document.getElementById('loginError');
      btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"><\\/i>Connexion...';
      btn.disabled = true;
      errDiv.classList.add('hidden');

      try {
        var res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: document.getElementById('loginEmail').value,
            mot_de_passe: document.getElementById('loginPassword').value
          })
        });
        var data = await res.json();
        if (data.success) {
          localStorage.setItem('edap_token', data.token);
          localStorage.setItem('edap_user', JSON.stringify(data.user));
          window.location.href = '/dashboard';
        } else {
          errDiv.textContent = data.message || 'Identifiants incorrects';
          errDiv.classList.remove('hidden');
        }
      } catch(err) {
        errDiv.textContent = 'Erreur de connexion au serveur';
        errDiv.classList.remove('hidden');
      }
      btn.innerHTML = '<i class="fas fa-sign-in-alt mr-2"><\\/i>Se connecter';
      btn.disabled = false;
    }
  <\/script>
</body>
</html>`
}

function getDashboardPage() {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>EDAP - Tableau de Bord</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');
    * { font-family: 'Poppins', sans-serif; }
    .sidebar { transition: transform 0.3s ease; }
    .glass { background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.1); }
    @media (max-width: 768px) {
      .sidebar { transform: translateX(-100%); }
      .sidebar.open { transform: translateX(0); }
      .sidebar-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 35; }
      .sidebar-overlay.active { display: block; }
    }
  </style>
</head>
<body class="bg-gray-900 text-white">
  <div id="app" class="flex min-h-screen">
    <!-- Mobile Header -->
    <header class="md:hidden fixed top-0 left-0 right-0 z-30 bg-gray-800 border-b border-gray-700 px-4 py-3 flex items-center justify-between">
      <button onclick="toggleSidebar()" class="text-yellow-400 text-xl"><i class="fas fa-bars"></i></button>
      <div class="flex items-center gap-2">
        <img src="/static/logo-edap.png" alt="Logo" class="w-8 h-8 rounded-full">
        <span class="font-bold text-yellow-400 text-sm">EDAP ISP</span>
      </div>
      <div class="w-8"></div>
    </header>
    <div id="sidebarOverlay" class="sidebar-overlay" onclick="toggleSidebar()"></div>
    <!-- Sidebar -->
    <aside id="sidebar" class="sidebar w-64 bg-gray-800 border-r border-gray-700 flex flex-col fixed h-full z-40">
      <div class="p-4 border-b border-gray-700 flex items-center gap-3">
        <img src="/static/logo-edap.png" alt="Logo" class="w-10 h-10 rounded-full">
        <div class="flex-1"><h2 class="font-bold text-yellow-400 text-sm">EDAP ISP</h2><p class="text-xs text-gray-400" id="userRole"></p></div>
        <button onclick="toggleSidebar()" class="md:hidden text-gray-400 hover:text-white text-lg"><i class="fas fa-times"></i></button>
      </div>
      <nav class="flex-1 p-4 overflow-y-auto" id="sidebarNav"></nav>
      <div class="p-4 border-t border-gray-700">
        <div class="flex items-center gap-2 mb-3">
          <div class="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center text-gray-900 font-bold text-sm" id="userAvatar"></div>
          <div class="min-w-0"><p class="text-sm font-medium truncate" id="userName"></p><p class="text-xs text-gray-400 truncate" id="userEmail"></p></div>
        </div>
        <button onclick="logout()" class="w-full bg-red-600 hover:bg-red-500 py-2 rounded-lg text-sm font-medium transition">
          <i class="fas fa-sign-out-alt mr-2"></i>Deconnexion
        </button>
      </div>
    </aside>

    <!-- Main -->
    <main class="flex-1 md:ml-64 p-4 sm:p-6 mt-14 md:mt-0">
      <div id="mainContent"></div>
    </main>
  </div>

  <script>
    function toggleSidebar() {
      document.getElementById('sidebar').classList.toggle('open');
      document.getElementById('sidebarOverlay').classList.toggle('active');
    }
  </script>
  <script src="/static/app.js"></script>
</body>
</html>`
}

function getBulletinPage() {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>EDAP - Bulletin Scolaire</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');
    body { font-family: 'Poppins', sans-serif; }
    @media print {
      .no-print { display: none !important; }
      body { background: white !important; margin: 0; padding: 0; }
      .bulletin-container { box-shadow: none; margin: 0; padding: 0; }
      .bulletin-paper { box-shadow: none !important; }
    }

    /* === BULLETIN PAPER === */
    .bulletin-paper {
      background: white; color: #111; padding: 20px 24px; font-family: 'Times New Roman', 'Georgia', serif;
      max-width: 800px; margin: 0 auto; box-shadow: 0 2px 12px rgba(0,0,0,0.1);
    }

    /* === EN-TETE OFFICIEL === */
    .bulletin-header-official { margin-bottom: 10px; }
    .header-top {
      display: flex; align-items: center; justify-content: center; gap: 10px;
      border: 2px solid #003580; padding: 8px 12px; background: linear-gradient(to bottom, #f8f9fa, #e9ecef);
    }
    .header-flag img { width: 72px; height: 48px; object-fit: contain; border: 1px solid #ccc; }
    .header-arms img { width: 60px; height: 60px; object-fit: contain; }
    .header-title-block { flex: 1; text-align: center; }
    .header-country {
      font-weight: 800; font-size: 14px; letter-spacing: 1.5px; color: #003580;
      text-transform: uppercase; margin: 0; line-height: 1.3;
    }
    .header-divider { height: 2px; background: #c0392b; margin: 3px auto; width: 60%; }
    .header-ministry { font-weight: 600; font-size: 10.5px; margin: 0; color: #333; line-height: 1.3; }

    .header-direction {
      text-align: center; font-size: 10px; font-weight: 600; padding: 4px;
      border: 1px solid #003580; border-top: none; background: #f0f4f8; color: #222;
    }
    .header-direction p { margin: 0; line-height: 1.4; }

    .header-school {
      text-align: center; padding: 6px; margin-top: 4px;
      border: 2px solid #003580; background: #003580; color: white;
    }
    .school-name { font-weight: 800; font-size: 13px; margin: 0; letter-spacing: 0.5px; }
    .school-type { font-size: 10px; margin: 0; opacity: 0.9; }

    /* === INFO ELEVE === */
    .eleve-info-box {
      border: 1px solid #444; padding: 8px 10px; margin: 8px 0; font-size: 10.5px;
    }
    .eleve-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 12px; }
    .info-row { line-height: 1.5; }
    .info-label { font-weight: 700; }
    .info-value { }
    .info-dots { color: #999; }

    /* === TITRE BULLETIN === */
    .bulletin-title-bar {
      text-align: center; font-weight: 800; font-size: 11.5px; margin: 8px 0;
      padding: 5px 8px; background: #e8e8e8; border: 1px solid #444;
      letter-spacing: 0.5px; color: #111;
    }

    /* === TABLEAU DES NOTES === */
    .bulletin-table { width: 100%; border-collapse: collapse; font-size: 10px; }
    .bulletin-table th, .bulletin-table td { border: 1px solid #444; padding: 2px 4px; }
    .bulletin-table th { background: #d6d6d6; font-weight: 700; text-align: center; color: #111; }

    .header-row th { font-size: 9px; }
    .th-branches { width: 22%; text-align: left; padding-left: 5px !important; }
    .th-max { width: 5%; }
    .th-semester { border-bottom: 1px solid #444; }
    .th-sub { font-size: 8px !important; border-bottom: 1px solid #444; }
    .th-tot { width: 6%; }
    .th-tg { width: 6%; background: #c8d8e8 !important; }
    .th-period { font-size: 7.5px !important; }

    .branch-cell { padding: 2px 5px; font-size: 10px; }
    .note-cell { text-align: center; font-size: 10px; }
    .bold { font-weight: 700; }
    .highlight { background: #fffde0; }
    .tg-cell { background: #e8f0f8; }

    .domain-header {
      background: #b8c8d8; font-weight: 800; text-align: center; font-size: 10px;
      padding: 3px; color: #003580; text-transform: uppercase; letter-spacing: 0.5px;
    }
    .subdomain-header {
      background: #e0e8f0; font-style: italic; text-align: center; font-size: 9px;
      padding: 2px; color: #333;
    }
    .sous-total-row td { font-weight: 700; background: #f0f0f0; }
    .maxima-row td { font-weight: 800; background: #ddd; }
    .totaux-row td { font-weight: 700; background: #f5f5dc; }
    .pourcentage-row td { font-weight: 800; background: #fef9e7; }

    /* === DECISION === */
    .decision-box { text-align: center; }
    .decision-option {
      display: inline-block; border: 1px solid #aaa; padding: 1px 6px; margin: 1px;
      font-size: 8px; border-radius: 2px; background: #fafafa;
    }
    .decision-checked { font-weight: 800; background: #e8f5e9; border-color: #4caf50; color: #2e7d32; }

    /* === PIED DE PAGE === */
    .bulletin-footer { margin-top: 12px; font-size: 9.5px; border-top: 2px solid #003580; padding-top: 10px; }
    .footer-notes p { margin: 2px 0; line-height: 1.5; }
    .footer-signatures { display: flex; justify-content: space-between; margin-top: 20px; }
    .signature-block { text-align: center; }
    .signature-title { font-weight: 700; margin: 0 0 4px; font-size: 10px; }
    .signature-subtitle { font-size: 9px; margin: 2px 0; }
    .signature-line { width: 140px; border-bottom: 1px solid #333; height: 35px; margin: 0 auto; }
    .seal-circle { width: 70px; height: 70px; border: 2px dashed #999; border-radius: 50%; margin: 4px auto; }
    .footer-mention { margin-top: 12px; font-size: 8.5px; font-style: italic; }
    .footer-note { font-size: 8.5px; font-style: italic; margin-top: 2px; }
    .footer-ref { text-align: right; font-size: 8.5px; margin-top: 4px; font-weight: 600; }
  </style>
</head>
<body class="bg-gray-100 min-h-screen p-4">
  <div class="max-w-4xl mx-auto">
    <div class="no-print mb-4 flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
      <a href="/dashboard" class="bg-gray-700 text-white px-4 py-2 rounded-lg hover:bg-gray-600 text-sm text-center"><i class="fas fa-arrow-left mr-2"></i>Retour</a>
      <select id="eleveSelect" class="bg-white border px-3 py-2 rounded-lg flex-1 text-sm" onchange="loadBulletin()">
        <option value="">Choisir un eleve...</option>
      </select>
      <div class="flex gap-2">
        <button onclick="downloadPDF()" class="flex-1 sm:flex-none bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-500 text-sm"><i class="fas fa-file-pdf mr-1"></i>PDF</button>
        <button onclick="window.print()" class="flex-1 sm:flex-none bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-500 text-sm"><i class="fas fa-print mr-1"></i>Imprimer</button>
      </div>
    </div>
    <div id="bulletinContent" class="bulletin-container bg-white p-6 shadow-lg">
      <p class="text-center text-gray-500 py-20">Selectionnez un eleve pour afficher son bulletin</p>
    </div>
  </div>
  <script src="/static/bulletin.js"></script>
</body>
</html>`
}

function getPaiementPage() {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>EDAP - Paiement des Frais</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');
    * { font-family: 'Poppins', sans-serif; }
    .glass { background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.1); }
  </style>
</head>
<body class="bg-gray-900 text-white min-h-screen p-6">
  <div class="max-w-4xl mx-auto">
    <div class="flex items-center gap-4 mb-8">
      <a href="/dashboard" class="bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-600"><i class="fas fa-arrow-left"></i></a>
      <img src="/static/logo-edap.png" alt="Logo" class="w-12 h-12 rounded-full">
      <div>
        <h1 class="text-2xl font-bold text-yellow-400">Paiement des Frais Scolaires</h1>
        <p class="text-gray-400">Via MaishaPay - Paiement securise (Mobile Money & Carte)</p>
      </div>
    </div>
    <div id="paiementApp"></div>
  </div>
  <!-- MaishaPay Checkout - redirection vers page securisee -->
  <script src="/static/paiement.js"><\/script>
</body>
</html>`
}

export default app
