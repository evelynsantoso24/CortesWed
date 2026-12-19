export const STATUS = ['diincar', 'shortlist', 'dipilih', 'dicoret'];

export const PAYER = {
  perempuan: 'Pihak perempuan',
  'laki-laki': 'Pihak laki-laki',
  belum: 'Belum diputuskan',
};

export const rupiah = (n) => (n < 0 ? '-' : '') + 'Rp' + Math.abs(Number(n || 0)).toLocaleString('id-ID');
