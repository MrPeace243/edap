// =============================================
// EDAP ISP GOMBE - Generation Bulletin Scolaire
// Fidele au modele officiel RDC
// =============================================

document.addEventListener('DOMContentLoaded', async () => {
  const user = JSON.parse(localStorage.getItem('edap_user') || '{}');
  const urlParams = new URLSearchParams(window.location.search);
  const eleveIdParam = urlParams.get('eleve');
  
  // Charger la liste des eleves
  const res = await fetch('/api/bulletin/eleves');
  const data = await res.json();
  if (data.success) {
    const select = document.getElementById('eleveSelect');
    data.eleves.forEach(e => {
      const opt = document.createElement('option');
      opt.value = e.id;
      opt.textContent = `${e.nom} ${e.postnom || ''} ${e.prenom} - ${e.classe_nom}`;
      select.appendChild(opt);
    });
    
    if (eleveIdParam) {
      select.value = eleveIdParam;
      loadBulletin();
    }
  }
});

async function loadBulletin() {
  const eleveId = document.getElementById('eleveSelect').value;
  if (!eleveId) return;
  
  const container = document.getElementById('bulletinContent');
  container.innerHTML = '<div class="text-center py-20"><i class="fas fa-spinner fa-spin text-3xl text-blue-600"></i><p class="mt-4 text-gray-500">Generation du bulletin...</p></div>';
  
  try {
    const res = await fetch(`/api/bulletin/generer/${eleveId}`);
    const data = await res.json();
    
    if (!data.success) {
      container.innerHTML = `<p class="text-red-500 text-center py-20">${data.message}</p>`;
      return;
    }
    
    container.innerHTML = renderBulletin(data.bulletin);
  } catch (err) {
    container.innerHTML = '<p class="text-red-500 text-center py-20">Erreur de chargement</p>';
  }
}

