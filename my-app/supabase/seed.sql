-- =============================================================================
-- Berani PTN - Sample Seed Data (Diagnostic Test & Tryout UTBK-SNBT)
-- Optional: Run after schema.sql to populate sample published exams & questions
-- =============================================================================

-- =============================================================================
-- Demo Users Seed (Password for all demo accounts: beraniptn123)
-- 1) siswa.demo@beraniptn.id (Student, Onboarded, Trial 7 Hari, Lv 2, Streak 3)
-- 2) baru.demo@beraniptn.id  (Student, Belum Onboarding -> untuk uji /onboarding)
-- 3) admin.demo@beraniptn.id (Admin -> untuk uji /admin)
-- =============================================================================

do $$
declare
  v_siswa_id uuid := '00000000-0000-4000-8000-000000000001';
  v_baru_id  uuid := '00000000-0000-4000-8000-000000000002';
  v_admin_id uuid := '00000000-0000-4000-8000-000000000003';
  v_pw_hash text := extensions.crypt('beraniptn123', extensions.gen_salt('bf'));
begin
  -- Insert into auth.users if not exists (triggers handle_new_user automatically)
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token,
    is_sso_user, is_anonymous
  )
  values
    (
      v_siswa_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'siswa.demo@beraniptn.id', v_pw_hash, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Raka Pejuang","given_name":"Raka"}'::jsonb,
      now(), now(),
      '', '', '', '', '', '', '', '', false, false
    ),
    (
      v_baru_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'baru.demo@beraniptn.id', v_pw_hash, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Nadia Baru","given_name":"Nadia"}'::jsonb,
      now(), now(),
      '', '', '', '', '', '', '', '', false, false
    ),
    (
      v_admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'admin.demo@beraniptn.id', v_pw_hash, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Admin Berani PTN","given_name":"Admin"}'::jsonb,
      now(), now(),
      '', '', '', '', '', '', '', '', false, false
    )
  on conflict (id) do nothing;

  -- Insert auth.identities for email login
  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  )
  values
    (
      v_siswa_id, v_siswa_id,
      jsonb_build_object('sub', v_siswa_id::text, 'email', 'siswa.demo@beraniptn.id'),
      'email', v_siswa_id::text, now(), now(), now()
    ),
    (
      v_baru_id, v_baru_id,
      jsonb_build_object('sub', v_baru_id::text, 'email', 'baru.demo@beraniptn.id'),
      'email', v_baru_id::text, now(), now(), now()
    ),
    (
      v_admin_id, v_admin_id,
      jsonb_build_object('sub', v_admin_id::text, 'email', 'admin.demo@beraniptn.id'),
      'email', v_admin_id::text, now(), now(), now()
    )
  on conflict (provider_id, provider) do nothing;

  -- Configure profiles for demo users
  update public.profiles
  set
    nickname = 'Raka',
    education_status = 'Kelas 12',
    school_name = 'SMAN 3 Bandung',
    city = 'Bandung',
    target_ptn_1 = 'ITB',
    target_prodi_1 = 'STEI - Komputasi',
    target_ptn_2 = 'UI',
    target_prodi_2 = 'Ilmu Komputer',
    daily_target_minutes = 90,
    parental_consent_accepted = true,
    parental_consent_at = now() - interval '2 days',
    privacy_policy_accepted = true,
    onboarding_completed = true,
    subscription_status = 'trial',
    trial_started_at = now() - interval '2 days',
    trial_ends_at = now() + interval '5 days',
    xp = 365,
    level = 2,
    current_streak = 3,
    longest_streak = 3,
    last_streak_date = (now() at time zone 'Asia/Jakarta')::date
  where id = v_siswa_id;

  update public.profiles
  set
    role = 'admin',
    nickname = 'Admin Berani',
    education_status = 'Gap Year',
    city = 'Jakarta',
    target_ptn_1 = 'UI',
    target_prodi_1 = 'Teknik Informatika',
    parental_consent_accepted = true,
    parental_consent_at = now(),
    privacy_policy_accepted = true,
    onboarding_completed = true,
    subscription_status = 'premium',
    subscription_expires_at = now() + interval '365 days',
    xp = 1200,
    level = 5
  where id = v_admin_id;

  -- Sample Lock-in sessions for siswa.demo if empty
  if not exists (select 1 from public.lock_in_sessions where user_id = v_siswa_id) then
    insert into public.lock_in_sessions (
      user_id, subject, started_at, ended_at, duration_seconds, status, xp_earned, afk_checks_passed, created_at
    )
    values
      (
        v_siswa_id, 'PK',
        now() - interval '2 days' - interval '35 minutes', now() - interval '2 days',
        2100, 'completed', 375, 1, now() - interval '2 days'
      ),
      (
        v_siswa_id, 'PU',
        now() - interval '1 day' - interval '30 minutes', now() - interval '1 day',
        1800, 'completed', 325, 1, now() - interval '1 day'
      ),
      (
        v_siswa_id, 'PM',
        now() - interval '45 minutes', now() - interval '15 minutes',
        1800, 'completed', 325, 1, now() - interval '15 minutes'
      );
  end if;
