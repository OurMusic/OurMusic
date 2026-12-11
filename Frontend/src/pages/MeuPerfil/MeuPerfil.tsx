import {
    Fragment,
    useCallback,
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type FormEvent,
} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../../components/sidebar/Sidebar";
import Header from "../../components/header/Header";
import Campo from "../../components/campo/Campo";
import ModalConfirmacao from "../../components/modalConfirmacao/ModalConfirmacao";
import ModalRecorteImagem from "../../components/modalRecorteImagem/ModalRecorteImagem";
import { perfilEhAdministrador, useAuth } from "../../context/auth";
import { musicaService, usuarioService } from "../../services/ourMusicService";
import { getApiErrorMessage } from "../../services/api";
import type { MusicaResumo } from "../../types/api";
import {
    IMAGEM_PADRAO_USUARIO,
    aplicarFallbackImagem,
    formatarDataBr,
    formatarDuracao,
    obterCapaMusica,
} from "../../utils/formatters";
import arrowLeft from "../../assets/icons/arrow-left.svg";
import plusIcon from "../../assets/icons/plus.svg";
import discActive from "../../assets/icons/disc-3-active.svg";
import eyeIcon from "../../assets/icons/eye.svg";
import pencilIcon from "../../assets/icons/pencil.svg";
import trashIcon from "../../assets/icons/trash-2.svg";
import perfilAnaCosta from "../../assets/perfil-ana-costa.png";
import perfilAdmin from "../../assets/perfil-admin.png";
import "./MeuPerfil.css";

