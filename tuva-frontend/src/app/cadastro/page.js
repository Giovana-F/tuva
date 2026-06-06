'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import axios from 'axios'

export default function Cadastro() {
  const [form, setForm] = useState({ nome: '', email: '', senha: '', role: 'ALUNO' })
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const router = useRouter()

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleCadastro(e) {
    e.preventDefault()
    setCarregando(true)
    setErro('')
    try {
      await axios.post(`https://tuva-backend-801y.onrender.com/auth/cadastro`, form)
      router.push('/login')
    } catch (err) {
      setErro(err.response?.data?.erro || 'Erro ao criar conta.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="tuva-bg flex items-center justify-center min-h-screen p-4">

      {/* Shapes decorativos */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-10 right-10 w-32 h-32 rounded-full bg-yellow-200 opacity-40 blur-xl" />
        <div className="absolute top-32 left-10 w-24 h-24 rounded-full bg-green-200 opacity-40 blur-xl" />
        <div className="absolute bottom-20 right-20 w-40 h-40 rounded-full bg-pink-200 opacity-30 blur-xl" />
        <div className="absolute bottom-10 left-10 w-28 h-28 rounded-full bg-purple-200 opacity-30 blur-xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-8 w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-green-400 to-cyan-500 mb-4 shadow-lg">
            <span className="text-slate-900 text-2xl font-black">T</span>
          </div>
          <h1 className="text-3xl font-black text-gray-800 mb-1">Criar conta</h1>
          <p className="text-gray-400 text-sm">Junte-se ao Tuva 🚀</p>
        </div>

        <form onSubmit={handleCadastro} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-gray-600 font-semibold">Nome completo</Label>
            <Input
              name="nome"
              placeholder="Seu nome"
              onChange={handleChange}
              className="rounded-xl border-gray-200 h-12"
              required
            />
          </div>
          <div className="space-y-2">
            <Label className="text-gray-600 font-semibold">Email</Label>
            <Input
              name="email"
              type="email"
              placeholder="seu@email.com"
              onChange={handleChange}
              className="rounded-xl border-gray-200 h-12"
              required
            />
          </div>
          <div className="space-y-2">
            <Label className="text-gray-600 font-semibold">Senha</Label>
            <Input
              name="senha"
              type="password"
              placeholder="••••••••"
              onChange={handleChange}
              className="rounded-xl border-gray-200 h-12"
              required
            />
          </div>
          <div className="space-y-2">
            <Label className="text-gray-600 font-semibold">Você é:</Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, role: 'ALUNO' })}
                className={`p-3 rounded-xl border-2 font-semibold transition-all ${
                  form.role === 'ALUNO'
                    ? 'border-purple-500 bg-purple-50 text-purple-600'
                    : 'border-gray-200 text-gray-400 hover:border-gray-300'
                }`}
              >
                🎓 Aluno
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, role: 'PROFESSOR' })}
                className={`p-3 rounded-xl border-2 font-semibold transition-all ${
                  form.role === 'PROFESSOR'
                    ? 'border-pink-500 bg-pink-50 text-pink-600'
                    : 'border-gray-200 text-gray-400 hover:border-gray-300'
                }`}
              >
                📚 Professor
              </button>
            </div>
          </div>

          {erro && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3">
              <p className="text-red-500 text-sm text-center">{erro}</p>
            </div>
          )}

          <Button
            type="submit"
            className="w-full h-12 rounded-xl bg-gradient-to-r from-green-400 to-cyan-500 hover:from-green-500 hover:to-cyan-600 text-slate-900 font-bold text-base shadow-lg shadow-green-200"
            disabled={carregando}
          >
            {carregando ? 'Criando conta...' : 'Criar conta →'}
          </Button>
        </form>

        <p className="text-center text-gray-400 text-sm mt-6">
          Já tem conta?{' '}
          <a href="/login" className="text-purple-500 font-semibold hover:underline">Entrar</a>
        </p>
      </motion.div>
    </div>
  )
}