import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { perfilEhAdministrador, useAuth } from "../../context/auth";
import { IMAGEM_PADRAO_USUARIO, aplicarFallbackImagem, obterIniciais } from "../../utils/formatters";
import shieldCheckSm from "../../assets/icons/shield-check-sm.svg";
import chevronDownSm from "../../assets/icons/chevron-down-sm.svg";
import audioLinesMobile from "../../assets/icons/audio-lines-mobile.svg";
import logOutIcon from "../../assets/icons/log-out.svg";
import searchIcon from "../../assets/icons/search.svg";
import userIcon from "../../assets/icons/user.svg";
import userActiveIcon from "../../assets/icons/user-active.svg";
import disc3Icon from "../../assets/icons/disc-3.svg";
import circlePlusIcon from "../../assets/icons/circle-plus.svg";
import usersIcon from "../../assets/icons/users.svg";
import tagIcon from "../../assets/icons/tag.svg";
import settingsIcon from "../../assets/icons/settings.svg";
import avatarAnaCosta from "../../assets/avatar-ana-costa.png";
import perfilAdmin from "../../assets/perfil-admin.png";
import "./Header.css";

interface HeaderProps {
    caminhoAtual?: string;
    estiloConta?: "auto" | "admin" | "usuario";
    nomePadrao?: string;
    iniciaisPadrao?: string;
    buscaValor?: string;
    buscaPlaceholder?: string;
    onBuscaChange?: (valor: string) => void;
}

