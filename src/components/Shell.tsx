import { Cabecalho } from "@/components/Cabecalho";
import { Menu } from "@/components/Menu";
import { MenuMobileProvider } from "@/components/MenuMobile";
import { RegistrarAcesso } from "@/components/RegistrarAcesso";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <MenuMobileProvider>
      <div className="flex min-h-screen flex-col">
        <RegistrarAcesso />
        <Cabecalho />
        <div className="flex flex-1 flex-col md:flex-row">
          <Menu />
          <div className="flex-1 pb-20 md:pb-0">{children}</div>
        </div>
      </div>
    </MenuMobileProvider>
  );
}
