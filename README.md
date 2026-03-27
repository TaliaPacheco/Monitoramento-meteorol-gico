# Weather Dashboard

Sistema de **monitoramento meteorológico em tempo real** com arquitetura de microsserviços, busca de clima por cidade, recomendação de Pokémon por condição climática e análise com IA.

## Objetivo

Monitorar dados climáticos de qualquer cidade do mundo em tempo real, com dashboard interativo, mapa dinâmico, insights gerados por IA (OpenAI) e recomendações gamificadas com Pokémon baseadas no clima atual.

## Arquitetura

```
┌──────────────────────────────────────────────────┐
│       FRONTEND - React 19 / TypeScript / Vite    │
│                   Port 5173                      │
│  Dashboard  Mapa  Auth  Busca por cidade  Export │
│  Tema Light/Dark  Pokémon por clima              │
└───────────────────────▲──────────────────────────┘
                        │ HTTP
┌───────────────────────┴──────────────────────────┐
│       BACKEND - NestJS 11 / TypeScript           │
│                   Port 3000                      │
│  Auth (JWT)  Weather CRUD  Weather Live Search   │
│  Pokémon by Type  OpenAI Insights  Export CSV/XLS│
└──────┬───────────────────────────────────────────┘
       │ Mongoose
       │
       │    ┌──────────┐    AMQP    ┌────────────────┐
       │    │  Worker   │◄──────────│   RabbitMQ     │
       │    │   (Go)    │           │   Port 5672    │
       │    └─────┬─────┘           └───────▲────────┘
       │          │ HTTP POST                │ AMQP
       │          │ /api/weather/logs        │
       │          ▼                  ┌───────┴────────┐
       │    ┌─────────────┐         │   Collector     │
       │    │  NestJS API │         │   Python Cron   │
       │    └─────────────┘         │  30s interval   │
       │                            │  OpenWeatherMap │
       │                            └────────────────┘
       ▼
┌──────────────────────────────────────────────────┐
│       DATABASE - MongoDB                         │
│                Port 27017                        │
│   weatherDB: users, weathersCollection           │
└──────────────────────────────────────────────────┘
```

## Features

### Dados Meteorológicos
- Busca ao vivo por qualquer cidade do mundo (OpenWeatherMap API)
- Coleta automática em background a cada 30s (Santos, BR)
- Histórico de dados armazenado no MongoDB
- Métricas: temperatura, umidade, vento, visibilidade, pressão

### Dashboard
- Busca de cidade com atualização dinâmica
- Mapa interativo (Leaflet) com flyTo animado
- Cards de métricas em tempo real
- Tema Light e Dark com toggle e persistência
- Design responsivo (mobile-first)
- Tipografia Inter, ícones Lucide

### Pokémon por Clima
- Recomendação de Pokémon baseada no tipo climático atual
- Busca por tipo via PokeAPI (`/type/{type}`)
- Seleção aleatória entre pokémons do tipo correspondente
- Cache de tipos para performance
- Mapeamento: Clear -> Fire/Electric, Rain -> Water/Grass, Snow -> Ice/Steel, etc.

### Análise com IA
- Integração com OpenAI GPT
- Insights automáticos sobre padrões climáticos
- Classificação do dia e score de conforto

### Autenticação
- Login e registro com email/senha
- JWT com Passport
- Hash de senhas (bcryptjs)
- Rotas protegidas com Guards

### Exportação
- Download em CSV
- Download em XLSX

## Stack Tecnológica

| Camada | Tecnologia |
|--------|-----------|
| **Frontend** | React 19, TypeScript, Vite, TailwindCSS, Radix UI, Leaflet, Lucide Icons |
| **Backend** | NestJS 11, TypeScript, Mongoose, Passport JWT, OpenAI SDK |
| **Worker** | Go, amqp091-go, net/http |
| **Collector** | Python 3, pika, requests |
| **Queue** | RabbitMQ 3 (AMQP) |
| **Database** | MongoDB |
| **DevOps** | Docker, Docker Compose |