function renderBulletin(bulletin) {
  const e = bulletin.eleve;
  const totaux = bulletin.totaux;
  const domaines = bulletin.domaines;
  
  let rows = '';
  
  domaines.forEach(dom => {
    // Entete domaine
    rows += `<tr><td colspan="12" class="domain-header text-xs font-bold py-1">${dom.nom}</td></tr>`;
    
    dom.sous_domaines.forEach(sd => {
      // Entete sous-domaine
      rows += `<tr><td colspan="12" class="subdomain-header py-0.5">${sd.nom}</td></tr>`;
      
      sd.cours.forEach(c => {
        rows += `<tr>
          <td class="px-2 py-1 text-xs">${c.nom}</td>
          <td class="text-center text-xs font-bold">${c.max}</td>
          <td class="text-center text-xs">${c.p1 ?? ''}</td>
          <td class="text-center text-xs">${c.p2 ?? ''}</td>
          <td class="text-center text-xs">${c.examS1 ?? ''}</td>
          <td class="text-center text-xs font-bold">${c.totS1 ?? ''}</td>
          <td class="text-center text-xs">${c.max}</td>
          <td class="text-center text-xs">${c.p3 ?? ''}</td>
          <td class="text-center text-xs">${c.p4 ?? ''}</td>
          <td class="text-center text-xs">${c.examS2 ?? ''}</td>
          <td class="text-center text-xs font-bold">${c.totS2 ?? ''}</td>
          <td class="text-center text-xs font-bold">${c.tg ?? ''}</td>
        </tr>`;
      });
      
      // Sous-total
      const st = sd.sousTotal;
      rows += `<tr class="sous-total-row">
        <td class="px-2 py-1 text-xs font-bold">Sous-total</td>
        <td class="text-center text-xs font-bold">${st.max}</td>
        <td class="text-center text-xs">${st.p1}</td>
        <td class="text-center text-xs">${st.p2}</td>
        <td class="text-center text-xs">${st.examS1}</td>
        <td class="text-center text-xs font-bold">${st.totS1}</td>
        <td class="text-center text-xs font-bold">${st.max}</td>
        <td class="text-center text-xs">${st.p3}</td>
        <td class="text-center text-xs">${st.p4}</td>
        <td class="text-center text-xs">${st.examS2}</td>
        <td class="text-center text-xs font-bold">${st.totS2}</td>
        <td class="text-center text-xs font-bold">${st.tg}</td>
      </tr>`;
    });
  });
  
  return `
    <div id="bulletinPDF" style="background: white; color: black; padding: 20px; font-family: 'Times New Roman', serif; max-width: 800px; margin: 0 auto;">
      
      <!-- EN-TETE OFFICIEL RDC -->
      <div style="display: flex; align-items: center; margin-bottom: 10px; border: 2px solid #003087;">
        <div style="padding: 8px;">
          <img src="/static/logo-edap.png" alt="Drapeau RDC" style="width: 60px; height: 40px; object-fit: contain;">
        </div>
        <div style="flex: 1; text-align: center; padding: 8px; background: #003087; color: white;">
          <p style="font-weight: bold; font-size: 13px; margin: 0;">REPUBLIQUE DEMOCRATIQUE DU CONGO</p>
          <p style="font-weight: bold; font-size: 11px; margin: 0;">MINISTERE DE L'ENSEIGNEMENT PRIMAIRE, SECONDAIRE ET TECHNIQUE</p>
        </div>
        <div style="padding: 8px;">
          <img src="/static/logo-edap.png" alt="Armoiries" style="width: 50px; height: 50px; object-fit: contain;">
        </div>
      </div>
      
      <!-- INFO ELEVE -->
      <div style="border: 1px solid #333; padding: 8px; margin-bottom: 8px; font-size: 11px;">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px;">
          <div><b>N° ID:</b> .........................</div>
          <div><b>ELEVE:</b> ${e.nom} ${e.postnom || ''} ${e.prenom}</div>
          <div><b>PROVINCE:</b> Kinshasa</div>
          <div><b>NE(E) A:</b> ${e.lieu_naissance || '...'}</div>
          <div><b>VILLE:</b> Kinshasa</div>
          <div><b>SEXE:</b> ${e.sexe === 'M' ? 'Masculin' : 'Feminin'}</div>
          <div><b>COMMUNE:</b> Gombe</div>
          <div><b>LE:</b> ${e.date_naissance || '...'}</div>
          <div><b>ECOLE:</b> EDAP - ISP Gombe</div>
          <div><b>CLASSE:</b> ${e.classe_nom}</div>
          <div><b>CODE:</b> ................</div>
          <div><b>N° PERM.:</b> ${e.numero_permanent || '...'}</div>
        </div>
      </div>
      
      <!-- TITRE BULLETIN -->
      <div style="text-align: center; font-weight: bold; font-size: 12px; margin: 8px 0; padding: 4px; background: #e0e0e0; border: 1px solid #333;">
        BULLETIN DE LA ${e.niveau || '1ere'} ANNEE ${(e.section_nom || 'DES HUMANITES SCIENTIFIQUES').toUpperCase()} &nbsp;&nbsp; ANNEE SCOLAIRE ${e.annee_scolaire || '2025-2026'}
      </div>
      
      <!-- TABLEAU DES NOTES -->
      <table class="bulletin-table" style="width: 100%; border-collapse: collapse; font-size: 10px;">
        <thead>
          <tr style="background: #d0d0d0;">
            <th rowspan="3" style="width: 22%; text-align: left; padding: 3px;">BRANCHES</th>
            <th rowspan="3" style="width: 5%;">MAX</th>
            <th colspan="3" style="border-bottom: 1px solid #333;">PREMIER SEMESTRE</th>
            <th rowspan="3" style="width: 6%;">TOT.</th>
            <th rowspan="3" style="width: 5%;">MAX</th>
            <th colspan="3" style="border-bottom: 1px solid #333;">SECOND SEMESTRE</th>
            <th rowspan="3" style="width: 6%;">TOT.</th>
            <th rowspan="3" style="width: 6%;">T.G.</th>
          </tr>
          <tr style="background: #d0d0d0;">
            <th colspan="2" style="border-bottom: 1px solid #333; font-size: 9px;">TRAV. JOURN.</th>
            <th rowspan="2" style="font-size: 9px;">EXAM</th>
            <th colspan="2" style="border-bottom: 1px solid #333; font-size: 9px;">TRAV. JOURN.</th>
            <th rowspan="2" style="font-size: 9px;">EXAM</th>
          </tr>
          <tr style="background: #d0d0d0;">
            <th style="font-size: 8px;">1e P</th>
            <th style="font-size: 8px;">2e P</th>
            <th style="font-size: 8px;">3e P</th>
            <th style="font-size: 8px;">4e P</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
          
          <!-- MAXIMA GENERAUX -->
          <tr class="maxima-row">
            <td class="px-2 py-1 text-xs font-bold">MAXIMA GENERAUX</td>
            <td class="text-center text-xs font-bold">${totaux.max}</td>
            <td class="text-center text-xs"></td>
            <td class="text-center text-xs"></td>
            <td class="text-center text-xs"></td>
            <td class="text-center text-xs font-bold">${totaux.maxTotSemestre / 2}</td>
            <td class="text-center text-xs font-bold">${totaux.max}</td>
            <td class="text-center text-xs"></td>
            <td class="text-center text-xs"></td>
            <td class="text-center text-xs"></td>
            <td class="text-center text-xs font-bold">${totaux.maxTotSemestre / 2}</td>
            <td class="text-center text-xs font-bold">${totaux.maxTG}</td>
          </tr>
          
          <!-- TOTAUX -->
          <tr style="background: #f5f5f5; font-weight: bold;">
            <td class="px-2 py-1 text-xs">TOTAUX</td>
            <td class="text-center text-xs"></td>
            <td class="text-center text-xs">${totaux.p1}</td>
            <td class="text-center text-xs">${totaux.p2}</td>
            <td class="text-center text-xs">${totaux.examS1}</td>
            <td class="text-center text-xs font-bold">${totaux.totS1}</td>
            <td class="text-center text-xs"></td>
            <td class="text-center text-xs">${totaux.p3}</td>
            <td class="text-center text-xs">${totaux.p4}</td>
            <td class="text-center text-xs">${totaux.examS2}</td>
            <td class="text-center text-xs font-bold">${totaux.totS2}</td>
            <td class="text-center text-xs font-bold">${totaux.tg}</td>
          </tr>
          
          <!-- POURCENTAGE -->
          <tr>
            <td class="px-2 py-1 text-xs font-bold">POURCENTAGE</td>
            <td colspan="11" class="text-center text-xs font-bold">${totaux.pourcentage}%</td>
          </tr>
          
          <!-- PLACE -->
          <tr>
            <td class="px-2 py-1 text-xs font-bold">PLACE/NBRE D'ELEVES</td>
            <td colspan="11" class="text-center text-xs">... / ${bulletin.nb_eleves}</td>
          </tr>
          
          <!-- APPLICATION -->
          <tr>
            <td class="px-2 py-1 text-xs font-bold">APPLICATION</td>
            <td colspan="11" class="text-xs px-2"></td>
          </tr>
          
          <!-- CONDUITE -->
          <tr>
            <td class="px-2 py-1 text-xs font-bold">CONDUITE</td>
            <td colspan="11" class="text-xs px-2"></td>
          </tr>
          
          <!-- SIGNATURE -->
          <tr>
            <td class="px-2 py-1 text-xs font-bold">SIGNATURE DU RESPONSABLE</td>
            <td colspan="7"></td>
            <td colspan="4" class="text-xs text-right px-2" style="vertical-align: top;">
              <span style="display:inline-block; border: 1px solid #ccc; padding: 2px 8px; margin: 2px; font-size: 9px;">
                ${parseFloat(totaux.pourcentage) >= 50 ? '<b>&#x2713; PASSE (1)</b>' : 'PASSE (1)'}
              </span><br>
              <span style="display:inline-block; border: 1px solid #ccc; padding: 2px 8px; margin: 2px; font-size: 9px;">
                ${parseFloat(totaux.pourcentage) < 50 ? '<b>&#x2713; DOUBLE (1)</b>' : 'DOUBLE (1)'}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
      
      <!-- PIED DE PAGE -->
      <div style="margin-top: 15px; font-size: 10px; border-top: 1px solid #333; padding-top: 10px;">
        <p>- L'eleve ne pourra passer dans la classe superieure s'il n'a subi avec succes un examen de repechage en .............................. (1)</p>
        <p style="margin-top: 8px;">- L'eleve passe dans la classe superieure (1)</p>
        <p>- L'eleve double sa classe (1)</p>
        
        <div style="display: flex; justify-content: space-between; margin-top: 20px;">
          <div style="text-align: center;">
            <p><b>Signature de l'eleve</b></p>
            <div style="width: 150px; border-bottom: 1px solid #333; height: 40px;"></div>
          </div>
          <div style="text-align: center;">
            <p><b>Sceau de l'ecole</b></p>
            <div style="width: 80px; height: 80px; border: 1px dashed #999; border-radius: 50%; margin: 0 auto;"></div>
          </div>
          <div style="text-align: center;">
            <p><b>Le Chef d'Etablissement</b></p>
            <p style="margin-top: 5px;">Noms et Signature</p>
            <div style="width: 150px; border-bottom: 1px solid #333; height: 30px;"></div>
          </div>
        </div>
        
        <p style="margin-top: 15px; font-size: 9px;">(1) Biffer la mention inutile</p>
        <p style="font-size: 9px; font-style: italic;"><b>Note importante:</b> Le Bulletin est sans valeur s'il est rature ou surcharge.</p>
        <p style="text-align: right; font-size: 9px; margin-top: 5px;">IGE/P.S./010</p>
      </div>
    </div>`;
}

function downloadPDF() {
  const element = document.getElementById('bulletinPDF');
  if (!element) { alert('Veuillez d\'abord generer un bulletin'); return; }
  
  const opt = {
    margin: 5,
    filename: 'bulletin_scolaire_edap.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2pdf: { scrollX: 0, scrollY: 0 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };
  
  html2pdf().set(opt).from(element).save();
}
