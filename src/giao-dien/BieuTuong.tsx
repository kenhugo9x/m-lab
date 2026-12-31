const NET: Record<string, string> = {
  'hoan-tac': 'M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2',
  'lam-lai': 'M15 7l5 5-5 5M20 12H10a5 5 0 0 0 0 10h2',
  xoay: 'M20 12a8 8 0 1 1-3-6.2M20 3v5h-5',
  'nhan-doi': 'M9 9h11v11H9zM5 15H4V4h11v1',
  xoa: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  cong: 'M12 5v14M5 12h14',
  tru: 'M5 12h14',
  vua: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  'linh-kien': 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
  'thong-so': 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4h4V5zM6 15v4h4v-4z',
  'ket-qua': 'M3 12h4l3-8 4 16 3-8h4',
  'tro-ly': 'M4 5h16v11H11l-5 4v-4H4zM9 9h6M9 12h4',
  bai: 'M4 6h6l2 2h8v11H4z',
  chay: 'M7 4l13 8-13 8z',
  dung: 'M6 6h12v12H6z',
  'tam-dung': 'M8 5v14M16 5v14',
  len: 'M12 19V5M6 11l6-6 6 6',
  xuong: 'M12 5v14M6 13l6 6 6-6',
  lap: 'M9 7V3M15 7V3M6 7h12v4a6 6 0 0 1-12 0zM12 17v4',
  thao: 'M10 6l2-2a4 4 0 0 1 6 6l-2 2M14 18l-2 2a4 4 0 0 1-6-6l2-2M4 4l16 16',
  'chon-nhieu': 'M4 4h9v9H4zM16 8h4v12H8v-4',
  khop: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM14 10l6-6M10 14l-6 6',
  nha: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',
  dong: 'M6 6l12 12M18 6L6 18',
};
export const BieuTuong = ({ ten }: { ten: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={NET[ten]} /></svg>
);
