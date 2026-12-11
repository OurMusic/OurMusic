import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../../components/appLayout/AppLayout";
import { useAuth } from "../../context/auth";
import { generoService, musicaService } from "../../services/ourMusicService";
import { ApiError, getApiErrorMessage } from "../../services/api";
import type { Genero, MusicaResumo } from "../../types/api";
import { GENEROS_DEMO, MUSICAS_DEMO } from "../../utils/demoCatalog";
import { obterCapaMusica } from "../../utils/formatters";
import { obterTemaGenero } from "../../utils/genrePalette";
import searchIcon from "../../assets/icons/search.svg";
import tagActive from "../../assets/icons/tag-active.svg";
import "./ExplorarGeneros.css";

function lerImagemLocalGenero(idGenero: number): string | null {
    try {
        return localStorage.getItem(`ourmusic_genero_img_${idGenero}`);
    } catch {
        return null;
    }
}

function ExplorarGeneros() {
    const { autenticado } = useAuth();

    const [generos, setGeneros] = useState<Genero[]>([]);
    const [musicas, setMusicas] = useState<MusicaResumo[]>([]);
    const [busca, setBusca] = useState("");
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    const carregar = useCallback(async () => {
        setCarregando(true);
        setErro("");
        try {
            const [listaGeneros, respostaMusicas] = await Promise.all([
                generoService.listar(),
                musicaService.listar({ pagina: 1, tamanhoPagina: 100 }),
            ]);
            setGeneros(listaGeneros);
            setMusicas(respostaMusicas.items);
        } catch (error) {
            if (!autenticado && error instanceof ApiError && error.status === 401) {
                setGeneros(GENEROS_DEMO);
                setMusicas(MUSICAS_DEMO);
            } else {
                setErro(getApiErrorMessage(error));
            }
        } finally {
            setCarregando(false);
        }
    }, [autenticado]);

    useEffect(() => {
        const timeout = window.setTimeout(() => void carregar(), 0);
        return () => window.clearTimeout(timeout);
    }, [carregar]);

    const { contagemPorGenero, capaPorGenero } = useMemo(() => {
        const contagem: Record<number, number> = {};
        const capas: Record<number, string> = {};

        musicas.forEach((musica) => {
            musica.generos.forEach((g) => {
                contagem[g.idGenero] = (contagem[g.idGenero] ?? 0) + 1;
                if (!capas[g.idGenero] && musica.imagemCapa && musica.imagemCapa.trim()) {
                    capas[g.idGenero] = musica.imagemCapa.trim();
                }
            });
        });

        return { contagemPorGenero: contagem, capaPorGenero: capas };
    }, [musicas]);

    const generosFiltrados = useMemo(() => {
        const termo = busca.trim().toLowerCase();
        if (!termo) return generos;
        return generos.filter((g) => g.nome.toLowerCase().includes(termo));
    }, [generos, busca]);

    return (
        <AppLayout
            itemAtivo="generos"
            buscaValor={busca}
            buscaPlaceholder="Buscar gêneros musicais..."
            onBuscaChange={setBusca}
            mainClassName="om-explorar-generos"
        >
            <section className="om-explorar-generos__cabecalho om-stagger-1">
                <div className="om-explorar-generos__titulos">
                    <h1 className="om-explorar-generos__titulo">Gêneros musicais</h1>
                    <p className="om-explorar-generos__subtitulo">
                        Navegue por todas as seções do acervo e descubra músicas por estilo.
                    </p>
                </div>

                {!carregando && generos.length > 0 ? (
                    <span className="om-explorar-generos__contador">
                        {generosFiltrados.length}{" "}
                        {generosFiltrados.length === 1 ? "gênero" : "gêneros"}
                    </span>
                ) : null}
            </section>

            <div className="om-explorar-generos__busca-mobile om-only-mobile om-stagger-2">
                <div className="om-explorar-generos__busca-campo">
                    <img src={searchIcon} alt="" />
                    <input
                        type="search"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        placeholder="Buscar gêneros musicais..."
                        aria-label="Buscar gêneros musicais"
                    />
                </div>
            </div>

            {erro ? (
                <p className="om-alert om-alert-error" role="alert">
                    {erro}
                </p>
            ) : null}

            {carregando ? (
                <section
                    className="om-explorar-generos__grade"
                    aria-label="Carregando gêneros musicais"
                >
                    {Array.from({ length: 8 }, (_, idx) => (
                        <div
                            key={idx}
                            className="om-explorar-generos__skeleton"
                            aria-hidden="true"
                        />
                    ))}
                </section>
            ) : generosFiltrados.length === 0 ? (
                <section className="om-explorar-generos__vazio om-stagger-2">
                    <span className="om-explorar-generos__vazio-icone">
                        <img src={tagActive} alt="" />
                    </span>
                    <h2 className="om-explorar-generos__vazio-titulo">
                        {busca.trim()
                            ? `Nenhum gênero encontrado para "${busca.trim()}"`
                            : "Nenhum gênero disponível no momento"}
                    </h2>
                    <p className="om-explorar-generos__vazio-desc">
                        {busca.trim()
                            ? "Tente buscar por outro termo ou limpe o filtro para ver todas as categorias."
                            : "Assim que novos gêneros forem adicionados à plataforma, eles aparecerão aqui."}
                    </p>
                    {busca.trim() ? (
                        <button
                            type="button"
                            className="om-explorar-generos__limpar-btn"
                            onClick={() => setBusca("")}
                        >
                            Limpar busca
                        </button>
                    ) : null}
                </section>
            ) : (
                <section
                    className="om-explorar-generos__grade"
                    aria-label="Categorias de gêneros musicais"
                >
                    {generosFiltrados.map((genero, idx) => {
                        const tema = obterTemaGenero(genero.nome, genero.idGenero + idx);
                        const capa =
                            lerImagemLocalGenero(genero.idGenero) ||
                            capaPorGenero[genero.idGenero] ||
                            obterCapaMusica(null, genero.idGenero + idx);
                        const qtdMusicas = contagemPorGenero[genero.idGenero] ?? 0;

                        return (
                            <Link
                                key={genero.idGenero}
                                to={`/generos/${genero.idGenero}`}
                                className="om-explorar-generos__card"
                                style={
                                    {
                                        "--card-genero-bg": tema.fundo,
                                        "--card-genero-destaque": tema.destaque,
                                        "--card-idx": idx,
                                    } as CSSProperties
                                }
                            >
                                <div className="om-explorar-generos__card-conteudo">
                                    <h2 className="om-explorar-generos__card-nome">
                                        {genero.nome}
                                    </h2>
                                    <span className="om-explorar-generos__card-qtd">
                                        {qtdMusicas}{" "}
                                        {qtdMusicas === 1 ? "música" : "músicas"}
                                    </span>
                                </div>

                                <div
                                    className="om-explorar-generos__card-arte"
                                    aria-hidden="true"
                                >
                                    <img src={capa} alt="" loading="lazy" />
                                </div>
                            </Link>
                        );
                    })}
                </section>
            )}
        </AppLayout>
    );
}

export default ExplorarGeneros;
