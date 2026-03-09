# Links e Recursos — Projeto Pratico 01: Products API + APIM

## Video-aulas do Projeto (7 videos | 02:12:14)

| # | Titulo | Duracao | Link |
|---|--------|---------|------|
| 1 | Apresentacao do Projeto Pratico — Products API + APIM | 01:45 | |
| 2 | Deploy da Azure Function e CRUD de Produtos | 18:01 | |
| 3 | Provisionamento do APIM e Importacao da API | 18:42 | |
| 4 | Configuracao do Entra ID (OAuth 2.0) | 22:53 | |
| 5 | Politicas APIM — JWT, Rate Limit e Quota | 19:23 | |
| 6 | Products Multi-Tier, Cache e Testes com Postman | 39:25 | |
| 7 | Developer Portal e Encerramento | 12:05 | |

---

## Repositorio

| Recurso | Link |
|---------|------|
| Repositorio GitHub | https://github.com/tftec-guilherme/hands-on-1-products-api |
| Repositorio principal da disciplina | https://github.com/tftec-guilherme/azure-retail |

---

## Portal e Ferramentas

| Recurso | Link |
|---------|------|
| Azure Portal | https://portal.azure.com |
| Postman (download) | https://www.postman.com/downloads/ |
| Azure Functions Core Tools | https://learn.microsoft.com/azure/azure-functions/functions-run-local |
| VS Code | https://code.visualstudio.com/ |

---

## Documentacao Azure

| Servico | Link |
|---------|------|
| Azure Functions — Visao Geral | https://learn.microsoft.com/azure/azure-functions/functions-overview |
| Azure Functions — HTTP Trigger | https://learn.microsoft.com/azure/azure-functions/functions-bindings-http-webhook-trigger |
| API Management — Visao Geral | https://learn.microsoft.com/azure/api-management/api-management-key-concepts |
| APIM — Policies | https://learn.microsoft.com/azure/api-management/api-management-howto-policies |
| APIM — Rate Limit e Quota | https://learn.microsoft.com/azure/api-management/rate-limit-policy |
| APIM — Cache | https://learn.microsoft.com/azure/api-management/cache-lookup-policy |
| APIM — JWT Validation | https://learn.microsoft.com/azure/api-management/validate-jwt-policy |
| APIM — Developer Portal | https://learn.microsoft.com/azure/api-management/developer-portal-overview |
| APIM — Products e Subscriptions | https://learn.microsoft.com/azure/api-management/api-management-howto-add-products |
| Entra ID — App Registrations | https://learn.microsoft.com/entra/identity-platform/quickstart-register-app |
| Entra ID — OAuth 2.0 Client Credentials | https://learn.microsoft.com/entra/identity-platform/v2-oauth2-client-creds-grant-flow |
| Application Insights | https://learn.microsoft.com/azure/azure-monitor/app/app-insights-overview |

---

## URLs Dinamicas (criadas durante o lab)

> Estes endpoints sao criados durante o provisionamento. Substitua pelos valores reais do seu ambiente.

| Recurso | Formato |
|---------|---------|
| Function App | `https://<FUNCTION_APP_NAME>.azurewebsites.net/api/products` |
| APIM Gateway | `https://<APIM_NAME>.azure-api.net/catalog/v1/products` |
| OAuth Token Endpoint | `https://login.microsoftonline.com/<TENANT_ID>/oauth2/v2.0/token` |
| OpenID Config | `https://login.microsoftonline.com/<TENANT_ID>/v2.0/.well-known/openid-configuration` |

---

## Arquivos do Repositorio

| Arquivo | Descricao |
|---------|-----------|
| `src/functions/` | 5 Azure Functions (CRUD completo) |
| `src/data/products.js` | Mock store com 10 produtos de varejo |
| `apim-policies/jwt-ratelimit.xml` | Politica principal: JWT + rate-limit + quota + CORS |
| `apim-policies/operations/get-products-cached.xml` | Cache com vary-by-query-parameter |
| `apim-policies/desafios/` | 3 cenarios de desafio (mock, routing, transform) |
| `postman/` | Collection + Environment pre-configurados |

---

*Disciplina 04 — Integracao e Mensageria no Azure | Prof. Guilherme Campos*
