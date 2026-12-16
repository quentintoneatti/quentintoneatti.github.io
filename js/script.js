/* ==========================================================
   ANIMATIONS DU SITE
   Cinq petits blocs indépendants. Si ce fichier était supprimé,
   le site resterait lisible : il perdrait seulement ses animations.
   ========================================================== */

// L'appareil du visiteur demande-t-il moins d'animations ?
const moinsDeMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;


/* ---------- 1. LES ONGLETS QUI CHANGENT AU DÉFILEMENT ---------- */
const listeOnglets = document.querySelector('.onglets');
const liens = [...listeOnglets.querySelectorAll('a')];
const sections = liens.map(lien => document.querySelector(lien.getAttribute('href')));

// Le trait qui glisse sous l'onglet actif
const curseur = document.createElement('li');
curseur.className = 'curseur';
curseur.setAttribute('aria-hidden', 'true');
listeOnglets.append(curseur);

let ongletActif = -1;

function placerCurseur() {
  const lien = liens[ongletActif];
  curseur.style.opacity = lien ? 1 : 0;
  if (!lien) return;
  const gauche = lien.getBoundingClientRect().left - listeOnglets.getBoundingClientRect().left;
  curseur.style.width = lien.offsetWidth + 'px';
  curseur.style.transform = `translateX(${gauche}px)`;
}

function suivreDefilement() {
  // La section active est la dernière dont le haut a dépassé
  // le premier tiers de l'écran
  const repere = innerHeight / 3;
  let nouveau = -1;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= repere) nouveau = i;
  });
  // Tout en bas de la page, c'est forcément Contact
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) nouveau = sections.length - 1;

  // Le petit nom apparaît quand le grand titre n'est plus visible
  const finDuTitre = document.querySelector('.tete').getBoundingClientRect().bottom;
  document.body.classList.toggle('titre-passe', finDuTitre <= 0);

  if (nouveau === ongletActif) return;
  ongletActif = nouveau;
  liens.forEach((lien, i) => {
    if (i === nouveau) lien.setAttribute('aria-current', 'true');
    else lien.removeAttribute('aria-current');
  });
  document.body.dataset.onglet = nouveau >= 0 ? sections[nouveau].id : '';
  placerCurseur();
}

addEventListener('scroll', suivreDefilement, { passive: true });
addEventListener('resize', suivreDefilement);
// Si la largeur des onglets change (police chargée, écran tourné),
// on replace le curseur
const mesureur = new ResizeObserver(placerCurseur);
[listeOnglets, ...liens].forEach(element => mesureur.observe(element));
suivreDefilement();


/* ---------- 2. LES BLOCS QUI APPARAISSENT EN DESCENDANT ---------- */
if (!moinsDeMouvement) {
  // Ce qui est déjà à l'écran à l'ouverture n'a pas besoin d'apparaître
  let enAttente = [...document.querySelectorAll(
    '.partie .titre-partie, .lecteur, .radio-photo, .bloc, .interviews, .sofoot article, .papier, .local, .media-logo, .media-videos > *, .coordonnees'
  )].filter(bloc => bloc.getBoundingClientRect().top > innerHeight);

  enAttente.forEach(bloc => bloc.classList.add('a-reveler'));

  function reveler() {
    // Tout bloc atteint OU dépassé s'affiche : rien ne peut rester caché,
    // même si le visiteur défile très vite
    enAttente = enAttente.filter(bloc => {
      if (bloc.getBoundingClientRect().top > innerHeight * 0.95) return true;
      bloc.classList.add('revele');
      // L'animation finie, on retire les classes pour laisser agir les survols
      setTimeout(() => bloc.classList.remove('a-reveler', 'revele'), 900);
      return false;
    });
  }
  addEventListener('scroll', reveler, { passive: true });
  addEventListener('resize', reveler);
}

/* ---------- 3. L'EXTRAIT VIDÉO MUET DE L'ACCUEIL ---------- */
const extrait = document.querySelector('.extrait-auto');
const boutonPause = document.querySelector('.pause');
let arreteParVisiteur = moinsDeMouvement;

