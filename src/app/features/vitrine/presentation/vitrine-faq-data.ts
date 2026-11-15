export interface Question {
  q: string;
  r: string;
}

export interface Rubrique {
  titre: string;
  questions: Question[];
}

// Questions fréquentes : réponses tirées des règles métier de Walima (rien d'inventé).
export const FAQ: Rubrique[] = [
  {
    titre: 'Compte et sécurité',
    questions: [
      { q: 'Comment créer un compte Walima ?', r: 'Avec votre numéro de téléphone, en quelques instants. Vous pouvez ensuite faire vérifier votre identité pour des plafonds plus élevés.' },
      { q: 'Quels sont les niveaux de vérification ?', r: 'Il y en a trois : le téléphone, l\'identité, puis le niveau premium. Chaque niveau a ses propres plafonds.' },
      { q: 'Quand le code SMS est-il demandé ?', r: 'Au-delà de 1 000 000 GNF, Walima demande votre code PIN et un code reçu par SMS pour protéger votre argent.' },
      { q: 'Walima est-il une banque ou un opérateur de mobile money ?', r: 'Non. Walima est une couche « grand livre » au-dessus du mobile money : nous ne remplaçons pas votre opérateur, nous rendons l\'argent du groupe lisible, suivi et sûr.' },
    ],
  },
  {
    titre: 'Tontines et épargne',
    questions: [
      { q: 'Comment fonctionne une tontine sur Walima ?', r: 'Les membres cotisent ensemble, chaque versement est enregistré et le tour de chacun est clair pour tout le groupe.' },
      { q: 'Qui déclenche les versements ?', r: 'Seul le système. Chaque groupe a un séquestre : personne ne peut vider la caisse seul.' },
      { q: 'Puis-je épargner pour un projet ?', r: 'Oui. Vous fixez un objectif et vous suivez la progression de votre épargne, à votre rythme.' },
      { q: 'Les membres voient-ils les comptes du groupe ?', r: 'Oui. Les cotisations et les dépenses sont enregistrées et lisibles par les membres du groupe.' },
    ],
  },
  {
    titre: 'Paiement QR',
    questions: [
      { q: 'Comment payer par QR ?', r: 'Il suffit de scanner le code du commerçant : pas d\'espèces et pas d\'erreur de montant.' },
      { q: 'Dans quelle monnaie se font les paiements ?', r: 'Tout est en francs guinéens (GNF), y compris les montants écrits en lettres pour plus de clarté.' },
      { q: 'Peut-on retirer en espèces l\'argent d\'une enveloppe budgétaire ?', r: 'Non. Une enveloppe est réservée à un usage précis et se dépense uniquement via WalimaPay.' },
      { q: 'Que se passe-t-il si une opération est envoyée deux fois ?', r: 'Chaque transaction porte une clé d\'idempotence : une même opération n\'est jamais comptée deux fois.' },
    ],
  },
  {
    titre: 'Commerçants',
    questions: [
      { q: 'Comment encaisser mes clients avec Walima ?', r: 'Avec le mode marchand : vos clients paient par QR et vous suivez vos ventes simplement.' },
      { q: 'Puis-je présenter mes produits ?', r: 'Oui. Un marchand peut publier un catalogue, partagé par un lien public.' },
      { q: 'Combien coûtent les services ?', r: 'Les tarifs sont publics et à jour : consultez la page Tarifs.' },
      { q: 'Comment devenir marchand ?', r: 'Connectez-vous à votre espace, puis choisissez « Devenir marchand » et suivez les étapes.' },
    ],
  },
];