function MeuPerfil() {
    const navigate = useNavigate();
    const location = useLocation();
    const { usuario, perfil, atualizarUsuario } = useAuth();
    const ehAdmin = perfilEhAdministrador(perfil);
    const emEdicao = location.pathname.endsWith("/editar");

    const arquivoInputRef = useRef<HTMLInputElement>(null);
    const previewRecorteRef = useRef<string | null>(null);

    const [arquivoPendenteRecorte, setArquivoPendenteRecorte] = useState<File | null>(null);
    const [arquivoFotoRecortada, setArquivoFotoRecortada] = useState<File | null>(null);
    const [previewFotoRecortada, setPreviewFotoRecortada] = useState<string | null>(null);
    const [removerFotoAtual, setRemoverFotoAtual] = useState(false);

    function atualizarPreviewRecortada(novaUrl: string | null) {
        if (previewRecorteRef.current && previewRecorteRef.current !== novaUrl) {
            URL.revokeObjectURL(previewRecorteRef.current);
        }
        previewRecorteRef.current = novaUrl;
        setPreviewFotoRecortada(novaUrl);
    }

    useEffect(() => {
        return () => {
            if (previewRecorteRef.current) {
                URL.revokeObjectURL(previewRecorteRef.current);
            }
        };
    }, []);

    const [nomeEditado, setNomeEditado] = useState<string | null>(null);
    const [emailEditado, setEmailEditado] = useState<string | null>(null);
    const [senhaAtual, setSenhaAtual] = useState("");
    const [novaSenha, setNovaSenha] = useState("");
    const [confirmarSenha, setConfirmarSenha] = useState("");
    const [enviando, setEnviando] = useState(false);
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState("");

    const [minhasMusicas, setMinhasMusicas] = useState<MusicaResumo[]>([]);
    const [carregandoMusicas, setCarregandoMusicas] = useState(false);
    const [musicaParaExcluir, setMusicaParaExcluir] = useState<MusicaResumo | null>(null);
    const [excluindoMusica, setExcluindoMusica] = useState(false);

    const idUsuarioLogado = usuario?.idUsuario;

    const carregarMinhasMusicas = useCallback(async () => {
        if (ehAdmin || emEdicao || !idUsuarioLogado) return;
        setCarregandoMusicas(true);
        try {
            const resposta = await musicaService.listar({
                pagina: 1,
                tamanhoPagina: 100,
                idUsuario: idUsuarioLogado,
            });
            setMinhasMusicas(resposta.items);
        } catch (error) {
            setErro(getApiErrorMessage(error));
        } finally {
            setCarregandoMusicas(false);
        }
    }, [ehAdmin, emEdicao, idUsuarioLogado]);

    useEffect(() => {
        const timeout = window.setTimeout(() => void carregarMinhasMusicas(), 0);
        return () => window.clearTimeout(timeout);
    }, [carregarMinhasMusicas]);

    useEffect(() => {
        if (!emEdicao && location.hash === "#minhas-musicas") {
            const el = document.getElementById("minhas-musicas");
            el?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }, [emEdicao, location.hash, minhasMusicas.length]);

    async function confirmarExclusaoMusica() {
        if (!musicaParaExcluir) return;
        setExcluindoMusica(true);
        setErro("");
        setMensagem("");
        try {
            await musicaService.excluir(musicaParaExcluir.idMusica);
            setMusicaParaExcluir(null);
            setMensagem("Música excluída com sucesso.");
            await carregarMinhasMusicas();
        } catch (error) {
            setErro(getApiErrorMessage(error));
            setMusicaParaExcluir(null);
        } finally {
            setExcluindoMusica(false);
        }
    }

    const nomePadrao = ehAdmin ? "Rafael Costa" : "Ana Costa";
    const emailPadrao = ehAdmin ? "rafael.costa@email.com" : "ana.costa@email.com";

    const nome = nomeEditado ?? usuario?.nome ?? nomePadrao;
    const email = emailEditado ?? usuario?.email ?? emailPadrao;
    const rotuloPerfil = ehAdmin ? "Administrador" : "Usuário";
    const statusAtivo = usuario?.ativo !== false;

    const fotoPadrao = ehAdmin ? perfilAdmin : perfilAnaCosta;
    const fotoExibida =
        emEdicao && removerFotoAtual
            ? fotoPadrao
            : previewFotoRecortada || usuario?.imagemPerfil?.trim() || fotoPadrao;

    function limparFotoLegadaLocal() {
        try {
            localStorage.removeItem(`ourmusic_perfil_foto_${usuario?.idUsuario ?? "padrao"}`);
        } catch {
            // Ignora indisponibilidade de storage
        }
    }

    function selecionarNovaFoto(event: ChangeEvent<HTMLInputElement>) {
        const arquivo = event.target.files?.[0];
        event.target.value = "";
        if (!arquivo) return;
        setErro("");
        setArquivoPendenteRecorte(arquivo);
    }

    async function confirmarRecorteFoto(arquivoRecortado: File, previewUrl: string) {
        atualizarPreviewRecortada(previewUrl);
        setRemoverFotoAtual(false);
        setArquivoPendenteRecorte(null);

        if (!usuario) {
            setArquivoFotoRecortada(arquivoRecortado);
            return;
        }

        setEnviando(true);
        setErro("");
        setMensagem("");
        try {
            await usuarioService.atualizar(usuario.idUsuario, {
                nome: nome.trim(),
                email: email.trim(),
                arquivoImagem: arquivoRecortado,
            });
            limparFotoLegadaLocal();
            await atualizarUsuario();
            setArquivoFotoRecortada(null);
            atualizarPreviewRecortada(null);
            setMensagem("Foto de perfil enviada e salva com sucesso.");
        } catch (error) {
            // Mantém em memória para tentar novamente no botão Salvar alterações
            setArquivoFotoRecortada(arquivoRecortado);
            setErro(getApiErrorMessage(error));
        } finally {
            setEnviando(false);
        }
    }

    async function removerFoto() {
        setArquivoFotoRecortada(null);
        atualizarPreviewRecortada(null);

        if (!usuario || !usuario.imagemPerfil) {
            setRemoverFotoAtual(true);
            limparFotoLegadaLocal();
            return;
        }

        setEnviando(true);
        setErro("");
        setMensagem("");
        try {
            await usuarioService.atualizar(usuario.idUsuario, {
                nome: nome.trim(),
                email: email.trim(),
                removerImagem: true,
            });
            limparFotoLegadaLocal();
            await atualizarUsuario();
            setRemoverFotoAtual(false);
            setMensagem("Foto de perfil removida com sucesso.");
        } catch (error) {
            setRemoverFotoAtual(true);
            setErro(getApiErrorMessage(error));
        } finally {
            setEnviando(false);
        }
    }

    function cancelarEdicao() {
        setNomeEditado(null);
        setEmailEditado(null);
        setSenhaAtual("");
        setNovaSenha("");
        setConfirmarSenha("");
        setArquivoPendenteRecorte(null);
        setArquivoFotoRecortada(null);
        atualizarPreviewRecortada(null);
        setRemoverFotoAtual(false);
        setErro("");
        navigate("/perfil");
    }

    async function salvarPerfil(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!usuario) return;

        setErro("");
        setMensagem("");

        if (novaSenha && novaSenha.length < 8) {
            setErro("A nova senha deve ter no mínimo 8 caracteres.");
            return;
        }

        if (novaSenha && novaSenha !== confirmarSenha) {
            setErro("A confirmação de senha não coincide com a nova senha.");
            return;
        }

        setEnviando(true);
        try {
            await usuarioService.atualizar(usuario.idUsuario, {
                nome: nome.trim(),
                email: email.trim(),
                senha: novaSenha.trim() ? novaSenha : undefined,
                arquivoImagem: arquivoFotoRecortada,
                removerImagem: removerFotoAtual,
            });
            limparFotoLegadaLocal();
            await atualizarUsuario();
            setNomeEditado(null);
            setEmailEditado(null);
            setSenhaAtual("");
            setNovaSenha("");
            setConfirmarSenha("");
            setArquivoFotoRecortada(null);
            atualizarPreviewRecortada(null);
            setRemoverFotoAtual(false);
            setMensagem("Perfil atualizado com sucesso.");
            navigate("/perfil");
        } catch (error) {
            setErro(getApiErrorMessage(error));
        } finally {
            setEnviando(false);
        }
    }

    const nodeIdRaiz = emEdicao
        ? ehAdmin
            ? "21:894"
            : "21:699"
        : ehAdmin
          ? "21:802"
          : "21:608";

    return (
        <div
            className="om-app-shell om-fade-in-page"
            data-node-id={nodeIdRaiz}
            data-name={emEdicao ? "Editar meu perfil" : "Meu perfil"}
        >
            <Sidebar itemAtivo="perfil" />

            <div className="om-main-area">
                <Header />

                <main className="om-page-content om-perfil">
                    {mensagem ? (
                        <p className="om-alert om-alert-success" role="status">
                            {mensagem}
                        </p>
                    ) : null}

                    {erro ? (
                        <p className="om-alert om-alert-error" role="alert">
                            {erro}
                        </p>
                    ) : null}

                    {!emEdicao ? (
                        <Fragment key="perfil-visao">
                            <section
                                className="om-perfil__topo om-stagger-1"
                                data-node-id={ehAdmin ? "21:844" : "21:650"}
                            >
                                <div
                                    className="om-perfil__apresentacao"
                                    data-node-id={ehAdmin ? "21:845" : "21:651"}
                                >
                                    {!ehAdmin ? (
                                        <p
                                            className="om-perfil__contexto"
                                            data-node-id="21:652"
                                        >
                                            SUA CONTA
                                        </p>
                                    ) : null}
                                    <h1
                                        className="om-perfil__titulo"
                                        data-node-id={ehAdmin ? "21:847" : "21:653"}
                                    >
                                        Meu perfil
                                    </h1>
                                </div>

                                <button
                                    type="button"
                                    className="om-perfil__btn-primario-topo"
                                    onClick={() => navigate("/perfil/editar")}
                                    data-node-id={ehAdmin ? "21:849" : "21:655"}
                                >
                                    Editar perfil
                                </button>
                            </section>

                            <section
                                className="om-perfil__grade"
                                data-node-id={ehAdmin ? "21:851" : "21:657"}
                            >
                                <aside
                                    className="om-perfil__card-identificacao om-stagger-2 om-hover-lift"
                                    data-node-id={ehAdmin ? "21:852" : "21:658"}
                                >
                                    <div
                                        className="om-perfil__avatar-grande"
                                        data-node-id={ehAdmin ? "21:853" : "21:659"}
                                    >
                                        <img src={fotoExibida} alt={`Foto de perfil de ${nome}`} />
                                    </div>

                                    <h2
                                        className="om-perfil__identificacao-nome"
                                        data-node-id={ehAdmin ? "21:854" : "21:660"}
                                    >
                                        {nome}
                                    </h2>

                                    <span
                                        className="om-perfil__badge-perfil"
                                        data-node-id={ehAdmin ? "21:855" : "21:661"}
                                    >
                                        {rotuloPerfil}
                                    </span>

                                    <p
                                        className="om-perfil__identificacao-email"
                                        data-node-id={ehAdmin ? "21:857" : "21:663"}
                                    >
                                        {email}
                                    </p>

                                    <div
                                        className="om-perfil__divisor"
                                        data-node-id={ehAdmin ? "21:858" : "21:664"}
                                    />

                                    <p
                                        className="om-perfil__status-conta"
                                        data-node-id={ehAdmin ? "21:859" : "21:665"}
                                    >
                                        {statusAtivo ? "Conta ativa" : "Conta inativa"}
                                    </p>

                                    <p
                                        className="om-perfil__desde"
                                        data-node-id={ehAdmin ? "21:860" : "21:666"}
                                    >
                                        Na OurMusic desde novembro de 2026
                                    </p>
                                </aside>

                                <div
                                    className="om-perfil__col-direita om-stagger-3 om-stagger-cards"
                                    data-node-id={ehAdmin ? "21:861" : "21:667"}
                                >
                                    <section
                                        className="om-perfil__card om-hover-lift"
                                        data-node-id={ehAdmin ? "21:862" : "21:668"}
                                    >
                                        <h2
                                            className="om-perfil__card-titulo"
                                            data-node-id={ehAdmin ? "21:863" : "21:669"}
                                        >
                                            Informações pessoais
                                        </h2>

                                        <div
                                            className="om-perfil__divisor"
                                            data-node-id={ehAdmin ? "21:864" : "21:670"}
                                        />

                                        <div
                                            className="om-perfil__info-dupla"
                                            data-node-id={ehAdmin ? "21:865" : "21:671"}
                                        >
                                            <div className="om-perfil__info-item">
                                                <span className="om-perfil__info-rotulo">
                                                    Nome completo
                                                </span>
                                                <strong className="om-perfil__info-valor">
                                                    {nome}
                                                </strong>
                                            </div>
                                            <div className="om-perfil__info-item">
                                                <span className="om-perfil__info-rotulo">
                                                    E-mail
                                                </span>
                                                <strong className="om-perfil__info-valor">
                                                    {email}
                                                </strong>
                                            </div>
                                        </div>

                                        <div
                                            className="om-perfil__info-dupla"
                                            data-node-id={ehAdmin ? "21:872" : "21:678"}
                                        >
                                            <div className="om-perfil__info-item">
                                                <span className="om-perfil__info-rotulo">
                                                    Nivel de acesso
                                                </span>
                                                <strong className="om-perfil__info-valor">
                                                    {rotuloPerfil}
                                                </strong>
                                            </div>
                                            <div className="om-perfil__info-item">
                                                <span className="om-perfil__info-rotulo">
                                                    Status da conta
                                                </span>
                                                <strong className="om-perfil__info-valor">
                                                    {statusAtivo ? "Ativo" : "Inativo"}
                                                </strong>
                                            </div>
                                        </div>
                                    </section>

                                    <section
                                        className="om-perfil__card om-perfil__card--permissoes om-hover-lift"
                                        data-node-id={ehAdmin ? "21:879" : "21:685"}
                                    >
                                        <h2
                                            className="om-perfil__card-titulo"
                                            data-node-id={ehAdmin ? "21:880" : "21:686"}
                                        >
                                            Seu acesso na OurMusic
                                        </h2>

                                        <p
                                            className="om-perfil__permissoes-intro"
                                            data-node-id={ehAdmin ? "21:881" : "21:687"}
                                        >
                                            Com seu perfil de usuário, você pode:
                                        </p>

                                        <div
                                            className="om-perfil__permissoes-lista"
                                            data-node-id={ehAdmin ? "21:882" : "21:688"}
                                        >
                                            {ehAdmin ? (
                                                <>
                                                    <p>
                                                        {
                                                            "•  Explorar o catálogo e pesquisar por título ou gênero."
                                                        }
                                                    </p>
                                                    <p>
                                                        {
                                                            "•  Cadastrar músicas e excluir musicas da plataforma."
                                                        }
                                                    </p>
                                                    <p>
                                                        {
                                                            "•  Cadastrar generos e editar generos da plataforma."
                                                        }
                                                    </p>
                                                    <p>
                                                        {
                                                            "•  Excluir, Consultar e editar perfis da plataforma."
                                                        }
                                                    </p>
                                                </>
                                            ) : (
                                                <>
                                                    <p>
                                                        {
                                                            "•  Explorar o catálogo e pesquisar por título ou gênero."
                                                        }
                                                    </p>
                                                    <p>
                                                        {
                                                            "•  Cadastrar músicas e excluir apenas as suas."
                                                        }
                                                    </p>
                                                    <p>
                                                        {"•  Consultar e editar seu próprio perfil."}
                                                    </p>
                                                </>
                                            )}
                                        </div>

                                        <div
                                            className="om-perfil__divisor"
                                            data-node-id={ehAdmin ? "21:883" : "21:689"}
                                        />
                                        {!ehAdmin ? (
                                            <p
                                                className="om-perfil__permissoes-rodape"
                                                data-node-id="21:690"
                                            >
                                                Seu perfil de acesso é definido pela
                                                administração.
                                            </p>
                                        ) : null}
                                    </section>
                                </div>
                            </section>

                            {!ehAdmin ? (
                                <section
                                    id="minhas-musicas"
                                    className="om-perfil__minhas-musicas om-stagger-4"
                                    data-node-id={minhasMusicas.length > 0 ? "122:92" : "122:185"}
                                >
                                    <div
                                        className="om-perfil__minhas-topo"
                                        data-node-id={minhasMusicas.length > 0 ? "122:93" : "122:186"}
                                    >
                                        <div className="om-perfil__minhas-apresentacao">
                                            {minhasMusicas.length === 0 && !carregandoMusicas ? (
                                                <p
                                                    className="om-perfil__minhas-contexto"
                                                    data-node-id="122:188"
                                                >
                                                    SEU REPERTÓRIO NA PLATAFORMA
                                                </p>
                                            ) : null}
                                            <div className="om-perfil__minhas-titulo-linha">
                                                <h2
                                                    className="om-perfil__minhas-titulo"
                                                    data-node-id="122:97"
                                                >
                                                    Músicas cadastradas por você
                                                </h2>
                                                {minhasMusicas.length === 0 && !carregandoMusicas ? (
                                                    <span
                                                        className="om-perfil__minhas-badge"
                                                        data-node-id="122:191"
                                                    >
                                                        0 músicas
                                                    </span>
                                                ) : null}
                                            </div>
                                            {minhasMusicas.length === 0 && !carregandoMusicas ? (
                                                <p
                                                    className="om-perfil__minhas-sub"
                                                    data-node-id="122:193"
                                                >
                                                    As músicas que você adicionar ao catálogo
                                                    aparecerão organizadas nesta seção.
                                                </p>
                                            ) : null}
                                        </div>

                                        {minhasMusicas.length > 0 ? (
                                            <button
                                                type="button"
                                                className="om-perfil__minhas-btn-novo"
                                                onClick={() => navigate("/musicas/nova")}
                                                data-node-id="122:101"
                                            >
                                                <img src={plusIcon} alt="" />
                                                <span>Cadastrar música</span>
                                            </button>
                                        ) : null}
                                    </div>

                                    {carregandoMusicas && minhasMusicas.length === 0 ? (
                                        <div className="om-perfil__minhas-vazio">
                                            <p className="om-perfil__minhas-vazio-desc">
                                                Carregando suas músicas...
                                            </p>
                                        </div>
                                    ) : minhasMusicas.length === 0 ? (
                                        <div
                                            className="om-perfil__minhas-vazio om-hover-lift"
                                            data-node-id="122:194"
                                        >
                                            <span className="om-perfil__minhas-vazio-icone">
                                                <img src={discActive} alt="" />
                                            </span>
                                            <h3
                                                className="om-perfil__minhas-vazio-titulo"
                                                data-node-id="122:199"
                                            >
                                                Você ainda não cadastrou nenhuma música
                                            </h3>
                                            <p
                                                className="om-perfil__minhas-vazio-desc"
                                                data-node-id="122:200"
                                            >
                                                Comece a contribuir com o acervo OurMusic
                                                cadastrando sua primeira faixa. Você poderá
                                                visualizar detalhes, editar informações ou
                                                remover seus envios quando quiser.
                                            </p>
                                            <button
                                                type="button"
                                                className="om-perfil__minhas-btn-primeira"
                                                onClick={() => navigate("/musicas/nova")}
                                                data-node-id="122:201"
                                            >
                                                <img src={plusIcon} alt="" />
                                                <span>Cadastrar primeira música</span>
                                            </button>
                                        </div>
                                    ) : (
                                        <div
                                            className="om-perfil__minhas-tabela"
                                            data-node-id="122:105"
                                        >
                                            <div
                                                className="om-perfil__minhas-cabecalho"
                                                data-node-id="122:106"
                                            >
                                                <span className="om-perfil__col-musica">
                                                    MÚSICA E ARTISTA
                                                </span>
                                                <span className="om-perfil__col-genero">
                                                    GÊNERO
                                                </span>
                                                <span className="om-perfil__col-cadastro">
                                                    CADASTRO
                                                </span>
                                                <span className="om-perfil__col-duracao">
                                                    DURAÇÃO
                                                </span>
                                                <span className="om-perfil__col-status">
                                                    STATUS
                                                </span>
                                                <span className="om-perfil__col-acoes">
                                                    AÇÕES
                                                </span>
                                            </div>

                                            <div className="om-stagger-rows">
                                                {minhasMusicas.map((musica, idx) => {
                                                    const capa = obterCapaMusica(
                                                        musica.imagemCapa,
                                                        idx,
                                                    );
                                                    const generoNome =
                                                        musica.generos[0]?.nome || "Sem gênero";
                                                    const dataBr = formatarDataBr(
                                                        musica.dataLancamento,
                                                    );
                                                    const duracaoFmt = formatarDuracao(
                                                        musica.duracao,
                                                    );

                                                    return (
                                                        <div
                                                            key={musica.idMusica}
                                                            className={`om-perfil__minhas-linha ${idx === 0 ? "om-perfil__minhas-linha--destaque" : ""}`}
                                                        >
                                                            <div className="om-perfil__minhas-info">
                                                                <div className="om-perfil__minhas-capa">
                                                                    <img
                                                                        src={capa}
                                                                        alt={musica.titulo}
                                                                    />
                                                                </div>
                                                                <div className="om-perfil__minhas-id">
                                                                    <span className="om-perfil__minhas-nome">
                                                                        {musica.titulo}
                                                                    </span>
                                                                    <span className="om-perfil__minhas-autor om-only-desktop">
                                                                        {musica.artista} · Cadastrada por você
                                                                    </span>
                                                                    <span className="om-perfil__minhas-meta-mobile om-only-mobile">
                                                                        {`${musica.artista}  ·  ${dataBr}  ·  ${duracaoFmt}`}
                                                                    </span>
                                                                    <div className="om-perfil__minhas-tags-mobile om-only-mobile">
                                                                        <span className="om-perfil__minhas-tag-genero">
                                                                            {generoNome}
                                                                        </span>
                                                                        <span className="om-perfil__status-pill">
                                                                            Publicada
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <span className="om-perfil__cel-genero">
                                                                {generoNome}
                                                            </span>

                                                            <span className="om-perfil__cel-cadastro">
                                                                {dataBr}
                                                            </span>

                                                            <span className="om-perfil__cel-duracao">
                                                                {duracaoFmt}
                                                            </span>

                                                            <div className="om-perfil__cel-status">
                                                                <span className="om-perfil__status-pill">
                                                                    Publicada
                                                                </span>
                                                            </div>

                                                            <div className="om-perfil__minhas-acoes">
                                                                <Link
                                                                    to={`/musicas/${musica.idMusica}`}
                                                                    className="om-perfil__minhas-acao-btn"
                                                                    aria-label={`Visualizar ${musica.titulo}`}
                                                                >
                                                                    <img src={eyeIcon} alt="" />
                                                                    <span className="om-perfil__minhas-acao-texto">
                                                                        Visualizar
                                                                    </span>
                                                                </Link>
                                                                <Link
                                                                    to={`/musicas/editar/${musica.idMusica}`}
                                                                    className="om-perfil__minhas-acao-btn"
                                                                    aria-label={`Editar ${musica.titulo}`}
                                                                >
                                                                    <img src={pencilIcon} alt="" />
                                                                    <span className="om-perfil__minhas-acao-texto">
                                                                        Editar
                                                                    </span>
                                                                </Link>
                                                                <button
                                                                    type="button"
                                                                    className="om-perfil__minhas-acao-btn om-perfil__minhas-acao-btn--excluir"
                                                                    aria-label={`Excluir ${musica.titulo}`}
                                                                    onClick={() =>
                                                                        setMusicaParaExcluir(musica)
                                                                    }
                                                                >
                                                                    <img src={trashIcon} alt="" />
                                                                    <span className="om-perfil__minhas-acao-texto">
                                                                        Excluir
                                                                    </span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            <div
                                                className="om-perfil__minhas-rodape"
                                                data-node-id="122:182"
                                            >
                                                <span>
                                                    Mostrando 1–{minhasMusicas.length} de{" "}
                                                    {minhasMusicas.length}{" "}
                                                    {minhasMusicas.length === 1
                                                        ? "música cadastrada"
                                                        : "músicas cadastradas"}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </section>
                            ) : null}
                        </Fragment>
                    ) : (
                        <form
                            key="perfil-edicao"
                            className="om-perfil__edicao-form"
                            onSubmit={salvarPerfil}
                            data-node-id={ehAdmin ? "21:935" : "21:740"}
                        >
                            <div
                                className="om-perfil__edicao-cabecalho om-stagger-1"
                                data-node-id={ehAdmin ? "21:936" : "21:741"}
                            >
                                <Link
                                    to="/perfil"
                                    className="om-perfil__voltar"
                                    data-node-id={ehAdmin ? "21:937" : "21:742"}
                                >
                                    <img src={arrowLeft} alt="" />
                                    <span data-node-id={ehAdmin ? "21:940" : "21:745"}>
                                        Voltar para meu perfil
                                    </span>
                                </Link>

                                <h1
                                    className="om-perfil__titulo"
                                    data-node-id={ehAdmin ? "21:941" : "21:746"}
                                >
                                    Editar meu perfil
                                </h1>
                            </div>

                            <div
                                className="om-perfil__grade"
                                data-node-id={ehAdmin ? "21:943" : "21:748"}
                            >
                                <aside
                                    className="om-perfil__col-esquerda-edicao om-stagger-2 om-stagger-cards"
                                    data-node-id={ehAdmin ? "21:944" : "21:749"}
                                >
                                    <div
                                        className="om-perfil__card om-hover-lift"
                                        data-node-id={ehAdmin ? "21:945" : "21:750"}
                                    >
                                        <h2
                                            className="om-perfil__card-titulo"
                                            data-node-id={ehAdmin ? "21:946" : "21:751"}
                                        >
                                            Foto de perfil
                                        </h2>

                                        <div
                                            className="om-perfil__retrato-bloco"
                                            data-node-id={ehAdmin ? "21:947" : "21:752"}
                                        >
                                            <div
                                                className="om-perfil__avatar-grande"
                                                data-node-id={ehAdmin ? "21:1019" : "21:753"}
                                            >
                                                <img
                                                    src={fotoExibida}
                                                    onError={aplicarFallbackImagem(
                                                        IMAGEM_PADRAO_USUARIO,
                                                    )}
                                                    alt={`Foto de perfil de ${nome}`}
                                                />
                                            </div>

                                            <button
                                                type="button"
                                                className="om-perfil__btn-alterar-foto"
                                                onClick={() => arquivoInputRef.current?.click()}
                                                data-node-id={ehAdmin ? "21:949" : "21:754"}
                                            >
                                                Alterar foto
                                            </button>

                                            <button
                                                type="button"
                                                className="om-perfil__btn-remover-foto"
                                                onClick={() => void removerFoto()}
                                                disabled={enviando}
                                                data-node-id={ehAdmin ? "21:951" : "21:756"}
                                            >
                                                Remover foto
                                            </button>

                                            <input
                                                ref={arquivoInputRef}
                                                type="file"
                                                accept="image/jpeg,image/png,image/*"
                                                className="visually-hidden"
                                                onChange={selecionarNovaFoto}
                                            />
                                        </div>

                                        <div
                                            className="om-perfil__foto-ajuda"
                                            data-node-id={ehAdmin ? "21:952" : "21:757"}
                                        >
                                            <p>JPG ou PNG de até 5 MB.</p>
                                            <p>Recomendado: 400 × 400 px.</p>
                                        </div>
                                    </div>

                                    <div
                                        className="om-perfil__card om-hover-lift"
                                        data-node-id={ehAdmin ? "21:953" : "21:758"}
                                    >
                                        <h2
                                            className="om-perfil__card-titulo-menor"
                                            data-node-id={ehAdmin ? "21:954" : "21:759"}
                                        >
                                            Seu perfil de acesso
                                        </h2>

                                        <p
                                            className="om-perfil__acesso-resumo"
                                            data-node-id={ehAdmin ? "21:955" : "21:760"}
                                        >
                                            {rotuloPerfil} ·{" "}
                                            {statusAtivo ? "Conta ativa" : "Conta inativa"}
                                        </p>

                                        <p
                                            className="om-perfil__acesso-aviso"
                                            data-node-id={ehAdmin ? "21:956" : "21:761"}
                                        >
                                            Apenas a administração pode alterar seu perfil de
                                            acesso ou o status da conta.
                                        </p>
                                    </div>
                                </aside>

                                <div
                                    className="om-perfil__col-direita om-stagger-3 om-stagger-cards"
                                    data-node-id={ehAdmin ? "21:957" : "21:762"}
                                >
                                    <section
                                        className="om-perfil__card om-hover-lift"
                                        data-node-id={ehAdmin ? "21:958" : "21:763"}
                                    >
                                        <div
                                            className="om-perfil__grupo-topo"
                                            data-node-id={ehAdmin ? "21:959" : "21:764"}
                                        >
                                            <h2 className="om-perfil__card-titulo">
                                                Dados pessoais
                                            </h2>
                                            <span>* Campos obrigatórios</span>
                                        </div>

                                        <div
                                            className="om-perfil__campo"
                                            data-node-id={ehAdmin ? "21:962" : "21:767"}
                                        >
                                            <label htmlFor="perfil-nome">
                                                Nome completo *
                                            </label>
                                            <Campo
                                                id="perfil-nome"
                                                value={nome}
                                                onChange={(e) => setNomeEditado(e.target.value)}
                                                placeholder={nomePadrao}
                                                maxLength={100}
                                                required
                                            />
                                        </div>

                                        <div
                                            className="om-perfil__campo"
                                            data-node-id={ehAdmin ? "21:966" : "21:771"}
                                        >
                                            <label htmlFor="perfil-email">E-mail *</label>
                                            <Campo
                                                id="perfil-email"
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmailEditado(e.target.value)}
                                                placeholder={emailPadrao}
                                                maxLength={50}
                                                required
                                            />
                                            <span
                                                className="om-perfil__ajuda"
                                                data-node-id={ehAdmin ? "21:970" : "21:775"}
                                            >
                                                Use um endereço de e-mail único ao qual você tenha
                                                acesso.
                                            </span>
                                        </div>
                                    </section>

                                    <section
                                        className="om-perfil__card om-hover-lift"
                                        data-node-id={ehAdmin ? "21:971" : "21:776"}
                                    >
                                        <h2
                                            className="om-perfil__card-titulo"
                                            data-node-id={ehAdmin ? "21:973" : "21:778"}
                                        >
                                            Alterar senha
                                        </h2>

                                        <p
                                            className="om-perfil__senha-sub"
                                            data-node-id={ehAdmin ? "21:974" : "21:779"}
                                        >
                                            Preencha apenas se quiser trocar sua senha.
                                        </p>

                                        <div
                                            className="om-perfil__campo"
                                            data-node-id={ehAdmin ? "21:975" : "21:780"}
                                        >
                                            <label htmlFor="perfil-senha-atual">
                                                Senha atual
                                            </label>
                                            <Campo
                                                id="perfil-senha-atual"
                                                type="password"
                                                value={senhaAtual}
                                                onChange={(e) => setSenhaAtual(e.target.value)}
                                                placeholder="Digite sua senha atual"
                                            />
                                        </div>

                                        <div
                                            className="om-perfil__linha-dupla"
                                            data-node-id={ehAdmin ? "21:979" : "21:784"}
                                        >
                                            <div className="om-perfil__campo">
                                                <label htmlFor="perfil-nova-senha">
                                                    Nova senha
                                                </label>
                                                <Campo
                                                    id="perfil-nova-senha"
                                                    type="password"
                                                    value={novaSenha}
                                                    onChange={(e) => setNovaSenha(e.target.value)}
                                                    placeholder="Crie uma nova senha"
                                                    minLength={8}
                                                />
                                            </div>

                                            <div className="om-perfil__campo">
                                                <label htmlFor="perfil-confirmar-senha">
                                                    Confirmar nova senha
                                                </label>
                                                <Campo
                                                    id="perfil-confirmar-senha"
                                                    type="password"
                                                    value={confirmarSenha}
                                                    onChange={(e) =>
                                                        setConfirmarSenha(e.target.value)
                                                    }
                                                    placeholder="Repita a nova senha"
                                                />
                                            </div>
                                        </div>

                                        <p
                                            className="om-perfil__ajuda"
                                            data-node-id={ehAdmin ? "21:988" : "21:793"}
                                        >
                                            Use no mínimo 8 caracteres, com letras e números.
                                        </p>
                                    </section>
                                </div>
                            </div>

                            <div
                                className="om-perfil__divisor om-stagger-4"
                                data-node-id={ehAdmin ? "21:989" : "21:794"}
                            />

                            <div
                                className="om-perfil__edicao-acoes om-stagger-4"
                                data-node-id={ehAdmin ? "21:990" : "21:795"}
                            >
                                <p
                                    className="om-perfil__edicao-acoes-texto"
                                    data-node-id={ehAdmin ? "21:991" : "21:796"}
                                >
                                    As alterações serão aplicadas ao seu próprio perfil.
                                </p>

                                <button
                                    type="button"
                                    className="om-perfil__btn-cancelar"
                                    onClick={cancelarEdicao}
                                    disabled={enviando}
                                    data-node-id={ehAdmin ? "21:992" : "21:797"}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className="om-perfil__btn-salvar"
                                    disabled={enviando}
                                    data-node-id={ehAdmin ? "21:994" : "21:799"}
                                >
                                    {enviando ? "Salvando..." : "Salvar alterações"}
                                </button>
                            </div>
                        </form>
                    )}

                    <ModalConfirmacao
                        show={Boolean(musicaParaExcluir)}
                        titulo="Excluir esta música?"
                        mensagem="Esta ação removerá a música e seus vínculos em MusicaGenero (Admin exclui qualquer música; Usuário exclui apenas as próprias)."
                        itemTitulo={musicaParaExcluir?.titulo}
                        itemSubtitulo={
                            musicaParaExcluir
                                ? `${musicaParaExcluir.artista} · ${musicaParaExcluir.generos[0]?.nome || "Catálogo"} · ${formatarDuracao(musicaParaExcluir.duracao)}`
                                : ""
                        }
                        itemImagem={obterCapaMusica(
                            musicaParaExcluir?.imagemCapa,
                            musicaParaExcluir?.idMusica || 0,
                        )}
                        avisoPermanente="Esta ação é permanente e não pode ser desfeita."
                        textoConfirmar={
                            excluindoMusica ? "Excluindo..." : "Sim, excluir música"
                        }
                        textoCancelar="Cancelar"
                        enviando={excluindoMusica}
                        onClose={() => setMusicaParaExcluir(null)}
                        onConfirm={() => void confirmarExclusaoMusica()}
                    />
                    <ModalRecorteImagem
                        arquivo={arquivoPendenteRecorte}
                        formato="circular"
                        titulo="Confirmar foto de perfil"
                        subtitulo="Ajuste o enquadramento circular antes de salvar sua foto."
                        onCancelar={() => setArquivoPendenteRecorte(null)}
                        onConfirmar={(arq, url) => void confirmarRecorteFoto(arq, url)}
                    />
                </main>
            </div>
        </div>
    );
}

export default MeuPerfil;
