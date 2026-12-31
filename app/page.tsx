import HeroSection from "@/fashion4/sections/HeroSection";
import CustomerReviewsSection from "@/fashion4/sections/CustomerReviewsSection";
import WhyChooseUsSection from "@/fashion4/sections/WhyChooseUsSection";
import SizeChartSection from "@/fashion4/sections/SizeChartSection";
import OrderFormSection from "@/fashion4/sections/OrderFormSection";
import FooterSection from "@/fashion4/sections/FooterSection";
import WhyDifferentSection from "@/fashion4/sections/WhyDifferentSection";
import StickyMobileBar from "@/fashion4/sections/StickyMobileBar";
import { fetchLandingProducts } from "@/lib/fetchProducts";
import { fetchStorefrontSettings } from "@/lib/supabase/settings";
import { StorefrontSettingsProvider } from "@/components/StorefrontSettingsProvider";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, settings] = await Promise.all([
    fetchLandingProducts(),
    fetchStorefrontSettings(),
  ]);

  return (
    <StorefrontSettingsProvider value={settings}>
      <main className="min-h-screen bg-frost-50">
        <HeroSection products={products} />
        <WhyDifferentSection products={products} />
        <CustomerReviewsSection />
        <WhyChooseUsSection />
        <SizeChartSection products={products} />
        <OrderFormSection products={products} />
        <FooterSection />
        <StickyMobileBar products={products} />
      </main>
    </StorefrontSettingsProvider>
  );
}
