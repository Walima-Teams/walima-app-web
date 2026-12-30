import { Routes } from '@angular/router';
import { adminGuard, agentGuard, utilisateurGuard } from './core/auth/auth.guard';
import { Connexion } from './core/auth/connexion';
import { dossierGuard, marchandGuard } from './features/commerce/application/marchand.guard';

export const routes: Routes = [
  { path: 'connexion', component: Connexion },
  {
    path: 'inscription',
    loadComponent: () => import('./core/auth/inscription').then((m) => m.Inscription),
  },
  {
    path: 'mot-de-passe-oublie',
    loadComponent: () => import('./core/auth/mot-de-passe-oublie').then((m) => m.MotDePasseOublie),
  },
  {
    // Lien partagé par le marchand : public, hors garde de connexion.
    path: 'c/:id',
    loadComponent: () =>
      import('./features/catalogue/presentation/catalogue-public-page').then(
        (m) => m.CataloguePublicPage,
      ),
  },
  {
    // Fiche d'un produit du lien partagé (28.21c) : adresse propre, partageable.
    path: 'c/:id/p/:produitId',
    loadComponent: () =>
      import('./features/catalogue/presentation/produit-public-page').then((m) => m.ProduitPublicPage),
  },
  {
    // Suivi d'une commande sans compte (lien public, tâche 28.15).
    path: 'commande/:id',
    loadComponent: () =>
      import('./features/commande-publique/presentation/commande-suivi-page').then(
        (m) => m.CommandeSuiviPage,
      ),
  },
  {
    // Le marché (28.19) : recherche entre commerces, panier à plusieurs commerces. Public.
    // Hors du gabarit de la vitrine depuis 35.6e (ni navbar ni pied, comme le catalogue d'une boutique).
    path: 'marche',
    loadComponent: () => import('./features/marche/presentation/marche-page').then((m) => m.MarchePage),
  },
  {
    path: 'marche/boutiques',
    loadComponent: () => import('./features/marche/presentation/boutiques-page').then((m) => m.BoutiquesPage),
  },
  {
    path: 'marche/panier/:id',
    loadComponent: () =>
      import('./features/marche/presentation/panier-suivi-page').then((m) => m.PanierSuiviPage),
  },
  {
    // Compte utilisateur : une coque commune (menu, barre du haut) et une page par module.
    path: 'espace',
    canActivate: [utilisateurGuard],
    loadComponent: () =>
      import('./features/espace/presentation/espace-coque').then((m) => m.EspaceCoque),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/espace/presentation/espace-page').then((m) => m.EspacePage),
      },
      {
        path: 'solde',
        loadComponent: () =>
          import('./features/portefeuille/presentation/portefeuille-page').then(
            (m) => m.PortefeuillePage,
          ),
      },
      {
        path: 'tontines',
        loadComponent: () =>
          import('./features/tontines/presentation/tontines-page').then((m) => m.TontinesPage),
      },
      {
        path: 'epargne',
        loadComponent: () =>
          import('./features/epargne/presentation/epargne-page').then((m) => m.EpargnePage),
      },
      {
        path: 'retrait',
        loadComponent: () =>
          import('./features/retrait/presentation/retrait-page').then((m) => m.RetraitPage),
      },
      {
        path: 'devenir-marchand',
        loadComponent: () =>
          import('./features/commerce/presentation/devenir-marchand-page').then(
            (m) => m.DevenirMarchandPage,
          ),
      },
      {
        path: 'commerce',
        canActivate: [marchandGuard],
        loadComponent: () =>
          import('./features/commerce/presentation/commerce-page').then((m) => m.CommercePage),
      },
      {
        path: 'dossier',
        canActivate: [dossierGuard],
        loadComponent: () =>
          import('./features/dossier/presentation/dossier-page').then((m) => m.DossierPage),
      },
      {
        path: 'catalogue',
        canActivate: [marchandGuard],
        loadComponent: () =>
          import('./features/catalogue/presentation/catalogue-page').then((m) => m.CataloguePage),
      },
      {
        path: 'catalogue/:produitId',
        canActivate: [marchandGuard],
        loadComponent: () =>
          import('./features/catalogue/presentation/fiche-produit-page').then((m) => m.FicheProduitPage),
      },
      {
        path: 'ventes',
        canActivate: [marchandGuard],
        loadComponent: () =>
          import('./features/ventes/presentation/ventes-page').then((m) => m.VentesPage),
      },
      {
        path: 'clients',
        canActivate: [marchandGuard],
        loadComponent: () =>
          import('./features/clients/presentation/clients-page').then((m) => m.ClientsPage),
      },
      {
        path: 'commandes',
        canActivate: [marchandGuard],
        loadComponent: () =>
          import('./features/commandes/presentation/commandes-page').then((m) => m.CommandesPage),
      },
      {
        path: 'reclamations',
        canActivate: [marchandGuard],
        loadComponent: () =>
          import('./features/reclamations/presentation/reclamations-page').then((m) => m.ReclamationsPage),
      },
      {
        path: 'alertes',
        canActivate: [marchandGuard],
        loadComponent: () => import('./features/alertes/presentation/alertes-page').then((m) => m.AlertesPage),
      },
      // 35.8 : Notifications fusionnée dans Alertes ; l'ancienne adresse y mène.
      { path: 'notifications', redirectTo: 'alertes' },
      {
        path: 'avis',
        canActivate: [marchandGuard],
        loadComponent: () => import('./features/avis/presentation/avis-page').then((m) => m.AvisPage),
      },
      {
        path: 'pro',
        canActivate: [marchandGuard],
        loadComponent: () => import('./features/pro/presentation/pro-page').then((m) => m.ProPage),
      },
      {
        path: 'fidelite',
        canActivate: [marchandGuard],
        loadComponent: () =>
          import('./features/fidelite/presentation/fidelite-page').then((m) => m.FidelitePage),
      },
      {
        path: 'mesures-organisation',
        loadComponent: () =>
          import('./features/mesures-organisation/presentation/mesures-organisation-page').then(
            (m) => m.MesuresOrganisationPage,
          ),
      },
    ],
  },
  {
    path: '',
    loadComponent: () =>
      import('./features/vitrine/presentation/vitrine-layout').then((m) => m.VitrineLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/vitrine/presentation/vitrine-page').then((m) => m.VitrinePage),
      },
      {
        path: 'services',
        loadComponent: () =>
          import('./features/vitrine/presentation/vitrine-services').then((m) => m.VitrineServices),
      },
      {
        path: 'a-propos',
        loadComponent: () =>
          import('./features/vitrine/presentation/vitrine-pages-info').then((m) => m.VitrineAPropos),
      },
      {
        path: 'tarifs',
        loadComponent: () =>
          import('./features/vitrine/presentation/vitrine-tarifs').then((m) => m.VitrineTarifs),
      },
      {
        path: 'faq',
        loadComponent: () =>
          import('./features/vitrine/presentation/vitrine-faq').then((m) => m.VitrineFaq),
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./features/vitrine/presentation/vitrine-pages-info').then(
            (m) => m.VitrineContactPage,
          ),
      },
    ],
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/tableau-de-bord/presentation/tableau-de-bord-page').then(
        (m) => m.TableauDeBordPage,
      ),
  },
  {
    path: 'tarifs',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/tarifs/presentation/tarifs-page').then((m) => m.TarifsPage),
  },
  {
    path: 'mesures-succes',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/mesures-succes/presentation/mesures-succes-page').then(
        (m) => m.MesuresSuccesPage,
      ),
  },
  {
    path: 'associations',
    canActivate: [agentGuard],
    loadComponent: () =>
      import('./features/association/presentation/associations-admin-page').then(
        (m) => m.AssociationsAdminPage,
      ),
  },
  { path: '**', redirectTo: '' },
  // shortcut: l'ancien tableau de bord à la racine devient /admin ; les favoris vers « / » mènent à la vitrine.
];
