<div align="center">

# 🎮 TUVA
### Onde a aula vira jogo

**Plataforma educacional gamificada com inteligência artificial integrada**

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Fastify](https://img.shields.io/badge/Fastify-latest-000000?style=flat-square&logo=fastify)](https://fastify.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://supabase.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-realtime-010101?style=flat-square&logo=socket.io)](https://socket.io/)
[![Groq](https://img.shields.io/badge/Groq-LLaMA_3.3_70b-F55036?style=flat-square)](https://groq.com/)

</div>

---

## 📖 Sobre o Projeto

O **Tuva** é uma plataforma web educacional que transforma sessões de aula em quizzes interativos em tempo real, com gamificação e diagnósticos pedagógicos gerados automaticamente por inteligência artificial.

Professores criam quizzes, abrem sessões ao vivo e os alunos entram pelo próprio celular usando um **PIN de acesso**. Ao final de cada sessão, a IA gera relatórios individuais por aluno e um diagnóstico coletivo da turma — automaticamente, sem nenhuma configuração extra.

### Funcionalidades principais

- 🎮 **Quiz gamificado em tempo real** — ranking ao vivo, pontuação por velocidade e acerto
- 📡 **WebSocket dedicado** — comunicação bidirecional com avanço automático de perguntas
- 🤖 **IA pedagógica** — diagnóstico individual e coletivo gerado pelo modelo llama-3.3-70b
- 📋 **Revisão de perguntas com IA** — o professor recebe sugestões de melhoria antes de publicar
- 📊 **Ciclo pré/pós-conteúdo** — aplicação antes e depois da aula para medir evolução
- 📝 **Histórico e anotações** — aluno e professor podem anotar observações nos relatórios

---

## 🏗️ Arquitetura

O projeto é composto por **três servidores independentes** rodando simultaneamente:

```
┌─────────────────────────────────────────────────────┐
│                                                     │
│   tuva-frontend  :3000   →   Next.js 14             │
│   tuva-backend   :3001   →   Fastify (API REST)     │
│   tuva-socket    :3002   →   Socket.io (WebSocket)  │
│                                                     │
│   Banco: PostgreSQL via Supabase + Prisma ORM       │
│   IA:    Groq API (llama-3.3-70b-versatile)         │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologia |
|--------|-----------|
| Frontend | Next.js 14 (App Router), Tailwind CSS, shadcn/ui, Framer Motion |
| Backend | Node.js + Fastify |
| Tempo Real | Socket.io (porta 3002) |
| Banco de Dados | PostgreSQL via Supabase + Prisma ORM v5 |
| Inteligência Artificial | Groq API — modelo `llama-3.3-70b-versatile` |
| Autenticação | JWT via `@fastify/jwt` |
| Deploy Frontend | Vercel |
| Deploy Backend | Railway |

---

## 🚀 Como rodar localmente

### Pré-requisitos

- Node.js v18+
- npm v9+
- Conta no [Supabase](https://supabase.com) (banco de dados)
- Conta no [Groq](https://console.groq.com) (API de IA)

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/tuva.git
cd tuva
```

### 2. Configure o backend

```bash
cd tuva-backend
npm install
```

Crie o arquivo `.env` com as variáveis:

```env
DATABASE_URL="postgresql://postgres.[id]:[senha]@aws-1-sa-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[id]:[senha]@aws-1-sa-east-1.pooler.supabase.com:5432/postgres"
JWT_SECRET="sua_chave_secreta"
SOCKET_PORT=3002
GROQ_API_KEY="sua_groq_api_key"
```

Rode as migrations:

```bash
npx prisma migrate dev
npx prisma generate
```

### 3. Inicie os servidores do backend (2 terminais)

```bash
# Terminal 1 — API REST
npm run dev

# Terminal 2 — WebSocket
npm run socket
```

### 4. Configure o frontend

```bash
cd ../tuva-frontend
npm install
```

Crie o arquivo `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_SOCKET_URL=http://localhost:3002
```

```bash
npm run dev
```

### 5. Acesse no navegador

```
http://localhost:3000
```

---

## 📁 Estrutura de Pastas

```
tuva/
├── tuva-backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── src/
│       ├── middlewares/
│       │   └── autenticar.js
│       ├── routes/
│       │   ├── auth.js
│       │   ├── quiz.js
│       │   ├── sessao.js
│       │   └── relatorio.js
│       ├── services/
│       │   └── ia.js
│       ├── server.js
│       └── socket.js
│
└── tuva-frontend/
    └── src/
        ├── app/
        │   ├── login/
        │   ├── cadastro/
        │   ├── entrar/
        │   ├── dashboard/
        │   │   ├── professor/
        │   │   └── aluno/
        │   ├── quiz/criar/
        │   ├── sessao/[id]/
        │   │   ├── professor/
        │   │   └── aluno/
        │   ├── relatorio/
        │   ├── meus-relatorios/
        │   └── historico/
        ├── context/
        │   └── AuthContext.js
        ├── hooks/
        │   └── useSocket.js
        └── lib/
            └── api.js
```

---

## 🔌 API REST — Rotas disponíveis

| Método | Rota | Descrição | Auth |
|--------|------|-----------|------|
| POST | `/auth/cadastro` | Criar novo usuário | ❌ |
| POST | `/auth/login` | Login e geração de token JWT | ❌ |
| GET | `/quiz` | Listar quizzes do professor | ✅ |
| POST | `/quiz` | Criar novo quiz | ✅ |
| POST | `/quiz/temp/revisar` | Revisar perguntas com IA | ✅ |
| GET | `/quiz/:id` | Buscar quiz por ID | ✅ |
| DELETE | `/quiz/:id` | Deletar quiz | ✅ |
| POST | `/sessao` | Criar sessão (gera PIN) | ✅ |
| GET | `/sessao` | Listar sessões do professor | ✅ |
| GET | `/sessao/:id` | Buscar sessão por ID | ✅ |
| GET | `/sessao/pin/:pin` | Validar PIN do aluno | ❌ |
| PATCH | `/sessao/:id/encerrar` | Encerrar sessão | ✅ |
| POST | `/relatorio/turma/:sessaoId` | Gerar relatório da turma | ✅ |
| PATCH | `/relatorio/turma/:sessaoId` | Salvar/editar relatório da turma | ✅ |
| GET | `/relatorio/turma` | Listar relatórios salvos | ✅ |
| GET | `/relatorio/turma/:sessaoId` | Buscar relatório da turma | ✅ |
| POST | `/relatorio/aluno/:participacaoId` | Gerar relatório individual | ✅ |
| GET | `/relatorio/aluno/:participacaoId` | Buscar relatório individual | ✅ |
| PATCH | `/relatorio/aluno/:participacaoId/anotacao` | Salvar anotação do aluno | ✅ |
| GET | `/relatorio/sessao/:sessaoId/alunos` | Listar participações com relatórios | ✅ |
| GET | `/relatorio/meus-relatorios` | Listar relatórios do aluno logado | ✅ |

> Rotas marcadas com ✅ exigem header `Authorization: Bearer <token_jwt>`

---

## ⚡ Eventos WebSocket

| Evento | Direção | Descrição |
|--------|---------|-----------|
| `sala:criar` | Professor → Servidor | Cria sala com PIN |
| `sala:criada` | Servidor → Professor | Confirmação da sala |
| `sala:atualizada` | Servidor → Professor | Lista de alunos conectados |
| `aluno:entrar` | Aluno → Servidor | Aluno entra pelo PIN |
| `aluno:entrou` | Servidor → Aluno | Confirmação de entrada |
| `aluno:aguardando` | Servidor → Aluno | Sala ainda não criada |
| `sessao:iniciar` | Professor → Servidor | Inicia o quiz |
| `pergunta:nova` | Servidor → Todos | Nova pergunta enviada |
| `resposta:enviar` | Aluno → Servidor | Aluno envia resposta |
| `resposta:confirmada` | Servidor → Aluno | Feedback de acerto/erro |
| `pergunta:proxima` | Professor → Servidor | Avança pergunta manualmente |
| `ranking:parcial` | Servidor → Todos | Ranking após cada pergunta |
| `sessao:encerrada` | Servidor → Todos | Quiz finalizado + ranking final |

---

## 🤖 Inteligência Artificial

O Tuva usa a **Groq API** com o modelo `llama-3.3-70b-versatile` em três funcionalidades:

**1. Revisão de perguntas**
Antes de publicar o quiz, o professor pode solicitar análise de cada pergunta quanto a clareza, equilíbrio de alternativas e nível de dificuldade.

**2. Relatório individual do aluno**
Gerado automaticamente ao encerrar a sessão. Contém: resumo de desempenho, tópicos dominados, lacunas de aprendizado, sugestões de revisão e mensagem de encorajamento.

**3. Relatório da turma**
Gerado para o professor com visão agregada: percentual de acerto por pergunta, tópicos com maior dificuldade coletiva e recomendações para a próxima aula.

---

## 🗃️ Modelo de Dados

```
User          → id, nome, email, senha, role (PROFESSOR | ALUNO)
Quiz          → id, titulo, perguntas (JSON), professorId
Sessao        → id, quizId, pin, status (AGUARDANDO | ATIVA | ENCERRADA)
Participacao  → id, sessaoId, alunoId, pontuacao, respostas (JSON)
RelatorioIndividual → id, participacaoId, diagnostico, anotacaoAluno
RelatorioTurma      → id, sessaoId, diagnostico, anotacaoProfessor, salvo
```

**Cálculo de pontuação:**
```
bonus = Math.round((1 - tempoResposta / tempoMaximo) * 500)
pontos = 500 + bonus   // máximo: 1000 pts por pergunta
```

---

## ☁️ Deploy

| Serviço | Plataforma |
|---------|-----------|
| Frontend | [Vercel](https://vercel.com) — deploy automático via GitHub |
| Backend + Socket | [Railway](https://railway.app) — dois serviços independentes |
| Banco de Dados | [Supabase](https://supabase.com) — PostgreSQL gerenciado |

---

## 📄 Licença

Este projeto foi desenvolvido para fins educacionais.

---

<div align="center">
  Feito com 💚 por <strong>Giovana</strong>
</div>