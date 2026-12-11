# Preço da Receita

Protótipo web estático para calcular custos diretos por receita/unidade vendável e comparar margens.

## Executar localmente

Na pasta do projeto, execute:

```powershell
python -m http.server 8000 --directory prototipo-web
```

Abra `http://localhost:8000` no navegador.

## Dados e privacidade

- Não há servidor, conta ou chamada para serviços externos.
- As receitas são salvas no armazenamento local do navegador usado para abrir o protótipo.
- Para mover os dados para outro navegador ou dispositivo, use **Exportar** e depois **Importar**.
- Não inclua receitas de clientes no código-fonte. O protótipo não vem com dados reais de receitas.
- Limpar os dados do navegador pode apagar as receitas salvas; mantenha um backup exportado.

## Publicação no GitHub Pages

O repositório público separado `emithidieri/precifica-receitas` foi escolhido para hospedar somente estes arquivos do protótipo. Depois de enviar os arquivos:

1. Abra **Settings → Pages** no repositório.
2. Selecione **Deploy from a branch**, branch `main` e pasta `/(root)`.
3. Aguarde a publicação indicada pelo GitHub Pages.

O app não envia nem sincroniza receitas. Dados inseridos ficam no navegador de cada pessoa; publicar o código não publica essas receitas. Não adicione receitas reais ao repositório.

## Testes

Na pasta do projeto:

```powershell
node --test pricing.test.js
```
