export interface OtherApp {
  name: string;
  url: string;
  shortDescription: string;
  description: string;
  tags: string[];
}

export const OTHER_APPS: OtherApp[] = [
  {
    name: "Résumé Lab",
    url: "https://deanufriana.github.io/resume-lab/",
    shortDescription: "Platform pembuat CV profesional dengan optimasi ATS.",
    description:
      "Platform pembuat CV profesional dengan optimasi ATS. Dirancang untuk membantu developer dan engineer menyusun resume berkualitas tinggi berbasis data.",
    tags: ["Vue 3", "Vite", "Tailwind"],
  },
  {
    name: "Sistem Skripsi",
    url: "https://github.com/deanufriana/sistem_skripsi",
    shortDescription: "Sistem manajemen skripsi online terpadu.",
    description:
      "Platform terintegrasi untuk mengelola alur kerja skripsi, membuat proses akademik lebih terorganisir dan aksesibel bagi mahasiswa maupun pembimbing.",
    tags: ["PHP", "MySQL", "Web"],
  },
];
