import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { autenticacaoApi } from './api/servicos.js'
import AreaAdministrativa from './components/AreaAdministrativa.jsx'
import AreaCliente from './components/AreaCliente.jsx'
import Carrinho from './pages/Compras/Carrinho.jsx'
import Pedidos from './pages/Compras/Pedidos.jsx'
import PedidosAdmin from './pages/Admin/PedidosAdmin.jsx'
import Generos from './pages/Admin/Generos.jsx'
import Cadastro from './pages/Login/Cadastro.jsx'
import { useCarrinho } from './lib/carrinho.js'
import Layout from './components/Layout.jsx'
import Plataformas from './pages/Admin/Plataformas.jsx'
import Jogos from './pages/Admin/Jogos.jsx'
import FormularioJogo from './pages/Admin/FormularioJogo.jsx'
import Catalogo from './pages/Catalogo/Catalogo.jsx'
import DetalheJogo from './pages/DetalheJogo/DetalheJogo.jsx'
import Login from './pages/Login/Login.jsx'
import NaoEncontrada from './pages/NaoEncontrada.jsx'

export default function App() {
  const [usuario, definirUsuario] = useState(null)
  const [verificandoSessao, definirVerificandoSessao] = useState(true)

  const carrinho = useCarrinho(usuario?.perfil === 'Cliente' ? usuario.id : null)
  const sessaoExpirada = useCallback(() => definirUsuario(null), [])

  useEffect(() => {
    const controle = new AbortController()

    autenticacaoApi.eu(controle.signal).then((dados) => {
      if (!controle.signal.aborted) definirUsuario(dados)
    }).catch(() => {
      if (!controle.signal.aborted) definirUsuario(null)
    }).finally(() => {
      if (!controle.signal.aborted) definirVerificandoSessao(false)
    })

    return () => controle.abort()
  }, [])

  async function sair() {
    try {
      await autenticacaoApi.logout()
    } catch (erro) {
      if (erro.response?.status !== 401) throw erro
    }
    definirUsuario(null)
  }

  return (
    <Routes>
      <Route element={<Layout usuario={usuario} verificandoSessao={verificandoSessao} aoSair={sair} quantidadeCarrinho={carrinho.itens.reduce((soma, item) => soma + item.quantidade, 0)} />}>
        <Route index element={<Catalogo />} />
        <Route path="jogos/:id" element={<DetalheJogo usuario={usuario} carrinho={carrinho} />} />
        <Route path="login" element={
          <Login usuario={usuario} verificandoSessao={verificandoSessao} aoEntrar={definirUsuario} />
        } />
        <Route path="cadastro" element={<Cadastro usuario={usuario} verificandoSessao={verificandoSessao} aoEntrar={definirUsuario} />} />
        <Route element={<AreaCliente usuario={usuario} verificandoSessao={verificandoSessao} />}>
          <Route path="carrinho" element={<Carrinho carrinho={carrinho} aoSessaoExpirada={sessaoExpirada} />} />
          <Route path="meus-pedidos" element={<Pedidos aoSessaoExpirada={sessaoExpirada} />} />
          <Route path="meus-pedidos/:id" element={<Pedidos aoSessaoExpirada={sessaoExpirada} />} />
        </Route>
        <Route path="admin" element={
          <AreaAdministrativa usuario={usuario} verificandoSessao={verificandoSessao} />
        }>
          <Route index element={<Navigate to="plataformas" replace />} />
          <Route path="pedidos" element={<PedidosAdmin aoSessaoExpirada={sessaoExpirada} />} />
          <Route path="pedidos/:id" element={<Pedidos aoSessaoExpirada={sessaoExpirada} administrador />} />
          <Route path="generos" element={<Generos aoSessaoExpirada={sessaoExpirada} />} />
          <Route path="plataformas" element={<Plataformas aoSessaoExpirada={sessaoExpirada} />} />
          <Route path="jogos" element={<Jogos aoSessaoExpirada={sessaoExpirada} />} />
          <Route path="jogos/novo" element={<FormularioJogo aoSessaoExpirada={sessaoExpirada} />} />
          <Route path="jogos/:id/editar" element={<FormularioJogo aoSessaoExpirada={sessaoExpirada} />} />
        </Route>
        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  )
}
