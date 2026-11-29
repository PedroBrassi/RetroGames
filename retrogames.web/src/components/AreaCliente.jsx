import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Carregando, MensagemErro } from './MensagensEstado.jsx'

export default function AreaCliente({ usuario, verificandoSessao }) {
  const local = useLocation()
  if (verificandoSessao) return <Carregando mensagem="Verificando sessão..." />
  if (!usuario) return <Navigate to="/login" state={{ voltar: local.pathname + local.search }} replace />
  if (usuario.perfil !== 'Cliente') return <MensagemErro mensagem="Entre com uma conta de cliente." />
  return <Outlet />
}
