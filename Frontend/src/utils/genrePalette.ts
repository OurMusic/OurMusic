export interface TemaCardGenero {
    fundo: string;
    destaque: string;
}

const PALETA_CARDS_GENERO: TemaCardGenero[] = [
    { fundo: "#b55d24", destaque: "#d4793c" }, // Terracota / Sertanejo
    { fundo: "#2358c8", destaque: "#3e73e6" }, // Azul Cobalto / Funk
    { fundo: "#517a23", destaque: "#6a9933" }, // Verde Musgo / Samba & Pagode
    { fundo: "#426d7e", destaque: "#5a899b" }, // Azul Ardósia / Pop
    { fundo: "#754f96", destaque: "#916ab3" }, // Violeta / Indie & Descobertas
    { fundo: "#c0266e", destaque: "#de438b" }, // Magenta Editorial
    { fundo: "#58605d", destaque: "#737c79" }, // Grafite Quente / Hip Hop
    { fundo: "#c23f1d", destaque: "#df5a36" }, // Vermelhão / Forró & Axé
    { fundo: "#2f41a8", destaque: "#4a5dc7" }, // Índigo / MPB
    { fundo: "#b83925", destaque: "#d6533e" }, // Carmim / Rock
    { fundo: "#6d4c8c", destaque: "#8966aa" }, // Orquídea Escura / Eletrônica
    { fundo: "#126350", destaque: "#1e826b" }, // Esmeralda / Gospel
    { fundo: "#214b8f", destaque: "#3866b0" }, // Azul Noturno / Jazz & Blues
    { fundo: "#a82d57", destaque: "#c94773" }, // Framboesa / R&B
    { fundo: "#25523b", destaque: "#357052" }, // Floresta / Reggae & Tribal
    { fundo: "#8f581e", destaque: "#b07130" }, // Âmbar / Bossa Nova
];

const MAPA_POR_NOME: Array<{ termos: string[]; indice: number }> = [
    { termos: ["sertanejo"], indice: 0 },
    { termos: ["funk"], indice: 1 },
    { termos: ["samba", "pagode"], indice: 2 },
    { termos: ["pop rock", "pop"], indice: 3 },
    { termos: ["indie", "maid core"], indice: 4 },
    { termos: ["r&b"], indice: 13 },
    { termos: ["hip hop", "rap", "trap"], indice: 6 },
    { termos: ["forró", "forro", "axé", "axe"], indice: 7 },
    { termos: ["mpb"], indice: 8 },
    { termos: ["rock", "metal"], indice: 9 },
    { termos: ["eletrônica", "eletronica", "ambiente"], indice: 10 },
    { termos: ["gospel", "cristã", "crista"], indice: 11 },
    { termos: ["jazz", "blues"], indice: 12 },
    { termos: ["reggae", "tribal"], indice: 14 },
    { termos: ["bossa nova"], indice: 15 },
];

export function obterTemaGenero(nome: string, idOuIndice = 0): TemaCardGenero {
    const normalizado = nome.trim().toLowerCase();
    for (const regra of MAPA_POR_NOME) {
        if (regra.termos.some((termo) => normalizado.includes(termo))) {
            return PALETA_CARDS_GENERO[regra.indice];
        }
    }
    const idx = Math.abs(idOuIndice) % PALETA_CARDS_GENERO.length;
    return PALETA_CARDS_GENERO[idx];
}
