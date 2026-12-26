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
  seal: string;
  /** What WhatsApp shows, 1200 × 630. */
  preview: string;
  /** Shown while the scene loads. */
  ground: string;
  /** The envelope: its paper, the side folds, and the creases between them. */
  paper: string;
  fold: string;
  crease: string;
  flap: { edge: 'lace' | 'gilt' | 'sawtooth' | 'plain'; top: string; foot: string };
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
    seal: '/invite/seal-plain.webp',
    preview: '/invite/preview-plain.jpg',
    ground: '#e6dfd5',
    paper: '#fbf9f5',
    fold: '#fdfcfa',
    crease: '#e4dfd6',
    flap: { edge: 'plain', top: '#ffffff', foot: '#f3efe8' },
    accent: '#4d4535',
    onScene: '#453e30'
  }
];

/** The first style when the id is missing or unknown: an invitation always opens. */
export function invitationStyle(id: string | null | undefined): InvitationStyle {
  return INVITATION_STYLES.find((s) => s.id === id) ?? INVITATION_STYLES[0]!;
}
