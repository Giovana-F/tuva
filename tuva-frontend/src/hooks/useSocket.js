'use client'
import { useEffect, useState } from 'react'
import { io } from 'socket.io-client'

export function useSocket() {
  const [socket, setSocket] = useState(null)

  useEffect(() => {
    // Busca a URL das variáveis de ambiente (.env)
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL

    if (!socketUrl) {
      console.error("⚠️ NEXT_PUBLIC_SOCKET_URL não foi definida nas variáveis de ambiente!")
    }

    const s = io(socketUrl, {
      path: '/socket.io', // 👈 OBRIGATÓRIO: Sincroniza com o app.ready do Fastify no backend
      transports: ['websocket', 'polling'], // 👈 Deixa o polling como plano de fundo para garantir a conexão na Render
      withCredentials: true,
      autoConnect: true
    })

    s.on('connect', () => {
      console.log(`🔌 Conectado ao servidor Socket com ID: ${s.id}`)
    })

    s.on('connect_error', (error) => {
      console.error("❌ Erro de conexão no Socket do Frontend:", error)
    })

    setSocket(s)

    return () => {
      s.disconnect()
    }
  }, [])

  return socket
}