end $$;

with pkg_diag as (
  insert into public.exam_packages (id, title, description, type, access_tier, is_published, subtest_durations)
  values (
    '11111111-1111-4111-8111-111111111111',
    'Tes Diagnostik Awal UTBK-SNBT',
    'Pemetaan cepat kekuatan dan kelemahan di 7 subtes resmi UTBK-SNBT dalam 25 menit.',
    'diagnostic',
    'free',
    true,
    '{"PU": 4, "PPU": 3, "PBM": 3, "PK": 4, "LBI": 4, "LBE": 3, "PM": 4}'::jsonb
  )
  on conflict (id) do nothing
  returning id
),
pkg_to as (
  insert into public.exam_packages (id, title, description, type, access_tier, is_published, subtest_durations)
  values (
    '22222222-2222-4222-8222-222222222222',
    'Tryout UTBK-SNBT Episode #01: Gerbang Kampus',
    'Simulasi Tryout UTBK-SNBT lengkap mencakup TPS dan Literasi dengan soal-soal HOTS terverifikasi.',
    'tryout',
    'trial',
    true,
    '{"PU": 30, "PPU": 15, "PBM": 25, "PK": 20, "LBI": 42, "LBE": 20, "PM": 43}'::jsonb
  )
  on conflict (id) do nothing
  returning id
)
select 1;

