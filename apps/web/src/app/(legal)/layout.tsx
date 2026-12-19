import { Navbar } from "@/components/store/Navbar";
import { CinematicFooter } from "@/components/ui/motion-footer";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900 selection:bg-[#D3E2D3] selection:text-[#1A4731]">
      <Navbar />
      <main className="flex-1 pt-10 sm:pt-16 pb-20 sm:pb-28">
        <article className="max-w-3xl mx-auto px-5 sm:px-8">{children}</article>
      </main>
      <CinematicFooter />
    </div>
  );
}
