import {
    useEffect,
    useRef,
    useState,
    type PointerEvent as ReactPointerEvent,
    type SyntheticEvent,
    type WheelEvent as ReactWheelEvent,
} from "react";
import iconeX from "../../assets/icons/x.svg";
import checkBtnIcon from "../../assets/icons/check-btn.svg";
import "./ModalRecorteImagem.css";

export type FormatoRecorte = "circular" | "quadrado";

interface ModalRecorteImagemProps {
    arquivo: File | null;
    formato: FormatoRecorte;
    titulo?: string;
    subtitulo?: string;
    tamanhoSaida?: number;
    onCancelar: () => void;
    onConfirmar: (arquivoRecortado: File, previewUrl: string, dataUrl: string) => void;
}

const TAMANHO_PALCO = 296;
const TAMANHO_RECORTE = 236;
const TAMANHO_PREVIA = 68;

interface Dimensoes {
    largura: number;
    altura: number;
}

function limitarOffset(
    x: number,
    y: number,
    dimensoes: Dimensoes | null,
    zoom: number,
) {
    if (!dimensoes || dimensoes.largura <= 0 || dimensoes.altura <= 0) {
        return { x: 0, y: 0 };
    }
    const escalaBase = Math.max(
        TAMANHO_RECORTE / dimensoes.largura,
        TAMANHO_RECORTE / dimensoes.altura,
    );
    const larguraExibida = dimensoes.largura * escalaBase * zoom;
    const alturaExibida = dimensoes.altura * escalaBase * zoom;
    const maxX = Math.max(0, (larguraExibida - TAMANHO_RECORTE) / 2);
    const maxY = Math.max(0, (alturaExibida - TAMANHO_RECORTE) / 2);

    return {
        x: Math.min(maxX, Math.max(-maxX, x)),
        y: Math.min(maxY, Math.max(-maxY, y)),
    };
}