-- Sample Questions for Diagnostic Package
insert into public.questions (id, package_id, order_index, subtest, topic, difficulty, question_text, options, weight, is_verified)
values
  (
    'aaaa1111-1111-4111-8111-111111111101',
    '11111111-1111-4111-8111-111111111111',
    1, 'PU', 'Logika Deduktif', 'Mudah',
    'Semua peserta yang lolos seleksi tahap akhir mengikuti sesi wawancara. Sebagian mahasiswa baru tidak mengikuti sesi wawancara. Simpulan yang paling tepat adalah...',
    '[{"key":"A","text":"Semua mahasiswa baru lolos seleksi tahap akhir."},{"key":"B","text":"Sebagian mahasiswa baru tidak lolos seleksi tahap akhir."},{"key":"C","text":"Semua yang mengikuti wawancara adalah mahasiswa baru."},{"key":"D","text":"Sebagian peserta tahap akhir adalah mahasiswa baru."},{"key":"E","text":"Tidak ada mahasiswa baru yang lolos tahap akhir."}]'::jsonb,
    1.0, true
  ),
  (
    'aaaa1111-1111-4111-8111-111111111102',
    '11111111-1111-4111-8111-111111111111',
    2, 'PPU', 'Makna Kata & Imbuhan', 'Sedang',
    'Kalimat manakah yang menggunakan kata berimbuhan secara tepat sesuai konteks maknanya?',
    '[{"key":"A","text":"Tim peneliti mempublikasikan temuan energi surya terbarukan."},{"key":"B","text":"Pemerintah mensosialisasikan kebijakan kurikulum baru secara bertahap."},{"key":"C","text":"Panitia menyukseskan rangkaian acara seminar nasional tahun ini."},{"key":"D","text":"Warga mempedulikan kebersihan saluran air menjelang musim hujan."},{"key":"E","text":"Pengurus mengkoordinir pembagian logistik ke seluruh posko."}]'::jsonb,
    1.2, true
  ),
  (
    'aaaa1111-1111-4111-8111-111111111103',
    '11111111-1111-4111-8111-111111111111',
    3, 'PBM', 'Ejaan & Tanda Baca', 'Sedang',
    'Penulisan kalimat yang sesuai dengan EYD V terdapat pada kalimat...',
    '[{"key":"A","text":"Di era digital, literasi data menjadi keahlian yang sangat dibutuhkan."},{"key":"B","text":"Para siswa-siswa kelas XII sedang mempersiapkan diri menghadapi SNBT."},{"key":"C","text":"Meskipun hujan deras, namun peserta tetap hadir tepat waktu."},{"key":"D","text":"Ibu membeli jeruk Bali, pisang Ambon, dan gula Jawa di pasar."},{"key":"E","text":"Jadwal ujian dilaksanakan pada hari Senin tanggal 4 Mei 2026."}]'::jsonb,
    1.1, true
  ),
  (
    'aaaa1111-1111-4111-8111-111111111104',
    '11111111-1111-4111-8111-111111111111',
    4, 'PK', 'Aljabar & Fungsi Kuadrat', 'Sedang',
    'Diketahui fungsi kuadrat $f(x) = x^2 - 6x + c$ memiliki nilai minimum $5$. Nilai dari $f(1)$ adalah...',
    '[{"key":"A","text":"5"},{"key":"B","text":"7"},{"key":"C","text":"9"},{"key":"D","text":"11"},{"key":"E","text":"14"}]'::jsonb,
    1.3, true
  ),
  (
    'aaaa1111-1111-4111-8111-111111111105',
    '11111111-1111-4111-8111-111111111111',
    5, 'LBI', 'Ide Pokok Bacaan', 'Mudah',
    'Penggunaan transportasi publik berbasis rel di kawasan metropolitan terbukti menurunkan emisi karbon per kapita hingga 42% dibandingkan kendaraan pribadi. Namun, integrasi antarmoda di titik transit masih menjadi tantangan utama bagi pengguna harian. Gagasan utama paragraf tersebut adalah...',
    '[{"key":"A","text":"Transportasi publik selalu lebih murah daripada kendaraan pribadi."},{"key":"B","text":"Emisi karbon metropolitan hanya berasal dari kendaraan pribadi."},{"key":"C","text":"Efektivitas transportasi rel dalam menekan emisi dan tantangan integrasinya."},{"key":"D","text":"Masyarakat menolak menggunakan transportasi publik berbasis rel."},{"key":"E","text":"Titik transit metropolitan perlu dibangun di luar kota."}]'::jsonb,
    1.0, true
  ),
  (
    'aaaa1111-1111-4111-8111-111111111106',
    '11111111-1111-4111-8111-111111111111',
    6, 'LBE', 'Reading Comprehension', 'Sedang',
    'Passage: "Urban vertical farms reduce water usage by up to 95% compared to conventional agriculture because nutrient solutions are recirculated in closed loops. Nevertheless, high electricity demand for LED lighting keeps operating costs elevated." Which statement best reflects the author''s point?',
    '[{"key":"A","text":"Vertical farming requires more water than traditional farming."},{"key":"B","text":"LED lighting eliminates all operating expenses in vertical farms."},{"key":"C","text":"Vertical farms save water significantly despite high energy costs."},{"key":"D","text":"Conventional agriculture uses closed-loop nutrient systems."},{"key":"E","text":"Electricity is unnecessary for indoor vertical farming."}]'::jsonb,
    1.2, true
  ),
  (
    'aaaa1111-1111-4111-8111-111111111107',
    '11111111-1111-4111-8111-111111111111',
    7, 'PM', 'Barisan & Deret Kontekstual', 'Sulit',
    'Seorang siswa menargetkan waktu belajar Lock-in meningkat konstan setiap minggu. Pada minggu ke-1 ia belajar $300$ menit dan pada minggu ke-4 ia belajar $480$ menit. Jika pola kenaikan mengikuti barisan aritmetika, total menit belajarnya selama $6$ minggu pertama adalah...',
    '[{"key":"A","text":"2.400 menit"},{"key":"B","text":"2.550 menit"},{"key":"C","text":"2.700 menit"},{"key":"D","text":"2.850 menit"},{"key":"E","text":"3.000 menit"}]'::jsonb,
    1.5, true
  )
on conflict (id) do nothing;

