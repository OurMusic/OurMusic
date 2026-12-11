import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Sidebar from "../../components/sidebar/Sidebar";
import Header from "../../components/header/Header";
import CardMusica from "../../components/cardMusica/CardMusica";
import SecaoCarrossel from "../../components/secaoCarrossel/SecaoCarrossel";
import Botao from "../../components/botao/Botao";
import { useAuth } from "../../context/auth";
import { usePlayer } from "../../context/player";
import { musicaService } from "../../services/ourMusicService";
import { getApiErrorMessage } from "../../services/api";
import type { Genero, MusicaResumo } from "../../types/api";
import {
    CAPAS_PADRAO,
    formatarDuracao,
    obterAnoLancamento,
    obterCapaMusica,
    obterPrimeiroNome,
} from "../../utils/formatters";
import arrowUpRightDark from "../../assets/icons/arrow-up-right-dark.svg";
import arrowUpRightGreen from "../../assets/icons/arrow-up-right-green.svg";
import searchIcon from "../../assets/icons/search.svg";
import discActive from "../../assets/icons/disc-3-active.svg";
import barPlay from "../../assets/icons/player/bar-play.svg";
import barPausar from "../../assets/icons/player/bar-pausar.svg";
import "./Catalogo.css";

const DESTAQUES_EDITORIAIS = [
    {
        seloMobile: "NO RADAR / OURMUSIC",
        titulo: "Deixe o som te levar.",
        descricao:
            "Navegue pelas prateleiras personalizadas, retome o que estava ouvindo e descubra os destaques do acervo.",
        artistaMobile: "Lia Luz · Entre marés",
        capa: CAPAS_PADRAO[0],
    },
    {
        seloMobile: "EM ALTA / SELEÇÃO",
        titulo: "Novas frequências no ar.",
        descricao:
            "Ouça lançamentos recentes, explore tendências nacionais e globais ou mergulhe nos gêneros musicais.",
        artistaMobile: "Caio Sol · Sol de domingo",
        capa: CAPAS_PADRAO[1],
    },
    {
        seloMobile: "CURADORIA DA SEMANA",
        titulo: "Cada faixa, uma história.",
        descricao:
            "Reproduza com um clique direto nos cards ou abra os detalhes completos com ficha técnica, letra e comentários.",
        artistaMobile: "Marina Reis · Tudo em seu lugar",
        capa: CAPAS_PADRAO[2],
    },
];

const TERMOS_GENEROS_BRASIL = [
    "sertanejo",
    "mpb",
    "pagode",
    "samba",
    "forró",
    "forro",
    "bossa nova",
    "axé",
    "axe",
    "funk",
    "rock nacional",
    "rap nacional",
    "trap",
];

const TERMOS_GENEROS_GLOBAIS = [
    "pop",
    "rock",
    "hip hop",
    "r&b",
    "eletrônica",
    "eletronica",
    "indie",
    "metal",
    "jazz",
    "blues",
    "reggae",
    "maid core",
    "tribal",
];

function timestampLancamento(dataIso?: string | null): number {
    if (!dataIso) return 0;
    const ts = new Date(dataIso).getTime();
    return Number.isFinite(ts) ? ts : 0;
}

function pertenceAosTermos(musica: MusicaResumo, termos: string[]): boolean {
    return musica.generos.some((g) => {
        const nome = g.nome.trim().toLowerCase();
        return termos.some((t) => nome.includes(t));
    });
}

function pontuarDestaque(musica: MusicaResumo): number {
    const temAudio = musica.urlMusica && musica.urlMusica.trim() ? 30 : 0;
    const diversidadeGeneros = Math.min(musica.generos.length, 3) * 8;
    const ano = Number(obterAnoLancamento(musica.dataLancamento)) || 2000;
    const bonusRecencia = Math.max(0, Math.min(15, Math.round((ano - 1970) / 4)));
    return temAudio + diversidadeGeneros + bonusRecencia;
}

