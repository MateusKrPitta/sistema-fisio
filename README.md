<div align="center">

# 💙 FisMovie — Portal Web (`sistema-fisio`)

**Interface web e PWA para gestão clínica de fisioterapia, avaliações personalizadas, prontuários, laudos em PDF e análise com IA.**

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Ready-5A0FC8?logo=pwa&logoColor=white)

[Backend (`api-fisio`)](https://github.com/MateusKrPitta/api-fisio) · [Funcionalidades](#-funcionalidades) · [Instalação](#-como-executar-localmente) · [Rotas](#-rotas-principais) · [Deploy](#-deploy)

</div>

---

## 📋 Sobre o Projeto

O **`sistema-fisio`** é o frontend oficial do **FisMovie — Portal de Fisioterapia e Gestão Clínica**, desenvolvido com **Next.js 15 (App Router)**, **React 19** e **Tailwind CSS 4**. A aplicação foi projetada para uso fluido em desktop, tablet e celular (com suporte a **PWA** e modo offline), conectando-se à API [`api-fisio`](https://github.com/MateusKrPitta/api-fisio).

---

## ✨ Funcionalidades

- **📊 Dashboard Clínico**: Indicadores em tempo real e gráficos interativos com **Recharts**.
- **👥 Gestão de Pacientes & Prontuário**: Cadastro completo, histórico clínico, aniversariantes e **mapa corporal** interativo.
- **📅 Agenda & Evoluções**: Controle de atendimentos, registro de evoluções por sessão e acompanhamento contínuo do paciente.
- **📝 Avaliações & Fichas Dinâmicas**:
  - Criação de módulos personalizados e modelos de fichas técnicas.
  - Suporte a escalas clínicas estruturadas (como **MoCA** com ilustrações, **TC6** e **TSL 1min**).
- **✍️ Assinatura Digital & Pesquisa NPS (LGPD)**:
  - Páginas públicas seguras por token para assinatura digital de laudos (`/assinar/[token]`) e avaliação de satisfação (`/avaliacao/[token]`).
- **📄 Relatórios com IA & Exportação em PDF**:
  - Geração de relatórios clínicos e evolutivos assistidos por IA.
  - Download de laudos em **PDF** (`jsPDF` + `jspdf-autotable`) com identificação de **CREFITO** e assinatura digital.
- **💰 Financeiro, Equipe & Assinaturas**:
  - Fluxo financeiro da clínica, gestão de equipe com cotas por plano, painel de assinatura/faturas (PIX/Checkout) e painel administrativo (`superadmin`).
- **🎨 Experiência do Usuário**:
  - Tema claro/escuro (`next-themes`), animações fluidas (`framer-motion`), tour interativo e tutoriais contextuais por módulo.
  - **PWA instalável** com Service Worker (`sw.js`) e tela dedicada para modo offline.

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologias |
| :--- | :--- |
| **Framework & UI** | Next.js 15 (App Router), React 19, TypeScript 5 |
| **Estilização & Animações** | Tailwind CSS 4, Framer Motion, Lucide React, `next-themes` |
| **Gráficos & Documentos** | Recharts, jsPDF, jsPDF AutoTable |
| **PWA** | Web App Manifest (`manifest.json`), Service Worker (`sw.js`) |
| **Qualidade** | ESLint (`eslint-config-next`) |

---

## 📂 Estrutura do Projeto

```text
sistema-fisio/
├── public/
│   ├── body-map/         # Recursos visuais do mapa corporal
│   ├── icons/            # Ícones PWA e favicon
│   ├── manifest.json     # Manifesto PWA
│   └── sw.js             # Service Worker (suporte offline)
├── src/
│   ├── app/              # Páginas App Router (dashboard, pacientes, agenda, avaliações, financeiro, admin, etc.)
│   ├── components/       # Componentes reutilizáveis, layout shell, PWA manager, tour e modais
│   ├── context/          # Contexto de autenticação e sessão
│   └── lib/              # Cliente HTTP (api.ts) e utilitários
├── next.config.ts        # Rewrites e redirects para URLs amigáveis em português
└── .npmrc                # Configuração legacy-peer-deps=true
```

---

## 🗺️ Rotas Principais

O projeto configura rewrites amigáveis em português no [next.config.ts](./next.config.ts):

| URL | Módulo |
| :--- | :--- |
| `/` | Dashboard principal |
| `/pacientes` | Lista e prontuário de pacientes |
| `/atendimentos` | Agenda e controle de atendimentos |
| `/evolucoes` | Histórico de evoluções clínicas |
| `/avaliacoes/modulos` | Módulos personalizados de avaliação |
| `/avaliacoes/modelos` | Modelos de fichas técnicas |
| `/relatorios` | Relatórios clínicos e laudos em PDF/IA |
| `/financeiro` | Gestão financeira e folha da equipe |
| `/aniversariantes` | Acompanhamento de aniversariantes |
| `/equipe` | Gestão de profissionais e acessos |
| `/assinatura` | Plano e faturas da clínica |
| `/admin` | Painel administrativo (Superadmin) |
| `/assinar/[token]` | Assinatura digital pública de laudos |
| `/avaliacao/[token]` | Pesquisa pública de satisfação (NPS) |

---

## 🚀 Como Executar Localmente

### Pré-requisitos

- **Node.js `>= 20`** (recomendado **Node 24** para padronizar com o backend) e **npm**
- Backend [`api-fisio`](https://github.com/MateusKrPitta/api-fisio) em execução (padrão: `http://localhost:3333`)

### Passo a passo

1. **Clone o repositório e acesse a pasta:**
   ```bash
   git clone https://github.com/MateusKrPitta/sistema-fisio.git
   cd sistema-fisio
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   ```

3. **(Opcional) Configure a URL da API em `.env.local`:**
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3333
   ```
   > Em `localhost` (ou rede local `192.168.*` / `10.*`), o cliente em [src/lib/api.ts](./src/lib/api.ts) já aponta automaticamente para a porta `:3333/api/v1`, então o `.env.local` é opcional para rodar localmente.

4. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```

Acesse **`http://localhost:3000`** no navegador.

---

## ⚙️ Variáveis de Ambiente

| Variável | Obrigatória | Descrição |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_API_URL` | Opcional em dev | URL base da API backend (ex.: `http://localhost:3333` ou URL de produção no Railway) |

---

## 📜 Scripts Disponíveis

```bash
npm run dev    # Inicia o servidor Next.js em modo desenvolvimento
npm run build  # Gera o build de produção otimizado
npm run start  # Inicia o servidor de produção após o build
npm run lint   # Executa a verificação de lint com ESLint
```

---

## ☁️ Deploy

O projeto está pronto para deploy na **Vercel** (ou qualquer hospedagem compatível com Next.js 15):

1. Importe o repositório `sistema-fisio` na Vercel.
2. Configure a variável de ambiente `NEXT_PUBLIC_API_URL` apontando para a URL da sua `api-fisio`.
3. Faça o deploy.

---

## 🔗 Repositórios do Ecossistema FisMovie

- **Backend (API):** [MateusKrPitta/api-fisio](https://github.com/MateusKrPitta/api-fisio)
- **Frontend (Web/PWA):** [MateusKrPitta/sistema-fisio](https://github.com/MateusKrPitta/sistema-fisio)