insert into public.question_answers (question_id, correct_option, explanation_text)
values
  ('aaaa1111-1111-4111-8111-111111111101', 'B', 'Dengan modus tollens: jika lolos tahap akhir $\Rightarrow$ ikut wawancara. Karena sebagian mahasiswa baru tidak ikut wawancara, maka sebagian mahasiswa baru tersebut pasti tidak lolos seleksi tahap akhir.'),
  ('aaaa1111-1111-4111-8111-111111111102', 'C', 'Kata dasar "sukses" berimbuhan me-kan menjadi "menyukseskan" (huruf awal s luluh). Pilihan lain tidak tepat: memublikasikan (p luluh), menyosialisasikan (s luluh), memedulikan (p luluh), mengoordinasi (bukan mengkoordinir).'),
  ('aaaa1111-1111-4111-8111-111111111103', 'A', 'Pilihan A efektif dan sesuai EYD V. Pilihan B pleonasme ("para siswa-siswa"), C konjungsi ganda ("meskipun... namun"), D huruf kapital nama jenis ("jeruk bali", "pisang ambon", "gula jawa"), E kurang koma sebelum "tanggal".'),
  ('aaaa1111-1111-4111-8111-111111111104', 'C', 'Sumbu simetri $x_p = -\frac{b}{2a} = \frac{6}{2} = 3$. Nilai minimum $f(3) = 9 - 18 + c = 5 \Rightarrow c = 14$. Jadi $f(x) = x^2 - 6x + 14$, sehingga $f(1) = 1 - 6 + 14 = 9$.'),
  ('aaaa1111-1111-4111-8111-111111111105', 'C', 'Kalimat pertama membahas manfaat penurunan emisi karbon dan kalimat kedua menyoroti tantangan integrasi antarmoda. Keduanya dirangkum tepat pada opsi C.'),
  ('aaaa1111-1111-4111-8111-111111111106', 'C', 'Teks menyebutkan penghematan air hingga 95% (save water significantly) tetapi biaya operasional tetap tinggi akibat kebutuhan listrik LED (despite high energy costs).'),
  ('aaaa1111-1111-4111-8111-111111111107', 'C', 'Diketahui $U_1 = a = 300$ dan $U_4 = a + 3b = 480 \Rightarrow 3b = 180 \Rightarrow b = 60$. Jumlah 6 suku pertama: $S_6 = \frac{6}{2}(2(300) + 5(60)) = 3(600 + 300) = 2.700$ menit.')
on conflict (question_id) do nothing;

-- Sample Questions for Tryout Package #01
insert into public.questions (id, package_id, order_index, subtest, topic, difficulty, question_text, options, weight, is_verified)
values
  (
    'bbbb2222-2222-4222-8222-222222222201',
    '22222222-2222-4222-8222-222222222222',
    1, 'PU', 'Pola Bilangan', 'Sedang',
    'Perhatikan barisan bilangan berikut: $3, 5, 9, 17, 33, x$. Nilai $x$ yang memenuhi pola tersebut adalah...',
    '[{"key":"A","text":"49"},{"key":"B","text":"57"},{"key":"C","text":"63"},{"key":"D","text":"65"},{"key":"E","text":"67"}]'::jsonb,
    1.1, true
  ),
  (
    'bbbb2222-2222-4222-8222-222222222202',
    '22222222-2222-4222-8222-222222222222',
    2, 'PK', 'Pertidaksamaan & Nilai Mutlak', 'Sulit',
    'Himpunan penyelesaian pertidaksamaan $|2x - 3| < 5$ adalah...',
    '[{"key":"A","text":"$-1 < x < 4$"},{"key":"B","text":"$-4 < x < 1$"},{"key":"C","text":"$1 < x < 4$"},{"key":"D","text":"$x < -1$ atau $x > 4$"},{"key":"E","text":"$-2 < x < 5$"}]'::jsonb,
    1.4, true
  ),
  (
    'bbbb2222-2222-4222-8222-222222222203',
    '22222222-2222-4222-8222-222222222222',
    3, 'PM', 'Peluang & Kombinatorika', 'Sulit',
    'Dalam sebuah kotak terdapat $4$ kartu biru dan $6$ kartu kuning. Jika diambil $2$ kartu secara acak sekaligus, peluang terambilnya kedua kartu berwarna sama adalah...',
    '[{"key":"A","text":"$\\frac{7}{15}$"},{"key":"B","text":"$\\frac{8}{15}$"},{"key":"C","text":"$\\frac{2}{5}$"},{"key":"D","text":"$\\frac{1}{3}$"},{"key":"E","text":"$\\frac{3}{5}$"}]'::jsonb,
    1.5, true
  )
on conflict (id) do nothing;

insert into public.question_answers (question_id, correct_option, explanation_text)
values
  ('bbbb2222-2222-4222-8222-222222222201', 'D', 'Selisih antar suku berturut-turut adalah $+2, +4, +8, +16, +32$. Maka $x = 33 + 32 = 65$.'),
  ('bbbb2222-2222-4222-8222-222222222202', 'A', '$-5 < 2x - 3 < 5 \Rightarrow -2 < 2x < 8 \Rightarrow -1 < x < 4$.'),
  ('bbbb2222-2222-4222-8222-222222222203', 'A', 'Total cara: $\binom{10}{2} = 45$. Keduanya biru: $\binom{4}{2} = 6$. Keduanya kuning: $\binom{6}{2} = 15$. Peluang = $\frac{6 + 15}{45} = \frac{21}{45} = \frac{7}{15}$.')
on conflict (question_id) do nothing;
