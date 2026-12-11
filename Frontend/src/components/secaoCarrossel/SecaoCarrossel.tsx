import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import CardMusica from "../cardMusica/CardMusica";
import type { MusicaResumo } from "../../types/api";
import { formatarDuracao, obterAnoLancamento } from "../../utils/formatters";
import arrowLeft from "../../assets/icons/arrow-left.svg";
import chevronRight from "../../assets/icons/chevron-right.svg";
import "./SecaoCarrossel.css";

export interface SecaoCarrosselProps {
    titulo: string;
    subtitulo?: string;
    linkAcao?: {
        texto: string;
        para: string;
    };
    musicas: MusicaResumo[];
    musicaAtivaId?: number | null;
    tocando?: boolean;
    onPlayMusica: (musica: MusicaResumo, filaPrateleira: MusicaResumo[]) => void;
    className?: string;
}

function SecaoCarrossel({
    titulo,
    subtitulo,
    linkAcao,
    musicas,
    musicaAtivaId,
    tocando = false,
    onPlayMusica,
    className = "",
}: SecaoCarrosselProps) {
    const trilhaRef = useRef<HTMLDivElement>(null);
    const [podeVoltar, setPodeVoltar] = useState(false);
    const [podeAvancar, setPodeAvancar] = useState(false);

    const atualizarControles = useCallback(() => {
        const el = trilhaRef.current;
        if (!el) return;
        setPodeVoltar(el.scrollLeft > 6);
        setPodeAvancar(el.scrollLeft + el.clientWidth < el.scrollWidth - 6);
    }, []);

    useEffect(() => {
        atualizarControles();
        const el = trilhaRef.current;
        if (!el) return;

        let observer: ResizeObserver | null = null;
        if (typeof ResizeObserver !== "undefined") {
            observer = new ResizeObserver(() => atualizarControles());
            observer.observe(el);
        }

        window.addEventListener("resize", atualizarControles);
        return () => {
            observer?.disconnect();
            window.removeEventListener("resize", atualizarControles);
        };
    }, [musicas.length, atualizarControles]);

    if (musicas.length === 0) return null;

    function rolar(direcao: -1 | 1) {
        const el = trilhaRef.current;
        if (!el) return;
        const passo = Math.max(260, Math.round(el.clientWidth * 0.78));
        el.scrollBy({ left: direcao * passo, behavior: "smooth" });
    }

    const temOverflow = podeVoltar || podeAvancar;

    return (
        <section
            className={`om-secao-carrossel ${className}`.trim()}
            aria-label={titulo}
        >
            <div className="om-secao-carrossel__topo">
                <div className="om-secao-carrossel__titulos">
                    <h2 className="om-secao-carrossel__titulo">{titulo}</h2>
                    {subtitulo ? (
                        <p className="om-secao-carrossel__subtitulo">{subtitulo}</p>
                    ) : null}
                </div>

                <div className="om-secao-carrossel__controles">
                    {linkAcao ? (
                        <Link
                            to={linkAcao.para}
                            className="om-secao-carrossel__ver-tudo"
                        >
                            {linkAcao.texto}
                        </Link>
                    ) : null}

                    {temOverflow ? (
                        <div className="om-secao-carrossel__setas om-only-desktop">
                            <button
                                type="button"
                                className="om-secao-carrossel__seta-btn"
                                onClick={() => rolar(-1)}
                                disabled={!podeVoltar}
                                aria-label={`Voltar em ${titulo}`}
                            >
                                <img src={arrowLeft} alt="" />
                            </button>
                            <button
                                type="button"
                                className="om-secao-carrossel__seta-btn"
                                onClick={() => rolar(1)}
                                disabled={!podeAvancar}
                                aria-label={`Avançar em ${titulo}`}
                            >
                                <img src={chevronRight} alt="" />
                            </button>
                        </div>
                    ) : null}
                </div>
            </div>

            <div
                ref={trilhaRef}
                className="om-secao-carrossel__trilha"
                onScroll={atualizarControles}
            >
                {musicas.map((musica, idx) => {
                    const generoPrincipal = musica.generos[0]?.nome || "Catálogo";
                    const ano = obterAnoLancamento(musica.dataLancamento);
                    const duracaoFmt = formatarDuracao(musica.duracao);
                    const metadados = `${generoPrincipal}  ·  ${ano}  ·  ${duracaoFmt}`;
                    const estaTocando =
                        tocando && musicaAtivaId === musica.idMusica;

                    return (
                        <div
                            key={musica.idMusica}
                            className="om-secao-carrossel__item"
                        >
                            <CardMusica
                                id={musica.idMusica}
                                titulo={musica.titulo}
                                artista={musica.artista}
                                metadados={metadados}
                                imagem={musica.imagemCapa}
                                indice={idx}
                                tocando={estaTocando}
                                onPlayClick={() => onPlayMusica(musica, musicas)}
                            />
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

export default SecaoCarrossel;
