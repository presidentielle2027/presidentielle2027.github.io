'use client';

import { useMemo, useState } from 'react';
import CandidatCarte from './CandidatCarte';
import { FAMILLES, LIBELLES_FAMILLE, LIBELLES_STATUT, STATUTS } from '@/lib/schemas';
import { nomComplet, normaliser, pluriel } from '@/lib/format';
import type { CandidatResume, PartiResume } from '@/lib/vues';

// Hauteur confortable au doigt sur mobile, compacte au pointeur fin.
const CLASSES_CHAMP =
  'min-h-11 w-full rounded-xl border border-encre-300 bg-white px-3 py-2 text-base sm:min-h-0 sm:py-1.5 sm:text-sm dark:border-encre-700 dark:bg-nuit-clair';

export default function FiltresCandidats({
  candidats,
  partis,
}: {
  candidats: CandidatResume[];
  partis: PartiResume[];
}) {
  const [nom, setNom] = useState('');
  // Sur téléphone, les filtres sont repliés : ils repoussaient la liste d'un écran.
  const [deplie, setDeplie] = useState(false);
  const [parti, setParti] = useState('');
  const [famille, setFamille] = useState('');
  const [statut, setStatut] = useState('');
  // Critère d'inclusion par défaut, documenté dans la méthodologie : factuel,
  // il n'écarte personne sur un jugement de « poids politique ».
  const [avecPropositions, setAvecPropositions] = useState(true);
  const [tri, setTri] = useState<'alphabetique' | 'positions'>('alphabetique');

  const affiches = useMemo(() => {
    const cherche = normaliser(nom.trim());
    const retenus = candidats.filter(
      (c) =>
        (parti === '' || c.parti?.id === parti) &&
        (famille === '' || c.parti?.famille === famille) &&
        (statut === '' || c.statut === statut) &&
        // Un nom tapé se cherche partout : ne rien répondre ferait croire que
        // la personne n'est pas recensée.
        (cherche === ''
          ? !avecPropositions || c.nombrePropositions > 0
          : normaliser(nomComplet(c)).includes(cherche)),
    );
    /*
     * L'ordre par défaut reste alphabétique : c'est le seul qui n'avantage
     * personne. L'ordre par nombre de positions relevées est proposé parce
     * qu'il répond à une question légitime - de qui sait-on quelque chose ? -
     * mais il classe la collecte du site, pas les candidats.
     */
    if (tri === 'positions') {
      return [...retenus].sort(
        (a, b) =>
          b.nombrePropositions - a.nombrePropositions ||
          a.nom.localeCompare(b.nom, 'fr'),
      );
    }
    return retenus;
  }, [candidats, nom, parti, famille, statut, avecPropositions, tri]);

  const nombreFiltres = [parti, famille, statut].filter((v) => v !== '').length;
  const filtreActif =
    nom !== '' || parti !== '' || famille !== '' || statut !== '' || avecPropositions !== true ||
    tri !== 'alphabetique';

  function reinitialiser() {
    setNom('');
    setParti('');
    setFamille('');
    setStatut('');
    setTri('alphabetique');
    setAvecPropositions(true);
  }

  // Familles et statuts réellement présents dans les données.
  const famillesPresentes = FAMILLES.filter((f) => candidats.some((c) => c.parti?.famille === f));
  const statutsPresents = STATUTS.filter((s) => candidats.some((c) => c.statut === s));

  return (
    <>
      <section
        aria-label="Filtres"
        className="carte p-4"
      >
        <div className="flex items-end gap-2 sm:mb-3">
          <div className="min-w-0 flex-1 sm:max-w-md">
            <label htmlFor="filtre-nom" className="block pb-1 text-xs font-medium">
              Chercher un candidat
            </label>
            <input
              id="filtre-nom"
              type="search"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Nom ou prénom"
              autoComplete="off"
              className={CLASSES_CHAMP}
            />
          </div>
          <button
            type="button"
            onClick={() => setDeplie(!deplie)}
            aria-expanded={deplie}
            aria-controls="filtres-detail"
            className="min-h-11 shrink-0 rounded-xl border border-encre-300 px-4 text-sm font-medium sm:hidden dark:border-encre-700"
          >
            Filtres{nombreFiltres > 0 ? ` (${nombreFiltres})` : ''}{' '}
            <span aria-hidden="true">{deplie ? '▴' : '▾'}</span>
          </button>
        </div>

        <div
          id="filtres-detail"
          className={`${deplie ? 'mt-3 grid' : 'hidden'} grid-cols-2 gap-3 sm:mt-0 sm:grid lg:grid-cols-4`}
        >
          <div>
            <label htmlFor="filtre-parti" className="block pb-1 text-xs font-medium">
              Parti
            </label>
            <select
              id="filtre-parti"
              value={parti}
              onChange={(e) => setParti(e.target.value)}
              className={CLASSES_CHAMP}
            >
              <option value="">Tous</option>
              {partis.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nom} ({p.sigle})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filtre-famille" className="block pb-1 text-xs font-medium">
              Famille politique
            </label>
            <select
              id="filtre-famille"
              value={famille}
              onChange={(e) => setFamille(e.target.value)}
              className={CLASSES_CHAMP}
            >
              <option value="">Toutes</option>
              {famillesPresentes.map((f) => (
                <option key={f} value={f}>
                  {LIBELLES_FAMILLE[f]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tri-candidats" className="block pb-1 text-xs font-medium">
              Ordre
            </label>
            <select
              id="tri-candidats"
              value={tri}
              onChange={(e) => setTri(e.target.value as 'alphabetique' | 'positions')}
              className={CLASSES_CHAMP}
            >
              <option value="alphabetique">Alphabétique</option>
              <option value="positions">Positions relevées</option>
            </select>
          </div>

          <div>
            <label htmlFor="filtre-statut" className="block pb-1 text-xs font-medium">
              Statut
            </label>
            <select
              id="filtre-statut"
              value={statut}
              onChange={(e) => setStatut(e.target.value)}
              className={CLASSES_CHAMP}
            >
              <option value="">Tous</option>
              {statutsPresents.map((s) => (
                <option key={s} value={s}>
                  {LIBELLES_STATUT[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-encre-100 pt-3 dark:border-nuit-bord">
          <label className="-my-2 flex items-center gap-2.5 py-2 text-sm">
            <input
              type="checkbox"
              checked={avecPropositions}
              onChange={(e) => setAvecPropositions(e.target.checked)}
              className="size-5 shrink-0 rounded border-encre-400"
            />
            Seulement les candidats avec une position relevée
          </label>

          <div className="flex items-center gap-3">
            <p aria-live="polite" className="text-sm text-encre-600 dark:text-encre-400">
              {affiches.length} {pluriel(affiches.length, 'candidat affiché', 'candidats affichés')}{' '}
              sur {candidats.length} recensés
            </p>
            {filtreActif && (
              <button
                type="button"
                onClick={reinitialiser}
                className="min-h-10 rounded-xl border border-encre-300 px-3 text-sm hover:border-encre-500 dark:border-encre-700 dark:hover:border-encre-500"
              >
                Réinitialiser
              </button>
            )}
          </div>
        </div>
      </section>

      {affiches.length === 0 ? (
        <p className="rounded-lg border border-dashed border-encre-300 p-8 text-center text-sm text-encre-600 dark:border-encre-700 dark:text-encre-400">
          Aucun candidat ne correspond à cette recherche.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {affiches.map((c) => (
            <CandidatCarte key={c.id} candidat={c} />
          ))}
        </ul>
      )}
    </>
  );
}