function ModalRecorteConteudo({
    arquivo,
    formato,
    titulo,
    subtitulo,
    tamanhoSaida,
    onCancelar,
    onConfirmar,
}: Omit<ModalRecorteImagemProps, "arquivo"> & { arquivo: File }) {
    const saidaPx = tamanhoSaida ?? (formato === "circular" ? 512 : 640);
    const [urlImagem, setUrlImagem] = useState("");
    const [dimensoes, setDimensoes] = useState<Dimensoes | null>(null);
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [arrastando, setArrastando] = useState(false);
    const [processando, setProcessando] = useState(false);
    const [erroRecorte, setErroRecorte] = useState("");

    const imgRef = useRef<HTMLImageElement>(null);
    const dragInicioRef = useRef<{
        pointerX: number;
        pointerY: number;
        offsetX: number;
        offsetY: number;
    } | null>(null);

    useEffect(() => {
        const url = URL.createObjectURL(arquivo);
        const frame = window.requestAnimationFrame(() => setUrlImagem(url));
        return () => {
            window.cancelAnimationFrame(frame);
            URL.revokeObjectURL(url);
        };
    }, [arquivo]);

    useEffect(() => {
        function aoPressionarTecla(event: KeyboardEvent) {
            if (event.key === "Escape" && !processando) {
                onCancelar();
            }
        }
        window.addEventListener("keydown", aoPressionarTecla);
        return () => window.removeEventListener("keydown", aoPressionarTecla);
    }, [onCancelar, processando]);

    const escalaBase = dimensoes
        ? Math.max(
              TAMANHO_RECORTE / dimensoes.largura,
              TAMANHO_RECORTE / dimensoes.altura,
          )
        : 1;
    const larguraExibida = dimensoes ? dimensoes.largura * escalaBase * zoom : TAMANHO_RECORTE;
    const alturaExibida = dimensoes ? dimensoes.altura * escalaBase * zoom : TAMANHO_RECORTE;

    const proporcaoPrevia = TAMANHO_PREVIA / TAMANHO_RECORTE;
    const offsetSeguro = limitarOffset(offset.x, offset.y, dimensoes, zoom);

    function aoCarregarImagem(event: SyntheticEvent<HTMLImageElement>) {
        const img = event.currentTarget;
        setDimensoes({
            largura: img.naturalWidth || TAMANHO_RECORTE,
            altura: img.naturalHeight || TAMANHO_RECORTE,
        });
        setOffset({ x: 0, y: 0 });
        setErroRecorte("");
    }

    function alterarZoom(novoZoom: number) {
        const zoomLimitado = Math.min(3, Math.max(1, novoZoom));
        setZoom(zoomLimitado);
        setOffset((atual) => limitarOffset(atual.x, atual.y, dimensoes, zoomLimitado));
    }

    function aoRolarPalco(event: ReactWheelEvent<HTMLDivElement>) {
        if (!dimensoes || processando) return;
        event.preventDefault();
        const passo = event.deltaY < 0 ? 0.08 : -0.08;
        alterarZoom(Number((zoom + passo).toFixed(2)));
    }

    function iniciarArraste(event: ReactPointerEvent<HTMLDivElement>) {
        if (!dimensoes || processando) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setArrastando(true);
        dragInicioRef.current = {
            pointerX: event.clientX,
            pointerY: event.clientY,
            offsetX: offsetSeguro.x,
            offsetY: offsetSeguro.y,
        };
    }

    function moverArraste(event: ReactPointerEvent<HTMLDivElement>) {
        if (!dragInicioRef.current) return;
        const deltaX = event.clientX - dragInicioRef.current.pointerX;
        const deltaY = event.clientY - dragInicioRef.current.pointerY;
        const limitado = limitarOffset(
            dragInicioRef.current.offsetX + deltaX,
            dragInicioRef.current.offsetY + deltaY,
            dimensoes,
            zoom,
        );
        setOffset(limitado);
    }

    function finalizarArraste(event: ReactPointerEvent<HTMLDivElement>) {
        if (dragInicioRef.current) {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
            }
            dragInicioRef.current = null;
            setArrastando(false);
        }
    }

    function confirmarRecorte() {
        const img = imgRef.current;
        if (!img || !dimensoes || processando) return;

        setProcessando(true);
        setErroRecorte("");

        const canvas = document.createElement("canvas");
        canvas.width = saidaPx;
        canvas.height = saidaPx;
        const ctx = canvas.getContext("2d");

        if (!ctx) {
            setErroRecorte("Não foi possível preparar o recorte da imagem.");
            setProcessando(false);
            return;
        }

        const fatorSaida = saidaPx / TAMANHO_RECORTE;
        const imgXNoRecorte = TAMANHO_RECORTE / 2 + offsetSeguro.x - larguraExibida / 2;
        const imgYNoRecorte = TAMANHO_RECORTE / 2 + offsetSeguro.y - alturaExibida / 2;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(
            img,
            imgXNoRecorte * fatorSaida,
            imgYNoRecorte * fatorSaida,
            larguraExibida * fatorSaida,
            alturaExibida * fatorSaida,
        );

        const usarPng = arquivo.type === "image/png" || arquivo.type === "image/webp";
        const mimeSaida = usarPng ? "image/png" : "image/jpeg";
        const extensao = usarPng ? ".png" : ".jpg";
        const nomeBase = arquivo.name.replace(/\.[^/.]+$/, "") || "imagem";
        const qualidadeJpeg = usarPng ? undefined : 0.92;
        const dataUrl = canvas.toDataURL(mimeSaida, qualidadeJpeg);

        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    setErroRecorte("Não foi possível gerar a imagem recortada.");
                    setProcessando(false);
                    return;
                }
                const arquivoFinal = new File([blob], `${nomeBase}${extensao}`, {
                    type: mimeSaida,
                });
                const previewUrl = URL.createObjectURL(blob);
                setProcessando(false);
                onConfirmar(arquivoFinal, previewUrl, dataUrl);
            },
            mimeSaida,
            qualidadeJpeg,
        );
    }

    const tituloModal =
        titulo ||
        (formato === "circular"
            ? "Confirmar foto de perfil"
            : "Confirmar recorte da imagem");
    const subtituloModal =
        subtitulo ||
        (formato === "circular"
            ? "Arraste e ajuste o zoom para definir o recorte circular do seu avatar."
            : "Arraste e ajuste o zoom para enquadrar o recorte 1:1 antes de aplicar.");

    return (
        <div
            className="om-recorte-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="om-recorte-titulo"
            onClick={(e) => {
                if (e.target === e.currentTarget && !processando) onCancelar();
            }}
        >
            <div className="om-recorte-card">
                <div className="om-recorte-topo">
                    <div className="om-recorte-cabecalho-textos">
                        <h2 id="om-recorte-titulo" className="om-recorte-titulo">
                            {tituloModal}
                        </h2>
                        <p className="om-recorte-subtitulo">{subtituloModal}</p>
                    </div>

                    <button
                        type="button"
                        className="om-recorte-fechar"
                        aria-label="Cancelar envio de imagem"
                        onClick={onCancelar}
                        disabled={processando}
                    >
                        <img src={iconeX} alt="" />
                    </button>
                </div>

                <div className="om-recorte-palco-wrapper">
                    <div
                        className={`om-recorte-palco ${arrastando ? "om-recorte-palco--arrastando" : ""}`}
                        style={{ width: TAMANHO_PALCO, height: TAMANHO_PALCO }}
                        onPointerDown={iniciarArraste}
                        onPointerMove={moverArraste}
                        onPointerUp={finalizarArraste}
                        onPointerCancel={finalizarArraste}
                        onWheel={aoRolarPalco}
                    >
                        {urlImagem ? (
                            <img
                                ref={imgRef}
                                src={urlImagem}
                                alt="Pré-visualização para recorte"
                                className="om-recorte-img"
                                draggable={false}
                                onLoad={aoCarregarImagem}
                                style={{
                                    width: `${larguraExibida}px`,
                                    height: `${alturaExibida}px`,
                                    transform: `translate(calc(-50% + ${offsetSeguro.x}px), calc(-50% + ${offsetSeguro.y}px))`,
                                }}
                            />
                        ) : null}

                        <div
                            className={`om-recorte-mascara ${formato === "circular" ? "om-recorte-mascara--circular" : "om-recorte-mascara--quadrado"}`}
                            style={{ width: TAMANHO_RECORTE, height: TAMANHO_RECORTE }}
                            aria-hidden="true"
                        />
                    </div>

                    <div className="om-recorte-previa-painel">
                        <span className="om-recorte-previa-rotulo">
                            Prévia ({formato === "circular" ? "Circular 1:1" : "Capa 1:1"})
                        </span>
                        <div
                            className={`om-recorte-previa-box ${formato === "circular" ? "om-recorte-previa-box--circular" : ""}`}
                            style={{ width: TAMANHO_PREVIA, height: TAMANHO_PREVIA }}
                        >
                            {urlImagem ? (
                                <img
                                    src={urlImagem}
                                    alt="Prévia do recorte final"
                                    draggable={false}
                                    style={{
                                        width: `${larguraExibida * proporcaoPrevia}px`,
                                        height: `${alturaExibida * proporcaoPrevia}px`,
                                        transform: `translate(calc(-50% + ${offsetSeguro.x * proporcaoPrevia}px), calc(-50% + ${offsetSeguro.y * proporcaoPrevia}px))`,
                                    }}
                                />
                            ) : null}
                        </div>
                        <span className="om-recorte-arquivo-nome" title={arquivo.name}>
                            {arquivo.name}
                        </span>
                    </div>
                </div>

                <div className="om-recorte-controles">
                    <label htmlFor="om-recorte-zoom" className="om-recorte-zoom-label">
                        <span>Zoom</span>
                        <strong>{Math.round(zoom * 100)}%</strong>
                    </label>
                    <input
                        id="om-recorte-zoom"
                        type="range"
                        min={1}
                        max={3}
                        step={0.05}
                        value={zoom}
                        onChange={(e) => alterarZoom(Number(e.target.value))}
                        className="om-recorte-zoom-slider"
                        disabled={!dimensoes || processando}
                    />
                    <button
                        type="button"
                        className="om-recorte-btn-reset"
                        onClick={() => {
                            setZoom(1);
                            setOffset({ x: 0, y: 0 });
                        }}
                        disabled={!dimensoes || processando}
                    >
                        Centralizar
                    </button>
                </div>

                {erroRecorte ? (
                    <p className="om-alert om-alert-error" role="alert">
                        {erroRecorte}
                    </p>
                ) : null}

                <div className="om-recorte-acoes">
                    <button
                        type="button"
                        className="om-recorte-btn-cancelar"
                        onClick={onCancelar}
                        disabled={processando}
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        className="om-recorte-btn-confirmar"
                        onClick={confirmarRecorte}
                        disabled={!dimensoes || processando}
                    >
                        <img src={checkBtnIcon} alt="" />
                        <span>{processando ? "Aplicando..." : "Confirmar recorte"}</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

function ModalRecorteImagem({
    arquivo,
    formato,
    titulo,
    subtitulo,
    tamanhoSaida,
    onCancelar,
    onConfirmar,
}: ModalRecorteImagemProps) {
    if (!arquivo) return null;

    return (
        <ModalRecorteConteudo
            key={`${arquivo.name}-${arquivo.size}-${arquivo.lastModified}`}
            arquivo={arquivo}
            formato={formato}
            titulo={titulo}
            subtitulo={subtitulo}
            tamanhoSaida={tamanhoSaida}
            onCancelar={onCancelar}
            onConfirmar={onConfirmar}
        />
    );
}

export default ModalRecorteImagem;
