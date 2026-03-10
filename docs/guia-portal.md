# Hands-on 1 — Products API + Azure API Management: Guia Passo-a-Passo no Azure Portal

> **CUSTO E FREE TRIAL**
> | Item | Valor |
> |------|-------|
> | Custo mensal (se deixar rodando) | ~R$ 250 (APIM Developer = USD 50) |
> | Custo real do lab (provisionar e deletar no mesmo dia) | ~R$ 8-10 |
> | Compativel com Azure Free Trial (USD 200)? | **Sim**, mas APIM Developer consome 25% do credito/mes |
> | Alternativa economica | Usar APIM **Consumption** (~R$ 5/mes) — perde Developer Portal e cache |
>
> **Regra de ouro:** Delete o Resource Group (`rg-hands-on-1-integracao`) assim que terminar o lab. O APIM Developer cobra ~R$ 8/dia mesmo idle.

## Objetivo

Publicar uma API REST de catálogo de produtos (Azure Functions) protegida por autenticação OAuth 2.0 (Entra ID), rate limiting e documentada automaticamente no Developer Portal do Azure API Management.

---

## Pre-requisitos

- Conta Azure ativa (Free Trial com USD 200, Azure for Students ou Pay-As-You-Go)
- Navegador web atualizado (Edge, Chrome ou Firefox)
- [Postman](https://www.postman.com/downloads/) ou outra ferramenta de teste de API

---

## Recursos que serao criados

| Recurso | Tipo | SKU / Tier | Custo Estimado (mensal) |
|---------|------|-----------|------------------------|
| `rg-hands-on-1-integracao` | Resource Group | N/A | Gratuito |
| `sthandson1retail` | Storage Account | Standard LRS | ~R$ 1 (uso minimo) |
| `func-handson1-products` | Function App | Consumption (Y1) | Gratuito (1M execucoes/mes) |
| `apim-handson1-retail` | API Management | Developer | ~US$ 50/mes (destrua apos o lab) |
| `apim-backend` | App Registration (Entra ID) | N/A | Gratuito |
| `apim-client` | App Registration (Entra ID) | N/A | Gratuito |
| Application Insights | Monitoring | Free Tier | Gratuito (5 GB/mes) |

> **Dica de custo:** O APIM Developer tier custa ~US$ 50/mes. Destrua o resource group ao final do lab para evitar cobranças. O provisionamento do APIM Developer leva entre 30-45 minutos.

---

## Diagrama da Arquitetura

```mermaid
graph LR
    subgraph Entra_ID["Microsoft Entra ID"]
        AR_BACKEND["App Registration<br/>apim-backend"]
        AR_CLIENT["App Registration<br/>apim-client"]
    end

    CLIENT["Cliente / Postman"] -->|"1. POST /token<br/>(client_credentials)"| Entra_ID
    Entra_ID -->|"2. Access Token (JWT)"| CLIENT
    CLIENT -->|"3. GET /catalog/v1/products<br/>Authorization: Bearer {token}<br/>Ocp-Apim-Subscription-Key: {key}"| APIM

    subgraph RG["Resource Group: rg-hands-on-1-integracao"]
        APIM["API Management<br/>apim-handson1-retail<br/>(Developer)"]
        FUNC["Function App<br/>func-handson1-products"]
        STORAGE["Storage Account<br/>sthandson1retail<br/>(Table Storage)"]
        APPINS["Application Insights"]
    end

    APIM -->|"validate-jwt<br/>rate-limit<br/>cors"| APIM
    APIM -->|"4. Forward request"| FUNC
    FUNC -->|"Read/Write"| STORAGE
    FUNC -->|"Telemetry"| APPINS
    APIM -->|"Developer Portal"| DEV_PORTAL["Developer Portal<br/>(documentacao automatica)"]
```

---

## Parte 1: Provisionar Recursos no Azure Portal

### Passo 1.1 -- Criar Resource Group

1. Acesse **portal.azure.com** e faca login
2. Na barra de pesquisa superior, digite **"Resource groups"** e clique no resultado
3. Clique em **"+ Create"**
4. Preencha:
   - **Subscription**: selecione sua assinatura ativa
   - **Resource group**: `rg-hands-on-1-integracao`
   - **Region**: `Brazil South`
5. Clique em **"Review + create"**
6. Revise os dados e clique em **"Create"**

> **Por que Brazil South?** E a regiao Azure mais proxima do Brasil, oferecendo menor latencia para nossos testes.

---

### Passo 1.2 -- Criar Storage Account

O Storage Account sera usado como backend de dados (Table Storage) e tambem como storage interno do Function App.

1. Na barra de pesquisa, digite **"Storage accounts"** e clique no resultado
2. Clique em **"+ Create"**
3. Na aba **Basics**, preencha:
   - **Subscription**: sua assinatura
   - **Resource group**: `rg-hands-on-1-integracao`
   - **Storage account name**: `sthandson1retail` (somente letras minusculas e numeros, sem hifen)
   - **Region**: `Brazil South`
   - **Performance**: `Standard`
   - **Redundancy**: `Locally-redundant storage (LRS)`
4. Clique em **"Review + create"** (mantenha os defaults das demais abas)
5. Clique em **"Create"**

> **Por que LRS?** Para um lab de estudo, a redundancia local e suficiente e mais barata. Em producao, considere GRS ou ZRS.

**Apos a criacao, copie a Connection String:**

1. Abra o Storage Account recem-criado
2. No menu lateral, em **Security + networking**, clique em **"Access keys"**
3. Clique em **"Show"** ao lado de **key1** > **Connection string**
4. Clique no icone de copia. Guarde essa string -- voce vai precisar dela no proximo passo

---

### Passo 1.3 -- Criar Function App

1. Na barra de pesquisa, digite **"Function App"** e clique no resultado
2. Clique em **"+ Create"** > selecione **"Consumption"**
3. Na aba **Basics**, preencha:
   - **Subscription**: sua assinatura
   - **Resource group**: `rg-hands-on-1-integracao`
   - **Function App name**: `func-handson1-products` (este nome deve ser globalmente unico; se estiver em uso, adicione suas iniciais, ex: `func-handson1-products-gc`)
   - **Runtime stack**: `Node.js`
   - **Version**: `20 LTS`
   - **Region**: `Brazil South`
   - **Operating System**: `Linux`
4. Na aba **Storage**:
   - **Storage account**: selecione `sthandson1retail` (criado no passo anterior)
5. Na aba **Monitoring**:
   - **Enable Application Insights**: `Yes`
   - **Application Insights**: clique em **"Create new"** e nomeie como `appins-handson1`
6. Clique em **"Review + create"** > **"Create"**

> **Por que Consumption?** No plano Consumption, voce paga apenas por execucao (as primeiras 1 milhao de execucoes/mes sao gratuitas). Ideal para labs e APIs com trafego baixo/moderado.

---

### Passo 1.4 -- Criar instancia do API Management (Developer Tier)

> **ATENCAO:** O provisionamento do APIM Developer leva entre 30-45 minutos. Inicie este passo ANTES de fazer o deploy do codigo.

1. Na barra de pesquisa, digite **"API Management services"** e clique no resultado
2. Clique em **"+ Create"**
3. Na aba **Basics**, preencha:
   - **Subscription**: sua assinatura
   - **Resource group**: `rg-hands-on-1-integracao`
   - **Region**: `Brazil South`
   - **Resource name**: `apim-handson1-retail` (globalmente unico)
   - **Organization name**: `Retail Lab` (aparece no Developer Portal)
   - **Administrator email**: seu email
4. Na aba **Pricing tier**:
   - Selecione **"Developer (No SLA)"**

> **Por que Developer e nao Consumption?** O tier Developer oferece Developer Portal completo, suporte a politicas avancadas e todas as features que precisamos neste lab. O Consumption nao tem Developer Portal customizavel. O Developer custa mais, mas tem todas as features para aprendizado.

5. Clique em **"Review + create"** > **"Create"**
6. **Aguarde o provisionamento** (30-45 minutos). Voce pode acompanhar em **Notifications** (icone de sino no topo)

---

## Parte 2: Deploy do Codigo da Function App

### Passo 2.1 -- Deploy via VS Code

1. Baixe o arquivo `hands-on-1-products-api.zip` para sua maquina
2. Descompacte e coloque no seguinte diretorio: C:\functions\hands-on-1-products-api
3. Clique no icone **Azure** na barra lateral esquerda (icone de "A" azul)
4. Na secao **Resources**, expanda sua subscription
5. Clique com o botao direito em **Function App** > `func-handson1-products`
6. Selecione **"Deploy to Function App..."**
7. Confirme o deploy quando solicitado
8. Aguarde a mensagem **"Deployment successful"**

**Alternativa via Azure CLI:**
```bash
func azure functionapp publish func-handson1-products
```

---

### Passo 2.2 -- Configurar Application Settings na Function App

1. No portal Azure, abra o Function App `func-handson1-products`
2. No menu lateral, clique em **"Environment variables"**
3. Na aba **"App settings"**, clique em **"+ Add"**
4. Adicione:
   - **Name**: `STORAGE_CONNECTION_STRING`
   - **Value**: cole a connection string do Storage Account
5. Clique em **"Apply"** na parte inferior
6. Clique em **"Confirm"** na janela de confirmacao

---

### Passo 2.3 -- Testar a Function App diretamente

1. No menu lateral do Function App, clique em **"Functions"**
2. Verifique que as **5 functions** aparecem na lista:
   - `getProducts` — GET /api/products (listagem com paginacao)
   - `getProductById` — GET /api/products/{id} (detalhe)
   - `createProduct` — POST /api/products (criar)
   - `updateProduct` — PUT /api/products/{id} (atualizar)
   - `deleteProduct` — DELETE /api/products/{id} (remover)
3. Clique em **"getProducts"**
4. Clique em **"Get Function Url"** e copie a URL
5. Cole no navegador: `https://func-handson1-products.azurewebsites.net/api/products`
6. Voce deve ver a resposta JSON com a lista de produtos no formato paginado (items, total, page, pageSize, totalPages)

---

## Parte 3: Configurar o API Management

### Passo 3.1 -- Importar a API da Function App no APIM

1. No portal Azure, abra o APIM `apim-handson1-retail`
2. No menu lateral, clique em **"APIs"**
3. Na secao **"Add API"**, clique em **"Function App"**
4. Clique em **"Browse"** ao lado de Function App
5. Selecione `func-handson1-products` e clique em **"Select"**
6. Marque todas as functions disponveis (getProducts, getProductById, createProduct, updateProduct, deleteProduct)
7. Preencha:
   - **Display name**: `Products API`
   - **Name**: `products-api` (gerado automaticamente)
   - **API URL suffix**: `catalog/v1`
   - **Products**: deixe em branco por enquanto (vamos criar depois)
8. Clique em **"Create"**

> **O que e API URL suffix?** E o caminho que sera adicionado apos o gateway URL do APIM. Seus endpoints ficarao: `https://apim-handson1-retail.azure-api.net/catalog/v1/products`

---

### Passo 3.2 -- Verificar as operacoes importadas

1. Com a API **"Products API"** selecionada, clique na aba **"Design"**
2. Verifique que as **5 operacoes** aparecem:
   - **GET** `/products` -- Lista todos os produtos (com paginacao)
   - **GET** `/products/{id}` -- Detalhe de um produto
   - **POST** `/products` -- Criar novo produto
   - **PUT** `/products/{id}` -- Atualizar produto existente
   - **DELETE** `/products/{id}` -- Remover produto
3. Clique em cada operacao para ver os detalhes

---

### Passo 3.3 -- Testar a API via APIM (antes de proteger)

1. Na aba **"Test"** da API
2. Selecione a operacao **"GET getProducts"**
3. Clique em **"Send"**
4. Verifique que a resposta retorna **200 OK** com a lista de produtos

---

## Parte 4: Configurar Autenticacao com Entra ID

### Passo 4.1 -- Criar App Registration para o Backend (API)

1. Na barra de pesquisa, digite **"App registrations"** e clique no resultado (em Microsoft Entra ID)
2. Clique em **"+ New registration"**
3. Preencha:
   - **Name**: `apim-backend`
   - **Supported account types**: `Accounts in this organizational directory only (Single tenant)`
   - **Redirect URI**: deixe em branco
4. Clique em **"Register"**

**Configurar o Application ID URI:**

5. Na pagina do App Registration `apim-backend`, clique em **"Expose an API"** no menu lateral
6. Clique em **"Add"** ao lado de **Application ID URI**
7. Aceite o valor sugerido (formato `api://{client-id}`) ou defina um personalizado
8. Clique em **"Save"**

**Criar um Scope:**

9. Na mesma pagina **"Expose an API"**, clique em **"+ Add a scope"**
10. Preencha:
    - **Scope name**: `Catalog.Read`
    - **Who can consent?**: `Admins and users`
    - **Admin consent display name**: `Read product catalog`
    - **Admin consent description**: `Allows the application to read the product catalog`
    - **State**: `Enabled`
11. Clique em **"Add scope"**

**Anote os seguintes valores** (voce vai precisar deles):
- **Application (client) ID**: visivel na pagina **"Overview"** do `apim-backend`
- **Directory (tenant) ID**: visivel na pagina **"Overview"**

---

### Passo 4.2 -- Criar App Registration para o Client (Parceiro)

1. Volte para **"App registrations"** > **"+ New registration"**
2. Preencha:
   - **Name**: `apim-client`
   - **Supported account types**: `Accounts in this organizational directory only`
   - **Redirect URI**: deixe em branco
3. Clique em **"Register"**

**Criar um Client Secret:**

4. No menu lateral, clique em **"Certificates & secrets"**
5. Na aba **"Client secrets"**, clique em **"+ New client secret"**
6. Preencha:
   - **Description**: `Hands-on 1 Secret`
   - **Expires**: `180 days`
7. Clique em **"Add"**
8. **COPIE O VALUE IMEDIATAMENTE** (ele so e exibido uma vez). Guarde em local seguro

**Dar permissao ao scope do backend:**

9. No menu lateral, clique em **"API permissions"**
10. Clique em **"+ Add a permission"**
11. Clique na aba **"My APIs"**
12. Selecione **"apim-backend"**
13. Marque o scope **"Catalog.Read"**
14. Clique em **"Add permissions"**
15. Clique em **"Grant admin consent for [seu tenant]"** > **"Yes"**

**Anote os seguintes valores:**
- **Application (client) ID** do `apim-client` (pagina Overview)
- **Client Secret Value** (copiado no passo 8)

---

### Passo 4.3 -- Resumo dos valores coletados

Neste ponto, voce deve ter anotado:

| Valor | Onde encontrar | Exemplo |
|-------|---------------|---------|
| **Tenant ID** | Entra ID > Overview | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| **Backend Client ID** | App Registration `apim-backend` > Overview | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| **Client App Client ID** | App Registration `apim-client` > Overview | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| **Client Secret** | App Registration `apim-client` > Certificates & secrets | `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` |

---

## Parte 5: Aplicar Politicas de Seguranca no APIM

### Passo 5.1 -- Configurar politica validate-jwt + rate-limit

1. No portal Azure, abra o APIM `apim-handson1-retail`
2. No menu lateral, clique em **"APIs"** > selecione **"Products API"**
3. Clique na aba **"Design"**
4. Clique em **"All operations"** (na lista de operacoes a esquerda)
5. Na secao **"Inbound processing"**, clique no icone **"</>"** (Code editor)
6. Substitua o conteudo pelo XML abaixo (atualizando os placeholders):

```xml
<policies>
  <inbound>
    <base />

    <!-- Validacao JWT com Entra ID -->
    <validate-jwt
      header-name="Authorization"
      failed-validation-httpcode="401"
      failed-validation-error-message="Token de acesso invalido ou ausente."
      require-expiration-time="true"
      require-scheme="Bearer">

      <openid-config url="https://login.microsoftonline.com/{SEU_TENANT_ID}/v2.0/.well-known/openid-configuration" />

      <issuers>
        <issuer>https://login.microsoftonline.com/{SEU_TENANT_ID}/v2.0</issuer>
        <issuer>https://sts.windows.net/{SEU_TENANT_ID}/</issuer>
      </issuers>

      <required-claims>
        <claim name="aud" match="any">
          <value>api://{BACKEND_CLIENT_ID}</value>
          <value>{BACKEND_CLIENT_ID}</value>
        </claim>
      </required-claims>
    </validate-jwt>

    <!-- Rate Limiting: 60 chamadas por minuto por subscription -->
    <rate-limit-by-key
      calls="60"
      renewal-period="60"
      counter-key="@(context.Subscription.Id)"
      remaining-calls-header-name="X-RateLimit-Remaining"
      total-calls-header-name="X-RateLimit-Limit"
      retry-after-header-name="Retry-After" />

    <!--
      Quota diária: 1000 chamadas por dia por subscription.

      Diferença entre rate-limit e quota:
      - rate-limit-by-key: controla a VELOCIDADE (chamadas por janela curta)
      - quota-by-key: controla o VOLUME TOTAL (chamadas por período longo)

      Quando a quota é atingida, o APIM retorna HTTP 403 Forbidden.
      O renewal-period de 86400 = 24 horas (60 * 60 * 24).
    -->
    <quota-by-key
      calls="1000"
      renewal-period="86400"
      counter-key="@(context.Subscription.Id)" />

    <!-- CORS -->
    <cors allow-credentials="false">
      <allowed-origins>
        <origin>*</origin>
      </allowed-origins>
      <allowed-methods preflight-result-max-age="300">
        <method>GET</method>
        <method>POST</method>
        <method>PUT</method>
        <method>DELETE</method>
        <method>OPTIONS</method>
      </allowed-methods>
      <allowed-headers>
        <header>*</header>
      </allowed-headers>
    </cors>
  </inbound>

  <backend>
    <forward-request timeout="30" />
  </backend>

  <outbound>
    <base />
    <set-header name="X-Request-Id" exists-action="override">
      <value>@(context.RequestId.ToString())</value>
    </set-header>
  </outbound>

  <!--
    Tratamento de erros: retorna JSON padronizado em vez de HTML genérico.
    Isso garante que o consumidor da API sempre receba erros em formato
    consistente, facilitando o tratamento no código cliente.
  -->
  <on-error>
    <base />
    <return-response>
      <set-status code="@(context.Response.StatusCode)" reason="@(context.Response.StatusReason)" />
      <set-header name="Content-Type" exists-action="override">
        <value>application/json</value>
      </set-header>
      <set-body>@{
        return new JObject(
          new JProperty("success", false),
          new JProperty("error", new JObject(
            new JProperty("code", context.Response.StatusCode),
            new JProperty("message", context.LastError.Message),
            new JProperty("requestId", context.RequestId.ToString())
          ))
        ).ToString();
      }</set-body>
    </return-response>
  </on-error>
</policies>
```

7. **Substitua** `{SEU_TENANT_ID}` pelo Tenant ID anotado no Passo 4.3
8. **Substitua** `{BACKEND_CLIENT_ID}` pelo Application (client) ID do `apim-backend`
9. Clique em **"Save"**

> **O que cada politica faz?**
> - `validate-jwt`: verifica se o token JWT enviado no header Authorization foi emitido pelo seu Entra ID e e destinado a sua API
> - `rate-limit-by-key`: limita cada subscription a 60 chamadas por minuto, retornando HTTP 429 se exceder
> - `cors`: permite requisicoes cross-origin (necessario para o Developer Portal funcionar)

---

### Passo 5.2 -- Adicionar politica de cache na operacao GET (opcional)

1. Na aba **"Design"**, selecione a operacao **"GET getProducts"** (NAO "All operations")
2. Na secao **"Inbound processing"**, clique em **"</>"**
3. Adicione DENTRO da tag `<inbound>`, apos `<base />`:

```xml
<cache-lookup vary-by-developer="false" vary-by-developer-groups="false"
              downstream-caching-type="none">
  <vary-by-query-parameter>category</vary-by-query-parameter>
  <vary-by-query-parameter>page</vary-by-query-parameter>
  <vary-by-query-parameter>pageSize</vary-by-query-parameter>
</cache-lookup>
```

4. Na secao **"Outbound processing"**, clique em **"</>"**
5. Adicione DENTRO da tag `<outbound>`, apos `<base />`:

```xml
<cache-store duration="300" />
```

6. Clique em **"Save"**

> **O que isso faz?** A resposta do GET /products sera cacheada por 5 minutos (300 segundos) no APIM. Chamadas subsequentes dentro desse periodo serao atendidas pelo cache sem chamar o backend.

> **Por que `vary-by-query-parameter`?** Sem essa configuracao, TODAS as chamadas GET /products retornariam o mesmo cache, independente dos filtros de categoria ou paginacao. Isso causaria um bug: `GET /products?category=eletronicos` retornaria os mesmos dados de `GET /products?category=vestuario`. O `vary-by-query-parameter` cria entradas de cache separadas para cada combinacao de parametros. O XML completo com comentarios esta disponivel em `03_Aplicações/apim-policies/hands-on-1-operations/hands-on-1-get-products-cached.xml`.

---

## Parte 6: Criar Product e Subscription

### Passo 6.1 -- Criar um Product no APIM

No APIM, um **Product** agrupa uma ou mais APIs e controla o acesso via subscription keys.

1. No menu lateral do APIM, clique em **"Products"**
2. Clique em **"+ Add"**
3. Preencha:
   - **Display name**: `Partner API`
   - **Id**: `partner-api` (gerado automaticamente)
   - **Description**: `API de catalogo de produtos para parceiros externos`
   - **State**: `Published`
   - **Requires subscription**: `Yes` (marcado)
   - **Requires approval**: `No` (desmarcado, para facilitar o lab)
4. Na secao **"APIs"**, clique em **"+"** e selecione **"Products API"**
5. Clique em **"Create"**

**Criar um segundo Product com rate-limit maior (Partner Premium):**

6. Clique novamente em **"+ Add"**
7. Preencha:
   - **Display name**: `Partner Premium`
   - **Id**: `partner-premium`
   - **Description**: `API premium para parceiros estrategicos — rate limit de 200/min`
   - **State**: `Published`
   - **Requires subscription**: `Yes`
   - **Requires approval**: `No`
8. Na secao **"APIs"**, adicione **"Products API"**
9. Clique em **"Create"**
10. Com o Product **"Partner Premium"** selecionado, clique na aba **"Policies"**
11. Na secao **Inbound processing**, clique em **"</>"** e adicione (apos `<base />`):
```xml
<rate-limit-by-key
  calls="200"
  renewal-period="60"
  counter-key="@(context.Subscription.Id)"
  remaining-calls-header-name="X-RateLimit-Remaining"
  total-calls-header-name="X-RateLimit-Limit"
  retry-after-header-name="Retry-After" />
```
12. Clique em **"Save"**

> **Hierarquia de Politicas no APIM:** As politicas sao aplicadas em camadas: **All APIs** > **API** > **Product** > **Operation**. Uma politica no Product pode sobrescrever ou complementar a politica da API. Neste exemplo, o rate-limit do Product "Partner Premium" (200/min) sobrescreve o rate-limit global (60/min) para subscriptions desse produto. Isso permite oferecer tiers de servico diferentes (Basic vs Premium) com a mesma API.

---

### Passo 6.2 -- Criar Subscriptions para parceiros

1. No menu lateral do APIM, clique em **"Subscriptions"**
2. Clique em **"+ Add subscription"**
3. Preencha:
   - **Name**: `PartnerA`
   - **Display name**: `Parceiro A`
   - **Scope**: `Product`
   - **Product**: `Partner API`
   - **Allow tracing**: `Yes`
4. Clique em **"Create"**
5. Repita para criar **"PartnerB"**

**Copiar as Subscription Keys:**

6. Na lista de subscriptions, clique nos **"..."** ao lado de "PartnerA"
7. Clique em **"Show/hide keys"**
8. Copie a **Primary key** -- esta e a subscription key que o parceiro usara

---

## Parte 7: Testar o Fluxo Completo

### Passo 7.1 -- Obter um Access Token via Postman

1. Abra o **Postman** e crie uma nova requisicao **POST**
2. URL:
   ```
   https://login.microsoftonline.com/{SEU_TENANT_ID}/oauth2/v2.0/token
   ```
3. Na aba **Body**, selecione **"x-www-form-urlencoded"** e adicione:

   | Key | Value |
   |-----|-------|
   | `grant_type` | `client_credentials` |
   | `client_id` | `{CLIENT_APP_CLIENT_ID}` (do apim-client) |
   | `client_secret` | `{CLIENT_SECRET}` (copiado no Passo 4.2) |
   | `scope` | `api://{BACKEND_CLIENT_ID}/.default` |

4. Clique em **"Send"**
5. Copie o valor do campo `access_token` da resposta

---

### Passo 7.2 -- Chamar a API via APIM com autenticacao

1. Crie uma nova requisicao **GET** no Postman
2. URL:
   ```
   https://apim-handson1-retail.azure-api.net/func-handson1-products/products
   ```
3. Na aba **Headers**, adicione:

   | Key | Value |
   |-----|-------|
   | `Authorization` | `Bearer {ACCESS_TOKEN}` (token obtido no passo anterior) |
   | `Ocp-Apim-Subscription-Key` | `{SUBSCRIPTION_KEY}` (copiada no Passo 6.2) |

4. Clique em **"Send"**
5. Voce deve receber **200 OK** com a lista de produtos

---

### Passo 7.3 -- Testar rate limiting

1. No Postman, crie uma **Collection Runner** ou use a mesma requisicao GET
2. Envie mais de 60 requisicoes em menos de 1 minuto
3. Quando o limite for excedido, voce recebera:
   - **Status**: `429 Too Many Requests`
   - **Header**: `Retry-After` indicando quantos segundos esperar

> **Dica rapida**: voce pode usar o script abaixo no terminal para testar rate limiting:
> ```bash
> for i in $(seq 1 65); do
>   curl -s -o /dev/null -w "%{http_code}\n" \
>     -H "Authorization: Bearer {TOKEN}" \
>     -H "Ocp-Apim-Subscription-Key: {KEY}" \
>     "https://apim-handson1-retail.azure-api.net/catalog/v1/products"
> done
> ```
> Apos a requisicao 60, voce vera status `429`.

---

### Passo 7.4 -- Testar paginacao, PUT e DELETE

**Paginacao:**

1. Crie uma nova requisicao **GET** no Postman
2. URL: `https://apim-handson1-retail.azure-api.net/catalog/v1/products?page=1&pageSize=3`
3. Adicione os headers Authorization e Ocp-Apim-Subscription-Key
4. Clique em **"Send"**
5. Verifique que a resposta contém apenas 3 produtos e os metadados de paginacao:
   ```json
   {
     "success": true,
     "items": [...],
     "total": 10,
     "page": 1,
     "pageSize": 3,
     "totalPages": 4
   }
   ```
6. Teste a pagina 2: `?page=2&pageSize=3` — deve retornar os proximos 3 produtos

**Atualizar produto (PUT):**

7. Crie uma requisicao **PUT** no Postman
8. URL: `https://apim-handson1-retail.azure-api.net/catalog/v1/products/1`
9. Na aba **Body**, selecione **"raw"** > **"JSON"** e adicione:
   ```json
   {
     "price": 3299.90,
     "stock": 50
   }
   ```
10. Clique em **"Send"** — voce deve receber **200 OK** com o produto atualizado

**Remover produto (DELETE):**

11. Crie uma requisicao **DELETE** no Postman
12. URL: `https://apim-handson1-retail.azure-api.net/catalog/v1/products/10`
13. Clique em **"Send"** — voce deve receber **204 No Content**
14. Teste novamente: `GET /products/10` deve retornar **404 Not Found**

> **Dica:** Voce pode importar a Postman Collection pre-montada disponivel em `03_Aplicações/postman/Hands-on_1_Products_API.postman_collection.json` junto com o environment em `03_Aplicações/postman/Hands-on_1_Products_API.postman_environment.json`. A collection inclui todas as requests acima com testes automatizados.

---

### Passo 7.5 -- Testar cenarios de erro

**Sem token (HTTP 401):**
- Envie a requisicao sem o header `Authorization`
- Resposta esperada: `401 Unauthorized` com mensagem "Token de acesso invalido ou ausente"

**Token invalido (HTTP 401):**
- Envie com `Authorization: Bearer token_invalido`
- Resposta esperada: `401 Unauthorized`

**Sem subscription key (HTTP 401):**
- Envie sem o header `Ocp-Apim-Subscription-Key`
- Resposta esperada: `401 Access Denied due to missing subscription key`

---

## Parte 8: Explorar o Developer Portal

### Passo 8.1 -- Acessar o Developer Portal

1. No portal Azure, abra o APIM `apim-handson1-retail`
2. No menu lateral, clique em **"Portal overview"**
3. Clique em **"Developer portal"** (abre em nova aba)
4. Faca login com sua conta Azure

### Passo 8.2 -- Explorar a documentacao automatica

1. No Developer Portal, clique em **"APIs"** no menu superior
2. Selecione **"Products API"**
3. Voce vera a documentacao de todas as operacoes (gerada automaticamente a partir da importacao)
4. Clique em qualquer operacao para ver detalhes, parametros e exemplos de resposta

### Passo 8.3 -- Testar via console interativa

1. Dentro de uma operacao (ex: GET /products), clique em **"Try it"**
2. O portal preenche automaticamente a subscription key
3. Adicione o header Authorization com o Bearer token
4. Clique em **"Send"** e veja a resposta diretamente no portal

---

## Parte 9: Desafios Extras (Opcional)

> Estes desafios sao **opcionais** e voltados para alunos que finalizarem o lab antes do tempo. Cada desafio exercita um conceito que aparece no Quiz do Modulo 02. Os arquivos XML de referencia estao em `03_Aplicações/apim-policies/hands-on-1-desafios/`.

---

### Desafio 1: Mock Response — Resposta sem Backend (Facil)

**Objetivo:** Criar um endpoint `/status` que retorna uma resposta fixa SEM chamar o backend.

**Passos:**

1. No APIM, abra **APIs** > **Products API** > aba **Design**
2. Clique em **"+ Add operation"**
3. Preencha:
   - **Display name**: `Get API Status`
   - **URL**: `GET` `/status`
4. Clique em **"Save"**
5. Com a operacao **"Get API Status"** selecionada, clique em **"</>"** no **Inbound processing**
6. Cole o conteudo do arquivo `03_Aplicações/apim-policies/hands-on-1-desafios/hands-on-1-mock-response.xml`
7. Clique em **"Save"**
8. **Teste:** `GET https://apim-handson1-retail.azure-api.net/catalog/v1/status`
   - A resposta deve retornar 200 OK com dados fixos (service, version, status)
   - Note que a Function App NAO foi chamada — a resposta veio direto do APIM

> **Conceito:** `mock-response` intercepta o fluxo no inbound e retorna uma resposta fixa. Util para prototipar APIs antes do backend estar pronto ou para endpoints de health check.

---

### Desafio 2: Roteamento Condicional com `<choose>` (Media)

**Objetivo:** Rotear requisicoes para backends diferentes baseado no header `X-Region`.

**Passos:**

1. Na operacao **"All operations"**, abra o **Inbound processing** (`</>`)
2. Adicione o bloco `<choose>` do arquivo `03_Aplicações/apim-policies/hands-on-1-desafios/hands-on-1-conditional-routing.xml` **apos** as politicas existentes de JWT e rate-limit
3. Clique em **"Save"**
4. **Teste:**
   - `GET /products` sem header `X-Region` → header de resposta `X-Routed-To: brazil-south (default)`
   - `GET /products` com header `X-Region: us` → header de resposta `X-Routed-To: us-east`
   - `GET /products` com header `X-Region: eu` → header de resposta `X-Routed-To: eu-west`

> **Nota:** Como todas as URLs de backend apontam para a mesma Function App neste lab, as respostas serao identicas. Em producao, cada `set-backend-service` apontaria para uma instancia diferente da API em cada regiao.

> **Conceito:** `<choose>` funciona como if/else no pipeline do APIM. Combinado com `<set-backend-service>`, permite roteamento inteligente baseado em headers, query params ou claims do JWT.

---

### Desafio 3: Transformacao de Resposta com `set-body` (Media)

**Objetivo:** Remover campos internos (`stock`, `description`) da resposta antes de envia-la ao consumidor.

**Passos:**

1. Na operacao **"GET getProducts"**, abra o **Outbound processing** (`</>`)
2. Adicione o bloco `<set-body>` do arquivo `03_Aplicações/apim-policies/hands-on-1-desafios/hands-on-1-response-transform.xml` dentro da tag `<outbound>`, apos `<base />`
3. Clique em **"Save"**
4. **Teste:** `GET /products` — os campos `stock` e `description` NAO devem aparecer na resposta

> **Conceito:** `set-body` no outbound transforma a resposta do backend ANTES de envia-la ao cliente. O APIM atua como camada de protecao, filtrando dados internos sem alterar o codigo do backend. Usa expressoes C# (Newtonsoft.Json) para manipular o JSON.

---

### Desafio 4: Named Values no APIM (Facil)

**Objetivo:** Externalizar o Tenant ID e Backend Client ID como Named Values, eliminando valores hardcoded nas politicas.

**Passos:**

1. No menu lateral do APIM, clique em **"Named values"**
2. Clique em **"+ Add"**
3. Crie os seguintes Named Values:

   | Display name | Value | Secret? |
   |-------------|-------|---------|
   | `tenant-id` | `{SEU_TENANT_ID}` | Nao |
   | `backend-client-id` | `{BACKEND_CLIENT_ID}` | Nao |

4. Clique em **"Save"** para cada um
5. Abra a politica em **"All operations"** > **"</>"**
6. Substitua os valores hardcoded pelos Named Values:
   - `{SEU_TENANT_ID}` → `{{tenant-id}}`
   - `{BACKEND_CLIENT_ID}` → `{{backend-client-id}}`
7. Clique em **"Save"**
8. **Teste:** A API deve continuar funcionando normalmente

> **Conceito:** Named Values centralizam configuracoes reutilizaveis no APIM. Quando um valor muda (ex: rotacao de credenciais), voce atualiza em um unico lugar em vez de editar cada politica. Named Values podem ser marcados como Secret para proteger dados sensiveis.

---

## Troubleshooting Comum

### "APIM esta demorando para provisionar"

O APIM Developer tier leva entre 30-45 minutos para ser criado. Isso e normal. Voce pode acompanhar o progresso em **Notifications** (icone de sino no portal).

### "401 Unauthorized" ao chamar a API

- Verifique se o token JWT nao expirou (tokens duram 1 hora por padrao)
- Confirme que o Tenant ID no XML da politica esta correto
- Confirme que o audience (claim `aud`) no token corresponde ao `api://{BACKEND_CLIENT_ID}`
- Execute novamente o POST para obter um novo token

### "Access denied due to missing subscription key"

- Adicione o header `Ocp-Apim-Subscription-Key` com a chave da subscription criada no Passo 6.2

### "Function App retorna 404"

- Verifique se o deploy foi concluido com sucesso
- Confirme que os endpoints estao configurados corretamente no APIM (aba Design > Backend)
- Teste a function diretamente pela URL dela (sem APIM) para isolar o problema

### "CORS error no browser"

- Verifique se a politica CORS esta configurada no APIM (Passo 5.1)
- Para testes, use `*` como allowed origin; em producao, especifique os dominios

### "Grant admin consent" nao aparece

- Voce precisa ter permissao de **Global Administrator** ou **Application Administrator** no Entra ID
- Em ambientes academicos, peca ao administrador do tenant para conceder o consent

---

## Limpeza de Recursos

Apos concluir o lab, **destrua o resource group** para evitar cobranças:

1. Na barra de pesquisa, digite **"Resource groups"**
2. Selecione `rg-hands-on-1-integracao`
3. Clique em **"Delete resource group"**
4. Digite o nome do resource group para confirmar
5. Clique em **"Delete"**

> **IMPORTANTE:** Tambem delete as App Registrations no Entra ID, pois elas NAO ficam dentro do resource group:
> 1. Va para **"App registrations"** > aba **"All applications"**
> 2. Selecione `apim-backend` > **"Delete"**
> 3. Selecione `apim-client` > **"Delete"**

---

## Resumo do que foi aprendido

| Conceito | O que praticamos |
|----------|-----------------|
| Azure Functions (HTTP Trigger) | API REST serverless com CRUD completo (GET, POST, PUT, DELETE) |
| Paginacao de API | Query params page/pageSize com envelope paginado |
| API Management | Gateway com politicas de seguranca |
| Entra ID (OAuth 2.0) | Autenticacao via Client Credentials Grant |
| Politica validate-jwt | Validacao de tokens no gateway |
| Rate Limiting (`rate-limit-by-key`) | Protecao contra rajadas (60 chamadas/min) |
| Quota (`quota-by-key`) | Controle de volume diario (1000 chamadas/dia) |
| Tratamento de erros (`on-error`) | Respostas JSON padronizadas em caso de erro |
| Cache com `vary-by` | Cache granular por query parameters (category, page, pageSize) |
| Products multi-tier | Tiers Basic (60/min) e Premium (200/min) |
| Products & Subscriptions | Controle de acesso por chave |
| Developer Portal | Documentacao automatica da API |
