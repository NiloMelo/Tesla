# TESLA

Gerenciador de publicações para Instagram, TikTok e YouTube. **Status: Etapa 1.**

## Como funciona (sem servidor, sem depender do computador)
O TESLA é um app web estático. Todo o código roda no próprio aparelho (celular ou PC) e os dados ficam no armazenamento local dele (IndexedDB). O único "servidor" é uma hospedagem gratuita de arquivos estáticos, usada apenas para entregar o app e as atualizações. Ela não recebe seus dados, tokens nem publicações.

## Publicar o app (uma vez, grátis)
1. Crie um repositório no GitHub e envie esta pasta (branch `main`).
2. Em Settings > Pages, escolha "GitHub Actions" como fonte.
3. Após o primeiro build, o endereço `https://SEU-USUARIO.github.io/NOME-DO-REPO/` abre o TESLA em qualquer aparelho, com HTTPS.
4. No celular: menu do navegador > "Instalar app" / "Adicionar à tela inicial". No PC: ícone de instalar na barra de endereço.
Atualizações: cada novo envio ao GitHub atualiza o app para todos os usuários.

## Desenvolvimento no PC
Dois cliques em `iniciar-tesla.bat` (precisa do Node.js) e abra http://localhost:3000.

## Limites conhecidos
- Agendamento: um app web pode ser pausado pelo sistema quando fechado, principalmente no iOS. As etapas seguintes tratam isso (lembretes e publicação com o app aberto).
- Cada usuário usa as próprias chaves de API das redes (tela Contas, Etapa 3).

## Dados
O Painel mostra zeros porque ainda não há integrações. Nada é simulado.
