import { FileText, Mail, ExternalLink, Laptop, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";

const otherApps = [
  {
    name: "Résumé Lab",
    url: "https://deanufriana.github.io/resume-lab/",
    description:
      "Platform pembuat CV profesional dengan optimasi ATS. Dirancang untuk membantu developer dan engineer menyusun resume berkualitas tinggi berbasis data.",
    tags: ["Vue 3", "Vite", "Tailwind"],
    icon: FileText,
  },
  {
    name: "Sistem Skripsi",
    url: "https://github.com/deanufriana/sistem_skripsi",
    description:
      "Platform terintegrasi untuk mengelola alur kerja skripsi, membuat proses akademik lebih terorganisir dan aksesibel bagi mahasiswa maupun pembimbing.",
    tags: ["PHP", "MySQL", "Web"],
    icon: Laptop,
  },
];

export default function Tentang() {
  const handleContactClick = () => {
    trackEvent("Contact", "Click", "Email");
  };

  const handleExternalLinkClick = (url: string, name: string) => {
    trackEvent("External Link", "Click", name);
  };

  return (
    <div className="container py-12 space-y-16 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Hero / Vision Section */}
      <section className="max-w-4xl mx-auto space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
          Menyederhanakan Perencanaan Keuangan KPR
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
          Simulasi KPR dibangun dengan tujuan sederhana: menyediakan alat yang transparan dan mudah
          digunakan bagi pembeli rumah di Indonesia untuk memahami komitmen KPR mereka tanpa
          kerumitan.
        </p>
      </section>

      {/* Projects Section --> My Other Apps */}
      <section className="max-w-4xl mx-auto space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold">Aplikasi Lainnya</h2>
          <p className="text-sm text-muted-foreground">
            Proyek dan alat bantu lain yang telah saya kembangkan.
          </p>
        </div>

        <div className="border rounded-md bg-card divide-y divide-border overflow-hidden">
          {otherApps.map((app) => (
            <div key={app.name} className="group flex flex-col md:flex-row">
              <div className="md:w-1/4 bg-muted/30 flex items-center justify-center p-8 group-hover:bg-primary/5 transition-colors border-b md:border-b-0 md:border-r">
                <app.icon
                  className="w-10 h-10 text-primary/70 group-hover:text-primary transition-colors"
                  aria-hidden="true"
                />
              </div>
              <div className="md:w-3/4 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-xl font-bold tracking-tight">{app.name}</h3>
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Buka ${app.name}`}
                      className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
                      onClick={() => handleExternalLinkClick(app.url, app.name)}
                    >
                      <ExternalLink className="w-5 h-5" aria-hidden="true" />
                    </a>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                    {app.description}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {app.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-primary/10 text-primary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Contact CTA */}
        <Card className="bg-primary text-primary-foreground border-none">
          <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <h3 className="text-2xl font-bold">Tertarik untuk Berkolaborasi?</h3>
              <p className="text-primary-foreground/80">
                Saya selalu terbuka untuk mendiskusikan proyek baru atau ide kreatif lainnya.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="rounded-md font-bold"
              onClick={handleContactClick}
            >
              <a href="mailto:devi.nufriana@gmail.com">
                <Mail className="w-5 h-5 mr-2" aria-hidden="true" /> Hubungi Saya
              </a>
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* Why Simulasi KPR? */}
      <section className="max-w-4xl mx-auto space-y-6 pt-8">
        <div className="space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-bold">Mengapa saya membangun ini</h2>
          <p className="text-muted-foreground">
            Cerita di balik pengembangan alat bantu KPR modern ini.
          </p>
        </div>
        <div className="border rounded-md bg-card grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border">
          <div className="p-6 space-y-3">
            <div className="w-9 h-9 rounded-md bg-primary/15 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-primary" aria-hidden="true" />
            </div>
            <h3 className="font-bold text-lg">Akurasi &amp; Transparansi</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Banyak kalkulator KPR di luar sana yang tidak transparan mengenai biaya bunga
              floating. Simulasi KPR memberikan rincian lengkap hingga akhir masa tenor.
            </p>
          </div>
          <div className="p-6 space-y-3">
            <div className="w-9 h-9 rounded-md bg-primary/15 flex items-center justify-center">
              <Laptop className="w-5 h-5 text-primary" aria-hidden="true" />
            </div>
            <h3 className="font-bold text-lg">Utamakan Pengalaman Pengguna</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Dibangun dengan teknologi modern (React &amp; Vite), aplikasi ini bukan hanya sekadar
              alat finansial, tetapi juga contoh implementasi UI/UX yang responsif dan cepat.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
