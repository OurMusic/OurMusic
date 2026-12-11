import { Link, useNavigate } from "react-router-dom";
import { perfilEhAdministrador, useAuth } from "../../context/auth";
import audioLines from "../../assets/icons/audio-lines.svg";
import logOutIcon from "../../assets/icons/log-out.svg";
import compass from "../../assets/icons/compass.svg";
import compassActive from "../../assets/icons/compass-active.svg";
import compassMobile from "../../assets/icons/compass-mobile.svg";
import tagIcon from "../../assets/icons/tag.svg";
import tagActive from "../../assets/icons/tag-active.svg";
import circlePlus from "../../assets/icons/circle-plus.svg";
import circlePlusActive from "../../assets/icons/circle-plus-active.svg";
import userIcon from "../../assets/icons/user.svg";
import userActive from "../../assets/icons/user-active.svg";
import userRoundMobile from "../../assets/icons/user-round-mobile.svg";
import shieldCheckMenu from "../../assets/icons/shield-check-menu.svg";
import shieldCheckMenuActive from "../../assets/icons/shield-check-menu-active.svg";
import "./Sidebar.css";

export type ItemMenuAtivo =
    | "catalogo"
    | "generos"
    | "cadastrar-musica"
    | "perfil"
    | "admin"
    | "admin-musicas"
    | "admin-generos"
    | "usuarios";

interface SidebarProps {
    modo?: "descoberta" | "admin";
    itemAtivo?: ItemMenuAtivo;
    notaAcesso?: "nenhuma" | "admin" | "usuario";
    rodapeVariante?: "logout" | "encerrar-sessao" | "ir-catalogo";
}

function Sidebar({ itemAtivo = "catalogo" }: SidebarProps) {
    const { perfil, autenticado, logout } = useAuth();
    const navigate = useNavigate();
    const administrador = perfilEhAdministrador(perfil);
    const adminAtivo =
        itemAtivo === "admin" ||
        itemAtivo === "admin-musicas" ||
        itemAtivo === "admin-generos" ||
        itemAtivo === "usuarios";

    async function encerrarSessao() {
        await logout();
        navigate("/login");
    }

    return (
        <>
            <aside className="om-sidebar" data-name="Navegação lateral">
                <div className="om-sidebar__topo">
                    <Link to="/catalogo" className="om-sidebar__marca" data-name="Marca Pulso">
                        <span className="om-sidebar__logo-icone">
                            <img src={audioLines} alt="" />
                        </span>
                        <span className="om-sidebar__logo-texto">OurMusic</span>
                        <span className="om-sidebar__logo-ponto" />
                    </Link>

                    <nav className="om-sidebar__menu" aria-label="Menu principal">
                        <p className="om-sidebar__area">SUA DESCOBERTA</p>

                        <Link
                            to="/catalogo"
                            className={`om-sidebar__item ${itemAtivo === "catalogo" ? "om-sidebar__item--ativo" : ""}`}
                        >
                            <span className="om-sidebar__item-icone">
                                <img
                                    src={itemAtivo === "catalogo" ? compassActive : compass}
                                    alt=""
                                />
                            </span>
                            <span>Catálogo</span>
                        </Link>

                        <Link
                            to="/generos"
                            className={`om-sidebar__item ${itemAtivo === "generos" ? "om-sidebar__item--ativo" : ""}`}
                        >
                            <span className="om-sidebar__item-icone">
                                <img
                                    src={itemAtivo === "generos" ? tagActive : tagIcon}
                                    alt=""
                                />
                            </span>
                            <span>Gêneros</span>
                        </Link>

                        <Link
                            to="/musicas/nova"
                            className={`om-sidebar__item ${itemAtivo === "cadastrar-musica" ? "om-sidebar__item--ativo" : ""}`}
                        >
                            <span className="om-sidebar__item-icone">
                                <img
                                    src={
                                        itemAtivo === "cadastrar-musica"
                                            ? circlePlusActive
                                            : circlePlus
                                    }
                                    alt=""
                                />
                            </span>
                            <span>Cadastrar música</span>
                        </Link>

                        <Link
                            to="/perfil"
                            className={`om-sidebar__item ${itemAtivo === "perfil" ? "om-sidebar__item--ativo" : ""}`}
                        >
                            <span className="om-sidebar__item-icone">
                                <img
                                    src={itemAtivo === "perfil" ? userActive : userIcon}
                                    alt=""
                                />
                            </span>
                            <span>Meu perfil</span>
                        </Link>

                        {administrador ? (
                            <Link
                                to="/admin/musicas"
                                className={`om-sidebar__item ${adminAtivo ? "om-sidebar__item--ativo" : ""}`}
                            >
                                <span className="om-sidebar__item-icone">
                                    <img
                                        src={
                                            adminAtivo
                                                ? shieldCheckMenuActive
                                                : shieldCheckMenu
                                        }
                                        alt=""
                                    />
                                </span>
                                <span>Administração</span>
                            </Link>
                        ) : null}
                    </nav>
                </div>

                <div className="om-sidebar__rodape" data-name="Rodapé lateral">
                    {autenticado ? (
                        <button
                            type="button"
                            className="om-sidebar__logout"
                            onClick={() => void encerrarSessao()}
                        >
                            <img src={logOutIcon} alt="" />
                            <span>· Logout</span>
                        </button>
                    ) : null}
                    <p className="om-sidebar__assinatura">OURMUSIC © 2026</p>
                </div>
            </aside>

            <nav className="om-mobile-bottom-nav" aria-label="Navegação principal mobile">
                <Link
                    to="/catalogo"
                    className={`om-mobile-bottom-nav__item ${itemAtivo === "catalogo" ? "om-mobile-bottom-nav__item--ativo" : ""}`}
                >
                    <img src={itemAtivo === "catalogo" ? compassMobile : compass} alt="" />
                    <span>Catálogo</span>
                </Link>
                <Link
                    to="/generos"
                    className={`om-mobile-bottom-nav__item ${itemAtivo === "generos" ? "om-mobile-bottom-nav__item--ativo" : ""}`}
                >
                    <img src={itemAtivo === "generos" ? tagActive : tagIcon} alt="" />
                    <span>Gêneros</span>
                </Link>
                <Link
                    to="/musicas/nova"
                    className={`om-mobile-bottom-nav__item ${itemAtivo === "cadastrar-musica" ? "om-mobile-bottom-nav__item--ativo" : ""}`}
                >
                    <img
                        src={
                            itemAtivo === "cadastrar-musica"
                                ? circlePlusActive
                                : circlePlus
                        }
                        alt=""
                    />
                    <span>Nova música</span>
                </Link>
                <Link
                    to="/perfil"
                    className={`om-mobile-bottom-nav__item ${itemAtivo === "perfil" ? "om-mobile-bottom-nav__item--ativo" : ""}`}
                >
                    <img src={itemAtivo === "perfil" ? userActive : userRoundMobile} alt="" />
                    <span>Meu perfil</span>
                </Link>
                {administrador ? (
                    <Link
                        to="/admin/musicas"
                        className={`om-mobile-bottom-nav__item ${adminAtivo ? "om-mobile-bottom-nav__item--ativo" : ""}`}
                    >
                        <img
                            src={adminAtivo ? shieldCheckMenuActive : shieldCheckMenu}
                            alt=""
                        />
                        <span>Admin</span>
                    </Link>
                ) : null}
            </nav>
        </>
    );
}

export default Sidebar;
