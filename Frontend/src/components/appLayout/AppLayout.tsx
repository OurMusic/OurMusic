import type { ReactNode } from "react";
import Sidebar, { type ItemMenuAtivo } from "../sidebar/Sidebar";
import Header from "../header/Header";

interface AppLayoutProps {
    children: ReactNode;
    itemAtivo?: ItemMenuAtivo;
    caminhoAtual?: string;
    buscaValor?: string;
    buscaPlaceholder?: string;
    onBuscaChange?: (valor: string) => void;
    mainClassName?: string;
}

function AppLayout({
    children,
    itemAtivo = "catalogo",
    caminhoAtual,
    buscaValor,
    buscaPlaceholder,
    onBuscaChange,
    mainClassName = "",
}: AppLayoutProps) {
    return (
        <div className="om-app-shell om-fade-in-page">
            <Sidebar itemAtivo={itemAtivo} />

            <div className="om-main-area">
                <Header
                    caminhoAtual={caminhoAtual}
                    buscaValor={buscaValor}
                    buscaPlaceholder={buscaPlaceholder}
                    onBuscaChange={onBuscaChange}
                />

                <main className={`om-page-content ${mainClassName}`.trim()}>
                    {children}
                </main>
            </div>
        </div>
    );
}

export default AppLayout;
