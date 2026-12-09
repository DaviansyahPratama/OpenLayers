-- Schema & Seed Data untuk Survey Points (dari data/gis_data.json)
-- Jalankan script ini di Supabase Dashboard -> SQL Editor

create table if not exists public.survey_points (
  id bigserial primary key,
  name text not null,
  timestamp timestamptz,
  style_url text,
  description text,
  panjang_jalan_km double precision,
  lebar_jalan_m double precision,
  ukuran_jalan text,
  kondisi_persen integer,
  kondisi_label text,
  longitude double precision not null,
  latitude double precision not null,
  altitude double precision,
  foto text,
  created_at timestamptz not null default now(),
  constraint survey_points_name_key unique (name)
);

-- Aktifkan Row Level Security (RLS) - Read-only untuk publik
alter table public.survey_points enable row level security;

drop policy if exists "Allow public read survey_points" on public.survey_points;
create policy "Allow public read survey_points"
  on public.survey_points
  for select
  to anon, authenticated
  using (true);

grant usage on schema public to anon, authenticated;
grant select on table public.survey_points to anon, authenticated;

-- Seed data titik survei
insert into public.survey_points (
  name,
  timestamp,
  style_url,
  description,
  panjang_jalan_km,
  lebar_jalan_m,
  ukuran_jalan,
  kondisi_persen,
  kondisi_label,
  longitude,
  latitude,
  altitude,
  foto
) values
  ('A1', '2026-10-01T12:30:43+07:00', '#style1', 'Jalan Bagus', 1.1, 7, 'Lebar (2 Lajur)', 85, 'Baik', 101.44218359664, 0.525127076823263, 11.9245609795172, 'foto/A1.jpg'),
  ('A3', '2026-10-01T12:43:55+07:00', '#style2', 'Jalan Bergelombang, Tidak Rata', 0.95, 5.5, 'Sedang', 52, 'Rusak Ringan / Bergelombang', 101.456583995644, 0.531705259577411, 21.465864441261, 'foto/A3.jpg'),
  ('A4', '2026-10-01T12:49:00+07:00', '#style2', 'Jalan Sempit dan Menanjak', 0.68, 3.5, 'Sempit', 45, 'Kurang Baik / Sempit & Menanjak', 101.462170540639, 0.525222418019213, 25, 'foto/A4.jpg'),
  ('A5', '2026-10-01T13:18:56+07:00', '#style1', 'Jalan Bagus dan Lebar', 1.25, 8, 'Sangat Lebar (2 Lajur)', 90, 'Sangat Baik / Mulus', 101.452131, 0.510998, 14, 'foto/A5.jpg'),
  ('A6', '2026-10-01T13:21:00+07:00', '#style1', 'Ruas Jalan', 1.45, 6.5, 'Sedang', 78, 'Cukup Baik', 101.468568, 0.506889, 8.32365728136025, 'foto/A6.jpg'),
  ('T1', '2026-10-01T10:03:02+07:00', '#style3', 'Tempat Sampah', NULL, NULL, NULL, NULL, NULL, 101.464084617444, 0.521266661365431, 13.1138683993593, 'foto/T1.jpg'),
  ('T2', '2026-10-01T10:20:04+07:00', '#style4', 'Drainase', NULL, NULL, NULL, NULL, NULL, 101.466623552586, 0.510823742966084, 7.03452532209644, 'foto/T2.jpg'),
  ('T3', '2026-10-01T10:23:43+07:00', '#style5', 'Pohon', NULL, NULL, NULL, NULL, NULL, 101.468363955339, 0.510672571230545, 6.86302225490852, 'foto/T3.jpg'),
  ('T4', '2026-10-01T10:26:12+07:00', '#style4', 'Drainase', NULL, NULL, NULL, NULL, NULL, 101.470025123318, 0.510324722793619, 9.98471478741536, 'foto/T4.jpg'),
  ('T5', '2026-10-01T10:27:21+07:00', '#style3', 'Tempat Sampah', NULL, NULL, NULL, NULL, NULL, 101.470826406292, 0.510250057107672, 8.2444863093204, 'foto/T5.jpg'),
  ('T6', '2026-10-01T10:33:07+07:00', '#style4', 'Drainase', NULL, NULL, NULL, NULL, NULL, 101.480235747843, 0.498970177438245, 6, 'foto/T6.jpg'),
  ('T7', '2026-10-01T10:44:29+07:00', '#style3', 'Tempat Sampah', NULL, NULL, NULL, NULL, NULL, 101.465341693331, 0.499854632749154, 19.1563258799959, 'foto/T7.jpg'),
  ('T8', '2026-10-01T10:46:34+07:00', '#style3', 'Tempat Sampah', NULL, NULL, NULL, NULL, NULL, 101.465508096949, 0.503542040517946, 14.2992191622827, 'foto/T8.jpg'),
  ('T9', '2026-10-01T10:47:41+07:00', '#style3', 'Tempat Sampah', NULL, NULL, NULL, NULL, NULL, 101.464255763529, 0.503211886517406, 14.6792512959721, 'foto/T9.jpg'),
  ('T10', '2026-10-01T10:49:00+07:00', '#style5', 'Pohon', NULL, NULL, NULL, NULL, NULL, 101.464281348855, 0.504817412317406, 19.3157674864767, 'foto/T10.jpg'),
  ('T11', '2026-10-01T10:51:21+07:00', '#style4', 'Drainase', NULL, NULL, NULL, NULL, NULL, 101.461694966388, 0.508292361195662, 6.79375677521602, 'foto/T11.jpg'),
  ('T12', '2026-10-01T10:55:37+07:00', '#style5', 'Pohon', NULL, NULL, NULL, NULL, NULL, 101.456659577157, 0.51060634772545, 14.8473372084841, 'foto/T12.jpg'),
  ('T13', '2026-10-01T10:59:12+07:00', '#style4', 'Drainase', NULL, NULL, NULL, NULL, NULL, 101.456061857086, 0.516001720739474, 10.7790853537524, 'foto/T13.jpg'),
  ('T15', '2026-10-01T11:02:43+07:00', '#style5', 'Pohon', NULL, NULL, NULL, NULL, NULL, 101.451482981111, 0.515826299421283, 25.3219873170967, 'foto/T15.jpg'),
  ('T16', '2026-10-01T11:04:03+07:00', '#style5', 'Pohon', NULL, NULL, NULL, NULL, NULL, 101.451005576416, 0.516631659991187, 23.3918227716356, 'foto/T16.jpg'),
  ('T17', '2026-10-01T11:08:02+07:00', '#style5', 'Pohon', NULL, NULL, NULL, NULL, NULL, 101.450933813718, 0.514495979803189, 16.3197486369638, 'foto/T17.jpg'),
  ('T18', '2026-10-01T12:20:48+07:00', '#style5', 'Pohon', NULL, NULL, NULL, NULL, NULL, 101.435939902656, 0.513599436390604, 14.3997739676248, 'foto/T18.jpg'),
  ('T19', '2026-10-01T12:25:14+07:00', '#style3', 'Tempat Sampah', NULL, NULL, NULL, NULL, NULL, 101.43732290687, 0.512149854149057, 19.0786997200139, 'foto/T19.jpg'),
  ('T20', '2026-10-01T12:32:21+07:00', '#style3', 'Tempat Sampah', NULL, NULL, NULL, NULL, NULL, 101.442264235486, 0.527081217721352, 14.4946876640084, 'foto/T20.jpg'),
  ('T21', '2026-10-01T12:34:43+07:00', '#style4', 'Drainase', NULL, NULL, NULL, NULL, NULL, 101.445143049722, 0.532308713970409, 11.3020422624821, 'foto/T21.jpg'),
  ('T22', '2026-10-01T12:37:38+07:00', '#style4', 'Drainase', NULL, NULL, NULL, NULL, NULL, 101.448232887479, 0.536723605706254, 10.4357270820468, 'foto/T22.jpg'),
  ('T23', '2026-10-01T12:39:23+07:00', '#style3', 'Tempat Sampah', NULL, NULL, NULL, NULL, NULL, 101.451605680505, 0.537658637082251, 8.86800686853053, 'foto/T23.jpg'),
  ('T24', '2026-10-01T12:46:22+07:00', '#style5', 'Pohon', NULL, NULL, NULL, NULL, NULL, 101.457967515999, 0.528235856229819, 22.9660248309419, 'foto/T24.jpg'),
  ('T25', '2026-10-01T12:47:31+07:00', '#style3', 'Tempat Sampah', NULL, NULL, NULL, NULL, NULL, 101.460740101088, 0.528187837530322, 16.0352220814911, 'foto/T25.jpg'),
  ('T26', '2026-10-01T12:52:43+07:00', '#style5', 'Pohon', NULL, NULL, NULL, NULL, NULL, 101.468403861709, 0.524868138676891, 8.12052754582351, 'foto/T26.jpg'),
  ('T27', '2026-10-01T12:54:21+07:00', '#style3', 'Tempat Sampah', NULL, NULL, NULL, NULL, NULL, 101.466248914969, 0.524880085849172, 2.28193464967734, 'foto/T27.jpg'),
  ('T28', '2026-10-01T12:57:12+07:00', '#style4', 'Drainase', NULL, NULL, NULL, NULL, NULL, 101.464637485558, 0.519799041155466, 3.80781340747676, 'foto/T28.jpg'),
  ('T29', '2026-10-01T13:01:03+07:00', '#style4', 'Drainase', NULL, NULL, NULL, NULL, NULL, 101.466446522171, 0.515807250778748, 19.0194817729632, 'foto/T29.jpg'),
  ('T30', '2026-10-01T14:28:02+07:00', '#style5', 'Pohon', NULL, NULL, NULL, NULL, NULL, 101.452793, 0.505126, 17.2, 'foto/T30.jpg'),
  ('T31', '2026-10-01T14:31:27+07:00', '#style3', 'Tempat Sampah', NULL, NULL, NULL, NULL, NULL, 101.446158, 0.508943, 9.1, 'foto/T31.jpg')
on conflict (name) do update set
  timestamp = excluded.timestamp,
  style_url = excluded.style_url,
  description = excluded.description,
  panjang_jalan_km = excluded.panjang_jalan_km,
  lebar_jalan_m = excluded.lebar_jalan_m,
  ukuran_jalan = excluded.ukuran_jalan,
  kondisi_persen = excluded.kondisi_persen,
  kondisi_label = excluded.kondisi_label,
  longitude = excluded.longitude,
  latitude = excluded.latitude,
  altitude = excluded.altitude,
  foto = excluded.foto;
