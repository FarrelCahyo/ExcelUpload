export type DoctorAvatarKind = 'senior' | 'female' | 'male';

const FEMALE_DOCTOR_PATTERNS: RegExp[] = [
  /\bnur\s+anna\b/i,
  /\bwitjitra\b/i,
  /\bfirsza\b/i,
  /\brina\b/i,
  /\bsiti\b/i,
  /\bdewi\b/i,
  /\bputri\b/i,
  /\bayu\b/i,
  /\blina\b/i,
  /\bmaya\b/i,
  /\bratna\b/i,
  /\bindah\b/i,
  /\bdiana\b/i,
  /\byuni\b/i,
  /\bnadia\b/i,
  /\bsari\b/i,
  /\bnurul\b/i,
  /\bfitri\w*\b/i,
  /\bsinta\b/i,
  /\bshinta\b/i,
  /\bkartika\b/i,
  /\bnovalia\b/i,
  /\bnovita\b/i,
  /\blestari\w*\b/i,
  /\bagnes\b/i,
  /\bstela\b/i,
  /\bwidya\w*\b/i,
  /\bsusanti\b/i,
  /\butami\b/i,
  /\banggraini\b/i,
  /\bpermata\b/i,
  /\bwulan\w*\b/i,
  /\bamelia\b/i,
  /\bamalia\b/i,
  /\bclara\b/i,
  /\bnisa\b/i,
  /\bmega\b/i,
  /\bcitra\b/i,
  /\byulia\w*\b/i,
  /\bwati\b/i,
  /\banna\b/i,
];

/** Maps a clinic doctor name to the matching 3D chibi avatar asset. */
export function getDoctorAvatarKind(doctorName: string): DoctorAvatarKind {
  if (/\bprof\.?/i.test(doctorName)) {
    return 'senior';
  }
  if (FEMALE_DOCTOR_PATTERNS.some((pat) => pat.test(doctorName))) {
    return 'female';
  }
  return 'male';
}

export function getDoctorAvatarAsset(doctorName: string): string {
  const kind = getDoctorAvatarKind(doctorName);
  switch (kind) {
    case 'senior':
      return '/assets/kawaii/doc-senior.webp';
    case 'female':
      return '/assets/kawaii/doc-female.webp';
    case 'male':
    default:
      return '/assets/kawaii/doc-male.webp';
  }
}
