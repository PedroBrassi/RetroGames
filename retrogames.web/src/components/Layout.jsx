import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { obterMensagemErro } from '../api/erros.js'
import { MensagemErro } from './MensagensEstado.jsx'

export default function Layout({ usuario, verificandoSessao, aoSair, quantidadeCarrinho }) {
  const [menuAberto, definirMenuAberto] = useState(false)

  const [saindo, definirSaindo] = useState(false)
  const [erroSessao, definirErroSessao] = useState(null)

  async function sair() {
    if (saindo) return

    definirSaindo(true)
    definirErroSessao(null)
    try {
      await aoSair()
      definirMenuAberto(false)
    } catch (erro) {
      definirErroSessao(obterMensagemErro(erro))
    } finally {
      definirSaindo(false)
    }
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <header className="border-bottom loja-cabecalho">
        <nav className="navbar navbar-expand-md" aria-label="Navegação principal">
          <div className="container">
            <Link className="navbar-brand loja-marca" to="/" onClick={() => definirMenuAberto(false)}>
              RetroGames
            </Link>
            <button
              className="navbar-toggler"
              type="button"
              aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
              aria-controls="menu-principal"
              aria-expanded={menuAberto}
              onClick={() => definirMenuAberto(!menuAberto)}
            >
              <span className="navbar-toggler-icon" />
            </button>
            <div id="menu-principal" className={menuAberto ? 'collapse navbar-collapse show' : 'collapse navbar-collapse'}>
              <div className="navbar-nav">
                <NavLink
                  end
                  to="/"
                  className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}
                  onClick={() => definirMenuAberto(false)}
                >
                  Catálogo
                </NavLink>
                {usuario?.perfil === 'Cliente' && (
                  <>
                    <NavLink className="nav-link" to="/carrinho" onClick={() => definirMenuAberto(false)}>
                      Carrinho ({quantidadeCarrinho})
                    </NavLink>
                    <NavLink className="nav-link" to="/meus-pedidos" onClick={() => definirMenuAberto(false)}>
                      Meus pedidos
                    </NavLink>
                  </>
                )}
                {usuario?.perfil === 'Administrador' && (
                  <NavLink
                    to="/admin"
                    className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}
                    onClick={() => definirMenuAberto(false)}
                  >
                    Administração
                  </NavLink>
                )}
              </div>
              {!verificandoSessao && (
                <div className="navbar-nav flex-md-row align-items-md-center gap-md-2 ms-md-auto">
                  {usuario ? (
                    <>
                      <span className="navbar-text">{usuario.nome}</span>
                      <div>
                        <button className="btn btn-outline-secondary btn-sm" type="button"
                          onClick={sair} disabled={saindo}>
                          {saindo ? 'Saindo...' : 'Sair'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <NavLink
                      to="/login"
                      className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}
                      onClick={() => definirMenuAberto(false)}
                    >
                      Entrar
                    </NavLink>
                  )}
                </div>
              )}
            </div>
          </div>
        </nav>
      </header>
      <main className="container flex-grow-1 py-4">
        {erroSessao && <MensagemErro mensagem={erroSessao} />}
        <Outlet />
      </main>
      <footer className="border-top py-3">
        <div className="container text-body-secondary">RetroGames</div>
      </footer>
    </div>
  )
}
