import { Shell } from "@/components/Shell";

export const instant = false;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