boutonPause.hidden = false;
extrait.addEventListener('play', () => { boutonPause.textContent = 'Pause'; });
extrait.addEventListener('pause', () => { boutonPause.textContent = 'Lire'; });
boutonPause.textContent = 'Lire';
boutonPause.addEventListener('click', () => {
  arreteParVisiteur = !extrait.paused;
  if (extrait.paused) extrait.play(); else extrait.pause();
});

// L'extrait ne tourne que lorsqu'il est à l'écran
new IntersectionObserver(([entree]) => {
  if (entree.isIntersecting && !arreteParVisiteur) extrait.play().catch(() => {});
  else extrait.pause();
}, { threshold: 0.3 }).observe(extrait);


/* ---------- 4. LE LECTEUR AUDIO AVEC SON ONDE ----------
   Ces 140 nombres sont le volume réel du flash info, mesuré
   du début à la fin. Si le MP3 change, il faudra les recalculer. */
const volumes = [100,84,100,93,93,90,91,86,93,89,85,93,92,86,91,86,92,92,88,86,90,94,83,88,91,87,84,88,93,86,88,92,85,93,88,77,93,89,93,78,88,88,85,83,94,95,90,89,87,90,85,92,84,86,87,80,67,69,68,65,66,72,60,75,59,64,60,51,62,58,59,59,95,81,92,94,84,88,89,87,78,62,62,58,56,57,55,54,47,50,52,51,45,52,52,51,52,53,50,49,46,45,50,50,55,50,50,51,49,40,57,48,39,40,44,50,38,56,50,38,52,53,50,46,53,49,55,53,43,52,48,49,50,52,50,46,48,58,48,44];

const audio = document.querySelector('.lecteur audio');
const icones = {
  lire: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>'
};

const lecteur = document.createElement('div');
lecteur.innerHTML = `
  <div class="onde-lecteur">
    <button class="lecture" type="button" aria-label="Écouter le flash info">${icones.lire}</button>
    <div class="onde">
      <div class="onde-dessin"></div>
      <input type="range" min="0" max="100" step="0.1" value="0" aria-label="Avancer dans le flash info">
    </div>
  </div>
  <p class="duree"></p>`;
audio.controls = false;
audio.after(lecteur);

const boutonLecture = lecteur.querySelector('.lecture');
const dessin = lecteur.querySelector('.onde-dessin');
const reglette = lecteur.querySelector('input');
const duree = lecteur.querySelector('.duree');

// Dessin des barres : une barre par nombre, centrée en hauteur
const barres = volumes.map((v, i) => {
  const h = Math.max(6, (v - 30) / 70 * 100);
  return `<rect x="${i + 0.2}" y="${(100 - h) / 2}" width="0.6" height="${h}"/>`;
}).join('');
const forme = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${volumes.length} 100" preserveAspectRatio="none">${barres}</svg>`;
dessin.style.setProperty('--forme', `url("data:image/svg+xml,${encodeURIComponent(forme)}")`);

const enMinutes = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function afficherAvance() {
  const total = audio.duration || 0;
  const part = total ? audio.currentTime / total * 100 : 0;
  dessin.style.setProperty('--avance', part + '%');
  reglette.value = part;
  reglette.setAttribute('aria-valuetext', enMinutes(audio.currentTime));
  duree.textContent = total ? `${enMinutes(audio.currentTime)} sur ${enMinutes(total)}` : '';
}

boutonLecture.addEventListener('click', () => { if (audio.paused) audio.play(); else audio.pause(); });
reglette.addEventListener('input', () => {
  if (audio.duration) audio.currentTime = reglette.value / 100 * audio.duration;
});
audio.addEventListener('play', () => { boutonLecture.innerHTML = icones.pause; boutonLecture.setAttribute('aria-label', 'Mettre en pause'); });
audio.addEventListener('pause', () => { boutonLecture.innerHTML = icones.lire; boutonLecture.setAttribute('aria-label', 'Écouter le flash info'); });
audio.addEventListener('timeupdate', afficherAvance);
audio.addEventListener('loadedmetadata', afficherAvance);
afficherAvance();


/* ---------- 5. UN SEUL SON À LA FOIS ----------
   Lancer une vidéo ou le flash coupe ce qui jouait déjà. */
const sons = document.querySelectorAll('audio, .media video');
sons.forEach(son => son.addEventListener('play', () => {
  sons.forEach(autre => { if (autre !== son) autre.pause(); });
}));
