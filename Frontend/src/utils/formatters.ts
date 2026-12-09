import type { SyntheticEvent } from "react";
import capaMusicaPadrao from "../assets/capa-musica-padrao.png";
import capaGeneroPadrao from "../assets/capa-genero-padrao.jpg";
import avatarUsuarioPadrao from "../assets/avatar-usuario-padrao.png";

export const IMAGEM_PADRAO_MUSICA = capaMusicaPadrao;
export const IMAGEM_PADRAO_GENERO = capaGeneroPadrao;
export const IMAGEM_PADRAO_USUARIO = avatarUsuarioPadrao;

export function ehUrlImagemExternaOuBanco(valor?: string | null): boolean {
    if (!valor) return false;
    const limpa = valor.trim();
    if (!limpa) return false;
    return /^https?:\/\/.+/i.test(limpa) || /^blob:.+/i.test(limpa);
}

export function obterCapaMusica(imagemCapa?: string | null, _indiceOuId = 0): string {
    void _indiceOuId;
    if (ehUrlImagemExternaOuBanco(imagemCapa)) {
        return imagemCapa!.trim();
    }
    return IMAGEM_PADRAO_MUSICA;
}

export function obterCapaGenero(imagemCapa?: string | null): string {
    if (ehUrlImagemExternaOuBanco(imagemCapa)) {
        return imagemCapa!.trim();
    }
    return IMAGEM_PADRAO_GENERO;
}

export function obterFotoUsuario(imagemPerfil?: string | null): string {
    if (ehUrlImagemExternaOuBanco(imagemPerfil)) {
        return imagemPerfil!.trim();
    }
    return IMAGEM_PADRAO_USUARIO;
}

export function aplicarFallbackImagem(imagemPadrao: string) {
    return (event: SyntheticEvent<HTMLImageElement>) => {
        const img = event.currentTarget;
        if (img.getAttribute("src") === imagemPadrao || img.dataset.ultimoSrcComErro === img.src) {
            return;
        }
        img.dataset.ultimoSrcComErro = img.src;
        img.src = imagemPadrao;
    };
}

export function formatarLetraMusica(letra?: string | null): string {
    if (!letra) return "";
    let texto = letra.trim();
    const prefixo = /^letra:\s*"([\s\S]*)"$/i.exec(texto);
    if (prefixo) {
        texto = prefixo[1].trim();
    }
    return texto;
}

export function formatarDuracao(segundos: number, comZeroInicial = true): string {
    if (!Number.isFinite(segundos) || segundos <= 0) return comZeroInicial ? "00:00" : "0:00";
    const mins = Math.floor(segundos / 60);
    const secs = Math.floor(segundos % 60);
    const minStr = comZeroInicial ? String(mins).padStart(2, "0") : String(mins);
    const secStr = String(secs).padStart(2, "0");
    return `${minStr}:${secStr}`;
}

export function formatarDataBr(valor?: string | null): string {
    if (!valor) return "—";
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor);
    if (match) {
        return `${match[3]}/${match[2]}/${match[1]}`;
    }
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return valor;
    return new Intl.DateTimeFormat("pt-BR").format(data);
}

export function obterAnoLancamento(valor?: string | null): string {
    if (!valor) return "2025";
    const match = /^(\d{4})/.exec(valor);
    if (match) return match[1];
    const data = new Date(valor);
    return Number.isNaN(data.getTime()) ? "2025" : String(data.getFullYear());
}

export function obterIniciais(nome?: string | null): string {
    if (!nome || !nome.trim()) return "OM";
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) {
        return partes[0].slice(0, 2).toUpperCase();
    }
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export function obterPrimeiroNome(nome?: string | null): string {
    if (!nome || !nome.trim()) return "Ouvinte";
    return nome.trim().split(/\s+/)[0];
}
