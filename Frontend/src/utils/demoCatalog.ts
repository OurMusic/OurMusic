import type { Genero, Musica } from "../types/api";
import { CAPAS_PADRAO } from "./formatters";

export const GENEROS_DEMO: Genero[] = [
    { idGenero: 1, nome: "Maid Core" },
    { idGenero: 2, nome: "Tribal" },
    { idGenero: 3, nome: "Sertanejo" },
    { idGenero: 4, nome: "Eletrônica" },
    { idGenero: 5, nome: "Indie" },
    { idGenero: 6, nome: "MPB" },
    { idGenero: 7, nome: "Ambiente" },
];

export const MUSICAS_DEMO: Musica[] = [
    {
        idMusica: 1,
        titulo: "Deixa o mar levar",
        artista: "Ana Costa",
        dataLancamento: "2025-03-14",
        duracao: 228,
        imagemCapa: CAPAS_PADRAO[0],
        urlMusica: null,
        idUsuario: 1,
        generos: [
            { idGenero: 1, nome: "Maid Core" },
            { idGenero: 4, nome: "Eletrônica" },
        ],
        letra:
            "Luzes da avenida refletem no asfalto molhado\nO pulso acelera enquanto a cidade adormece\nEntre ecos e frequências encontramos nosso lugar...",
        comentario:
            "Faixa com sintetizadores analógicos e atmosfera noturna cadastrada no acervo OurMusic.",
    },
    {
        idMusica: 2,
        titulo: "Sol de domingo",
        artista: "Caio Sol",
        dataLancamento: "2024-11-02",
        duracao: 252,
        imagemCapa: CAPAS_PADRAO[1],
        urlMusica: null,
        idUsuario: 2,
        generos: [{ idGenero: 2, nome: "Tribal" }],
        letra:
            "Luz dourada atravessa a tarde inteira\nTambores marcam o compasso da estação\nCada batida ecoa no horizonte aberto.",
        comentario: "Percussão orgânica e ambiência solar.",
    },
    {
        idMusica: 3,
        titulo: "Tudo em seu lugar",
        artista: "Marina Reis",
        dataLancamento: "2024-08-19",
        duracao: 176,
        imagemCapa: CAPAS_PADRAO[2],
        urlMusica: null,
        idUsuario: 2,
        generos: [{ idGenero: 3, nome: "Sertanejo" }],
        letra:
            "Da janela vejo a estrada seguir sem pressa\nO violão acompanha o vento da manhã\nE o tempo coloca tudo em seu lugar.",
        comentario: "Arranjo acústico intimista com voz e violão.",
    },
    {
        idMusica: 4,
        titulo: "Antes do amanhecer",
        artista: "Bento & Lua",
        dataLancamento: "2025-01-05",
        duracao: 312,
        imagemCapa: CAPAS_PADRAO[3],
        urlMusica: null,
        idUsuario: 1,
        generos: [{ idGenero: 6, nome: "MPB" }],
        letra:
            "Sobre as serras o primeiro raio anuncia o dia\nAcordes suaves preenchem o silêncio da madrugada\nAntes do amanhecer tudo ganha cor.",
        comentario: "Canção contemplativa com piano elétrico e cordas.",
    },
    {
        idMusica: 5,
        titulo: "Perto de você",
        artista: "Nina Melo",
        dataLancamento: "2024-05-11",
        duracao: 234,
        imagemCapa: CAPAS_PADRAO[4],
        urlMusica: null,
        idUsuario: 1,
        generos: [{ idGenero: 6, nome: "MPB" }],
        letra:
            "Entre flores e melodias o tempo desacelera\nCada acorde guarda uma lembrança viva\nPara ficar sempre perto de você.",
        comentario: "Harmonia leve com texturas orgânicas.",
    },
];
