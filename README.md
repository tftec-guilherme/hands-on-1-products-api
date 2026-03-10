# Hands-on 1 — Products API com Azure API Management

**Disciplina 04 — Integracao e Mensageria no Azure**
Pos-Graduacao em Arquitetura Cloud Azure | TFTEC + Anhanguera

![CI/CD Status](https://github.com/tftec-guilherme/hands-on-1-products-api/actions/workflows/deploy.yml/badge.svg)

---

## Guia Passo-a-Passo do Portal Azure

O guia completo com todas as etapas no Portal Azure esta disponivel em:

**[docs/guia-portal.md](docs/guia-portal.md)** — Passo-a-passo detalhado para criar e configurar todos os recursos no Azure Portal.

---


## Cenario

Uma empresa de varejo expoe uma API CRUD de catalogo de produtos para parceiros externos, protegida por OAuth 2.0 via Entra ID, com rate limiting, quota diaria, cache inteligente e documentacao automatica.

## Servicos Azure

- **Azure Functions** (HTTP Trigger) — backend da API (CRUD completo)
- **Azure API Management** (Developer) — gateway com politicas avancadas
- **Entra ID** (App Registrations) — autenticacao OAuth 2.0 (Client Credentials)
- Dados in-memory (mock store educacional)

## Estrutura do Repositorio

```
hands-on-1-products-api/
├── src/
│   ├── data/
│   │   └── products.js          # Mock store com 10 produtos de varejo
│   └── functions/
│       ├── getProducts.js       # GET /api/products (listagem + paginacao)
│       ├── getProductById.js    # GET /api/products/{id}
│       ├── createProduct.js     # POST /api/products
│       ├── updateProduct.js     # PUT /api/products/{id}
│       └── deleteProduct.js     # DELETE /api/products/{id}
├── apim-policies/
│   ├── jwt-ratelimit.xml        # Politica principal: JWT + rate-limit + quota + CORS
│   ├── operations/
│   │   └── get-products-cached.xml  # Cache com vary-by-query-parameter
│   └── desafios/
│       ├── hands-on-1-mock-response.xml         # D1: Mock response (Facil)
│       ├── hands-on-1-conditional-routing.xml   # D2: Roteamento condicional (Medio)
│       └── hands-on-1-response-transform.xml    # D3: Transformacao de resposta (Medio)
├── postman/
│   ├── Hands-on_1_Products_API.postman_collection.json
│   └── Hands-on_1_Products_API.postman_environment.json
├── .github/workflows/
│   └── deploy.yml               # CI/CD GitHub Actions
├── host.json                    # Config do Azure Functions runtime
├── local.settings.json.example  # Template de configuracao local
└── package.json
```

## Endpoints

| Method | Path | Descricao |
|--------|------|-----------|
| GET | /api/products | Lista produtos com paginacao (?page=1&pageSize=3&category=eletronicos) |
| GET | /api/products/{id} | Detalhe de um produto |
| POST | /api/products | Criar novo produto |
| PUT | /api/products/{id} | Atualizar produto existente |
| DELETE | /api/products/{id} | Remover produto (204 No Content) |

## Custo Estimado

| Item | Valor |
|------|-------|
| Custo mensal (se deixar rodando) | ~R$ 250 (APIM Developer = USD 50) |
| Custo real do lab (provisionar e deletar no mesmo dia) | ~R$ 8-10 |
| Compativel com Azure Free Trial (USD 200)? | **Sim** |

> **Regra de ouro:** Delete o Resource Group ao final do lab. O APIM Developer cobra ~R$ 8/dia mesmo idle.

## Setup Local

1. Clone o repositorio:
   ```bash
   git clone https://github.com/tftec-guilherme/hands-on-1-products-api.git
   cd hands-on-1-products-api
   ```
2. Instale dependencias:
   ```bash
   npm install
   ```
3. Configure o ambiente:
   ```bash
   cp local.settings.json.example local.settings.json
   ```
4. Inicie o Functions runtime:
   ```bash
   func start
   ```
5. Teste: `http://localhost:7071/api/products?page=1&pageSize=3`

## Deploy no Azure (Aluno)

O aluno **nao precisa clonar o repositorio** para o deploy. Basta:

1. Baixar o ZIP do repositorio (Code > Download ZIP)
2. Descompactar em `C:\functions\hands-on-1-products-api`
3. Abrir no VS Code e fazer deploy via extensao Azure Functions
4. Ou usar CLI: `func azure functionapp publish <nome-da-function-app>`

## Politicas APIM

| Politica | Arquivo | Onde aplicar |
|----------|---------|-------------|
| JWT + Rate Limit + Quota + CORS | `apim-policies/jwt-ratelimit.xml` | All operations |
| Cache com vary-by | `apim-policies/operations/get-products-cached.xml` | GET getProducts |

## Desafios Extras

| # | Nivel | Desafio | Arquivo |
|---|-------|---------|---------|
| D1 | Facil | Mock Response — resposta sem backend | `apim-policies/desafios/hands-on-1-mock-response.xml` |
| D2 | Medio | Roteamento condicional com `<choose>` | `apim-policies/desafios/hands-on-1-conditional-routing.xml` |
| D3 | Medio | Transformacao de resposta com `set-body` | `apim-policies/desafios/hands-on-1-response-transform.xml` |
| D4 | Facil | Named Values no APIM | (configuracao no portal) |

## Postman

Importar da pasta `postman/`:
- **Collection**: `Hands-on_1_Products_API.postman_collection.json`
- **Environment**: `Hands-on_1_Products_API.postman_environment.json`

A collection inclui:
- Auth (obter token OAuth 2.0)
- CRUD completo (GET, POST, PUT, DELETE)
- Teste de rate limiting
- Cenarios de erro (401, 404, 400)

## Etapas do Hands-on (~3h45)

1. Deploy Azure Function (CRUD + paginacao) — 45min
2. Provisionar APIM Developer e importar operacoes — 30min
3. Configurar App Registrations no Entra ID — 30min
4. Aplicar politicas: JWT + rate-limit + quota + on-error — 45min
5. Cache com vary-by-query-parameter — 10min
6. Products multi-tier (Partner API 60/min + Premium 200/min) — 20min
7. Testar com Postman Collection pre-montada — 30min
8. Explorar Developer Portal — 15min

## Limpeza de Recursos

Apos concluir o lab, **destrua o resource group** para evitar cobrancas:

```bash
az group delete --name rg-hands-on-1-integracao --yes --no-wait
```

Tambem delete as App Registrations no Entra ID (nao ficam no resource group).

---

*Disciplina 04 — Integracao e Mensageria no Azure | Prof. Guilherme Campos*
