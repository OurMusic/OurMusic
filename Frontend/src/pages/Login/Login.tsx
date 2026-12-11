import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth";
import { getApiErrorMessage } from "../../services/api";
import { authService } from "../../services/ourMusicService";
import Campo from "../../components/campo/Campo";
import Botao from "../../components/botao/Botao";
import retratoMusical from "../../assets/retrato-musical.png";
import pexels39112950 from "../../assets/pexels-39112950.jpg";
import pexels12752470 from "../../assets/pexels-12752470.jpg";
import pexels7095561 from "../../assets/pexels-7095561.jpg";
import pexels26223391 from "../../assets/pexels-26223391.jpg";
import pexels12756277 from "../../assets/pexels-12756277.jpg";
import pexels7088382 from "../../assets/pexels-7088382.jpg";
import audioLines from "../../assets/icons/audio-lines.svg";
import mailIcon from "../../assets/icons/mail.svg";
import eyeOffIcon from "../../assets/icons/eye-off.svg";
import arrowRightIcon from "../../assets/icons/arrow-right.svg";
import lockKeyholeIcon from "../../assets/icons/lock-keyhole.svg";
import checkBtnIcon from "../../assets/icons/check-btn.svg";
import xIcon from "../../assets/icons/x.svg";
import "./Login.css";

const SLIDES_MANIFESTO = [
    {
        src: retratoMusical,
        alt: "Artista ouvindo música em estúdio",
        linha1: "Cada som, uma",
        linha2: "nova descoberta.",
        descricao:
            "Encontre artistas, explore gêneros e conheça as histórias por trás de cada música.",
    },
    {
        src: pexels39112950,
        alt: "Close-up de uma mão tocando baixo elétrico",
        linha1: "Sinta o pulso",
        linha2: "de cada acorde.",
        descricao:
            "Navegue pelo catálogo completo, filtre seus gêneros favoritos e acompanhe letras e fichas técnicas.",
    },
    {
        src: pexels12752470,
        alt: "Músico tocando instrumento no palco",
        linha1: "Viva a música",
        linha2: "no seu ritmo.",
        descricao:
            "Uma plataforma pensada para organizar, descobrir e celebrar grandes obras musicais.",
    },
    {
        src: pexels7095561,
        alt: "Mãos de musicista tocando instrumento",
        linha1: "Explore estilos",
        linha2: "sem fronteiras.",
        descricao:
            "Descubra novas referências sonoras e conecte cada faixa ao gênero que marca o seu momento.",
    },
    {
        src: pexels26223391,
        alt: "Mãos tocando guitarra elétrica",
        linha1: "Acordes que contam",
        linha2: "boas histórias.",
        descricao:
            "Consulte lançamentos, artistas, comentários e letras reunidos em um único acervo.",
    },
    {
        src: pexels12756277,
        alt: "Músico sentado apresentando show ao vivo",
        linha1: "Do estúdio direto",
        linha2: "para os seus fones.",
        descricao:
            "Ouça faixas pelo player integrado e organize as músicas que você cadastrou na plataforma.",
    },
    {
        src: pexels7088382,
        alt: "Mulher sorrindo curtindo música",
        linha1: "Sua trilha sonora",
        linha2: "em um só lugar.",
        descricao:
            "Acesse o catálogo quando quiser, descubra artistas e compartilhe suas impressões.",
    },
];

