// =============================================
// EDAP ISP GOMBE - Generation Bulletin Scolaire
// Modele officiel RDC - EPST
// Avec Armoiries et Drapeau de la RDC
// =============================================

document.addEventListener('DOMContentLoaded', async function() {
  var user = JSON.parse(localStorage.getItem('edap_user') || '{}');
  var urlParams = new URLSearchParams(window.location.search);
  var eleveIdParam = urlParams.get('eleve');
  
  // Charger la liste des eleves selon le role
  try {
    var url;
    if (user.role === 'parent') {
      // Parent: uniquement ses enfants
      url = '/api/parent/mes-enfants/' + user.id;
    } else {
      // Admin/Enseignant: tous les eleves
      url = '/api/bulletin/eleves';
    }
    var res = await fetch(url);
    var data = await res.json();
    var eleves = [];
    if (data.success) {
      // L'API parent retourne "enfants", l'API bulletin retourne "eleves"
      eleves = data.enfants || data.eleves || [];
    }
    var select = document.getElementById('eleveSelect');
    eleves.forEach(function(e) {
      var opt = document.createElement('option');
      opt.value = e.id;
      opt.textContent = e.nom + ' ' + (e.postnom || '') + ' ' + e.prenom + ' - ' + (e.classe_nom || '');
      select.appendChild(opt);
    });
    
    // Securite parent: verifier que l'eleve demande fait partie de la liste autorisee
    if (user.role === 'parent' && eleveIdParam) {
      var autorise = eleves.some(function(e) { return String(e.id) === String(eleveIdParam); });
      if (!autorise) {
        document.getElementById('bulletinContent').innerHTML = '<p class="text-red-500 text-center py-20"><i class="fas fa-lock mr-2"></i>Acces refuse : cet eleve ne fait pas partie de vos enfants.</p>';
        return;
      }
    }
    
    // Si un seul enfant (cas parent), le selectionner automatiquement
    if (eleves.length === 1) {
      select.value = eleves[0].id;
      loadBulletin();
    } else if (eleveIdParam) {
      select.value = eleveIdParam;
      loadBulletin();
    }
  } catch(err) {
    console.error('Erreur chargement eleves:', err);
  }
});

async function loadBulletin() {
  var eleveId = document.getElementById('eleveSelect').value;
  if (!eleveId) return;
  
  var container = document.getElementById('bulletinContent');
  container.innerHTML = '<div class="text-center py-20"><i class="fas fa-spinner fa-spin text-3xl text-blue-600"></i><p class="mt-4 text-gray-500">Generation du bulletin...</p></div>';
  
  try {
    var res = await fetch('/api/bulletin/generer/' + eleveId);
    var data = await res.json();
    
    if (!data.success) {
      container.innerHTML = '<p class="text-red-500 text-center py-20">' + (data.message || 'Erreur') + '</p>';
      return;
    }
    
    container.innerHTML = renderBulletin(data.bulletin);
  } catch (err) {
    container.innerHTML = '<p class="text-red-500 text-center py-20">Erreur de chargement du bulletin</p>';
  }
}

