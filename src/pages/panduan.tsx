import { Link } from "react-router";
import { Card } from "@/components/ui/card";
import { trackEvent } from "@/lib/analytics";
import {
  ArrowRight,
  TrendingUp,
  Lightbulb,
  ClipboardCheck,
  CheckCircle2,
  ShieldCheck,
  Calculator,
} from "lucide-react";

export default function Panduan() {
  return (
    <section className="container py-5 sm:py-6 space-y-6">
      <title>Panduan Kredit - Simulasi Kredit</title>
      <div className="space-y-1 max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Memahami Perhitungan Kredit
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Ringkasan praktis mengenai perbedaan bunga Flat, Efektif, dan Anuitas, serta tips sebelum
          mengambil KPR, kredit kendaraan, atau pinjaman usaha.
        </p>
      </div>

      {/* Flat vs Efektif vs Anuitas */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
          <Calculator className="h-5 w-5 text-primary" aria-hidden="true" />
          Metode Perhitungan Bunga: Flat vs. Efektif vs. Anuitas
        </h2>
        <div className="border rounded-lg bg-card grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
          <div className="p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <h3 className="text-base font-bold text-foreground">Bunga Flat</h3>
              <p className="text-xs font-medium text-primary">Umum untuk: Mobil/Motor (KKB), KTA</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Bunga dihitung dari <strong>plafon awal</strong> sepanjang tenor, sehingga cicilan
                tetap sama setiap bulan. Hati-hati: 6% flat setara sekitar 11% bunga efektif.
              </p>
            </div>
            <Link
              to="/?type=kendaraan&method=flat"
              onClick={() => trackEvent("Panduan", "Try Calculator", "flat")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline underline-offset-4 self-start"
            >
              Coba di Kalkulator
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <h3 className="text-base font-bold text-foreground">Bunga Efektif (Menurun)</h3>
              <p className="text-xs font-medium text-primary">Umum untuk: KUR, Modal Kerja</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Porsi pokok tetap sama setiap bulan, tetapi bunga dihitung dari{" "}
                <strong>sisa pinjaman</strong>. Total cicilan perlahan mengecil hingga lunas.
              </p>
            </div>
            <Link
              to="/?type=kur&method=effective&per=month"
              onClick={() => trackEvent("Panduan", "Try Calculator", "effective")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline underline-offset-4 self-start"
            >
              Coba di Kalkulator
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <h3 className="text-base font-bold text-foreground">Bunga Anuitas</h3>
              <p className="text-xs font-medium text-primary">Umum untuk: KPR, Multiguna</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Total cicilan bulanan dibuat tetap selama masa bunga yang sama. Di tahun-tahun awal
                porsi bunga lebih besar, lalu perlahan bergeser ke pokok.
              </p>
            </div>
            <Link
              to="/?type=kpr&method=annuity"
              onClick={() => trackEvent("Panduan", "Try Calculator", "annuity")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline underline-offset-4 self-start"
            >
              Coba di Kalkulator
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Fixed vs Floating & Hybrid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border bg-card p-4 sm:p-5 space-y-3">
          <div className="h-9 w-9 rounded-md bg-primary/10 flex items-center justify-center">
            <TrendingUp className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold tracking-tight">KPR: Fixed vs. Floating Rate</h2>
          <div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
            <p>
              <strong className="text-foreground">Fixed Rate (Bunga Tetap)</strong> dipatok pada
              angka promo di tahun-tahun awal (misalnya 3–5 tahun). Cicilan Anda stabil selama
              periode ini.
            </p>
            <p>
              <strong className="text-foreground">Floating Rate (Bunga Mengambang)</strong> berlaku
              setelah masa fixed berakhir dan mengikuti suku bunga pasar. Di sinilah cicilan
              berpotensi naik.
            </p>
          </div>
        </Card>

        <Card className="border bg-card p-4 sm:p-5 space-y-3">
          <div className="h-9 w-9 rounded-md bg-amber-500/10 flex items-center justify-center">
            <Lightbulb className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold tracking-tight">Antisipasi &ldquo;KPR Shock&rdquo;</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Hampir semua KPR konvensional menggunakan skema hybrid (Fixed lalu Floating). Selalu uji
            simulasi dengan bunga floating tinggi (11–13%) agar Anda siap ketika masa promo
            berakhir, atau pilih bunga tetap hingga lunas (KPR Syariah).
          </p>
        </Card>
      </div>

      {/* Alur & Persyaratan */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
            Alur Singkat Pengajuan Kredit
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { title: "1. Pengajuan", desc: "Menyerahkan dokumen & verifikasi skor kredit." },
              { title: "2. Persetujuan", desc: "Bank/leasing menyetujui plafon & suku bunga." },
              { title: "3. Akad Kredit", desc: "Penandatanganan resmi & pencairan dana." },
            ].map((step) => (
              <Card key={step.title} className="p-4 sm:p-5 border bg-card space-y-1.5">
                <h3 className="font-bold text-sm">{step.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
              </Card>
            ))}
          </div>

          <Card className="border bg-muted/30 p-4 sm:p-5">
            <div className="space-y-3">
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                Tips Cerdas Mengambil Kredit
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-muted-foreground leading-relaxed">
                <li className="flex gap-3">
                  <span className="mt-0.5 h-5 w-5 rounded-sm bg-primary/15 text-primary flex items-center justify-center flex-shrink-0 text-xs font-bold">
                    1
                  </span>
                  Bandingkan total pembayaran dan bunga efektif, bukan hanya cicilan bulanan.
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 h-5 w-5 rounded-sm bg-primary/15 text-primary flex items-center justify-center flex-shrink-0 text-xs font-bold">
                    2
                  </span>
                  Jaga total semua cicilan maksimal 30–35% dari penghasilan bersih bulanan.
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 h-5 w-5 rounded-sm bg-primary/15 text-primary flex items-center justify-center flex-shrink-0 text-xs font-bold">
                    3
                  </span>
                  Siapkan dana darurat minimal 6× cicilan sebelum menandatangani akad.
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 h-5 w-5 rounded-sm bg-primary/15 text-primary flex items-center justify-center flex-shrink-0 text-xs font-bold">
                    4
                  </span>
                  Untuk KPR, evaluasi bunga floating berkala dan pertimbangkan take over.
                </li>
              </ul>
            </div>
          </Card>
        </div>

        <Card className="border bg-card p-4 sm:p-5 space-y-4">
          <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary" aria-hidden="true" />
            Persyaratan Umum
          </h2>
          <div className="space-y-5">
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                Kriteria Pemohon
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {[
                  "Warga Negara Indonesia (WNI)",
                  "Usia minimal 21 tahun",
                  "Karyawan tetap / usaha berjalan min. 2 tahun",
                  "Penghasilan stabil & riwayat SLIK bersih",
                ].map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <CheckCircle2
                      className="h-4 w-4 text-primary flex-shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5 pt-4 border-t">
              <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                Dokumen Utama
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {[
                  "KTP, KK, & NPWP",
                  "Slip Gaji / Laporan Usaha",
                  "Rekening Koran 3–6 bulan",
                  "Surat Keterangan Kerja / Legalitas Usaha",
                ].map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <CheckCircle2
                      className="h-4 w-4 text-primary flex-shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground italic">
            *Kebijakan detail dokumen dapat berbeda di setiap bank atau leasing.
          </p>
        </Card>
      </div>
    </section>
  );
}
