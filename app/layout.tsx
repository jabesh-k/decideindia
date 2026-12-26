import "./style.css";
import "./india.css";
import "leaflet/dist/leaflet.css";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
export const metadata = {
  title: "Decide India · People's Part",
  description:
    "Explore community projects, propose ideas and vote on your city’s participatory budget.",
  icons: { icon: "/icon.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <AppRouterCacheProvider>{children}</AppRouterCacheProvider>
      </body>
    </html>
  );
}