function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { login, autenticado } = useAuth();

    const [email, setEmail] = useState("ana@gmail.com");
    const [senha, setSenha] = useState("admin123");
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [erro, setErro] = useState("");
    const [sucesso, setSucesso] = useState("");
    const [enviando, setEnviando] = useState(false);

    // Estados do modal de recuperação de senha
    const [modalResetAberto, setModalResetAberto] = useState(false);
    const [etapaReset, setEtapaReset] = useState<"email" | "codigo">("email");
    const [emailReset, setEmailReset] = useState("");
    const [codigoReset, setCodigoReset] = useState("");
    const [codigoDevGerado, setCodigoDevGerado] = useState<string | null>(null);
    const [expiraMinutos, setExpiraMinutos] = useState(10);
    const [novaSenhaReset, setNovaSenhaReset] = useState("");
    const [confirmarSenhaReset, setConfirmarSenhaReset] = useState("");
    const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
    const [enviandoReset, setEnviandoReset] = useState(false);
    const [erroReset, setErroReset] = useState("");

    // Estado sincronizado do carrossel do manifesto e controle de pausa
    const [indiceSlide, setIndiceSlide] = useState(0);
    const [slideFadeOut, setSlideFadeOut] = useState(false);
    const [mouseSobreCarrossel, setMouseSobreCarrossel] = useState(false);
    const [saindoTela, setSaindoTela] = useState(false);
    const timeoutAutoRef = useRef<number | null>(null);
    const timeoutManualRef = useRef<number | null>(null);

    useEffect(() => {
        if (autenticado && !saindoTela) {
            navigate("/catalogo", { replace: true });
        }
    }, [autenticado, saindoTela, navigate]);

    useEffect(() => {
        if (mouseSobreCarrossel) {
            if (timeoutAutoRef.current) {
                window.clearTimeout(timeoutAutoRef.current);
                timeoutAutoRef.current = null;
            }
            return;
        }

        const intervalo = window.setInterval(() => {
            setSlideFadeOut(true);
            timeoutAutoRef.current = window.setTimeout(() => {
                setIndiceSlide((atual) => (atual + 1) % SLIDES_MANIFESTO.length);
                setSlideFadeOut(false);
                timeoutAutoRef.current = null;
            }, 750);
        }, 5600);

        return () => {
            window.clearInterval(intervalo);
            if (timeoutAutoRef.current) {
                window.clearTimeout(timeoutAutoRef.current);
                timeoutAutoRef.current = null;
            }
        };
    }, [mouseSobreCarrossel, indiceSlide]);

    useEffect(() => {
        return () => {
            if (timeoutManualRef.current) {
                window.clearTimeout(timeoutManualRef.current);
            }
        };
    }, []);

    function pausarCarrossel() {
        if (timeoutAutoRef.current) {
            window.clearTimeout(timeoutAutoRef.current);
            timeoutAutoRef.current = null;
            setSlideFadeOut(false);
        }
        setMouseSobreCarrossel(true);
    }

    function retomarCarrossel() {
        setMouseSobreCarrossel(false);
    }

    function selecionarSlide(indice: number) {
        if (timeoutAutoRef.current) {
            window.clearTimeout(timeoutAutoRef.current);
            timeoutAutoRef.current = null;
        }
        if (timeoutManualRef.current) {
            window.clearTimeout(timeoutManualRef.current);
            timeoutManualRef.current = null;
        }

        if (indice === indiceSlide) {
            setSlideFadeOut(false);
            return;
        }

        setSlideFadeOut(true);
        timeoutManualRef.current = window.setTimeout(() => {
            setIndiceSlide(indice);
            setSlideFadeOut(false);
            timeoutManualRef.current = null;
        }, 280);
    }

    async function entrar(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setErro("");
        setSucesso("");
        setEnviando(true);

        try {
            await login({ email: email.trim(), senha });
            setSaindoTela(true);
            const state = location.state as { from?: string } | null;
            window.setTimeout(() => {
                navigate(state?.from || "/catalogo", { replace: true });
            }, 800);
        } catch (error) {
            setErro(getApiErrorMessage(error));
            setEnviando(false);
        }
    }

    function abrirModalReset() {
        setEmailReset(email.trim());
        setCodigoReset("");
        setCodigoDevGerado(null);
        setNovaSenhaReset("");
        setConfirmarSenhaReset("");
        setMostrarNovaSenha(false);
        setErroReset("");
        setEtapaReset("email");
        setModalResetAberto(true);
    }

    function fecharModalReset() {
        if (enviandoReset) return;
        setModalResetAberto(false);
        setErroReset("");
    }

    async function solicitarCodigoReset(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const emailLimpo = emailReset.trim();
        if (!emailLimpo) {
            setErroReset("Informe o e-mail da sua conta.");
            return;
        }

        setEnviandoReset(true);
        setErroReset("");
        try {
            const resposta = await authService.solicitarRedefinicao({ email: emailLimpo });
            setExpiraMinutos(resposta.expiraEmMinutos || 10);
            setCodigoDevGerado(resposta.codigoDesenvolvimento ?? null);
            setCodigoReset(resposta.codigoDesenvolvimento ?? "");
            setEtapaReset("codigo");
        } catch (error) {
            setErroReset(getApiErrorMessage(error));
        } finally {
            setEnviandoReset(false);
        }
    }

    async function confirmarNovaSenha(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setErroReset("");

        if (!/^\d{6}$/.test(codigoReset.trim())) {
            setErroReset("Informe o código de verificação de 6 dígitos.");
            return;
        }
        if (novaSenhaReset.length < 8) {
            setErroReset("A nova senha deve ter no mínimo 8 caracteres.");
            return;
        }
        if (novaSenhaReset !== confirmarSenhaReset) {
            setErroReset("A confirmação de senha não coincide com a nova senha.");
            return;
        }

        setEnviandoReset(true);
        try {
            await authService.redefinirSenha({
                email: emailReset.trim(),
                codigo: codigoReset.trim(),
                novaSenha: novaSenhaReset,
            });
            setEmail(emailReset.trim());
            setSenha("");
            setModalResetAberto(false);
            setErro("");
            setSucesso("Senha redefinida com sucesso! Entre com sua nova senha.");
        } catch (error) {
            setErroReset(getApiErrorMessage(error));
        } finally {
            setEnviandoReset(false);
        }
    }

    const manifestoAtual = SLIDES_MANIFESTO[indiceSlide];

    return (
        <main
            className={`om-login ${saindoTela ? "om-login--fade-out" : "om-login--fade-in"}`}
            data-node-id="2:6362"
            data-name="Autenticação"
        >
            <section
                className="om-login__manifesto"
                data-node-id="2:6363"
                data-name="Manifesto musical"
                onMouseEnter={pausarCarrossel}
                onMouseLeave={retomarCarrossel}
            >
                <div className="om-login__retrato" data-node-id="2:6364">
                    {SLIDES_MANIFESTO.map((item, idx) => (
                        <img
                            key={item.src}
                            src={item.src}
                            alt={item.alt}
                            className={`om-login__retrato-img ${
                                idx === indiceSlide && !slideFadeOut
                                    ? "om-login__retrato-img--visivel"
                                    : "om-login__retrato-img--oculta"
                            }`}
                        />
                    ))}
                </div>
                <div className="om-login__contraste" data-node-id="2:6365" />

                <Link
                    to="/catalogo"
                    className="om-login__marca"
                    aria-label="Ir para o catálogo da OurMusic sem login"
                    data-node-id="2:6366"
                    data-name="Marca Pulso"
                >
                    <span className="om-login__marca-icone" data-node-id="2:7326">
                        <img src={audioLines} alt="" />
                    </span>
                    <span className="om-login__marca-texto" data-node-id="2:6368">
                        OurMusic
                    </span>
                    <span className="om-login__marca-ponto" data-node-id="2:6369" />
                </Link>

                <div className="om-login__manifesto-conteudo" data-node-id="2:6370">
                    <div
                        className={`om-login__manifesto-transicao ${
                            slideFadeOut
                                ? "om-login__manifesto-transicao--fade-out"
                                : "om-login__manifesto-transicao--fade-in"
                        }`}
                    >
                        <h1 className="om-login__chamada" data-node-id="2:6374">
                            <span>{manifestoAtual.linha1}</span>
                            <span>{manifestoAtual.linha2}</span>
                        </h1>
                        <p className="om-login__descricao" data-node-id="2:6375">
                            {manifestoAtual.descricao}
                        </p>
                    </div>

                    <div
                        className="om-login__indicadores"
                        role="tablist"
                        aria-label="Imagens de destaque"
                        onMouseEnter={pausarCarrossel}
                        onMouseLeave={retomarCarrossel}
                    >
                        {SLIDES_MANIFESTO.map((slide, idx) => {
                            const ativo = idx === indiceSlide;
                            return (
                                <button
                                    key={slide.src}
                                    type="button"
                                    role="tab"
                                    aria-selected={ativo}
                                    aria-label={`Selecionar imagem ${idx + 1} de ${SLIDES_MANIFESTO.length}`}
                                    className={`om-login__indicador ${ativo ? "om-login__indicador--ativo" : ""}`}
                                    onMouseEnter={pausarCarrossel}
                                    onFocus={pausarCarrossel}
                                    onBlur={retomarCarrossel}
                                    onClick={() => selecionarSlide(idx)}
                                />
                            );
                        })}
                    </div>
                </div>
            </section>

            <section
                className="om-login__acesso"
                data-node-id="2:6382"
                data-name="Acesso à plataforma"
            >
                <div className="om-login__links-legais" data-node-id="2:6417">
                    <span data-node-id="2:6418">© 2026 OurMusic</span>
                    <span data-node-id="2:6419">{"Privacidade  ·  Termos de uso"}</span>
                </div>

                <form
                    className="om-login__formulario"
                    onSubmit={entrar}
                    noValidate
                    data-node-id="2:6386"
                    data-name="Formulário de entrada"
                >
                    <div className="om-login__boas-vindas" data-node-id="2:6387">
                        <p className="om-login__contexto om-only-mobile">
                            ACESSO À PLATAFORMA
                        </p>
                        <h2 className="om-login__titulo" data-node-id="2:6389">
                            Entre no seu ritmo.
                        </h2>
                        <p className="om-login__subtitulo" data-node-id="2:6390">
                            Informe seu e-mail e senha.
                        </p>
                    </div>

                    <div className="om-login__credenciais" data-node-id="2:6391">
                        <div className="om-login__campo-grupo" data-node-id="2:6392">
                            <label htmlFor="login-email" data-node-id="2:6393">
                                E-mail
                            </label>
                            <div className="om-login__entrada" data-node-id="2:6394">
                                <Campo
                                    id="login-email"
                                    type="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="ana.costa@email.com"
                                    autoComplete="email"
                                    required
                                />
                                <span className="om-login__entrada-icone" data-node-id="2:7332">
                                    <img src={mailIcon} alt="" />
                                </span>
                            </div>
                        </div>

                        <div className="om-login__campo-grupo" data-node-id="2:6397">
                            <label htmlFor="login-senha" data-node-id="2:6398">
                                Senha
                            </label>
                            <div className="om-login__entrada" data-node-id="2:6399">
                                <Campo
                                    id="login-senha"
                                    type={mostrarSenha ? "text" : "password"}
                                    value={senha}
                                    onChange={(event) => setSenha(event.target.value)}
                                    placeholder="••••••••••••"
                                    autoComplete="current-password"
                                    required
                                />
                                <button
                                    type="button"
                                    className="om-login__entrada-icone om-login__entrada-btn"
                                    onClick={() => setMostrarSenha((prev) => !prev)}
                                    aria-label={
                                        mostrarSenha ? "Ocultar senha" : "Mostrar senha"
                                    }
                                    data-node-id="2:7335"
                                >
                                    <img src={eyeOffIcon} alt="" />
                                </button>
                            </div>
                        </div>
                    </div>

                    <Botao
                        type="submit"
                        variante="primario"
                        icone={arrowRightIcon}
                        texto={enviando ? "Entrando..." : "Entrar na minha conta"}
                        className="om-login__botao-entrar"
                        disabled={enviando}
                        data-node-id="2:6408"
                    />

                    <button
                        type="button"
                        className="om-login__esqueci-senha"
                        onClick={abrirModalReset}
                        data-node-id="142:2"
                    >
                        <span data-node-id="142:5">Esqueci minha senha</span>
                    </button>

                    {sucesso ? (
                        <p className="om-alert om-alert-success" role="status">
                            {sucesso}
                        </p>
                    ) : null}

                    {erro ? (
                        <p className="om-alert om-alert-error" role="alert">
                            {erro}
                        </p>
                    ) : null}
                </form>

                <div className="om-login__espacador-inferior" aria-hidden="true" />
            </section>

            {modalResetAberto ? (
                <div
                    className="om-login-reset-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="om-reset-titulo"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) fecharModalReset();
                    }}
                >
                    <div className="om-login-reset-card">
                        <div className="om-login-reset-topo">
                            <span className="om-login-reset-badge" aria-hidden="true">
                                <img src={lockKeyholeIcon} alt="" />
                            </span>
                            <button
                                type="button"
                                className="om-login-reset-fechar"
                                onClick={fecharModalReset}
                                disabled={enviandoReset}
                                aria-label="Fechar redefinição de senha"
                            >
                                <img src={xIcon} alt="" />
                            </button>
                        </div>

                        <div className="om-login-reset-cabecalho">
                            <h2 id="om-reset-titulo" className="om-login-reset-titulo">
                                Redefinir senha
                            </h2>
                            <p className="om-login-reset-subtitulo">
                                {etapaReset === "email"
                                    ? "Informe o e-mail cadastrado na sua conta para gerar o código temporário de verificação."
                                    : `Informe o código de 6 dígitos (válido por ${expiraMinutos} min) e escolha sua nova senha.`}
                            </p>
                        </div>

                        {etapaReset === "email" ? (
                            <form
                                className="om-login-reset-form"
                                onSubmit={solicitarCodigoReset}
                            >
                                <div className="om-login-reset-campo">
                                    <label htmlFor="reset-email">E-mail da conta</label>
                                    <div className="om-login__entrada">
                                        <Campo
                                            id="reset-email"
                                            type="email"
                                            value={emailReset}
                                            onChange={(e) => setEmailReset(e.target.value)}
                                            placeholder="ana.costa@email.com"
                                            autoComplete="email"
                                            required
                                        />
                                        <span className="om-login__entrada-icone">
                                            <img src={mailIcon} alt="" />
                                        </span>
                                    </div>
                                </div>

                                {erroReset ? (
                                    <p className="om-alert om-alert-error" role="alert">
                                        {erroReset}
                                    </p>
                                ) : null}

                                <div className="om-login-reset-acoes">
                                    <Botao
                                        type="button"
                                        variante="secundario"
                                        texto="Cancelar"
                                        onClick={fecharModalReset}
                                        disabled={enviandoReset}
                                    />
                                    <Botao
                                        type="submit"
                                        variante="primario"
                                        icone={arrowRightIcon}
                                        texto={
                                            enviandoReset
                                                ? "Gerando código..."
                                                : "Gerar código"
                                        }
                                        disabled={enviandoReset}
                                    />
                                </div>
                            </form>
                        ) : (
                            <form
                                className="om-login-reset-form"
                                onSubmit={confirmarNovaSenha}
                            >
                                {codigoDevGerado ? (
                                    <div className="om-login-reset-dev-box" role="status">
                                        <span>
                                            Código temporário gerado para{" "}
                                            <strong>{emailReset.trim()}</strong>:
                                        </span>
                                        <strong className="om-login-reset-dev-codigo">
                                            {codigoDevGerado}
                                        </strong>
                                    </div>
                                ) : null}

                                <div className="om-login-reset-campo">
                                    <label htmlFor="reset-codigo">
                                        Código de verificação (6 dígitos)
                                    </label>
                                    <Campo
                                        id="reset-codigo"
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={6}
                                        value={codigoReset}
                                        onChange={(e) =>
                                            setCodigoReset(
                                                e.target.value.replace(/\D/g, "").slice(0, 6),
                                            )
                                        }
                                        placeholder="000000"
                                        required
                                    />
                                </div>

                                <div className="om-login-reset-campo">
                                    <label htmlFor="reset-nova-senha">
                                        Nova senha (mín. 8 caracteres)
                                    </label>
                                    <div className="om-login__entrada">
                                        <Campo
                                            id="reset-nova-senha"
                                            type={mostrarNovaSenha ? "text" : "password"}
                                            value={novaSenhaReset}
                                            onChange={(e) => setNovaSenhaReset(e.target.value)}
                                            placeholder="••••••••••••"
                                            minLength={8}
                                            autoComplete="new-password"
                                            required
                                        />
                                        <button
                                            type="button"
                                            className="om-login__entrada-icone om-login__entrada-btn"
                                            onClick={() => setMostrarNovaSenha((prev) => !prev)}
                                            aria-label={
                                                mostrarNovaSenha
                                                    ? "Ocultar nova senha"
                                                    : "Mostrar nova senha"
                                            }
                                        >
                                            <img src={eyeOffIcon} alt="" />
                                        </button>
                                    </div>
                                </div>

                                <div className="om-login-reset-campo">
                                    <label htmlFor="reset-confirmar-senha">
                                        Confirmar nova senha
                                    </label>
                                    <Campo
                                        id="reset-confirmar-senha"
                                        type={mostrarNovaSenha ? "text" : "password"}
                                        value={confirmarSenhaReset}
                                        onChange={(e) =>
                                            setConfirmarSenhaReset(e.target.value)
                                        }
                                        placeholder="Repita a nova senha"
                                        minLength={8}
                                        autoComplete="new-password"
                                        required
                                    />
                                </div>

                                {erroReset ? (
                                    <p className="om-alert om-alert-error" role="alert">
                                        {erroReset}
                                    </p>
                                ) : null}

                                <div className="om-login-reset-acoes om-login-reset-acoes--entre">
                                    <button
                                        type="button"
                                        className="om-login-reset-trocar"
                                        onClick={() => {
                                            setEtapaReset("email");
                                            setErroReset("");
                                        }}
                                        disabled={enviandoReset}
                                    >
                                        Trocar e-mail / novo código
                                    </button>

                                    <div className="om-login-reset-acoes-dir">
                                        <Botao
                                            type="button"
                                            variante="secundario"
                                            texto="Cancelar"
                                            onClick={fecharModalReset}
                                            disabled={enviandoReset}
                                        />
                                        <Botao
                                            type="submit"
                                            variante="primario"
                                            icone={checkBtnIcon}
                                            texto={
                                                enviandoReset
                                                    ? "Salvando..."
                                                    : "Redefinir senha"
                                            }
                                            disabled={enviandoReset}
                                        />
                                    </div>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            ) : null}
        </main>
    );
}

export default Login;
