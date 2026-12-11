import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import AppLayout from "../../components/appLayout/AppLayout";
import CardMusica from "../../components/cardMusica/CardMusica";
import Botao from "../../components/botao/Botao";
import { useAuth } from "../../context/auth";
import { usePlayer } from "../../context/player";
import { generoService, musicaService } from "../../services/ourMusicService";
import { ApiError, getApiErrorMessage } from "../../services/api";
import type { Genero, MusicaResumo } from "../../types/api";
import { GENEROS_DEMO, MUSICAS_DEMO } from "../../utils/demoCatalog";
import {
    formatarDuracao,
    obterAnoLancamento,
    obterCapaMusica,
} from "../../utils/formatters";
import { obterTemaGenero } from "../../utils/genrePalette";
import arrowLeft from "../../assets/icons/arrow-left.svg";
import searchIcon from "../../assets/icons/search.svg";
import discActive from "../../assets/icons/disc-3-active.svg";
import plusIcon from "../../assets/icons/plus.svg";
import chevronRight from "../../assets/icons/chevron-right.svg";
import barPlay from "../../assets/icons/player/bar-play.svg";
import barPausar from "../../assets/icons/player/bar-pausar.svg";
import "./GeneroMusicas.css";

function lerMetadadoLocalGenero(chave: string): string | null {
    try {
        return localStorage.getItem(chave);
    } catch {
        return null;
    }
}

