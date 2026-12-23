import { Outlet } from "react-router";
import Navbar from "./Navbar";
import Footer from "./Footer";
import WhatsAppWidget from "./WhatsAppWidget";
import Breadcrumbs from "./Breadcrumbs";
import Newsletter from "./Newsletter";
import ScrollProgress from "./ScrollProgress";
import BackToTop from "./BackToTop";
import { ToastProvider } from "./Toast";

export default function Layout() {
  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#0A0B0D] text-[#F5F5F3] relative selection:bg-[#738564]/30 selection:text-white">
        <ScrollProgress />
        <Navbar />
        <Breadcrumbs />
        <main>
          <Outlet />
        </main>
        <Newsletter />
        <Footer />
        <WhatsAppWidget />
        <BackToTop />
      </div>
    </ToastProvider>
  );
}
