# Truss Guitar Works

App da oficina (painel do luthier), pagina de status do cliente e formulario de pedido.
Site estatico (GitHub Pages) + banco Supabase. Trust the Truss.

- Painel: `/` (pede login)
- Status do cliente: `/?s=CODIGO`
- Formulario de pedido: `/?pedido` (com perfil do musico e prazo)
- Passaporte do instrumento: `/?i=CODIGO` (historico de visitas, QR na etiqueta)

Configuracao: `config.js` (URL + chave publica do Supabase) e `supabase-setup.sql` (rodar uma vez no SQL Editor).

Atualizacao 2026-12 (aprovacao com um toque): rodar `atualizacao-melhorias.sql` uma vez no SQL Editor.
QR: `qr.js` = qrcode-generator 1.4.4 (MIT, Kazuhiko Arase).

Ao publicar mudancas: aumente APPV no index.html e o "v" em version.json (o app no iPhone recarrega sozinho).

Regulagem de fabrica: `specs.js` guarda as medidas publicadas por marca (com link da fonte) e le ano/pais pelo numero de serie. `specs.f` no trabalho marca o que foi preenchido sozinho e ainda nao foi confirmado; isso nao vai para a pagina do cliente.