function GeneroMusicas() {
    const { id = "" } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { autenticado } = useAuth();
    const { musicaAtual, tocando, tocarMusica, alternarPlayPause, definirFila } =
        usePlayer();

    const idGeneroNum = Number(id);
    const idValido = Number.isInteger(idGeneroNum) && idGeneroNum > 0;

    const [genero, setGenero] = useState<Genero | null>(null);
    const [musicas, setMusicas] = useState<MusicaResumo[]>([]);
    const [total, setTotal] = useState(0);
    const [pagina, setPagina] = useState(1);
    const tamanhoPagina = 15;
    const [busca, setBusca] = useState("");
    const [carregandoGenero, setCarregandoGenero] = useState(true);
    const [carregandoMusicas, setCarregandoMusicas] = useState(true);
    const [erro, setErro] = useState("");

    useEffect(() => {
        setPagina(1);
        setBusca("");
    }, [id]);

    const carregarGenero = useCallback(async () => {
        if (!idValido) {
            setGenero(null);
            setErro("Gênero inválido.");
            setCarregandoGenero(false);
            return;
        }

        setCarregandoGenero(true);
        setErro("");
        try {
            const dadosGenero = await generoService.buscar(idGeneroNum);
            setGenero(dadosGenero);
        } catch (error) {
            if (!autenticado && error instanceof ApiError && error.status === 401) {
                const demo =
                    GENEROS_DEMO.find((g) => g.idGenero === idGeneroNum) ?? null;
                if (demo) {
                    setGenero(demo);
                } else {
                    setErro("Gênero não encontrado.");
                }
            } else {
                setGenero(null);
                setErro(getApiErrorMessage(error));
            }
        } finally {
            setCarregandoGenero(false);
        }
    }, [idGeneroNum, idValido, autenticado]);

    const carregarMusicas = useCallback(async () => {
        if (!idValido) {
            setMusicas([]);
            setTotal(0);
            setCarregandoMusicas(false);
            return;
        }

        setCarregandoMusicas(true);
        try {
            const resposta = await musicaService.listar({
                pagina,
                tamanhoPagina,
                busca,
                idGenero: idGeneroNum,
            });
            setMusicas(resposta.items);
            setTotal(resposta.total);
            if (resposta.items.length > 0) {
                definirFila(resposta.items);
            }
        } catch (error) {
            if (!autenticado && error instanceof ApiError && error.status === 401) {
                const termo = busca.trim().toLowerCase();
                const filtradas = MUSICAS_DEMO.filter((m) => {
                    const pertenceAoGenero = m.generos.some(
                        (g) => g.idGenero === idGeneroNum,
                    );
                    const bateBusca =
                        !termo ||
                        m.titulo.toLowerCase().includes(termo) ||
                        m.artista.toLowerCase().includes(termo);
                    return pertenceAoGenero && bateBusca;
                });
                setMusicas(filtradas);
                setTotal(filtradas.length);
                if (filtradas.length > 0) {
                    definirFila(filtradas);
                }
            } else {
                setErro((atual) => atual || getApiErrorMessage(error));
            }
        } finally {
            setCarregandoMusicas(false);
        }
    }, [idGeneroNum, idValido, pagina, tamanhoPagina, busca, definirFila, autenticado]);

    useEffect(() => {
        const timeout = window.setTimeout(() => void carregarGenero(), 0);
        return () => window.clearTimeout(timeout);
    }, [carregarGenero]);

    useEffect(() => {
        const timeout = window.setTimeout(() => void carregarMusicas(), 150);
        return () => window.clearTimeout(timeout);
    }, [carregarMusicas]);

    function acionarReproducaoFaixa(musica: MusicaResumo) {
        if (!autenticado) {
            navigate("/login", { state: { from: location.pathname } });
            return;
        }
        alternarPlayPause(musica, musicas);
    }

    function acionarReproducaoGenero() {
        if (musicas.length === 0) return;
        if (!autenticado) {
            navigate("/login", { state: { from: location.pathname } });
            return;
        }
        const faixaDoGeneroAtiva = musicas.some(
            (m) => m.idMusica === musicaAtual?.idMusica,
        );
        if (faixaDoGeneroAtiva) {
            alternarPlayPause();
        } else {
            tocarMusica(musicas[0], musicas);
        }
    }

    const carregando = carregandoGenero || (carregandoMusicas && musicas.length === 0);
    const nomeGenero = genero?.nome || "Gênero musical";
    const tema = obterTemaGenero(nomeGenero, idGeneroNum || 0);
    const descricaoLocal = idValido
        ? lerMetadadoLocalGenero(`ourmusic_genero_desc_${idGeneroNum}`)
        : null;
    const capaHero =
        (idValido
            ? lerMetadadoLocalGenero(`ourmusic_genero_img_${idGeneroNum}`)
            : null) ||
        musicas[0]?.imagemCapa ||
        obterCapaMusica(null, idGeneroNum || 0);

    const tocandoEsteGenero =
        tocando && musicas.some((m) => m.idMusica === musicaAtual?.idMusica);

    const totalPaginas = Math.max(1, Math.ceil(total / tamanhoPagina));
    const inicioItem = total === 0 ? 0 : (pagina - 1) * tamanhoPagina + 1;
    const fimItem = Math.min(total, pagina * tamanhoPagina);

    return (
        <AppLayout
            itemAtivo="generos"
            caminhoAtual={genero?.nome || "Gêneros"}
            buscaValor={busca}
            buscaPlaceholder={
                genero
                    ? `Buscar músicas em ${genero.nome}...`
                    : "Buscar músicas neste gênero..."
            }
            onBuscaChange={(valor) => {
                setBusca(valor);
                setPagina(1);
            }}
            mainClassName="om-genero-musicas"
        >
            <Link
                to="/generos"
                className="om-genero-musicas__voltar om-stagger-1"
            >
                <img src={arrowLeft} alt="" />
                <span>Voltar para gêneros</span>
            </Link>

            {erro && !genero ? (
                <section className="om-genero-musicas__vazio om-stagger-2">
                    <p className="om-alert om-alert-error" role="alert">
                        {erro}
                    </p>
                    <Botao
                        variante="secundario"
                        texto="Explorar todos os gêneros"
                        onClick={() => navigate("/generos")}
                    />
                </section>
            ) : (
                <>
                    <section
                        className="om-genero-musicas__banner om-stagger-1"
                        style={
                            {
                                "--genero-cor": tema.fundo,
                                "--genero-cor-clara": tema.destaque,
                            } as CSSProperties
                        }
                    >
                        <div className="om-genero-musicas__banner-capa">
                            <img src={capaHero} alt={`Capa representativa de ${nomeGenero}`} />
                        </div>

                        <div className="om-genero-musicas__banner-info">
                            <span className="om-genero-musicas__selo">GÊNERO MUSICAL</span>
                            <h1 className="om-genero-musicas__titulo">
                                {carregandoGenero && !genero ? "Carregando..." : nomeGenero}
                            </h1>
                            <p className="om-genero-musicas__descricao">
                                {descricaoLocal ||
                                    `Explore as faixas vinculadas a ${nomeGenero} no catálogo OurMusic.`}
                            </p>

                            <div className="om-genero-musicas__banner-rodape">
                                {musicas.length > 0 ? (
                                    <button
                                        type="button"
                                        className="om-genero-musicas__play-tudo"
                                        onClick={acionarReproducaoGenero}
                                    >
                                        <img
                                            src={tocandoEsteGenero ? barPausar : barPlay}
                                            alt=""
                                        />
                                        <span>
                                            {tocandoEsteGenero
                                                ? "Pausar reprodução"
                                                : "Reproduzir gênero"}
                                        </span>
                                    </button>
                                ) : null}

                                {!carregandoMusicas ? (
                                    <span className="om-genero-musicas__qtd">
                                        {total}{" "}
                                        {total === 1
                                            ? "música vinculada"
                                            : "músicas vinculadas"}
                                    </span>
                                ) : null}
                            </div>
                        </div>
                    </section>

                    <div className="om-genero-musicas__busca-mobile om-only-mobile om-stagger-2">
                        <div className="om-genero-musicas__busca-campo">
                            <img src={searchIcon} alt="" />
                            <input
                                type="search"
                                value={busca}
                                onChange={(e) => {
                                    setBusca(e.target.value);
                                    setPagina(1);
                                }}
                                placeholder={`Buscar músicas em ${nomeGenero}...`}
                                aria-label={`Buscar músicas em ${nomeGenero}`}
                            />
                        </div>
                    </div>

                    {erro ? (
                        <p className="om-alert om-alert-error" role="alert">
                            {erro}
                        </p>
                    ) : null}

                    <section className="om-genero-musicas__secao om-stagger-2">
                        <div className="om-genero-musicas__secao-topo">
                            <h2 className="om-genero-musicas__secao-titulo">
                                Músicas de {nomeGenero}
                            </h2>
                        </div>

                        {carregando ? (
                            <div
                                className="om-genero-musicas__grade"
                                aria-label="Carregando músicas do gênero"
                            >
                                {Array.from({ length: 5 }, (_, idx) => (
                                    <div
                                        key={idx}
                                        className="om-genero-musicas__skeleton"
                                        aria-hidden="true"
                                    />
                                ))}
                            </div>
                        ) : musicas.length === 0 ? (
                            <div className="om-genero-musicas__vazio">
                                <span className="om-genero-musicas__vazio-icone">
                                    <img src={discActive} alt="" />
                                </span>
                                <h3 className="om-genero-musicas__vazio-titulo">
                                    {busca.trim()
                                        ? `Nenhuma música encontrada para "${busca.trim()}"`
                                        : `Ainda não há músicas cadastradas em ${nomeGenero}`}
                                </h3>
                                <p className="om-genero-musicas__vazio-desc">
                                    {busca.trim()
                                        ? "Tente pesquisar por outro título neste gênero ou limpe o filtro atual."
                                        : "Você pode explorar outras categorias musicais ou cadastrar a primeira faixa deste gênero."}
                                </p>

                                <div className="om-genero-musicas__vazio-acoes">
                                    {busca.trim() ? (
                                        <Botao
                                            variante="secundario"
                                            texto="Limpar busca"
                                            onClick={() => setBusca("")}
                                        />
                                    ) : (
                                        <>
                                            <Botao
                                                variante="secundario"
                                                texto="Ver outros gêneros"
                                                onClick={() => navigate("/generos")}
                                            />
                                            <Botao
                                                variante="primario"
                                                icone={plusIcon}
                                                texto="Cadastrar música"
                                                onClick={() => navigate("/musicas/nova")}
                                            />
                                        </>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="om-genero-musicas__grade">
                                    {musicas.map((musica, idx) => {
                                        const ano = obterAnoLancamento(musica.dataLancamento);
                                        const duracaoFmt = formatarDuracao(musica.duracao);
                                        const metadados = `${nomeGenero}  ·  ${ano}  ·  ${duracaoFmt}`;
                                        const estaTocando =
                                            tocando &&
                                            musicaAtual?.idMusica === musica.idMusica;

                                        return (
                                            <CardMusica
                                                key={musica.idMusica}
                                                id={musica.idMusica}
                                                titulo={musica.titulo}
                                                artista={musica.artista}
                                                metadados={metadados}
                                                imagem={musica.imagemCapa}
                                                indice={idx}
                                                tocando={estaTocando}
                                                onPlayClick={() =>
                                                    acionarReproducaoFaixa(musica)
                                                }
                                            />
                                        );
                                    })}
                                </div>

                                {totalPaginas > 1 ? (
                                    <div className="om-genero-musicas__paginacao">
                                        <span className="om-genero-musicas__paginacao-texto">
                                            Mostrando {inicioItem}–{fimItem} de {total}
                                        </span>

                                        <div className="om-genero-musicas__paginas">
                                            <button
                                                type="button"
                                                className="om-genero-musicas__pag-btn"
                                                onClick={() =>
                                                    setPagina((p) => Math.max(1, p - 1))
                                                }
                                                disabled={pagina <= 1}
                                            >
                                                Anterior
                                            </button>

                                            {Array.from(
                                                { length: Math.min(totalPaginas, 5) },
                                                (_, i) => i + 1,
                                            ).map((num) => (
                                                <button
                                                    key={num}
                                                    type="button"
                                                    className={`om-genero-musicas__pag-num ${pagina === num ? "om-genero-musicas__pag-num--ativa" : ""}`}
                                                    onClick={() => setPagina(num)}
                                                >
                                                    {num}
                                                </button>
                                            ))}

                                            <button
                                                type="button"
                                                className="om-genero-musicas__pag-btn"
                                                onClick={() =>
                                                    setPagina((p) =>
                                                        Math.min(totalPaginas, p + 1),
                                                    )
                                                }
                                                disabled={pagina >= totalPaginas}
                                            >
                                                <img src={chevronRight} alt="" />
                                                <span>Próxima</span>
                                            </button>
                                        </div>
                                    </div>
                                ) : null}
                            </>
                        )}
                    </section>
                </>
            )}
        </AppLayout>
    );
}

export default GeneroMusicas;
