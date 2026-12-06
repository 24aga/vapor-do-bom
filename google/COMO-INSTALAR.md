# Pedidos da Vapor do Bom no Google (grátis)

Os pedidos ficam numa **Planilha Google** sua, os comprovantes numa **pasta do seu Drive**
e o **painel** abre só com o seu login Google. Leva uns 10 minutos, uma vez só.

## 1. Criar a planilha e o script
1. Entre em https://sheets.google.com com a conta Google da loja e crie uma planilha em branco.
   Dê o nome **Vapor do Bom — Pedidos**.
2. No menu da planilha: **Extensões › Apps Script**.
3. Apague o que estiver no arquivo `Código.gs` e cole todo o conteúdo de **google/Codigo.gs**.
4. Clique no **+** ao lado de "Arquivos" › **HTML**, dê o nome **Painel** (exatamente assim)
   e cole todo o conteúdo de **google/Painel.html**.
5. Clique em **Salvar** (ícone de disquete).

## 2. Rodar a instalação (uma vez)
1. Na barra de cima, escolha a função **instalar** e clique em **Executar**.
2. O Google pede permissão: **Revisar permissões** › escolha sua conta › **Avançado** ›
   **Acessar Vapor do Bom (não seguro)** › **Permitir**. (O aviso aparece porque o script é seu, não de uma empresa verificada.)
3. A planilha ganha as abas `pedidos` e `mensagens`, e o Drive ganha a pasta "Vapor do Bom — comprovantes".

## 3. Publicar para o site (implantação pública)
1. **Implantar › Nova implantação** › engrenagem › **App da Web**.
2. Descrição: `Loja`. **Executar como: Eu**. **Quem pode acessar: Qualquer pessoa**.
3. Clique em **Implantar** e copie a **URL do app da Web** (termina em `/exec`).
4. Mande essa URL para o Claude (ou cole em `js/config.js`, no campo `api`).

## 4. Criar o painel (implantação só sua)
1. **Implantar › Nova implantação** › **App da Web** de novo.
2. Descrição: `Painel`. **Executar como: Eu**. **Quem pode acessar: Somente eu**.
3. Clique em **Implantar** e guarde essa URL nos favoritos: é o seu **painel adm**.
   Ela só abre logado na sua conta Google.

## No dia a dia
- Pedido novo e comprovante enviado chegam também por **e-mail** na conta Google da loja.
- No painel: veja o comprovante, clique em **Confirmar pagamento**, depois **Marcar enviado** (com o rastreio).
  O cliente vê a mudança na página do pedido e recebe a mensagem no chat.
- Confira o valor do comprovante com o extrato do banco antes de confirmar.

## Se mudar o código depois
Cole a versão nova e use **Implantar › Gerenciar implantações › editar (lápis) › Versão: Nova versão › Implantar**
nas DUAS implantações. Assim as URLs continuam as mesmas.
