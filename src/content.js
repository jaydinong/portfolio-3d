// Tout le texte du portfolio vient d'ici : le jeu et la version simple lisent
// ce même fichier. Source : le CV. Volontairement absents : adresse, e-mail,
// téléphone, phrase d'accroche, poste recherché, projets.

export const NAME = 'Jean-Claude Dinong';

export const DISTRICTS = {
  experiences: { label: 'Expériences', color: '#1f6b4a' },
  formations: { label: 'Formations', color: '#2b4a9b' },
  profil: { label: 'Profil', color: '#7a4326' },
};

// L'ordre est celui des bâtiments autour de l'île.
export const PLACES = [
  {
    id: 'starbucks',
    district: 'experiences',
    sign: 'Starbucks',
    title: 'Barista',
    org: 'Starbucks Marseille',
    period: '2024 – 2025',
    blocks: [
      {
        list: [
          'Préparation de boissons chaudes et froides selon les standards Starbucks',
          'Accueil, conseil et fidélisation de la clientèle',
          'Encaissement des clients au poste de caisse',
          "Respect des normes d'hygiène et de sécurité alimentaire",
          'Gestion des stocks, des vitrines et des merchs',
          "Entretien et propreté de la salle et de l'espace de travail",
        ],
      },
    ],
  },
  {
    id: 'hopital',
    district: 'experiences',
    sign: 'Hôpital Européen',
    title: 'Technicien de laboratoire',
    org: 'Hôpital Européen',
    period: '2021 – 2022',
    blocks: [
      {
        list: [
          'Réception et conservation des prélèvements',
          "Réalisation des protocoles techniques pour la préparation de l'analyse",
          'Lecture et interprétation des résultats',
          'Pré-validation des résultats',
        ],
      },
    ],
  },
  {
    id: 'jesus-is-lord',
    district: 'experiences',
    sign: 'Jesus Is Lord',
    title: 'Bénévole',
    org: 'Jesus Is Lord',
    period: '2013 – en cours',
    blocks: [
      {
        heading: 'Postes occupés',
        list: ['Sonorisateur', 'Opérateur multimédia', 'Photographe'],
      },
    ],
  },
  {
    id: '2i-academy',
    district: 'formations',
    sign: '2i Academy',
    title: '2i Academy',
    org: 'En alternance',
    period: '2024 – 2026',
    blocks: [{ text: 'Titre RNCP de niveau 5 en Développement Web et Web Mobile.' }],
  },
  {
    id: 'epitech',
    district: 'formations',
    sign: 'Epitech',
    title: 'Epitech',
    period: '2023 – 2024',
    blocks: [
      {
        text: 'Formation de 4 mois pour apprendre les bases des langages informatiques, en créant et présentant les projets en équipe.',
      },
    ],
  },
  {
    id: 'simplon',
    district: 'formations',
    sign: 'Simplon.co',
    title: 'Simplon.co',
    period: '2023',
    blocks: [
      { text: 'Certificat de compétence en langage de programmation Swift et framework SwiftUI.' },
    ],
  },
  {
    id: 'marie-curie',
    district: 'formations',
    sign: 'Lycée Marie-Curie',
    title: 'Lycée technologique Marie-Curie',
    period: '2017 – 2020',
    blocks: [
      {
        list: [
          'BTS Analyses de biologie médicale, 2020',
          'Baccalauréat Sciences et technologies de laboratoire, 2018',
        ],
      },
    ],
  },
  {
    id: 'competences',
    district: 'profil',
    sign: 'Compétences',
    title: 'Compétences',
    blocks: [
      {
        heading: 'Langages informatiques',
        tags: ['HTML', 'CSS', 'JavaScript', 'Swift', 'Bash', 'Python', 'Node.js', 'Java', 'PHP', 'React.js', 'MongoDB'],
      },
      {
        heading: 'Technologies',
        tags: ['Visual Studio Code', 'IntelliJ', 'GitHub', 'Excel', 'Word', 'PowerPoint'],
      },
    ],
  },
  {
    id: 'a-propos',
    district: 'profil',
    sign: 'À propos',
    title: 'À propos',
    blocks: [
      {
        heading: 'Atouts',
        list: ['Rigueur et précision', 'Autonomie', 'Adaptabilité et flexibilité', 'Esprit analytique'],
      },
      {
        heading: 'Langues',
        list: ['Français : langue maternelle', 'Anglais : B1', 'Philippin : B2'],
      },
      {
        heading: "Centres d'intérêt",
        list: [
          'Activités physiques : salle de sport, basket-ball, volley-ball',
          'Voyage',
          'Photographie',
          'Divertissement : films, séries, animés',
        ],
      },
      { heading: 'Permis', text: 'Permis B en cours.' },
    ],
  },
  {
    id: 'contact',
    district: 'profil',
    sign: 'Contact',
    title: 'Contact',
    blocks: [
      {
        links: [
          { label: 'LinkedIn', href: 'https://www.linkedin.com/in/jean-claude-dinong-45b046202/' },
          { label: 'GitHub', href: 'https://github.com/jaydinong' },
        ],
      },
    ],
  },
];
