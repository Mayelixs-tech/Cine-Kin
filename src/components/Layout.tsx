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
      <div className="min-h-screen bg-[#08080A] text-[#F6F4EF] relative selection:bg-[#E5A93C]/25 selection:text-[#F6F4EF]">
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
