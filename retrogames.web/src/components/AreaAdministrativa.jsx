import { Link, Navigate, Outlet } from 'react-router-dom'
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

  return <Outlet />
}