function Header({
    caminhoAtual,
    estiloConta = "auto",
    nomePadrao,
    iniciaisPadrao,
    buscaValor = "",
    buscaPlaceholder = "Buscar músicas ou artistas...",
    onBuscaChange,
}: HeaderProps) {
    const { usuario, perfil, autenticado, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [menuAberto, setMenuAberto] = useState(false);
    const desktopMenuRef = useRef<HTMLDivElement>(null);
    const mobileMenuRef = useRef<HTMLDivElement>(null);

    const ehAdminReal = autenticado && perfilEhAdministrador(perfil);
    const mostrarComoAdmin =
        estiloConta === "admin"
            ? true
            : estiloConta === "usuario"
              ? false
              : ehAdminReal;

    const nomeExibido =
        usuario?.nome || nomePadrao || (mostrarComoAdmin ? "Rafael Costa" : "Ana Costa");
    const emailExibido =
        usuario?.email ||
        (mostrarComoAdmin ? "rafael@OurMusic.com.br" : "ana.costa@email.com");
    const iniciais = usuario?.nome
        ? obterIniciais(usuario.nome)
        : iniciaisPadrao || (mostrarComoAdmin ? "RC" : "AC");

    const fotoBanco = usuario?.imagemPerfil?.trim() || null;
    const avatarUsuarioFoto = mostrarComoAdmin
        ? fotoBanco
        : fotoBanco || avatarAnaCosta;
    const avatarPopover =
        fotoBanco || (mostrarComoAdmin ? perfilAdmin : avatarAnaCosta);

    useEffect(() => {
        function fecharFora(event: MouseEvent) {
            const target = event.target as Node;
            const clicouDesktop = desktopMenuRef.current?.contains(target) ?? false;
            const clicouMobile = mobileMenuRef.current?.contains(target) ?? false;
            if (!clicouDesktop && !clicouMobile) {
                setMenuAberto(false);
            }
        }
        document.addEventListener("mousedown", fecharFora);
        return () => document.removeEventListener("mousedown", fecharFora);
    }, []);

    async function sair() {
        setMenuAberto(false);
        await logout();
        navigate("/login");
    }

    function itemAtivo(caminho: string, incluirHash?: string) {
        if (incluirHash) {
            return location.pathname === caminho && location.hash === incluirHash;
        }
        return location.pathname === caminho && !location.hash;
    }

    function renderPopover(mobile = false) {
        return (
            <div
                className={`om-topbar__dropdown ${mobile ? "om-topbar__dropdown--mobile" : ""}`}
                role="menu"
            >
                <div className="om-topbar__popover-header">
                    <div className="om-topbar__popover-avatar">
                        <img
                            src={avatarPopover}
                            onError={aplicarFallbackImagem(IMAGEM_PADRAO_USUARIO)}
                            alt={nomeExibido}
                        />
                    </div>
                    <div className="om-topbar__popover-identidade">
                        <strong className="om-topbar__popover-nome">
                            {nomeExibido}
                        </strong>
                        <span className="om-topbar__popover-email">
                            {emailExibido}
                        </span>
                        <span className="om-topbar__popover-role">
                            {mostrarComoAdmin ? "Administrador · Ativo" : "Usuário · Ativo"}
                        </span>
                    </div>
                </div>

                <div className="om-topbar__dropdown-divider" />

                <div className="om-topbar__popover-opcoes">
                    <Link
                        to="/perfil"
                        className={`om-topbar__dropdown-item ${itemAtivo("/perfil") ? "om-topbar__dropdown-item--ativo" : ""}`}
                        onClick={() => setMenuAberto(false)}
                    >
                        <img
                            src={itemAtivo("/perfil") ? userActiveIcon : userIcon}
                            alt=""
                        />
                        <span>Meu perfil</span>
                    </Link>

                    {!ehAdminReal ? (
                        <>
                            <Link
                                to="/perfil#minhas-musicas"
                                className={`om-topbar__dropdown-item ${itemAtivo("/perfil", "#minhas-musicas") ? "om-topbar__dropdown-item--ativo" : ""}`}
                                onClick={() => setMenuAberto(false)}
                            >
                                <img src={disc3Icon} alt="" />
                                <span>Minhas músicas</span>
                            </Link>
                            <Link
                                to="/musicas/nova"
                                className={`om-topbar__dropdown-item ${itemAtivo("/musicas/nova") ? "om-topbar__dropdown-item--ativo" : ""}`}
                                onClick={() => setMenuAberto(false)}
                            >
                                <img src={circlePlusIcon} alt="" />
                                <span>Cadastrar música</span>
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/admin/musicas"
                                className={`om-topbar__dropdown-item ${itemAtivo("/admin/musicas") ? "om-topbar__dropdown-item--ativo" : ""}`}
                                onClick={() => setMenuAberto(false)}
                            >
                                <img src={disc3Icon} alt="" />
                                <span>Gestão de músicas</span>
                            </Link>
                            <Link
                                to="/usuarios"
                                className={`om-topbar__dropdown-item ${itemAtivo("/usuarios") ? "om-topbar__dropdown-item--ativo" : ""}`}
                                onClick={() => setMenuAberto(false)}
                            >
                                <img src={usersIcon} alt="" />
                                <span>Gerenciar usuários</span>
                            </Link>
                            <Link
                                to="/admin/generos"
                                className={`om-topbar__dropdown-item ${itemAtivo("/admin/generos") ? "om-topbar__dropdown-item--ativo" : ""}`}
                                onClick={() => setMenuAberto(false)}
                            >
                                <img src={tagIcon} alt="" />
                                <span>Gêneros musicais</span>
                            </Link>
                        </>
                    )}

                    <Link
                        to="/perfil/editar"
                        className={`om-topbar__dropdown-item ${itemAtivo("/perfil/editar") ? "om-topbar__dropdown-item--ativo" : ""}`}
                        onClick={() => setMenuAberto(false)}
                    >
                        <img src={settingsIcon} alt="" />
                        <span>{"Editar conta & senha"}</span>
                    </Link>
                </div>

                <div className="om-topbar__dropdown-divider" />

                <div className="om-topbar__popover-sair">
                    <button
                        type="button"
                        className="om-topbar__dropdown-item om-topbar__dropdown-item--danger"
                        onClick={() => void sair()}
                    >
                        <img src={logOutIcon} alt="" />
                        <span>Sair da conta</span>
                    </button>
                </div>
            </div>
        );
    }

    return (
        <>
            <header className="om-topbar" data-name="Barra superior">
                <div className="om-topbar__esquerda">
                    {caminhoAtual ? (
                        <div className="om-topbar__caminho" data-name="Caminho">
                            <Link to="/catalogo" className="om-topbar__caminho-raiz">
                                OurMusic
                            </Link>
                            <span className="om-topbar__caminho-sep">/</span>
                            <span className="om-topbar__caminho-atual">
                                {caminhoAtual}
                            </span>
                        </div>
                    ) : null}

                    {onBuscaChange ? (
                        <div className="om-topbar__busca" data-name="Busca">
                            <span className="om-topbar__busca-icone">
                                <img src={searchIcon} alt="" />
                            </span>
                            <input
                                type="search"
                                value={buscaValor}
                                onChange={(e) => onBuscaChange(e.target.value)}
                                placeholder={buscaPlaceholder}
                                aria-label={buscaPlaceholder}
                            />
                        </div>
                    ) : (
                        <div className="om-topbar__caminho" data-name="Caminho" />
                    )}
                </div>

                {autenticado ? (
                    <div className="om-topbar__conta-wrapper" ref={desktopMenuRef}>
                        <button
                            type="button"
                            className="om-topbar__conta"
                            data-name="Conta conectada"
                            onClick={() => setMenuAberto((prev) => !prev)}
                            aria-expanded={menuAberto}
                        >
                            {mostrarComoAdmin ? (
                                <span className="om-topbar__badge om-topbar__badge--admin">
                                    <img src={shieldCheckSm} alt="" />
                                    <span>Administrador</span>
                                </span>
                            ) : (
                                <span className="om-topbar__badge om-topbar__badge--usuario">
                                    <span>Usuário</span>
                                </span>
                            )}

                            <span
                                className={`om-topbar__avatar ${avatarUsuarioFoto ? "om-topbar__avatar--foto" : "om-topbar__avatar--admin"}`}
                            >
                                {avatarUsuarioFoto ? (
                                    <img
                                        src={avatarUsuarioFoto}
                                        onError={aplicarFallbackImagem(IMAGEM_PADRAO_USUARIO)}
                                        alt={nomeExibido}
                                    />
                                ) : (
                                    iniciais
                                )}
                            </span>

                            <span className="om-topbar__nome">{nomeExibido}</span>

                            <span className="om-topbar__chevron">
                                <img src={chevronDownSm} alt="" />
                            </span>
                        </button>

                        {menuAberto ? renderPopover(false) : null}
                    </div>
                ) : (
                    <Link to="/login" className="om-topbar__login-link">
                        Fazer Login
                    </Link>
                )}
            </header>

            <header className="om-mobile-topbar" data-name="Navegação mobile">
                <Link to="/catalogo" className="om-mobile-topbar__marca">
                    <img src={audioLinesMobile} alt="" />
                    <span className="om-mobile-topbar__titulo">OurMusic</span>
                    <span className="om-mobile-topbar__ponto" />
                </Link>

                {autenticado ? (
                    <div className="om-mobile-topbar__conta-wrapper" ref={mobileMenuRef}>
                        <span
                            className={`om-topbar__badge ${mostrarComoAdmin ? "om-topbar__badge--admin" : "om-topbar__badge--usuario"}`}
                        >
                            <span>{mostrarComoAdmin ? "Admin" : "Usuário"}</span>
                        </span>

                        <button
                            type="button"
                            className={`om-mobile-topbar__gatilho ${menuAberto ? "om-mobile-topbar__gatilho--aberto" : ""}`}
                            onClick={() => setMenuAberto((prev) => !prev)}
                            aria-label="Abrir menu da conta"
                            aria-expanded={menuAberto}
                        >
                            <span
                                className={`om-topbar__avatar ${avatarUsuarioFoto ? "om-topbar__avatar--foto" : "om-topbar__avatar--admin"}`}
                            >
                                {avatarUsuarioFoto ? (
                                    <img
                                        src={avatarUsuarioFoto}
                                        onError={aplicarFallbackImagem(IMAGEM_PADRAO_USUARIO)}
                                        alt={nomeExibido}
                                    />
                                ) : (
                                    iniciais
                                )}
                            </span>
                            <span className="om-topbar__chevron">
                                <img src={chevronDownSm} alt="" />
                            </span>
                        </button>

                        {menuAberto ? (
                            <>
                                <div
                                    className="om-avatar-backdrop"
                                    onClick={() => setMenuAberto(false)}
                                >
                                    <span className="om-avatar-backdrop__dica">
                                        Toque fora do menu para fechar
                                    </span>
                                </div>
                                {renderPopover(true)}
                            </>
                        ) : null}
                    </div>
                ) : (
                    <Link to="/login" className="om-topbar__login-link">
                        Fazer Login
                    </Link>
                )}
            </header>
        </>
    );
}

export default Header;
