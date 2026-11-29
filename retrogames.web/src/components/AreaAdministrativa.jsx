import { Link, NavLink, Navigate, Outlet } from 'react-router-dom'
import { Carregando, MensagemErro } from './MensagensEstado.jsx'

export default function AreaAdministrativa({ usuario, verificandoSessao }) {
  if (verificandoSessao) return <Carregando mensagem="Verificando sessão..." />
  if (!usuario) return <Navigate to="/login" replace />

  if (usuario.perfil !== 'Administrador') {
    return (
      <>
        <h1>Administração</h1>
        <MensagemErro mensagem="Acesso negado." />
        <Link to="/">Voltar ao catálogo</Link>
      </>
    )
  }

  return (
    <>
      <nav aria-label="Administração" className="nav nav-pills gap-2 mb-4">
        <NavLink className="nav-link" to="/admin/plataformas">Plataformas</NavLink>
        <NavLink className="nav-link" to="/admin/jogos">Jogos</NavLink>
        <NavLink className="nav-link" to="/admin/pedidos">Pedidos</NavLink>
        <NavLink className="nav-link" to="/admin/generos">Gêneros</NavLink>
      </nav>
      <Outlet />
    </>
  )
}