function selecionarDiversidadePorGenero(
    acervo: MusicaResumo[],
    limite = 12,
): MusicaResumo[] {
    const porGenero = new Map<number, MusicaResumo[]>();
    acervo.forEach((musica) => {
        const idGen = musica.generos[0]?.idGenero ?? 0;
        const grupo = porGenero.get(idGen) ?? [];
        grupo.push(musica);
        porGenero.set(idGen, grupo);
    });

    const escolhidas: MusicaResumo[] = [];
    const usados = new Set<number>();
    let adicionouNaRodada = true;
    let rodada = 0;

    while (escolhidas.length < limite && adicionouNaRodada) {
        adicionouNaRodada = false;
        for (const lista of porGenero.values()) {
            if (rodada < lista.length) {
                const candidata = lista[rodada];
                if (!usados.has(candidata.idMusica)) {
                    usados.add(candidata.idMusica);
                    escolhidas.push(candidata);
                    adicionouNaRodada = true;
                    if (escolhidas.length >= limite) break;
                }
            }
        }
        rodada++;
    }

    return escolhidas;
}

function Catalogo() {
    const navigate = useNavigate();
    const { usuario, autenticado } = useAuth();
    const {
        musicaAtual,
        tocando,
        historicoReproducao,
        alternarPlayPause,
        definirFila,
    } = usePlayer();

    const [acervo, setAcervo] = useState<MusicaResumo[]>([]);
    const [totalGeral, setTotalGeral] = useState(0);
    const [carregandoAcervo, setCarregandoAcervo] = useState(true);
    const [erro, setErro] = useState("");

    const [busca, setBusca] = useState("");
    const [resultadosBusca, setResultadosBusca] = useState<MusicaResumo[]>([]);
    const [carregandoBusca, setCarregandoBusca] = useState(false);

    const [indiceDestaque, setIndiceDestaque] = useState(0);
    const [destaqueFadeOut, setDestaqueFadeOut] = useState(false);

    const buscaLimpa = busca.trim();
    const emModoBusca = buscaLimpa.length > 0;

    const carregarAcervo = useCallback(async () => {
        setCarregandoAcervo(true);
        setErro("");
        try {
            const resposta = await musicaService.listar({
                pagina: 1,
                tamanhoPagina: 100,
            });
            setAcervo(resposta.items);
            setTotalGeral(resposta.total);
            if (resposta.items.length > 0) {
                definirFila(resposta.items);
            }
        } catch (error) {
            setErro(getApiErrorMessage(error));
        } finally {
            setCarregandoAcervo(false);
        }
    }, [definirFila]);

    useEffect(() => {
        const timeout = window.setTimeout(() => void carregarAcervo(), 0);
        return () => window.clearTimeout(timeout);
    }, [carregarAcervo]);

    useEffect(() => {
        if (!buscaLimpa) return;

        let cancelado = false;
        const inicio = window.setTimeout(() => {
            if (!cancelado) setCarregandoBusca(true);
        }, 0);

        const timeout = window.setTimeout(async () => {
            try {
                const resposta = await musicaService.listar({
                    pagina: 1,
                    tamanhoPagina: 50,
                    busca: buscaLimpa,
                });
                if (!cancelado) {
                    setResultadosBusca(resposta.items);
                }
            } catch {
                if (!cancelado) {
                    const termo = buscaLimpa.toLowerCase();
                    setResultadosBusca(
                        acervo.filter(
                            (m) =>
                                m.titulo.toLowerCase().includes(termo) ||
                                m.artista.toLowerCase().includes(termo),
                        ),
                    );
                }
            } finally {
                if (!cancelado) {
                    setCarregandoBusca(false);
                }
            }
        }, 220);

        return () => {
            cancelado = true;
            window.clearTimeout(inicio);
            window.clearTimeout(timeout);
        };
    }, [buscaLimpa, acervo]);

    useEffect(() => {
        if (emModoBusca) return;
        const totalSlides = Math.max(DESTAQUES_EDITORIAIS.length, acervo.length);
        let timeoutTroca: number | undefined;

        const intervalo = window.setInterval(() => {
            setDestaqueFadeOut(true);
            timeoutTroca = window.setTimeout(() => {
                setIndiceDestaque((atual) => (atual + 1) % totalSlides);
                setDestaqueFadeOut(false);
            }, 900);
        }, 6500);

        return () => {
            window.clearInterval(intervalo);
            if (timeoutTroca) window.clearTimeout(timeoutTroca);
        };
    }, [acervo.length, emModoBusca]);

    const prateleiras = useMemo(() => {
        const mapaPorId = new Map<number, MusicaResumo>();
        acervo.forEach((m) => mapaPorId.set(m.idMusica, m));

        // 1. Continuar ouvindo: histórico real persistido no PlayerProvider (atualizado com dados frescos do acervo)
        const continuarOuvindo = historicoReproducao.map(
            (item) => mapaPorId.get(item.idMusica) ?? item,
        );

        // 2. Recém-lançadas: ordenação decrescente por dataLancamento e desempate por idMusica
        const recemLancadas = [...acervo]
            .sort((a, b) => {
                const diffData =
                    timestampLancamento(b.dataLancamento) -
                    timestampLancamento(a.dataLancamento);
                return diffData !== 0 ? diffData : b.idMusica - a.idMusica;
            })
            .slice(0, 12);

        // 3. Em alta no seu país: curadoria de gêneros nacionais pontuada por disponibilidade de mídia e versatilidade
        const candidatasPais = acervo
            .filter((m) => pertenceAosTermos(m, TERMOS_GENEROS_BRASIL))
            .sort((a, b) => pontuarDestaque(b) - pontuarDestaque(a) || a.idMusica - b.idMusica);

        const emAltaPais =
            candidatasPais.length >= 4
                ? candidatasPais.slice(0, 12)
                : [...acervo]
                      .sort((a, b) => pontuarDestaque(b) - pontuarDestaque(a))
                      .slice(0, 12);

        const idsTopoPais = new Set(emAltaPais.slice(0, 6).map((m) => m.idMusica));

        // 4. Em alta globalmente: destaques internacionais e faixas de amplo alcance evitando repetição imediata
        const candidatasGlobal = acervo
            .filter(
                (m) =>
                    pertenceAosTermos(m, TERMOS_GENEROS_GLOBAIS) &&
                    !idsTopoPais.has(m.idMusica),
            )
            .sort((a, b) => pontuarDestaque(b) - pontuarDestaque(a) || b.duracao - a.duracao);

        const emAltaGlobal =
            candidatasGlobal.length >= 4
                ? candidatasGlobal.slice(0, 12)
                : [
                      ...candidatasGlobal,
                      ...acervo.filter(
                          (m) =>
                              !candidatasGlobal.some((c) => c.idMusica === m.idMusica) &&
                              !idsTopoPais.has(m.idMusica),
                      ),
                  ].slice(0, 12);

        // 5. Prateleira personalizada: gênero mais frequente no histórico do usuário OU "Descobertas para você"
        const freqGeneroHistorico = new Map<number, { genero: Genero; peso: number }>();
        continuarOuvindo.forEach((m, idx) => {
            const pesoPosicao = Math.max(1, 6 - idx);
            m.generos.forEach((g) => {
                const atual = freqGeneroHistorico.get(g.idGenero);
                freqGeneroHistorico.set(g.idGenero, {
                    genero: g,
                    peso: (atual?.peso ?? 0) + pesoPosicao,
                });
            });
        });

        let generoFavorito: Genero | null = null;
        let maiorPeso = 0;
        for (const entrada of freqGeneroHistorico.values()) {
            const qtdNoAcervo = acervo.filter((m) =>
                m.generos.some((g) => g.idGenero === entrada.genero.idGenero),
            ).length;
            if (qtdNoAcervo >= 2 && entrada.peso > maiorPeso) {
                maiorPeso = entrada.peso;
                generoFavorito = entrada.genero;
            }
        }

        const recomendadasPorHistorico = generoFavorito
            ? acervo
                  .filter((m) =>
                      m.generos.some((g) => g.idGenero === generoFavorito!.idGenero),
                  )
                  .slice(0, 12)
            : [];

        const descobertasVariadas = selecionarDiversidadePorGenero(acervo, 12);

        // 6. Prateleira dinâmica de gênero com maior acervo na plataforma (distinto do favorito)
        const contagemAcervoPorGenero = new Map<
            number,
            { genero: Genero; musicas: MusicaResumo[] }
        >();
        acervo.forEach((m) => {
            m.generos.forEach((g) => {
                if (generoFavorito && g.idGenero === generoFavorito.idGenero) return;
                const grupo = contagemAcervoPorGenero.get(g.idGenero) ?? {
                    genero: g,
                    musicas: [],
                };
                grupo.musicas.push(m);
                contagemAcervoPorGenero.set(g.idGenero, grupo);
            });
        });

        const generoDestaqueAcervo =
            Array.from(contagemAcervoPorGenero.values())
                .filter((g) => g.musicas.length >= 3)
                .sort((a, b) => b.musicas.length - a.musicas.length)[0] ?? null;

        return {
            continuarOuvindo,
            recemLancadas,
            emAltaPais,
            emAltaGlobal,
            generoFavorito,
            recomendadasPorHistorico,
            descobertasVariadas,
            generoDestaqueAcervo,
        };
    }, [acervo, historicoReproducao]);

    function acionarPlayMusica(musica: MusicaResumo, filaContexto: MusicaResumo[]) {
        alternarPlayPause(musica, filaContexto);
    }

    const slideEditorial =
        DESTAQUES_EDITORIAIS[indiceDestaque % DESTAQUES_EDITORIAIS.length];
    const musicaDestaque =
        acervo.length > 0 ? acervo[indiceDestaque % acervo.length] : null;
    const capaBanner = musicaDestaque
        ? obterCapaMusica(musicaDestaque.imagemCapa, indiceDestaque)
        : slideEditorial.capa;
    const numeroEdicao = String((indiceDestaque % 3) + 1).padStart(2, "0");
    const destaqueTocando = Boolean(
        tocando &&
            musicaDestaque &&
            musicaAtual?.idMusica === musicaDestaque.idMusica,
    );

    const primeiroNome = obterPrimeiroNome(usuario?.nome).toUpperCase();

    return (
        <div
            className="om-app-shell om-fade-in-page"
            data-node-id="2:6421"
            data-name="Catálogo de músicas"
        >
            <Sidebar modo="descoberta" itemAtivo="catalogo" />

            <div className="om-main-area">
                <Header
                    buscaValor={busca}
                    buscaPlaceholder="Buscar músicas ou artistas..."
                    onBuscaChange={setBusca}
                />

                <main className="om-page-content om-catalogo">
                    <section
                        className="om-catalogo__apresentacao om-stagger-1"
                        data-node-id="2:6458"
                    >
                        <div className="om-catalogo__saudacao" data-node-id="2:6459">
                            {autenticado ? (
                                <p
                                    className="om-catalogo__boas-vindas"
                                    data-node-id="2:6460"
                                >
                                    BOM TE VER POR AQUI, {primeiroNome}
                                </p>
                            ) : null}
                            <h1 className="om-catalogo__titulo" data-node-id="2:6461">
                                Seu próximo som favorito.
                            </h1>
                        </div>

                        {!autenticado ? (
                            <p
                                className="om-catalogo__tamanho"
                                data-node-id="114:937"
                            >
                                {totalGeral || acervo.length} músicas para descobrir
                            </p>
                        ) : (
                            <Link
                                to="/generos"
                                className="om-catalogo__atalho-generos om-only-desktop"
                            >
                                Explorar por gêneros →
                            </Link>
                        )}
                    </section>

                    <div className="om-catalogo__busca-wrapper om-only-mobile om-stagger-2">
                        <div className="om-catalogo__busca">
                            <span className="om-catalogo__busca-icone">
                                <img src={searchIcon} alt="" />
                            </span>
                            <input
                                type="search"
                                value={busca}
                                onChange={(e) => setBusca(e.target.value)}
                                placeholder="Buscar músicas ou artistas..."
                                aria-label="Buscar músicas ou artistas"
                            />
                        </div>
                    </div>

                    {erro ? (
                        <p className="om-alert om-alert-error" role="alert">
                            {erro}
                        </p>
                    ) : null}

                    {emModoBusca ? (
                        <section
                            id="resultados-busca"
                            className="om-catalogo__busca-resultados"
                        >
                            <div className="om-catalogo__busca-topo">
                                <div className="om-catalogo__busca-resumo">
                                    <h2 className="om-catalogo__resultados-titulo">
                                        Resultados para &ldquo;{buscaLimpa}&rdquo;
                                    </h2>
                                    {!carregandoBusca ? (
                                        <span className="om-catalogo__resultados-qtd">
                                            {resultadosBusca.length}{" "}
                                            {resultadosBusca.length === 1
                                                ? "música encontrada"
                                                : "músicas encontradas"}
                                        </span>
                                    ) : null}
                                </div>

                                <button
                                    type="button"
                                    className="om-catalogo__limpar-busca"
                                    onClick={() => setBusca("")}
                                >
                                    Limpar busca
                                </button>
                            </div>

                            {carregandoBusca ? (
                                <div
                                    className="om-catalogo__skeleton-grade"
                                    aria-label="Buscando músicas"
                                >
                                    {Array.from({ length: 5 }, (_, idx) => (
                                        <div
                                            key={idx}
                                            className="om-catalogo__skeleton-card"
                                            aria-hidden="true"
                                        />
                                    ))}
                                </div>
                            ) : resultadosBusca.length === 0 ? (
                                <div className="om-catalogo__vazio">
                                    <span className="om-catalogo__vazio-icone">
                                        <img src={discActive} alt="" />
                                    </span>
                                    <h3 className="om-catalogo__vazio-titulo">
                                        Nenhuma música encontrada para &ldquo;{buscaLimpa}&rdquo;
                                    </h3>
                                    <p className="om-catalogo__vazio-desc">
                                        Verifique a grafia ou limpe a pesquisa para voltar às
                                        prateleiras de descoberta.
                                    </p>
                                    <Botao
                                        variante="secundario"
                                        texto="Voltar para descobertas"
                                        onClick={() => setBusca("")}
                                    />
                                </div>
                            ) : (
                                <div className="om-catalogo__grade">
                                    {resultadosBusca.map((musica, idx) => {
                                        const generoPrincipal =
                                            musica.generos[0]?.nome || "Catálogo";
                                        const ano = obterAnoLancamento(
                                            musica.dataLancamento,
                                        );
                                        const duracaoFmt = formatarDuracao(musica.duracao);
                                        const metadados = `${generoPrincipal}  ·  ${ano}  ·  ${duracaoFmt}`;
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
                                                    acionarPlayMusica(
                                                        musica,
                                                        resultadosBusca,
                                                    )
                                                }
                                            />
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    ) : (
                        <>
                            <section
                                className="om-catalogo__destaque om-stagger-2"
                                data-node-id="2:6463"
                            >
                                <div
                                    className={`om-catalogo__destaque-chamada om-fade-transition ${destaqueFadeOut ? "om-is-fading-out" : "om-is-fading-in"}`}
                                    data-node-id="2:6464"
                                >
                                    <p className="om-catalogo__destaque-selo om-only-mobile">
                                        <span>{slideEditorial.seloMobile}</span>
                                    </p>
                                    <h2
                                        className="om-catalogo__destaque-titulo"
                                        data-node-id="2:6466"
                                    >
                                        {slideEditorial.titulo}
                                    </h2>
                                    <p
                                        className="om-catalogo__destaque-desc om-only-desktop"
                                        data-node-id="2:6467"
                                    >
                                        {slideEditorial.descricao}
                                    </p>
                                    <p className="om-catalogo__destaque-artista-mobile om-only-mobile">
                                        {musicaDestaque
                                            ? `${musicaDestaque.artista} · ${musicaDestaque.titulo}`
                                            : slideEditorial.artistaMobile}
                                    </p>

                                    <div className="om-catalogo__destaque-acoes om-only-desktop">
                                        {musicaDestaque ? (
                                            <button
                                                type="button"
                                                className="om-catalogo__destaque-btn"
                                                onClick={() =>
                                                    acionarPlayMusica(
                                                        musicaDestaque,
                                                        acervo,
                                                    )
                                                }
                                            >
                                                <img
                                                    src={
                                                        destaqueTocando
                                                            ? barPausar
                                                            : barPlay
                                                    }
                                                    alt=""
                                                    className="om-catalogo__destaque-play-icon"
                                                />
                                                <span>
                                                    {destaqueTocando
                                                        ? "Pausar destaque"
                                                        : `Ouvir ${musicaDestaque.titulo}`}
                                                </span>
                                            </button>
                                        ) : null}

                                        <Link
                                            to={
                                                musicaDestaque
                                                    ? `/musicas/${musicaDestaque.idMusica}`
                                                    : "/generos"
                                            }
                                            className="om-catalogo__destaque-btn-sec"
                                            data-node-id="2:6468"
                                        >
                                            <img src={arrowUpRightDark} alt="" />
                                            <span>Ver detalhes</span>
                                        </Link>
                                    </div>

                                    <Link
                                        to={
                                            musicaDestaque
                                                ? `/musicas/${musicaDestaque.idMusica}`
                                                : "/generos"
                                        }
                                        className="om-catalogo__destaque-link-mobile om-only-mobile"
                                    >
                                        <span>Explorar música</span>
                                        <img src={arrowUpRightGreen} alt="" />
                                    </Link>
                                </div>

                                <div
                                    className={`om-catalogo__destaque-arte om-fade-transition ${destaqueFadeOut ? "om-is-fading-out" : "om-is-fading-in"}`}
                                    data-node-id="2:6471"
                                >
                                    <div
                                        className="om-catalogo__destaque-edicao om-only-desktop"
                                        data-node-id="2:6472"
                                    >
                                        <span className="om-catalogo__edicao-rotulo">
                                            ESCOLHA
                                        </span>
                                        <span className="om-catalogo__edicao-numero">
                                            {numeroEdicao}
                                        </span>
                                        <span className="om-catalogo__edicao-linha" />
                                    </div>
                                    <div
                                        className="om-catalogo__destaque-capa"
                                        data-node-id="2:6476"
                                    >
                                        <img src={capaBanner} alt="Álbum em destaque" />
                                    </div>
                                </div>
                            </section>

                            {carregandoAcervo && acervo.length === 0 ? (
                                <div
                                    className="om-catalogo__prateleiras"
                                    aria-label="Carregando prateleiras do catálogo"
                                >
                                    {Array.from({ length: 3 }, (_, sIdx) => (
                                        <div
                                            key={sIdx}
                                            className="om-catalogo__skeleton-secao"
                                            aria-hidden="true"
                                        >
                                            <div className="om-catalogo__skeleton-barra" />
                                            <div className="om-catalogo__skeleton-grade">
                                                {Array.from({ length: 5 }, (_, cIdx) => (
                                                    <div
                                                        key={cIdx}
                                                        className="om-catalogo__skeleton-card"
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : acervo.length === 0 ? (
                                <div className="om-catalogo__vazio om-stagger-3">
                                    <span className="om-catalogo__vazio-icone">
                                        <img src={discActive} alt="" />
                                    </span>
                                    <h3 className="om-catalogo__vazio-titulo">
                                        O catálogo ainda não possui músicas cadastradas
                                    </h3>
                                    <p className="om-catalogo__vazio-desc">
                                        Adicione a primeira música para inaugurar as
                                        prateleiras de descoberta da plataforma.
                                    </p>
                                    <Botao
                                        variante="primario"
                                        texto="Cadastrar primeira música"
                                        onClick={() => navigate("/musicas/nova")}
                                    />
                                </div>
                            ) : (
                                <div className="om-catalogo__prateleiras om-stagger-3">
                                    {prateleiras.continuarOuvindo.length > 0 ? (
                                        <SecaoCarrossel
                                            titulo="Continuar ouvindo"
                                            subtitulo="Retome rapidamente as faixas que você reproduziu recentemente"
                                            musicas={prateleiras.continuarOuvindo}
                                            musicaAtivaId={musicaAtual?.idMusica}
                                            tocando={tocando}
                                            onPlayMusica={acionarPlayMusica}
                                        />
                                    ) : null}

                                    <SecaoCarrossel
                                        titulo="Recém-lançadas"
                                        subtitulo="Os lançamentos mais recentes disponíveis no catálogo"
                                        musicas={prateleiras.recemLancadas}
                                        musicaAtivaId={musicaAtual?.idMusica}
                                        tocando={tocando}
                                        onPlayMusica={acionarPlayMusica}
                                    />

                                    <SecaoCarrossel
                                        titulo="Em alta no seu país"
                                        subtitulo="Destaques da cena brasileira e ritmos nacionais no acervo"
                                        musicas={prateleiras.emAltaPais}
                                        musicaAtivaId={musicaAtual?.idMusica}
                                        tocando={tocando}
                                        onPlayMusica={acionarPlayMusica}
                                    />

                                    <SecaoCarrossel
                                        titulo="Em alta globalmente"
                                        subtitulo="Sucessos internacionais e faixas de destaque mundial"
                                        musicas={prateleiras.emAltaGlobal}
                                        musicaAtivaId={musicaAtual?.idMusica}
                                        tocando={tocando}
                                        onPlayMusica={acionarPlayMusica}
                                    />

                                    {prateleiras.generoFavorito &&
                                    prateleiras.recomendadasPorHistorico.length > 0 ? (
                                        <SecaoCarrossel
                                            titulo={`Porque você ouviu ${prateleiras.generoFavorito.nome}`}
                                            subtitulo="Seleção personalizada com base no seu estilo mais ouvido"
                                            linkAcao={{
                                                texto: `Ver tudo em ${prateleiras.generoFavorito.nome} →`,
                                                para: `/generos/${prateleiras.generoFavorito.idGenero}`,
                                            }}
                                            musicas={prateleiras.recomendadasPorHistorico}
                                            musicaAtivaId={musicaAtual?.idMusica}
                                            tocando={tocando}
                                            onPlayMusica={acionarPlayMusica}
                                        />
                                    ) : (
                                        <SecaoCarrossel
                                            titulo="Descobertas para você"
                                            subtitulo="Um giro variado por diferentes gêneros do OurMusic"
                                            linkAcao={{
                                                texto: "Explorar gêneros →",
                                                para: "/generos",
                                            }}
                                            musicas={prateleiras.descobertasVariadas}
                                            musicaAtivaId={musicaAtual?.idMusica}
                                            tocando={tocando}
                                            onPlayMusica={acionarPlayMusica}
                                        />
                                    )}

                                    {prateleiras.generoDestaqueAcervo ? (
                                        <SecaoCarrossel
                                            titulo={`Essenciais de ${prateleiras.generoDestaqueAcervo.genero.nome}`}
                                            subtitulo="Uma das categorias mais completas da plataforma"
                                            linkAcao={{
                                                texto: `Ir para ${prateleiras.generoDestaqueAcervo.genero.nome} →`,
                                                para: `/generos/${prateleiras.generoDestaqueAcervo.genero.idGenero}`,
                                            }}
                                            musicas={prateleiras.generoDestaqueAcervo.musicas.slice(
                                                0,
                                                12,
                                            )}
                                            musicaAtivaId={musicaAtual?.idMusica}
                                            tocando={tocando}
                                            onPlayMusica={acionarPlayMusica}
                                        />
                                    ) : null}
                                </div>
                            )}
                        </>
                    )}
                </main>
            </div>
        </div>
    );
}

export default Catalogo;
