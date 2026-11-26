# Midnight in Blackwood: como colocar o jogo online

O jogo precisa de um pequeno servidor, que guarda a solução do crime e as pistas de cada jogador. Os navegadores nunca recebem a solução. Abaixo está o caminho gratuito mais simples: **GitHub + Render**. Leva uns 10 minutos, e você só faz isso uma vez.

## 1. Envie os arquivos para o GitHub
1. Crie uma conta grátis em https://github.com, se ainda não tiver.
2. Clique em **New repository**, dê o nome `midnight-in-blackwood` e clique em **Create repository**.
3. Na página do repositório, clique em **uploading an existing file**.
4. Descompacte o `midnight-in-blackwood.zip` no seu computador e arraste **todo o conteúdo da pasta** (`server.js`, `parser.js`, `package.json`, `render.yaml`, a pasta `public` etc.) para a página. Depois clique em **Commit changes**.

## 2. Publique no Render
1. Crie uma conta grátis em https://render.com, de preferência entrando com o GitHub.
2. Clique em **New + → Web Service** e escolha o repositório `midnight-in-blackwood`.
3. Preencha:
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
4. Clique em **Deploy Web Service** e espere aparecer **Live**, o que leva de 2 a 4 minutos.
5. O endereço do jogo aparece no topo, por exemplo `https://midnight-in-blackwood-xxxx.onrender.com`.

## 3. Comece a primeira partida
1. Uns 2 minutos antes da aula, abra o endereço. No plano grátis, o servidor dorme depois de 15 minutos sem uso, e a primeira abertura pode demorar cerca de 1 minuto.
2. Clique em **Create a room**, digite seu nome e escolha **2** jogadores.
3. Clique em **Copy invite link** e mande o link para o aluno pelo WhatsApp ou e-mail.
4. Ele abre o link, digita o nome e clica em **Join the game**.
5. Quando os dois nomes aparecerem, clique em **Start the game**.

## Bom saber
- Se alguém atualizar a página, volta para o mesmo peão, com as mesmas marcações e anotações.
- Se alguém fechar a aba sem querer, basta abrir o link de convite de novo e digitar **o mesmo nome**.
- Enquanto alguém estiver com o jogo aberto, o servidor fica acordado. Se o Render reiniciar o servidor, o que é raro, as salas abertas são perdidas, e basta criar uma nova sala.
- Para testar sozinha, abra o link em uma janela normal e em uma **janela anônima**: elas funcionam como dois computadores diferentes.

## Testar no próprio computador (opcional)
Com o Node.js instalado: `npm install` e depois `npm start`. Em seguida, abra http://localhost:3000.
