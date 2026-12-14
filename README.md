# Festival de Tortas • IBN Mateus Leme

Aplicação web para pedidos, ingressos, portaria e votação. Versão de teste com pagamentos simulados e registros separados. Use somente dados fictícios.

## Verificação local
- Node.js 22.13 ou superior, npm ci e npm run build.
- Execute node testes.mjs na raiz para verificar as operações com SQLite em memória e armazenamento de comprovantes simulado.
- A prévia online usa um Worker, D1 e R2 privados e o acesso autenticado do ChatGPT Sites. O identificador da instância privada foi omitido.
- A integração de login da equipe depende de cabeçalhos enviados pela plataforma. Não publique diretamente em outro servidor. Substitua essa autenticação por identificação validada pelo servidor e configure o administrador antes do acesso externo.
- As migrações estão em drizzle. O frontend usa o modo de testes, com tabelas sandbox_ separadas. Não há sincronização automática com produção, Firebase ou GitHub Pages.

## Roteiro
Faça um pedido com nomes fictícios, WhatsApp de teste com DDD e PIN de quatro dígitos. Escolha Pix sem anexar um arquivo para criar um comprovante fictício, ou dinheiro. Aprove na Área da equipe. Em Tortas cadastre pelo menos uma por categoria e abra a votação. Em Portaria leia o QR Code ou valide pelo nome. Abra o ingresso, vote e encerre a votação no painel. Não envie dados de compradores ao repositório.
