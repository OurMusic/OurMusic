import type { MouseEvent } from "react";
import { Link } from "react-router-dom";
import arrowUpRightLight from "../../assets/icons/arrow-up-right-light.svg";
import cardPlay from "../../assets/icons/player/card-play.svg";
import cardPause from "../../assets/icons/player/card-pause.svg";
import { obterCapaMusica } from "../../utils/formatters";
import "./CardMusica.css";

interface CardMusicaProps {
    id: number;
    titulo: string;
    artista: string;
    metadados: string;
    imagem?: string | null;
    indice?: number;
    tocando?: boolean;
    onPlayClick?: () => void;
}

function CardMusica({
    id,
    titulo,
    artista,
    metadados,
    imagem,
    indice = 0,
    tocando = false,
    onPlayClick,
}: CardMusicaProps) {
    const capa = obterCapaMusica(imagem, indice || id);

    function acionarPlay(event: MouseEvent<HTMLButtonElement>) {
        event.preventDefault();
        event.stopPropagation();
        onPlayClick?.();
    }

    return (
        <Link
            to={`/musicas/${id}`}
            className={`card-musica ${tocando ? "card-musica--tocando" : ""}`}
            data-name="Música"
        >
            <div className="card-musica__arte">
                <img
                    className="card-musica__capa"
                    src={capa}
                    alt={`Capa da música ${titulo}`}
                />
                {onPlayClick ? (
                    <button
                        type="button"
                        className={`card-musica__play ${tocando ? "card-musica__play--ativo" : ""}`}
                        onClick={acionarPlay}
                        aria-label={tocando ? `Pausar ${titulo}` : `Reproduzir ${titulo}`}
                    >
                        <img src={tocando ? cardPause : cardPlay} alt="" />
                    </button>
                ) : null}
                <span className="card-musica__abrir" aria-label={`Ver detalhes de ${titulo}`}>
                    <img src={arrowUpRightLight} alt="" />
                </span>
            </div>
            <div className="card-musica__info">
                <h3 className="card-musica__titulo">{titulo}</h3>
                <p className="card-musica__artista">{artista}</p>
                <p className="card-musica__metadados">{metadados}</p>
            </div>
        </Link>
    );
}

export default CardMusica;