## Como Iniciar

### Docker (Recomendado)

```bash
docker-compose up --build
# Aguarde ~30s para todos os serviços subirem
# Acesse: http://localhost:5173
```

### Local (Desenvolvimento)

```bash
# Terminal 1 - Backend
cd weather_nest_api
npm install
npm run start:dev

# Terminal 2 - Frontend
cd front-end
npm install
npm run dev

# Terminal 3 - Infraestrutura
docker-compose up rabbitmq mongodb weather_cron weather_golang_worker
```

### Variáveis de Ambiente

Crie um arquivo `.env` na raiz:

```env
OPENWEATHER_API_KEY=sua_chave_openweathermap
OPENAI_API_KEY=sua_chave_openai
RABBITMQ_DEFAULT_USER=admin
RABBITMQ_DEFAULT_PASS=admin
RABBITMQ_URL=amqp://admin:admin@rabbitmq:5672/
QUEUE_NAME=weather-data
NODE_ENV=development
NEST_API_URL=http://weather_nest_api:3000/api/weather/logs
```

## Endpoints da API

### Autenticação
```
POST   /api/auth/login           Login com email/senha
POST   /api/users                Registrar novo usuário
```

### Dados Meteorológicos
```
GET    /api/weather/live?city=   Busca ao vivo por cidade
GET    /api/weather              Histórico (MongoDB)
POST   /api/weather/logs         Recebe dados do Worker
GET    /api/weather/insights     Análise com IA
GET    /api/weather/export/csv   Exportar CSV
GET    /api/weather/export/xlsx  Exportar XLSX
```

### Pokémon
```
GET    /api/pokemon?weather=rain&limit=6   Pokémons por clima
GET    /api/pokemon/:name                  Detalhes de um Pokémon
```

## Fluxo de Dados

```
1. Collector Python (a cada 30s)
   └─ Coleta dados de Santos via OpenWeatherMap
   └─ Publica JSON na fila weather-data (RabbitMQ)

2. Worker Go
   └─ Consome mensagem da fila
   └─ Transforma e valida o JSON
   └─ POST /api/weather/logs no NestJS

3. NestJS Backend
   └─ Salva no MongoDB (histórico)
   └─ Endpoint /live busca qualquer cidade ao vivo

4. Frontend React
   └─ Busca dados via /api/weather/live?city=
   └─ Exibe dashboard com métricas, mapa e pokémons
   └─ Tema light/dark com persistência
```

## Estrutura do Projeto

```
├── front-end/                 # React Frontend
│   ├── src/
│   │   ├── pages/             # Login, Register, Dashboard
│   │   ├── components/ui/     # shadcn/ui components
│   │   ├── contexts/          # ThemeProvider
│   │   └── services/          # API calls
│   ├── Dockerfile
│   └── package.json
│
├── weather_nest_api/          # NestJS Backend
│   ├── src/
│   │   ├── weather/           # Weather module (CRUD, live, export)
│   │   ├── pokemon/           # Pokemon module (by type/weather)
│   │   ├── auth/              # Auth module (JWT)
│   │   └── users/             # Users module
│   ├── Dockerfile.dev
│   └── package.json
│
├── weather_golang_worker/     # Go Worker
│   ├── main.go
│   └── Dockerfile
│
├── python_collector/          # Python Collector
│   ├── weather.py
│   └── Dockerfile
│
├── docker-compose.yml         # Orquestração
└── .env                       # Variáveis de ambiente
```

## Portas

| Serviço | Porta |
|---------|-------|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000 |
| RabbitMQ | localhost:5672 (AMQP) / localhost:15672 (Management) |
| MongoDB | localhost:27017 |

---

**Desenvolvido por Talia**

**Versao**: 2.0.0
**Status**: Production Ready
