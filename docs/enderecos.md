# Sugestões de endereço

Ao abrir o campo de bairro, o navegador carrega o índice da UF selecionada. Ao abrir a rua, carrega a parte que contém as ruas do bairro. O navegador guarda até cinco partes por formulário. Os arquivos em `apps/web/public/enderecos` são JSON compactado com gzip, servido em formato binário e descompactado com `DecompressionStream`. O servidor deve entregar os arquivos `.bin` sem aplicar um cabeçalho `Content-Encoding: gzip` ao conteúdo original.

O catálogo é uma adaptação de [Banco de CEPs](https://github.com/gpfconfea/banco-ceps) e [OpenCEP](https://github.com/SeuAliado/OpenCEP). Consulte as [licenças](../apps/web/public/enderecos/LICENSE.txt). A edição incluída cobre 2.465 municípios. Cidades com CEP único podem não ter bairros e ruas discriminados na fonte. Quando o catálogo não encontra o texto digitado e há pelo menos três caracteres, o aplicativo consulta o Photon. A busca externa descarta ruas de outros bairros quando um bairro foi informado. O preenchimento manual continua disponível.

Os pontos do catálogo são estimativas por bairro ou rua calculadas pela mediana das coordenadas dos CEPs associados. As coordenadas de ruas muito distantes do ponto de referência do bairro são descartadas. Nesse caso, o aplicativo informa que o ponto representa o bairro. Ao acrescentar o número, a busca tenta localizar o endereço completo. Uma correspondência ambígua não confirma o número.

## Regenerar o catálogo

A aplicação já inclui os arquivos necessários. Para atualizar os dados, use Python 3 e baixe a versão desejada da fonte. Execute na raiz do projeto.

```sh
curl -fL https://codeload.github.com/gpfconfea/banco-ceps/tar.gz/7b833918fd784bbc9ed49866ffd6aa0946705926 -o /tmp/banco-ceps.tar.gz
python3 scripts/build-addresses.py /tmp/banco-ceps.tar.gz
node --test apps/web/test/addressCatalog.test.js
npm run build
```

O índice por UF associa cada município à lista de bairros. Cada linha guarda nome, latitude, longitude, número da parte e posição das ruas do bairro nessa parte. Publique os índices e as partes juntos.
