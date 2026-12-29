/**
 * Les icônes d'action et de navigation, en SVG.
 *
 * Elles étaient écrites en caractères Unicode - « ⌕ » pour la loupe, « ☾ » et
 * « ☀ » pour le thème. C'est tentant parce que c'est court, mais ces glyphes
 * appartiennent à des blocs que peu de polices couvrent : selon la machine, ils
 * tombaient sur une police de repli, changeaient d'épaisseur et de taille
 * optique, et « ⌕ » s'affichait parfois comme un rectangle vide. Un tracé
 * explicite rend le même dessin partout.
 *
 * `currentColor` et `stroke-width` relatif : les icônes suivent la couleur et
 * la graisse du texte qui les entoure, sans qu'on ait à les accorder à la main
 * dans le thème clair et dans le thème sombre.
 */

type Props = { className?: string; taille?: number };

function Svg({ children, className, taille = 18 }: Props & { children: React.ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

export function IconeLoupe(props: Props) {
  return (
    <Svg {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21" />
    </Svg>
  );
}

export function IconeLune(props: Props) {
  return (
    <Svg {...props}>
      <path d="M20 14.2A8.4 8.4 0 1 1 9.8 4a6.6 6.6 0 0 0 10.2 10.2Z" />
    </Svg>
  );
}

export function IconeSoleil(props: Props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="4.4" />
      <path d="M12 2.6v2.2M12 19.2v2.2M4.4 12H2.2M21.8 12h-2.2M6.6 6.6 5 5M19 19l-1.6-1.6M17.4 6.6 19 5M5 19l1.6-1.6" />
    </Svg>
  );
}

export function IconeQuestion(props: Props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.4 9.3a2.7 2.7 0 1 1 3.9 2.5c-.9.5-1.3 1-1.3 2M12 17v.01" />
    </Svg>
  );
}

export function IconeBalance(props: Props) {
  return (
    <Svg {...props}>
      <path d="M12 4v16M8 20h8M5 7h14M5 7l-2.6 6.2a2.8 2.8 0 0 0 5.2 0L5 7ZM19 7l-2.6 6.2a2.8 2.8 0 0 0 5.2 0L19 7Z" />
    </Svg>
  );
}

export function IconePersonnes(props: Props) {
  return (
    <Svg {...props}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.8 19.5a6.2 6.2 0 0 1 12.4 0M16 4.9a3.5 3.5 0 0 1 0 6.2M18 14.2a6.2 6.2 0 0 1 3.2 5.3" />
    </Svg>
  );
}

export function IconeListe(props: Props) {
  return (
    <Svg {...props}>
      <path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z" />
    </Svg>
  );
}

export function IconeColonnes(props: Props) {
  return (
    <Svg {...props}>
      <path d="M4 4.5h6.5v15H4zM13.5 4.5H20v15h-6.5zM6.3 8.5h2M6.3 12h2M15.8 8.5h2M15.8 12h2" />
    </Svg>
  );
}
