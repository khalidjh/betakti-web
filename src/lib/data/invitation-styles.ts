/**
 * How an invitation is wrapped: the envelope, its seal, and the scene behind
 * it. The host's card is never touched, so any style goes with any card.
 *
 * An invitation stores only the id. Never rename one that has been sent.
 */
export interface InvitationStyle {
  id: string;
  /** As the host reads it in the picker. */
  name: string;
  /** The picture behind the envelope and the page. */
  scene: string;
  /**
   * How far down the scene a wide window looks, since it sees only a strip:
   * where there is something to see and the words still have clear ground.
   */
  wide: string;
  seal: string;
  /** What WhatsApp shows, 1200 × 630. */
  preview: string;
  /** Shown while the scene loads. */
  ground: string;
  /** The envelope: its paper, the side folds, and the creases between them. */
  paper: string;
  fold: string;
  crease: string;
  flap: { edge: 'lace' | 'gilt' | 'sawtooth' | 'plain' | 'stitch' | 'band' | 'deco'; top: string; foot: string };
  /** Buttons and headings on the white sheet: dark enough for white text. */
  accent: string;
  /** Words straight on the scene. */
  onScene: string;
}

export const INVITATION_STYLES: InvitationStyle[] = [
  {
    id: 'garden',
    name: 'ورد',
    scene: '/invite/garden.webp',
    wide: '100%',
    seal: '/invite/seal.webp',
    preview: '/invite/preview.jpg',
    ground: '#f0f3ec',
    paper: '#fcf8ef',
    fold: '#fdfbf5',
    crease: '#eae6dc',
    flap: { edge: 'lace', top: '#fffdf8', foot: '#f3ecdf' },
    accent: '#1f4f4a',
    onScene: '#1f4f4a'
  },
  {
    id: 'night',
    name: 'ليل',
    scene: '/invite/night.webp',
    wide: '100%',
    seal: '/invite/seal-night.webp',
    preview: '/invite/preview-night.jpg',
    ground: '#0b2c5c',
    paper: '#2f4a86',
    fold: '#35528f',
    crease: '#213869',
    flap: { edge: 'gilt', top: '#3a5896', foot: '#2c467f' },
    accent: '#1f3568',
    onScene: '#f8e9c4'
  },
  {
    id: 'najdi',
    name: 'نجدي',
    scene: '/invite/najdi.webp',
    wide: '100%',
    seal: '/invite/seal-najdi.webp',
    preview: '/invite/preview-najdi.jpg',
    ground: '#dcb06a',
    paper: '#f6e6c8',
    fold: '#f9ecd3',
    crease: '#dcc49b',
    flap: { edge: 'sawtooth', top: '#fbf0da', foot: '#efdab4' },
    accent: '#7a3115',
    onScene: '#54210d'
  },
  {
    id: 'plain',
    name: 'سادة',
    scene: '/invite/plain.webp',
    wide: '100%',
    seal: '/invite/seal-plain.webp',
    preview: '/invite/preview-plain.jpg',
    ground: '#e6dfd5',
    paper: '#fbf9f5',
    fold: '#fdfcfa',
    crease: '#e4dfd6',
    flap: { edge: 'plain', top: '#ffffff', foot: '#f3efe8' },
    accent: '#4d4535',
    onScene: '#453e30'
  },
  {
    id: 'classic',
    name: 'كلاسيك',
    scene: '/invite/classic.webp',
    wide: '68%',
    seal: '/invite/seal-classic.webp',
    preview: '/invite/preview-classic.jpg',
    ground: '#d3dde3',
    paper: '#fbf6ec',
    fold: '#fdfaf3',
    crease: '#e6decf',
    flap: { edge: 'gilt', top: '#fffdf7', foot: '#f3ebdc' },
    accent: '#6d1f2c',
    onScene: '#5c1a26'
  },
  {
    id: 'rustic',
    name: 'ريفي',
    scene: '/invite/rustic.webp',
    wide: '78%',
    seal: '/invite/seal-rustic.webp',
    preview: '/invite/preview-rustic.jpg',
    ground: '#ece7de',
    paper: '#cfae85',
    fold: '#d6b78f',
    crease: '#ab8a62',
    flap: { edge: 'stitch', top: '#d9bb95', foot: '#c6a276' },
    accent: '#4a4a1e',
    onScene: '#3f3a22'
  },
  {
    id: 'lemon',
    name: 'ليمون',
    scene: '/invite/lemon.webp',
    wide: '30%',
    seal: '/invite/seal-lemon.webp',
    preview: '/invite/preview-lemon.jpg',
    ground: '#e9e7e2',
    paper: '#fefefc',
    fold: '#ffffff',
    crease: '#dfe3ea',
    flap: { edge: 'band', top: '#ffffff', foot: '#f3f5f8' },
    accent: '#1a3f8f',
    onScene: '#1a3f8f'
  },
  {
    id: 'deco',
    name: 'ديكو',
    scene: '/invite/deco.webp',
    wide: '5%',
    seal: '/invite/seal-deco.webp',
    preview: '/invite/preview-deco.jpg',
    ground: '#1a1917',
    paper: '#f4ead2',
    fold: '#f8f0dd',
    crease: '#d8c9a5',
    flap: { edge: 'deco', top: '#faf3e2', foot: '#ecdfc0' },
    accent: '#2b2618',
    onScene: '#f0dca8'
  }
];

/** The first style when the id is missing or unknown: an invitation always opens. */
export function invitationStyle(id: string | null | undefined): InvitationStyle {
  return INVITATION_STYLES.find((s) => s.id === id) ?? INVITATION_STYLES[0]!;
}
