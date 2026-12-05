import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Faajjii Technologies | Innovate • Connect • Grow.",
  description:
    "Technology that transforms ideas into practical digital solutions, creates opportunities, connects people and helps businesses grow. Software Development, Hardware Store, and EthioGatewayJobs.",
  icons: {
    icon: "/faajji-logo.png",
  },
  openGraph: {
    title: "Faajjii Technologies | Innovate • Connect • Grow.",
    description:
      "Software Development & Digital Solutions, Technology Hardware & IT Infrastructure, and EthioGatewayJobs.",
    type: "website",
  },
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('faajji-theme');
    var theme = saved || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased bg-faajji-950 text-slate-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