function renderBulletin(bulletin) {
  var e = bulletin.eleve;
  var totaux = bulletin.totaux;
  var domaines = bulletin.domaines;
  
  var rows = '';
  
  domaines.forEach(function(dom) {
    // En-tete domaine
    rows += '<tr><td colspan="12" class="domain-header">' + dom.nom + '</td></tr>';
    
    dom.sous_domaines.forEach(function(sd) {
      // En-tete sous-domaine
      rows += '<tr><td colspan="12" class="subdomain-header">' + sd.nom + '</td></tr>';
      
      sd.cours.forEach(function(c) {
        rows += '<tr>';
        rows += '<td class="branch-cell">' + c.nom + '</td>';
        rows += '<td class="note-cell bold">' + c.max + '</td>';
        rows += '<td class="note-cell">' + (c.p1 != null ? c.p1 : '') + '</td>';
        rows += '<td class="note-cell">' + (c.p2 != null ? c.p2 : '') + '</td>';
        rows += '<td class="note-cell">' + (c.examS1 != null ? c.examS1 : '') + '</td>';
        rows += '<td class="note-cell bold">' + (c.totS1 != null ? c.totS1 : '') + '</td>';
        rows += '<td class="note-cell bold">' + c.max + '</td>';
        rows += '<td class="note-cell">' + (c.p3 != null ? c.p3 : '') + '</td>';
        rows += '<td class="note-cell">' + (c.p4 != null ? c.p4 : '') + '</td>';
        rows += '<td class="note-cell">' + (c.examS2 != null ? c.examS2 : '') + '</td>';
        rows += '<td class="note-cell bold">' + (c.totS2 != null ? c.totS2 : '') + '</td>';
        rows += '<td class="note-cell bold tg-cell">' + (c.tg != null ? c.tg : '') + '</td>';
        rows += '</tr>';
      });
      
      // Sous-total
      var st = sd.sousTotal;
      rows += '<tr class="sous-total-row">';
      rows += '<td class="branch-cell bold">S/Total ' + sd.nom + '</td>';
      rows += '<td class="note-cell bold">' + st.max + '</td>';
      rows += '<td class="note-cell">' + st.p1 + '</td>';
      rows += '<td class="note-cell">' + st.p2 + '</td>';
      rows += '<td class="note-cell">' + st.examS1 + '</td>';
      rows += '<td class="note-cell bold">' + st.totS1 + '</td>';
      rows += '<td class="note-cell bold">' + st.max + '</td>';
      rows += '<td class="note-cell">' + st.p3 + '</td>';
      rows += '<td class="note-cell">' + st.p4 + '</td>';
      rows += '<td class="note-cell">' + st.examS2 + '</td>';
      rows += '<td class="note-cell bold">' + st.totS2 + '</td>';
      rows += '<td class="note-cell bold tg-cell">' + st.tg + '</td>';
      rows += '</tr>';
    });
  });
  
  var pourcentage = parseFloat(totaux.pourcentage) || 0;
  var passe = pourcentage >= 50;
  
  var html = '';
  
  // ======== CONTENEUR PRINCIPAL ========
  html += '<div id="bulletinPDF" class="bulletin-paper">';
  
  // ======== EN-TETE OFFICIEL RDC ========
  html += '<div class="bulletin-header-official">';
  
  // Ligne 1: Drapeau + Republique + Armoiries
  html += '<div class="header-top">';
  html += '<div class="header-flag"><img src="/static/drapeau-rdc.png" alt="Drapeau RDC"></div>';
  html += '<div class="header-title-block">';
  html += '<p class="header-country">REPUBLIQUE DEMOCRATIQUE DU CONGO</p>';
  html += '<div class="header-divider"></div>';
  html += '<p class="header-ministry">MINISTERE DE L\'ENSEIGNEMENT PRIMAIRE,</p>';
  html += '<p class="header-ministry">SECONDAIRE ET TECHNIQUE</p>';
  html += '</div>';
  html += '<div class="header-arms"><img src="/static/armoiries-rdc.png" alt="Armoiries RDC"></div>';
  html += '</div>';
  
  // Ligne 2: Direction Provinciale
  html += '<div class="header-direction">';
  html += '<p>DIRECTION PROVINCIALE DE KINSHASA</p>';
  html += '<p>SOUS-DIVISION: GOMBE</p>';
  html += '</div>';
  
  // Ligne 3: Ecole
  html += '<div class="header-school">';
  html += '<p class="school-name">ECOLE D\'APPLICATION PEDAGOGIQUE - ISP GOMBE</p>';
  html += '<p class="school-type">ECOLE D\'APPLICATION</p>';
  html += '</div>';
  
  html += '</div>'; // fin header-official
  
  // ======== INFOS ELEVE ========
  html += '<div class="eleve-info-box">';
  html += '<div class="eleve-info-grid">';
  html += '<div class="info-row"><span class="info-label">N\u00B0 ID.:</span> <span class="info-dots">.........................</span></div>';
  html += '<div class="info-row"><span class="info-label">ELEVE:</span> <span class="info-value">' + e.nom + ' ' + (e.postnom || '') + ' ' + e.prenom + '</span></div>';
  html += '<div class="info-row"><span class="info-label">PROVINCE:</span> <span class="info-value">Kinshasa</span></div>';
  html += '<div class="info-row"><span class="info-label">NE(E) A:</span> <span class="info-value">' + (e.lieu_naissance || '...') + '</span></div>';
  html += '<div class="info-row"><span class="info-label">VILLE:</span> <span class="info-value">Kinshasa</span></div>';
  html += '<div class="info-row"><span class="info-label">SEXE:</span> <span class="info-value">' + (e.sexe === 'M' ? 'Masculin' : 'Feminin') + '</span></div>';
  html += '<div class="info-row"><span class="info-label">COMMUNE:</span> <span class="info-value">Gombe</span></div>';
  html += '<div class="info-row"><span class="info-label">LE:</span> <span class="info-value">' + (e.date_naissance || '...') + '</span></div>';
  html += '<div class="info-row"><span class="info-label">ECOLE:</span> <span class="info-value">EDAP - ISP Gombe</span></div>';
  html += '<div class="info-row"><span class="info-label">CLASSE:</span> <span class="info-value">' + e.classe_nom + '</span></div>';
  html += '<div class="info-row"><span class="info-label">CODE:</span> <span class="info-dots">................</span></div>';
  html += '<div class="info-row"><span class="info-label">N\u00B0 PERM.:</span> <span class="info-value">' + (e.numero_permanent || '...') + '</span></div>';
  html += '</div>';
  html += '</div>';
  
  // ======== TITRE BULLETIN ========
  html += '<div class="bulletin-title-bar">';
  html += 'BULLETIN DE LA ' + (e.niveau || '1ere') + ' ANNEE ';
  html += ((e.section_nom || 'DES HUMANITES SCIENTIFIQUES')).toUpperCase();
  html += ' &mdash; ANNEE SCOLAIRE ' + (e.annee_scolaire || '2025-2026');
  html += '</div>';
  
  // ======== TABLEAU DES NOTES ========
  html += '<table class="bulletin-table">';
  html += '<thead>';
  
  // Ligne 1 de l'en-tete
  html += '<tr class="header-row">';
  html += '<th rowspan="3" class="th-branches">BRANCHES</th>';
  html += '<th rowspan="3" class="th-max">MAX</th>';
  html += '<th colspan="3" class="th-semester">PREMIER SEMESTRE</th>';
  html += '<th rowspan="3" class="th-tot">TOT.</th>';
  html += '<th rowspan="3" class="th-max">MAX</th>';
  html += '<th colspan="3" class="th-semester">SECOND SEMESTRE</th>';
  html += '<th rowspan="3" class="th-tot">TOT.</th>';
  html += '<th rowspan="3" class="th-tg">T.G.</th>';
  html += '</tr>';
  
  // Ligne 2 de l'en-tete
  html += '<tr class="header-row">';
  html += '<th colspan="2" class="th-sub">TRAV. JOURN.</th>';
  html += '<th rowspan="2" class="th-sub">EXAM</th>';
  html += '<th colspan="2" class="th-sub">TRAV. JOURN.</th>';
  html += '<th rowspan="2" class="th-sub">EXAM</th>';
  html += '</tr>';
  
  // Ligne 3 de l'en-tete
  html += '<tr class="header-row">';
  html += '<th class="th-period">1<sup>e</sup> P</th>';
  html += '<th class="th-period">2<sup>e</sup> P</th>';
  html += '<th class="th-period">3<sup>e</sup> P</th>';
  html += '<th class="th-period">4<sup>e</sup> P</th>';
  html += '</tr>';
  
  html += '</thead>';
  html += '<tbody>';
  html += rows;
  
  // MAXIMA GENERAUX
  html += '<tr class="maxima-row">';
  html += '<td class="branch-cell bold">MAXIMA GENERAUX</td>';
  html += '<td class="note-cell bold">' + totaux.max + '</td>';
  html += '<td class="note-cell"></td>';
  html += '<td class="note-cell"></td>';
  html += '<td class="note-cell"></td>';
  html += '<td class="note-cell bold">' + (totaux.maxTotSemestre / 2) + '</td>';
  html += '<td class="note-cell bold">' + totaux.max + '</td>';
  html += '<td class="note-cell"></td>';
  html += '<td class="note-cell"></td>';
  html += '<td class="note-cell"></td>';
  html += '<td class="note-cell bold">' + (totaux.maxTotSemestre / 2) + '</td>';
  html += '<td class="note-cell bold tg-cell">' + totaux.maxTG + '</td>';
  html += '</tr>';
  
  // TOTAUX
  html += '<tr class="totaux-row">';
  html += '<td class="branch-cell bold">TOTAUX</td>';
  html += '<td class="note-cell"></td>';
  html += '<td class="note-cell bold">' + totaux.p1 + '</td>';
  html += '<td class="note-cell bold">' + totaux.p2 + '</td>';
  html += '<td class="note-cell bold">' + totaux.examS1 + '</td>';
  html += '<td class="note-cell bold highlight">' + totaux.totS1 + '</td>';
  html += '<td class="note-cell"></td>';
  html += '<td class="note-cell bold">' + totaux.p3 + '</td>';
  html += '<td class="note-cell bold">' + totaux.p4 + '</td>';
  html += '<td class="note-cell bold">' + totaux.examS2 + '</td>';
  html += '<td class="note-cell bold highlight">' + totaux.totS2 + '</td>';
  html += '<td class="note-cell bold tg-cell highlight">' + totaux.tg + '</td>';
  html += '</tr>';
  
  // POURCENTAGE
  html += '<tr class="pourcentage-row">';
  html += '<td class="branch-cell bold">POURCENTAGE</td>';
  html += '<td colspan="11" class="note-cell bold highlight" style="text-align:center; font-size:12px;">' + pourcentage.toFixed(1) + '%</td>';
  html += '</tr>';
  
  // PLACE
  html += '<tr>';
  html += '<td class="branch-cell bold">PLACE / NBRE D\'ELEVES</td>';
  html += '<td colspan="11" class="note-cell" style="text-align:center;">....... / ' + bulletin.nb_eleves + '</td>';
  html += '</tr>';
  
  // APPLICATION
  html += '<tr>';
  html += '<td class="branch-cell bold">APPLICATION</td>';
  html += '<td colspan="11" class="note-cell"></td>';
  html += '</tr>';
  
  // CONDUITE
  html += '<tr>';
  html += '<td class="branch-cell bold">CONDUITE</td>';
  html += '<td colspan="11" class="note-cell"></td>';
  html += '</tr>';
  
  // SIGNATURE DU RESPONSABLE + DECISION
  html += '<tr>';
  html += '<td class="branch-cell bold">SIGNATURE DU RESPONSABLE</td>';
  html += '<td colspan="7" class="note-cell" style="height:35px;"></td>';
  html += '<td colspan="4" class="note-cell" style="vertical-align:top; padding:4px;">';
  html += '<div class="decision-box">';
  html += '<span class="decision-option ' + (passe ? 'decision-checked' : '') + '">' + (passe ? '&#x2714; ' : '') + 'PASSE (1)</span>';
  html += '<span class="decision-option ' + (!passe ? 'decision-checked' : '') + '">' + (!passe ? '&#x2714; ' : '') + 'DOUBLE (1)</span>';
  html += '</div>';
  html += '</td>';
  html += '</tr>';
  
  html += '</tbody>';
  html += '</table>';
  
  // ======== PIED DE PAGE ========
  html += '<div class="bulletin-footer">';
  
  html += '<div class="footer-notes">';
  html += '<p>- L\'eleve ne pourra passer dans la classe superieure s\'il n\'a subi avec succes un examen de repechage en .............................. (1)</p>';
  html += '<p>- L\'eleve passe dans la classe superieure (1)</p>';
  html += '<p>- L\'eleve double sa classe (1)</p>';
  html += '</div>';
  
  html += '<div class="footer-signatures">';
  html += '<div class="signature-block">';
  html += '<p class="signature-title">Signature de l\'eleve</p>';
  html += '<div class="signature-line"></div>';
  html += '</div>';
  html += '<div class="signature-block">';
  html += '<p class="signature-title">Sceau de l\'ecole</p>';
  html += '<div class="seal-circle"></div>';
  html += '</div>';
  html += '<div class="signature-block">';
  html += '<p class="signature-title">Le Chef d\'Etablissement</p>';
  html += '<p class="signature-subtitle">Noms et Signature</p>';
  html += '<div class="signature-line"></div>';
  html += '</div>';
  html += '</div>';
  
  html += '<p class="footer-mention">(1) Biffer la mention inutile</p>';
  html += '<p class="footer-note"><b>Note importante:</b> Le Bulletin est sans valeur s\'il est rature ou surcharge.</p>';
  html += '<p class="footer-ref">IGE/P.S./010</p>';
  
  html += '</div>'; // fin footer
  
  html += '</div>'; // fin bulletinPDF
  
  return html;
}

function downloadPDF() {
  var element = document.getElementById('bulletinPDF');
  if (!element) {
    alert('Veuillez d\'abord generer un bulletin');
    return;
  }
  
  var eleveSelect = document.getElementById('eleveSelect');
  var eleveName = eleveSelect.options[eleveSelect.selectedIndex].text || 'eleve';
  
  var opt = {
    margin: [5, 5, 5, 5],
    filename: 'bulletin_' + eleveName.replace(/[^a-zA-Z0-9]/g, '_') + '.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2pdf: { scrollX: 0, scrollY: 0 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: 'avoid-all' }
  };
  
  html2pdf().set(opt).from(element).save();
}
